import { TaskProcessor } from '$stylist/task-processor/class/manager/task-processor';
import { resolveTreeAccess } from '$stylist/object-registry/function/resolve/tree-access';
import type { BoardClientMessage } from '../../board/protocol.ts';
import { boardPath, type BoardGrant } from './access.ts';
import { MAX_IMAGE_BYTES, imageType, newImageName } from './images.ts';
import {
	BoardError,
	BoardRoom,
	checkBoardId,
	type BoardMember,
	type BoardSink
} from './room.ts';
import { MemoryBoardStore, type BoardStore } from './store.ts';

export { BoardError, type BoardMember, type BoardSink } from './room.ts';
export { MAX_IMAGE_BYTES } from './images.ts';

export type BoardHubOptions = {
	/** Where boards and pictures are kept; without it nothing survives the process. */
	store?: BoardStore;
	/** How long an object stays reserved for the participant who changed it last. */
	leaseTtlMs?: number;
	/** A changed board is written at most this often. */
	saveDelayMs?: number;
	now?: () => number;
};

/**
 * Live lesson boards of one server process: a `BoardRoom` per open board.
 *
 * - Calls of one board run one at a time under a write lock of `board:<id>` in a
 *   `TaskProcessor`; different boards run in parallel.
 * - A room is loaded from the store when its first participant comes and is saved and dropped
 *   when the last one leaves; in between changes are saved after `saveDelayMs`.
 *
 * On Cloudflare a Durable Object per board takes this role and keeps a single `BoardRoom`.
 */
export class BoardHub {
	readonly #rooms = new Map<string, BoardRoom>();
	readonly #saves = new Map<string, ReturnType<typeof setTimeout>>();
	readonly #options: BoardHubOptions;
	readonly #store: BoardStore;
	readonly #processor = new TaskProcessor({ name: 'board-sync', concurrency: 4 });
	#started: Promise<void> | undefined;

	constructor(options: BoardHubOptions = {}) {
		this.#options = options;
		this.#store = options.store ?? new MemoryBoardStore();
	}

	/** Connects a participant; the first event it receives is the snapshot of the board. */
	async join(
		boardId: string,
		member: BoardMember,
		grant: BoardGrant,
		send: BoardSink,
		end?: () => void
	): Promise<{ connection: string; leave: () => Promise<void> }> {
		checkBoardId(boardId);
		return this.#locked(boardId, async () => {
			const room = this.#rooms.get(boardId) ?? (await this.#open(boardId));
			try {
				const connection = room.join(member, grant, send, end);
				return { connection, leave: () => this.#leave(boardId, connection) };
			} finally {
				if (!room.size) this.#rooms.delete(boardId);
			}
		});
	}

	/**
	 * Handles a message of a connected participant; `userId` is the authenticated sender and
	 * `grant` the sender's current rights, when the transport knows them.
	 */
	async receive(
		boardId: string,
		userId: string,
		message: BoardClientMessage,
		grant?: BoardGrant
	): Promise<void> {
		await this.#locked(boardId, async () => {
			const room = this.#rooms.get(boardId);
			if (!room) throw new BoardError(409, 'Соединение с доской потеряно. Обновите страницу.');
			try {
				await room.receive(userId, message, grant);
			} finally {
				if (!room.size) await this.#drop(room);
			}
		});
	}

	/** Stores a picture for the board and returns its file name. */
	async saveImage(boardId: string, type: string, bytes: Uint8Array): Promise<string> {
		checkBoardId(boardId);
		const name = newImageName(type);
		if (!name) throw new BoardError(415, 'Подойдут картинки PNG, JPEG, GIF или WebP.');
		if (bytes.byteLength > MAX_IMAGE_BYTES) throw new BoardError(413, 'Картинка больше 8 МБ.');
		await this.#store.putImage(boardId, name, bytes);
		return name;
	}

	async readImage(boardId: string, name: string): Promise<{ type: string; bytes: Uint8Array }> {
		checkBoardId(boardId);
		const type = imageType(name);
		const bytes = type ? await this.#store.getImage(boardId, name) : null;
		if (!type || !bytes) throw new BoardError(404, 'Картинка не найдена.');
		return { type, bytes };
	}

	/** Saves every board and ends all streams, so browsers reconnect to a new hub. */
	async close(): Promise<void> {
		await this.flush();
		for (const room of this.#rooms.values()) room.endAll();
		this.#rooms.clear();
	}

	/** Writes every board waiting for its delayed save. */
	async flush(): Promise<void> {
		await Promise.all(
			[...this.#saves.keys()].map((boardId) => this.#locked(boardId, () => this.#save(boardId)))
		);
	}

	async #open(boardId: string): Promise<BoardRoom> {
		const room = new BoardRoom(boardId, await this.#store.load(boardId), {
			leaseTtlMs: this.#options.leaseTtlMs,
			now: this.#options.now,
			onChange: () => this.#scheduleSave(boardId)
		});
		this.#rooms.set(boardId, room);
		return room;
	}

	async #leave(boardId: string, connection: string): Promise<void> {
		await this.#locked(boardId, async () => {
			const room = this.#rooms.get(boardId);
			if (!room || !(await room.leave(connection))) return;
			if (!room.size) await this.#drop(room);
		});
	}

	/** Saves and forgets a room nobody is in. */
	async #drop(room: BoardRoom): Promise<void> {
		if (this.#rooms.get(room.id) !== room) return;
		if (this.#saves.has(room.id)) await this.#save(room.id);
		this.#rooms.delete(room.id);
	}

	#scheduleSave(boardId: string): void {
		if (this.#saves.has(boardId)) return;
		const timer = setTimeout(() => {
			this.#locked(boardId, () => this.#save(boardId)).catch((cause) =>
				console.error(`board ${boardId}: not saved`, cause)
			);
		}, this.#options.saveDelayMs ?? 1000);
		this.#saves.set(boardId, timer);
	}

	/** Call under the lock of the board. */
	async #save(boardId: string): Promise<void> {
		if (!this.#saves.has(boardId)) return;
		clearTimeout(this.#saves.get(boardId));
		this.#saves.delete(boardId);
		const room = this.#rooms.get(boardId);
		if (room) await this.#store.save(boardId, room.objects);
	}

	async #locked<T>(boardId: string, work: () => Promise<T>): Promise<T> {
		this.#started ??= this.#processor.start();
		await this.#started;
		return this.#processor.withLock(resolveTreeAccess(boardPath(boardId), 'write'), work);
	}
}

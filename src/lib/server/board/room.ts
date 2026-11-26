import { LeaseRegistry } from '$stylist/object-registry/class/registry/lease';
import { MemoryLeaseStore } from '$stylist/object-registry/class/repository/memory-lease-store';
import type { ContractPermissionSet } from '$stylist/access-control/interface/contract/permission-set';
import { CanvasManager } from '$stylist/canvas/class/manager/canvas';
import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';
import type { CanvasChange } from '$stylist/canvas/type/struct/canvas-change';
import type {
	BoardClientMessage,
	BoardParticipant,
	BoardPresentation,
	BoardRights,
	BoardServerEvent
} from '../../board/protocol.ts';
import {
	boardRights,
	canChangeObject,
	grantPermissions,
	itemPath,
	type BoardGrant
} from './access.ts';

export class BoardError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

export type BoardMember = { id: string; name: string };
export type BoardSink = (event: BoardServerEvent) => void;

export type BoardRoomOptions = {
	/** How long an object stays reserved for the participant who changed it last. */
	leaseTtlMs?: number;
	now?: () => number;
	/** Called after the objects changed, so the owner can save them. */
	onChange?: () => void;
};

type Connection = BoardParticipant & {
	permissions: ContractPermissionSet;
	rights: BoardRights;
	send: BoardSink;
	end?: () => void;
};

const BOARD_ID = /^[A-Za-z0-9_-]{1,64}$/;
const COLORS = ['#e4572e', '#2e86ab', '#76b041', '#a23b72', '#f18f01', '#5f4bb6', '#1b998b'];
const MAX_OBJECTS = 3000;
const MAX_OBJECT_CHARS = 64 * 1024;

export function checkBoardId(boardId: string): string {
	if (!BOARD_ID.test(boardId)) throw new BoardError(404, 'Доска не найдена.');
	return boardId;
}

/**
 * One live lesson board: its objects, participants, cursors and the teacher's presentation.
 *
 * - Every change is checked against the sender's rights (`access-control`): pinned material,
 *   observers and foreign boards are refused here, not only hidden in the browser.
 * - Changing an object leases `board:<id>/item:<objectId>` for the sender (`object-registry`)
 *   for a short time, so when two people move the same card, the first one wins and the
 *   second one gets the card back where the first one put it.
 *
 * The room knows neither the network nor the disk: a participant is a `send` callback, saving
 * is the owner's job after `onChange`. It uses no Node API, so the same class can live in a
 * Durable Object on Cloudflare. Callers must not run two calls of one room at the same time
 * (the hub keeps a lock per board; a Durable Object runs one event at a time).
 */
export class BoardRoom {
	readonly id: string;
	objects: CanvasObject[];
	presentation: BoardPresentation = null;
	readonly #connections = new Map<string, Connection>();
	readonly #leases: LeaseRegistry;
	readonly #onChange: () => void;

	constructor(id: string, saved: readonly unknown[], options: BoardRoomOptions = {}) {
		this.id = checkBoardId(id);
		this.objects = saved.filter(CanvasManager.isCanvasObject);
		this.#onChange = options.onChange ?? (() => {});
		this.#leases = new LeaseRegistry(new MemoryLeaseStore(), {
			defaultTtlMs: options.leaseTtlMs ?? 3000,
			now: options.now
		});
	}

	get size(): number {
		return this.#connections.size;
	}

	/** Connects a participant; the first event it receives is the snapshot of the board. */
	join(member: BoardMember, grant: BoardGrant, send: BoardSink, end?: () => void): string {
		const permissions = grantPermissions(grant);
		const rights = boardRights(permissions, this.id);
		if (!rights || grant.userId !== member.id) throw new BoardError(404, 'Доска не найдена.');
		const connection = crypto.randomUUID();
		const used = new Set([...this.#connections.values()].map((item) => item.color));
		this.#connections.set(connection, {
			connection,
			userId: member.id,
			name: member.name,
			role: rights.role,
			color: COLORS.find((color) => !used.has(color)) ?? COLORS[this.#connections.size % 7],
			permissions,
			rights,
			send,
			end
		});
		send({
			type: 'snapshot',
			connection,
			objects: this.objects,
			participants: this.#participants(),
			presentation: this.presentation
		});
		this.#broadcast({ type: 'presence', participants: this.#participants() }, connection);
		return connection;
	}

	/**
	 * Handles a message of a connected participant; `userId` is the authenticated sender.
	 * A fresh `grant` (the HTTP transport has one on every request) updates the sender's
	 * rights first: a participant who lost the board is disconnected.
	 */
	async receive(userId: string, message: BoardClientMessage, grant?: BoardGrant): Promise<void> {
		const sender = this.#connections.get(String(message?.connection));
		if (!sender || sender.userId !== userId)
			throw new BoardError(409, 'Соединение с доской потеряно. Обновите страницу.');
		if (grant) await this.#refresh(sender, grant);
		if (message.type === 'cursor') {
			if (!isPoint(message.point)) throw new BoardError(400, 'Неверные координаты.');
			sender.cursor = { x: message.point.x, y: message.point.y };
			this.#broadcast(
				{ type: 'cursor', connection: sender.connection, point: sender.cursor },
				sender.connection
			);
		} else if (message.type === 'present') {
			if (!sender.rights.canPresent)
				throw new BoardError(403, 'Показывать доску может преподаватель.');
			const view = message.view;
			if (view !== null && !(isPoint(view?.center) && Number.isFinite(view?.zoom) && view.zoom > 0))
				throw new BoardError(400, 'Неверный вид доски.');
			this.presentation = view ? { view, by: sender.connection } : null;
			this.#broadcast({ type: 'present', presentation: this.presentation });
		} else if (message.type === 'change') {
			await this.#change(sender, message.change, message.live === true);
		} else throw new BoardError(400, 'Неизвестное сообщение.');
	}

	/** Disconnects a participant; `false` when it was not connected. */
	async leave(connection: string): Promise<boolean> {
		if (!this.#connections.delete(connection)) return false;
		await this.#leases.releaseHolder({ kind: 'session', id: connection });
		if (this.presentation?.by === connection) {
			this.presentation = null;
			this.#broadcast({ type: 'present', presentation: null });
		}
		this.#broadcast({ type: 'presence', participants: this.#participants() });
		return true;
	}

	/** Ends every stream, so browsers reconnect (for example to a restarted server). */
	endAll(): void {
		for (const connection of this.#connections.values()) connection.end?.();
		this.#connections.clear();
	}

	async #refresh(sender: Connection, grant: BoardGrant): Promise<void> {
		const permissions = grantPermissions(grant);
		const rights = boardRights(permissions, this.id);
		if (!rights) {
			await this.leave(sender.connection);
			sender.end?.();
			throw new BoardError(404, 'Доступ к доске закрыт.');
		}
		sender.permissions = permissions;
		if (sameRights(rights, sender.rights)) return;
		const roleChanged = rights.role !== sender.rights.role;
		sender.rights = rights;
		sender.role = rights.role;
		if (!rights.canPresent && this.presentation?.by === sender.connection) {
			this.presentation = null;
			this.#broadcast({ type: 'present', presentation: null });
		}
		sender.send({ type: 'rights', rights });
		if (roleChanged) this.#broadcast({ type: 'presence', participants: this.#participants() });
	}

	async #change(sender: Connection, change: CanvasChange, live: boolean): Promise<void> {
		const lists = [change?.added, change?.updated, change?.removed];
		if (!lists.every(Array.isArray)) throw new BoardError(400, 'Неверное изменение.');
		const current = new Map(this.objects.map((object) => [object.id, object]));
		const accepted: CanvasChange = { added: [], updated: [], removed: [] };
		const undo: CanvasChange = { added: [], updated: [], removed: [] };
		const reasons = new Set<string>();
		const refuse = (reason: string, before: CanvasObject | undefined, id: string) => {
			reasons.add(reason);
			if (before) undo.added.push(before);
			else undo.removed.push(id);
		};

		const upserts = [...change.added, ...change.updated] as unknown[];
		for (const object of upserts) {
			if (!CanvasManager.isCanvasObject(object) || JSON.stringify(object).length > MAX_OBJECT_CHARS) {
				const id = (object as { id?: unknown })?.id;
				if (typeof id === 'string') refuse('invalid', current.get(id), id);
				else reasons.add('invalid');
				continue;
			}
			const before = current.get(object.id);
			if (!before && current.size >= MAX_OBJECTS) {
				refuse('full', undefined, object.id);
				continue;
			}
			const action = before ? 'edit' : 'create';
			if (!canChangeObject(sender.permissions, this.id, action, before, object)) {
				refuse('forbidden', before, object.id);
			} else if (!(await this.#lease(sender, object.id))) {
				refuse('busy', before, object.id);
			} else {
				current.set(object.id, object);
				(before ? accepted.updated : accepted.added).push(object);
			}
		}
		for (const id of change.removed as unknown[]) {
			const before = typeof id === 'string' ? current.get(id) : undefined;
			if (!before) continue;
			if (!canChangeObject(sender.permissions, this.id, 'delete', before, undefined)) {
				refuse('forbidden', before, before.id);
			} else if (!(await this.#lease(sender, before.id))) {
				refuse('busy', before, before.id);
			} else {
				current.delete(before.id);
				accepted.removed.push(before.id);
			}
		}

		if (accepted.added.length || accepted.updated.length || accepted.removed.length) {
			this.objects = CanvasManager.applyCanvasChange(this.objects, accepted);
			this.#broadcast({ type: 'change', by: sender.connection, change: accepted }, sender.connection);
			this.#onChange();
		}
		if (reasons.size && !live) {
			sender.send({
				type: 'reject',
				change: undo,
				reason: reasons.has('forbidden')
					? 'Это действие недоступно.'
					: reasons.has('busy')
						? 'Этот объект сейчас меняет другой участник.'
						: reasons.has('full')
							? 'На доске слишком много объектов.'
							: 'Объект не сохранён: неверные данные.'
			});
		}
	}

	async #lease(sender: Connection, objectId: string): Promise<boolean> {
		const result = await this.#leases.acquire(itemPath(this.id, objectId), 'write', {
			kind: 'session',
			id: sender.connection
		});
		return result.ok;
	}

	#participants(): BoardParticipant[] {
		return [...this.#connections.values()].map(
			({ connection, userId, name, role, color, cursor }) => ({
				connection,
				userId,
				name,
				role,
				color,
				...(cursor ? { cursor } : {})
			})
		);
	}

	#broadcast(event: BoardServerEvent, except?: string): void {
		for (const connection of this.#connections.values()) {
			if (connection.connection === except) continue;
			try {
				connection.send(event);
			} catch {
				// A closed stream is removed by its own `leave`.
			}
		}
	}
}

function isPoint(value: unknown): value is { x: number; y: number } {
	const point = value as { x?: unknown; y?: unknown } | null;
	return Number.isFinite(point?.x) && Number.isFinite(point?.y);
}

function sameRights(a: BoardRights, b: BoardRights): boolean {
	return (
		a.role === b.role && a.canEdit === b.canEdit && a.canPin === b.canPin && a.canPresent === b.canPresent
	);
}

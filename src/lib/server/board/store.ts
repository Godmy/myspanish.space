import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';

/**
 * Where boards and their pictures are kept. The hub does not know the medium:
 *
 * - `FileBoardStore` — JSON files and pictures next to the school database (local Node server);
 * - `MemoryBoardStore` — nothing survives the process (tests, previews);
 * - on Cloudflare — the Durable Object storage of the board for objects and R2 for pictures
 *   (`docs/BOARD.md`).
 *
 * Ids and names are checked by the hub before they get here.
 */
export interface BoardStore {
	/** Saved objects of a board, unchecked: the hub drops anything that is not a canvas object. */
	load(boardId: string): Promise<unknown[]>;
	save(boardId: string, objects: readonly CanvasObject[]): Promise<void>;
	putImage(boardId: string, name: string, bytes: Uint8Array): Promise<void>;
	/** Bytes of a stored picture, or `null` when there is none. */
	getImage(boardId: string, name: string): Promise<Uint8Array | null>;
}

export class MemoryBoardStore implements BoardStore {
	readonly #boards = new Map<string, string>();
	readonly #images = new Map<string, Uint8Array>();

	async load(boardId: string): Promise<unknown[]> {
		const saved = this.#boards.get(boardId);
		return saved ? (JSON.parse(saved) as unknown[]) : [];
	}

	async save(boardId: string, objects: readonly CanvasObject[]): Promise<void> {
		this.#boards.set(boardId, JSON.stringify(objects));
	}

	async putImage(boardId: string, name: string, bytes: Uint8Array): Promise<void> {
		this.#images.set(`${boardId}/${name}`, bytes.slice());
	}

	async getImage(boardId: string, name: string): Promise<Uint8Array | null> {
		return this.#images.get(`${boardId}/${name}`) ?? null;
	}
}

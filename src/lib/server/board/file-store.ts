import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';
import type { BoardStore } from './store.ts';
import { checkBoardId } from './room.ts';
import { imageType } from './images.ts';

/**
 * Boards of the local school server: `<directory>/boards/<id>.json` and the pictures in
 * `<directory>/boards/<id>/images/`. A board is written to a temporary file first and then
 * renamed, so a crash in the middle never leaves half a board.
 */
export class FileBoardStore implements BoardStore {
	readonly #root: string;

	constructor(directory: string) {
		this.#root = join(directory, 'boards');
	}

	async load(boardId: string): Promise<unknown[]> {
		let text: string;
		try {
			text = await readFile(this.#board(boardId), 'utf8');
		} catch (cause) {
			if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return [];
			throw cause;
		}
		try {
			const objects = (JSON.parse(text) as { objects?: unknown }).objects;
			return Array.isArray(objects) ? objects : [];
		} catch (cause) {
			console.error(`board ${boardId}: saved file is unreadable`, cause);
			return [];
		}
	}

	async save(boardId: string, objects: readonly CanvasObject[]): Promise<void> {
		const file = this.#board(boardId);
		await mkdir(this.#root, { recursive: true });
		await writeFile(`${file}.tmp`, JSON.stringify({ objects }));
		await rename(`${file}.tmp`, file);
	}

	async putImage(boardId: string, name: string, bytes: Uint8Array): Promise<void> {
		const directory = this.#images(boardId);
		await mkdir(directory, { recursive: true });
		await writeFile(join(directory, this.#name(name)), bytes);
	}

	async getImage(boardId: string, name: string): Promise<Uint8Array | null> {
		try {
			return new Uint8Array(await readFile(join(this.#images(boardId), this.#name(name))));
		} catch (cause) {
			if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return null;
			throw cause;
		}
	}

	// The hub checks ids and names already; the files are checked again so that no other
	// caller can step out of the directory.
	#board(boardId: string): string {
		return join(this.#root, `${checkBoardId(boardId)}.json`);
	}

	#images(boardId: string): string {
		return join(this.#root, checkBoardId(boardId), 'images');
	}

	#name(name: string): string {
		if (!imageType(name)) throw new Error(`not a board picture: ${name}`);
		return name;
	}
}

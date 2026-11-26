import { error, type RequestHandler } from '@sveltejs/kit';
import { boardRights } from '$lib/server/board/access';
import { boardHttpError, boardSession } from '$lib/server/board/runtime';

/** A picture of the board, only for those who may see the board. */
export const GET: RequestHandler = async (event) => {
	const { permissions, hub } = await boardSession(event).catch(boardHttpError);
	const board = event.params.board ?? '';
	if (!boardRights(permissions, board)) error(404, 'Картинка не найдена.');
	try {
		const { type, bytes } = await hub.readImage(board, event.params.name ?? '');
		return new Response(new Uint8Array(bytes), {
			headers: {
				'Content-Type': type,
				'Cache-Control': 'private, max-age=31536000, immutable',
				'X-Content-Type-Options': 'nosniff'
			}
		});
	} catch (cause) {
		boardHttpError(cause);
	}
};

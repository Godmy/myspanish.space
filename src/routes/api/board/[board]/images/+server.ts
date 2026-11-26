import { error, json, type RequestHandler } from '@sveltejs/kit';
import { boardRights } from '$lib/server/board/access';
import { MAX_IMAGE_BYTES } from '$lib/server/board/hub';
import { boardHttpError, boardSession } from '$lib/server/board/runtime';

/** Stores a picture for the board and returns its address. */
export const POST: RequestHandler = async (event) => {
	const { permissions, hub } = await boardSession(event).catch(boardHttpError);
	const board = event.params.board ?? '';
	if (!boardRights(permissions, board)?.canEdit) error(403, 'Добавлять картинки на эту доску нельзя.');
	if (Number(event.request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES + 64 * 1024)
		error(413, 'Картинка больше 8 МБ.');
	const file = (await event.request.formData()).get('file');
	if (!(file instanceof File)) error(400, 'Выберите картинку.');
	try {
		const name = await hub.saveImage(board, file.type, new Uint8Array(await file.arrayBuffer()));
		return json({ url: `/api/board/${encodeURIComponent(board)}/images/${name}` });
	} catch (cause) {
		boardHttpError(cause);
	}
};

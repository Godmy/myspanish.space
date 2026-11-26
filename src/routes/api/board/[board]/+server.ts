import { error, json, type RequestHandler } from '@sveltejs/kit';
import type { BoardClientMessage, BoardServerEvent } from '$lib/board/protocol';
import { boardHttpError, boardSession } from '$lib/server/board/runtime';

const MAX_MESSAGE_BYTES = 512 * 1024;
const HEADERS = {
	'Content-Type': 'text/event-stream; charset=utf-8',
	'Cache-Control': 'no-store',
	'X-Accel-Buffering': 'no'
};

/** Live events of a board as server-sent events; the first one is the snapshot. */
export const GET: RequestHandler = async (event) => {
	const { user, grant, hub } = await boardSession(event).catch(boardHttpError);
	const encoder = new TextEncoder();
	let controller!: ReadableStreamDefaultController<Uint8Array>;
	let closed = false;
	let leave = async () => {};
	let ping: ReturnType<typeof setInterval> | undefined;
	const close = () => {
		if (closed) return;
		closed = true;
		clearInterval(ping);
		void leave();
	};
	const write = (text: string) => {
		if (closed) return;
		try {
			controller.enqueue(encoder.encode(text));
		} catch {
			close();
		}
	};
	const stream = new ReadableStream<Uint8Array>({
		start: (value) => {
			controller = value;
		},
		cancel: close
	});
	const send = (message: BoardServerEvent) => write(`data: ${JSON.stringify(message)}\n\n`);
	const joined = await hub
		.join(event.params.board ?? '', { id: user.id, name: user.name }, grant, send, () => {
			close();
			try {
				controller.close();
			} catch {
				// Already closed by the browser.
			}
		})
		.catch(boardHttpError);
	leave = joined.leave;
	ping = setInterval(() => write(': ping\n\n'), 10000);
	event.request.signal.addEventListener('abort', close);
	return new Response(stream, { headers: HEADERS });
};

/**
 * A change, cursor or presentation of a connected participant. Rights are read again on every
 * message, so a teacher unlinked during the lesson loses the board at once.
 */
export const POST: RequestHandler = async (event) => {
	const { user, grant, hub } = await boardSession(event).catch(boardHttpError);
	const text = await event.request.text();
	if (text.length > MAX_MESSAGE_BYTES) error(413, 'Слишком большое изменение.');
	let message: BoardClientMessage;
	try {
		message = JSON.parse(text);
	} catch {
		error(400, 'Неверное сообщение.');
	}
	await hub.receive(event.params.board ?? '', user.id, message, grant).catch(boardHttpError);
	return json({ ok: true });
};

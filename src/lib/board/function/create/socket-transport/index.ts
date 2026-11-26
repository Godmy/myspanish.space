import type { ContractBoardTransport } from '$lib/board/interface/contract/board-transport/index';
import type { BoardServerEvent } from '$lib/board/protocol';

/**
 * Transport for a board in a Cloudflare Durable Object: one WebSocket carries the same
 * messages as SSE + POST. A dropped socket is reopened with a growing pause (up to 10 s); the
 * server starts every socket with a fresh snapshot, so nothing has to be replayed.
 *
 * `url` defaults to `/api/board/<id>/socket` of the current host; `Socket` is replaceable
 * for tests.
 */
export function createSocketTransport(
	boardId: string,
	{
		url,
		Socket = globalThis.WebSocket,
		retryMs = 1000
	}: { url?: string; Socket?: typeof WebSocket; retryMs?: number } = {}
): ContractBoardTransport {
	const address =
		url ??
		`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/board/${encodeURIComponent(boardId)}/socket`;
	let socket: WebSocket | undefined;
	let report: (event: BoardServerEvent) => void = () => {};
	return {
		open(listener) {
			report = listener.event;
			let stopped = false;
			let pause = retryMs;
			let timer: ReturnType<typeof setTimeout> | undefined;
			const connect = () => {
				const current = new Socket(address);
				socket = current;
				listener.status('connecting');
				current.onopen = () => (pause = retryMs);
				current.onmessage = (message) =>
					listener.event(JSON.parse(String(message.data)) as BoardServerEvent);
				current.onclose = (closed) => {
					if (stopped || socket !== current) return;
					// 4401/4403/4404: the server refused this user; retrying will not help.
					if (closed.code >= 4400 && closed.code < 4500) {
						listener.status('offline');
						listener.event({ type: 'error', status: closed.code - 4000, message: closed.reason || 'Доска недоступна.' });
						return;
					}
					listener.status('connecting');
					timer = setTimeout(connect, pause);
					pause = Math.min(pause * 2, 10_000);
				};
			};
			connect();
			return () => {
				stopped = true;
				clearTimeout(timer);
				socket?.close(1000);
				socket = undefined;
			};
		},
		send(message) {
			if (socket?.readyState === 1) socket.send(JSON.stringify(message));
			else report({ type: 'error', status: 0, message: 'Нет связи с сервером.' });
		}
	};
}

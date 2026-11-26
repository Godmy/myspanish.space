import type { ContractBoardTransport } from '$lib/board/interface/contract/board-transport/index';
import type { BoardServerEvent } from '$lib/board/protocol';

/**
 * Transport of the Node school server: server-sent events from `GET /api/board/<id>` and a
 * `POST` per message. The browser reconnects the stream by itself; every new stream starts
 * with a fresh snapshot.
 */
export function createSseTransport(boardId: string, base = '/api/board'): ContractBoardTransport {
	const url = `${base}/${encodeURIComponent(boardId)}`;
	let report: (event: BoardServerEvent) => void = () => {};
	return {
		open(listener) {
			report = listener.event;
			const source = new EventSource(url);
			source.onmessage = (message) => listener.event(JSON.parse(message.data) as BoardServerEvent);
			source.onerror = () =>
				listener.status(source.readyState === EventSource.CLOSED ? 'offline' : 'connecting');
			return () => source.close();
		},
		send(message) {
			fetch(url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(message)
			}).then(
				async (response) => {
					if (response.ok) return;
					const data = (await response.json().catch(() => ({}))) as { message?: string };
					report({
						type: 'error',
						status: response.status,
						message: data.message ?? 'Изменение не сохранилось.'
					});
				},
				() => report({ type: 'error', status: 0, message: 'Нет связи с сервером.' })
			);
		}
	};
}

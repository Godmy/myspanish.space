import type { BoardClientMessage, BoardServerEvent, BoardStatus } from '$lib/board/protocol';

/**
 * How a board reaches its server. `BoardClient` speaks only through this contract, so moving
 * the board from the Node server (SSE + POST) to a Durable Object (WebSocket) swaps the
 * transport and nothing else. Failures of a sent message come back as an `error` event.
 */
export interface ContractBoardTransport {
	/** Starts listening; returns the function that stops. A transport may reconnect by itself. */
	open(listener: {
		event: (event: BoardServerEvent) => void;
		status: (status: BoardStatus) => void;
	}): () => void;
	send(message: BoardClientMessage): void;
}

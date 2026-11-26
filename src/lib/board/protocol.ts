import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';
import type { CanvasChange } from '$stylist/canvas/type/struct/canvas-change';
import type { CanvasView } from '$stylist/canvas/type/object/canvas-view';
import type { Point2D } from '$stylist/canvas/interface/slot/point-2d';

/**
 * Wire format of a lesson board, the same for every transport:
 *
 * - now: the browser listens to `GET /api/board/<id>` (server-sent events) and sends
 *   `POST /api/board/<id>` (see `createSseTransport`);
 * - on Cloudflare: one WebSocket to the Durable Object of the board carries both directions
 *   (see `createSocketTransport` and `docs/BOARD.md`).
 */
export type BoardRole = 'teacher' | 'student' | 'observer';

/** What the interface of one participant offers; the server re-checks every change anyway. */
export type BoardRights = {
	role: BoardRole;
	canEdit: boolean;
	canPin: boolean;
	canPresent: boolean;
};

export type BoardParticipant = {
	connection: string;
	userId: string;
	name: string;
	role: BoardRole;
	color: string;
	cursor?: Point2D;
};

/** Teacher's view everybody follows while `presenting` is on. */
export type BoardPresentation = { view: CanvasView; by: string } | null;

/** State of the live connection shown to the user. */
export type BoardStatus = 'connecting' | 'online' | 'offline';

export type BoardServerEvent =
	| {
			type: 'snapshot';
			connection: string;
			objects: CanvasObject[];
			participants: BoardParticipant[];
			presentation: BoardPresentation;
	  }
	| { type: 'change'; by: string; change: CanvasChange }
	/** Parts of the sender's own change the server refused, as the change that undoes them. */
	| { type: 'reject'; change: CanvasChange; reason: string }
	| { type: 'presence'; participants: BoardParticipant[] }
	| { type: 'cursor'; connection: string; point: Point2D }
	| { type: 'present'; presentation: BoardPresentation }
	/** The school links of this participant changed during the lesson. */
	| { type: 'rights'; rights: BoardRights }
	/**
	 * A message of this participant failed as a whole. Over SSE the transport turns a failed
	 * `POST` into this event; a WebSocket server sends it itself. `status` follows HTTP:
	 * 409 means the server forgot the connection (reconnect), 0 means no network.
	 */
	| { type: 'error'; status: number; message: string };

export type BoardClientMessage =
	/**
	 * `live`: an intermediate position while an object is being dragged or resized. The server
	 * applies and forwards it like any change but answers a refusal silently: the final change
	 * at the end of the gesture gets the `reject`.
	 */
	| { type: 'change'; connection: string; change: CanvasChange; live?: boolean }
	| { type: 'cursor'; connection: string; point: Point2D }
	/** `view: null` stops presenting. */
	| { type: 'present'; connection: string; view: CanvasView | null };

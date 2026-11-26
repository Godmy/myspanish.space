import { CanvasManager } from '$stylist/canvas/class/manager/canvas';
import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';
import type { CanvasChange } from '$stylist/canvas/type/struct/canvas-change';
import type { CanvasUser } from '$stylist/canvas/type/object/canvas-user';
import type { CanvasView } from '$stylist/canvas/type/object/canvas-view';
import type { Point2D } from '$stylist/canvas/interface/slot/point-2d';
import type { ContractBoardTransport } from '$lib/board/interface/contract/board-transport/index';
import { createSseTransport } from '$lib/board/function/create/sse-transport/index';
import type {
	BoardClientMessage,
	BoardParticipant,
	BoardPresentation,
	BoardRights,
	BoardServerEvent,
	BoardStatus
} from './protocol.ts';

const CURSOR_INTERVAL = 60;
const VIEW_INTERVAL = 120;
const LIVE_INTERVAL = 80;

/**
 * Browser side of a lesson board: keeps the objects, the participants and the teacher's
 * presentation in sync with the server and sends own changes, cursor and view. The network
 * is behind `ContractBoardTransport` (SSE + POST now, a WebSocket on Cloudflare).
 */
export class BoardClient {
	objects = $state<CanvasObject[]>([]);
	participants = $state<BoardParticipant[]>([]);
	presentation = $state<BoardPresentation>(null);
	connection = $state('');
	status = $state<BoardStatus>('connecting');
	notice = $state('');
	/** Rights changed by the server during the session; `null` while the page ones hold. */
	rights = $state<BoardRights | null>(null);

	readonly #boardId: string;
	readonly #transport: ContractBoardTransport;
	#close: (() => void) | undefined;
	#cursor: Point2D | undefined;
	#cursorTimer: ReturnType<typeof setTimeout> | undefined;
	#view: CanvasView | null | undefined;
	#viewTimer: ReturnType<typeof setTimeout> | undefined;
	#noticeTimer: ReturnType<typeof setTimeout> | undefined;
	readonly #live = new Map<string, CanvasObject>();
	#liveTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(boardId: string, transport: ContractBoardTransport = createSseTransport(boardId)) {
		this.#boardId = boardId;
		this.#transport = transport;
	}

	/** Participants for the canvas, with cursors of everyone except this tab. */
	get users(): CanvasUser[] {
		return this.participants
			.filter((item) => item.connection !== this.connection)
			.map((item) => ({
				id: item.connection,
				name: item.name,
				color: item.color,
				cursorPosition: item.cursor
			}));
	}

	get presenter(): BoardParticipant | undefined {
		return this.participants.find((item) => item.connection === this.presentation?.by);
	}

	connect(): () => void {
		this.#open();
		return () => {
			this.#close?.();
			this.#close = undefined;
			clearTimeout(this.#cursorTimer);
			clearTimeout(this.#viewTimer);
			clearTimeout(this.#noticeTimer);
			this.#dropLive();
		};
	}

	/** Called with the whole board after each local step; sends only the difference. */
	change(next: CanvasObject[]): void {
		// The step ends the gesture: its final state replaces any position still waiting.
		this.#dropLive();
		const change = CanvasManager.diffCanvasObjects(this.objects, next);
		this.objects = next;
		if (change.added.length || change.updated.length || change.removed.length)
			this.#send({ type: 'change', connection: this.connection, change });
	}

	/**
	 * Objects moving in a gesture of this user, shown to the others at most every 80 ms. They
	 * do not touch `objects`: the canvas keeps its own gesture, and `change` follows at the end.
	 */
	liveUpdate(moving: CanvasObject[]): void {
		const known = new Set(this.objects.map((object) => object.id));
		for (const object of moving) if (known.has(object.id)) this.#live.set(object.id, object);
		if (!this.#live.size) return;
		this.#liveTimer ??= setTimeout(() => {
			this.#liveTimer = undefined;
			const updated = [...this.#live.values()];
			this.#live.clear();
			if (updated.length)
				this.#send({
					type: 'change',
					connection: this.connection,
					change: { added: [], updated, removed: [] },
					live: true
				});
		}, LIVE_INTERVAL);
	}

	moveCursor(point: Point2D): void {
		this.#cursor = point;
		this.#cursorTimer ??= setTimeout(() => {
			this.#cursorTimer = undefined;
			if (this.#cursor) this.#send({ type: 'cursor', connection: this.connection, point: this.#cursor });
		}, CURSOR_INTERVAL);
	}

	/** Shows this view to everybody; `null` stops. Frequent calls are merged. */
	present(view: CanvasView | null): void {
		this.#view = view;
		if (view === null) {
			clearTimeout(this.#viewTimer);
			this.#viewTimer = undefined;
			this.#send({ type: 'present', connection: this.connection, view: null });
			return;
		}
		this.#viewTimer ??= setTimeout(() => {
			this.#viewTimer = undefined;
			if (this.#view) this.#send({ type: 'present', connection: this.connection, view: this.#view });
		}, VIEW_INTERVAL);
	}

	/** Pictures go over plain HTTP with every transport. */
	async uploadImage(file: File): Promise<string> {
		const body = new FormData();
		body.set('file', file);
		const response = await fetch(`/api/board/${encodeURIComponent(this.#boardId)}/images`, {
			method: 'POST',
			body
		});
		const data = (await response.json().catch(() => ({}))) as { url?: string; message?: string };
		if (!response.ok || !data.url) {
			this.#notify(data.message ?? 'Картинка не загрузилась.');
			throw new Error(data.message ?? 'upload failed');
		}
		return data.url;
	}

	#open(): void {
		this.#close = this.#transport.open({
			event: (event) => this.#receive(event),
			status: (status) => {
				this.status = status;
				if (status !== 'online') this.connection = '';
			}
		});
	}

	#receive(event: BoardServerEvent): void {
		if (event.type === 'snapshot') {
			this.connection = event.connection;
			this.objects = event.objects;
			this.participants = event.participants;
			this.presentation = event.presentation;
			this.status = 'online';
		} else if (event.type === 'change') {
			this.#apply(event.change);
		} else if (event.type === 'reject') {
			this.#apply(event.change);
			this.#notify(event.reason);
		} else if (event.type === 'presence') {
			this.participants = event.participants;
		} else if (event.type === 'cursor') {
			this.participants = this.participants.map((item) =>
				item.connection === event.connection ? { ...item, cursor: event.point } : item
			);
		} else if (event.type === 'present') {
			this.presentation = event.presentation;
		} else if (event.type === 'rights') {
			this.rights = event.rights;
		} else if (event.type === 'error') {
			if (event.status === 409) this.#reconnect();
			else {
				if (event.status === 0) this.status = 'offline';
				this.#notify(event.message);
			}
		}
	}

	#dropLive(): void {
		clearTimeout(this.#liveTimer);
		this.#liveTimer = undefined;
		this.#live.clear();
	}

	#apply(change: CanvasChange): void {
		this.objects = CanvasManager.applyCanvasChange(this.objects, change);
	}

	#send(message: BoardClientMessage): void {
		if (this.connection) this.#transport.send(message);
	}

	/** The server forgot this tab (restart): reopen, which brings a fresh snapshot. */
	#reconnect(): void {
		this.#close?.();
		this.connection = '';
		this.status = 'connecting';
		this.#open();
	}

	#notify(text: string): void {
		this.notice = text;
		clearTimeout(this.#noticeTimer);
		this.#noticeTimer = setTimeout(() => (this.notice = ''), 4000);
	}
}

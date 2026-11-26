import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// The board code imports library sources through `$stylist/<domain>/…` like the site does in Vite.
const stylistRoot = resolve(import.meta.dirname, '../../../stylist-svelte');
const { moduleAliases } = await import(
	pathToFileURL(join(stylistRoot, 'scripts/prepare-module-sources.mjs')).href
);
const aliases = Object.entries(moduleAliases(stylistRoot) as Record<string, string>)
	.filter(([key]) => key.startsWith('$stylist/'))
	.sort(([a], [b]) => b.length - a.length);
registerHooks({
	resolve(specifier, context, next) {
		const alias = aliases.find(([key]) => specifier === key || specifier.startsWith(`${key}/`));
		if (!alias) return next(specifier, context);
		let path = alias[1] + specifier.slice(alias[0].length);
		if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.ts');
		else if (!/\.[cm]?[jt]s$/.test(path)) path += '.ts';
		return next(pathToFileURL(path).href, context);
	}
});

const { openSchoolDatabase } = await import('../src/lib/server/school/database.ts');
const { seedSchool } = await import('../src/lib/server/school/seed.ts');
const { boardGrant, boardPermissions, boardRights } = await import('../src/lib/server/board/access.ts');
const { BoardHub, BoardError } = await import('../src/lib/server/board/hub.ts');
const { FileBoardStore } = await import('../src/lib/server/board/file-store.ts');
const { MemoryBoardStore } = await import('../src/lib/server/board/store.ts');
const { createSocketTransport } = await import(
	'../src/lib/board/function/create/socket-transport/index.ts'
);
const { createSseTransport } = await import('../src/lib/board/function/create/sse-transport/index.ts');
type Event = import('../src/lib/board/protocol.ts').BoardServerEvent;
type Store = import('../src/lib/server/school/store.ts').SchoolStore;
type User = import('../src/lib/server/school/types.ts').User;
type Refusal = InstanceType<typeof BoardError>;

async function setup(t: { after: (fn: () => Promise<void>) => void }) {
	const dir = mkdtempSync(join(tmpdir(), 'board-test-'));
	const db = await openSchoolDatabase(dir);
	seedSchool(db);
	let clock = Date.parse('2026-11-24T10:00:00Z');
	const hub = new BoardHub({ store: new FileBoardStore(dir), now: () => clock, saveDelayMs: 60_000 });
	t.after(async () => {
		await hub.flush();
		db.close();
		rmSync(dir, { recursive: true, force: true });
	});
	const user = (id: string) => db.one('SELECT * FROM pd.users WHERE id=?', id) as User;
	const enter = async (id: string, board = 'student') => {
		const events: Event[] = [];
		const ended = { value: false };
		const member = user(id);
		const session = await hub.join(
			board,
			member,
			boardGrant(db as Store, member),
			(event) => events.push(event),
			() => (ended.value = true)
		);
		const send = (change: Partial<Record<'added' | 'updated' | 'removed', unknown[]>>) =>
			hub.receive(board, id, {
				type: 'change',
				connection: session.connection,
				change: { added: [], updated: [], removed: [], ...change } as never
			});
		return { ...session, events, ended, send, last: () => events.at(-1) };
	};
	return { dir, db, hub, user, enter, tick: (ms: number) => (clock += ms) };
}

const card = (id: string, x = 0, locked?: boolean) => ({
	id,
	type: 'sticky' as const,
	text: 'el gato',
	x,
	y: 0,
	width: 100,
	height: 100,
	...(locked ? { locked } : {})
});

test('board rights follow the school links', async (t) => {
	const { db, user } = await setup(t);
	const rights = (id: string, board: string) => boardRights(boardPermissions(db, user(id)), board);
	assert.deepEqual(rights('teacher', 'student'), {
		role: 'teacher',
		canEdit: true,
		canPin: true,
		canPresent: true
	});
	assert.equal(rights('teacher', 'student-b'), null);
	assert.equal(rights('student', 'student')?.role, 'student');
	assert.equal(rights('student', 'student')?.canPin, false);
	assert.equal(rights('student', 'student-b'), null);
	assert.deepEqual(rights('parent', 'student'), {
		role: 'observer',
		canEdit: false,
		canPin: false,
		canPresent: false
	});
	assert.equal(rights('parent', 'student-b'), null);
	assert.equal(rights('admin', 'student-b')?.canPin, true);
});

test('changes reach the others; pinned material and observers are refused', async (t) => {
	const { hub, enter, tick } = await setup(t);
	const teacher = await enter('teacher');
	const student = await enter('student');
	const parent = await enter('parent');
	assert.equal(student.events[0].type, 'snapshot');
	assert.equal(teacher.last()?.type, 'presence');

	await teacher.send({ added: [card('task', 0, true)] });
	assert.deepEqual(student.last(), {
		type: 'change',
		by: teacher.connection,
		change: { added: [card('task', 0, true)], updated: [], removed: [] }
	});

	tick(5000);
	await student.send({ added: [card('answer', 200)], updated: [card('task', 50, true)] });
	const reject = student.last();
	assert.equal(reject?.type, 'reject');
	assert.deepEqual(reject?.type === 'reject' && reject.change.added, [card('task', 0, true)]);
	assert.deepEqual(teacher.last(), {
		type: 'change',
		by: student.connection,
		change: { added: [card('answer', 200)], updated: [], removed: [] }
	});

	await student.send({ updated: [card('task', 0)] });
	assert.equal(student.last()?.type, 'reject', 'a student cannot unpin');
	await parent.send({ added: [card('note')] });
	const refused = parent.last();
	assert.ok(refused?.type === 'reject' && refused.change.removed.includes('note'));

	await assert.rejects(
		hub.receive('student', 'student', { type: 'present', connection: student.connection, view: null }),
		BoardError
	);
	await assert.rejects(
		hub.receive('student', 'teacher', { type: 'cursor', connection: student.connection, point: { x: 1, y: 1 } }),
		(cause: InstanceType<typeof BoardError>) => cause.status === 409
	);
	await assert.rejects(
		enter('student', 'student-b'),
		(cause: InstanceType<typeof BoardError>) => cause.status === 404
	);
});

test('the first one to change an object keeps it for a moment', async (t) => {
	const { enter, tick } = await setup(t);
	const teacher = await enter('teacher');
	const student = await enter('student');
	await student.send({ added: [card('word')] });
	tick(5000);

	await teacher.send({ updated: [card('word', 300)] });
	await student.send({ updated: [card('word', -300)] });
	const busy = student.last();
	assert.equal(busy?.type, 'reject');
	assert.deepEqual(busy?.type === 'reject' && busy.change.added, [card('word', 300)]);

	tick(5000);
	await student.send({ updated: [card('word', -300)] });
	assert.deepEqual(teacher.last(), {
		type: 'change',
		by: student.connection,
		change: { added: [], updated: [card('word', -300)], removed: [] }
	});
});

test('presentation, cursors, leaving and saving', async (t) => {
	const { dir, db, hub, user, enter } = await setup(t);
	const teacher = await enter('teacher');
	const student = await enter('student');
	const view = { center: { x: 10, y: 20 }, zoom: 2 };

	await hub.receive('student', 'teacher', { type: 'present', connection: teacher.connection, view });
	assert.deepEqual(student.last(), {
		type: 'present',
		presentation: { view, by: teacher.connection }
	});
	await hub.receive('student', 'student', {
		type: 'cursor',
		connection: student.connection,
		point: { x: 5, y: 6 }
	});
	assert.deepEqual(teacher.last(), {
		type: 'cursor',
		connection: student.connection,
		point: { x: 5, y: 6 }
	});

	await teacher.send({ added: [card('saved')] });
	await teacher.leave();
	assert.deepEqual(student.events.slice(-2).map((event) => event.type), ['present', 'presence']);
	assert.deepEqual(student.last()?.type === 'presence' && student.last(), {
		type: 'presence',
		participants: [
			{ connection: student.connection, userId: 'student', name: user('student').name, role: 'student', color: '#2e86ab', cursor: { x: 5, y: 6 } }
		]
	});
	await student.leave();

	// The last one leaving saves the board; a new process reads it back.
	const again = new BoardHub({ store: new FileBoardStore(dir) });
	const events: Event[] = [];
	await again.join('student', user('student'), boardGrant(db, user('student')), (event) =>
		events.push(event)
	);
	assert.deepEqual(events[0].type === 'snapshot' && events[0].objects, [card('saved')]);
	assert.deepEqual(events[0].type === 'snapshot' && events[0].presentation, null);
});

test('live positions reach the others; their refusals stay silent', async (t) => {
	const { hub, enter, tick } = await setup(t);
	const teacher = await enter('teacher');
	const student = await enter('student');
	await student.send({ added: [card('word')] });
	tick(5000);
	const live = (who: typeof teacher, userId: string, x: number) =>
		hub.receive('student', userId, {
			type: 'change',
			connection: who.connection,
			change: { added: [], updated: [card('word', x)], removed: [] },
			live: true
		});

	await live(teacher, 'teacher', 40);
	assert.deepEqual(student.last(), {
		type: 'change',
		by: teacher.connection,
		change: { added: [], updated: [card('word', 40)], removed: [] }
	});
	const before = student.events.length;
	await live(student, 'student', -40);
	assert.equal(student.events.length, before, 'no reject while the teacher drags');
	await student.send({ updated: [card('word', -40)] });
	assert.equal(student.last()?.type, 'reject', 'the final change is refused aloud');
});

test('rights are read again on every message', async (t) => {
	const { db, hub, user, enter } = await setup(t);
	const teacher = await enter('teacher');
	const student = await enter('student');
	const parent = await enter('parent');

	// The parent becomes a student of the board for a while: the new rights reach the parent
	// and the others see the new role.
	const promoted = {
		userId: 'parent',
		assignments: [{ userId: 'parent', roleId: 'board-student', scope: 'board:student' }]
	};
	await hub.receive(
		'student',
		'parent',
		{ type: 'cursor', connection: parent.connection, point: { x: 1, y: 1 } },
		promoted
	);
	assert.deepEqual(
		parent.events.find((event) => event.type === 'rights'),
		{ type: 'rights', rights: { role: 'student', canEdit: true, canPin: false, canPresent: false } }
	);
	const presence = student.events.findLast((event) => event.type === 'presence');
	assert.equal(
		presence?.type === 'presence' &&
			presence.participants.find((item) => item.userId === 'parent')?.role,
		'student'
	);
	await parent.send({ added: [card('note')] });
	assert.equal(student.last()?.type, 'change');

	// The teacher is unlinked from the student during the lesson.
	await hub.receive('student', 'teacher', {
		type: 'present',
		connection: teacher.connection,
		view: { center: { x: 0, y: 0 }, zoom: 1 }
	});
	db.run('DELETE FROM school.teacher_students WHERE teacher_id=? AND student_id=?', 'teacher', 'student');
	await assert.rejects(
		hub.receive(
			'student',
			'teacher',
			{ type: 'cursor', connection: teacher.connection, point: { x: 2, y: 2 } },
			boardGrant(db, user('teacher'))
		),
		(cause: Refusal) => cause.status === 404
	);
	assert.equal(teacher.ended.value, true, 'the stream of the teacher is closed');
	assert.deepEqual(
		student.events.slice(-2).map((event) => event.type),
		['present', 'presence']
	);
	await assert.rejects(teacher.send({ added: [card('late')] }), (cause: Refusal) => cause.status === 409);
});

test('pictures go through the store and only known names come back', async () => {
	const hub = new BoardHub({ store: new MemoryBoardStore() });
	const png = new Uint8Array([137, 80, 78, 71]);
	const name = await hub.saveImage('student', 'image/png', png);
	assert.match(name, /^[0-9a-f-]{36}\.png$/);
	assert.deepEqual(await hub.readImage('student', name), { type: 'image/png', bytes: png });
	const refused = (status: number) => (cause: Refusal) => cause.status === status;
	await assert.rejects(hub.readImage('student-b', name), refused(404));
	await assert.rejects(hub.readImage('student', '../student.json'), refused(404));
	await assert.rejects(hub.saveImage('student', 'image/svg+xml', png), refused(415));
	await assert.rejects(hub.saveImage('../x', 'image/png', png), refused(404));
	await assert.rejects(
		hub.saveImage('student', 'image/png', new Uint8Array(8 * 1024 * 1024 + 1)),
		refused(413)
	);
});

test('a board is saved after the delay or when the last one leaves', async (t) => {
	const { db, user } = await setup(t);
	const store = new MemoryBoardStore();
	await store.save('student', [card('kept'), { id: 'broken' } as never]);
	const hub = new BoardHub({ store, saveDelayMs: 60_000 });
	const events: Event[] = [];
	const grant = boardGrant(db, user('student'));
	const session = await hub.join('student', user('student'), grant, (event) => events.push(event));
	assert.deepEqual(events[0].type === 'snapshot' && events[0].objects, [card('kept')], 'broken objects are dropped');
	await hub.receive(
		'student',
		'student',
		{
			type: 'change',
			connection: session.connection,
			change: { added: [card('new')], updated: [], removed: [] }
		},
		grant
	);
	assert.equal((await store.load('student')).length, 2, 'not saved before the delay');
	await session.leave();
	assert.deepEqual(await store.load('student'), [card('kept'), card('new')]);
});

class FakeSocket {
	static all: FakeSocket[] = [];
	readyState = 0;
	sent: string[] = [];
	closedWith: number | undefined;
	onopen: (() => void) | null = null;
	onmessage: ((message: { data: string }) => void) | null = null;
	onclose: ((event: { code: number; reason: string }) => void) | null = null;
	url: string;
	constructor(url: string) {
		this.url = url;
		FakeSocket.all.push(this);
	}
	send(text: string) {
		this.sent.push(text);
	}
	close(code: number) {
		this.closedWith = code;
	}
	accept() {
		this.readyState = 1;
		this.onopen?.();
	}
	drop(code: number, reason = '') {
		this.readyState = 3;
		this.onclose?.({ code, reason });
	}
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('the socket transport reconnects and reports refusals', async () => {
	FakeSocket.all = [];
	const transport = createSocketTransport('student', {
		url: 'ws://school.test/api/board/student/socket',
		Socket: FakeSocket as unknown as typeof WebSocket,
		retryMs: 5
	});
	const events: Event[] = [];
	const statuses: string[] = [];
	const stop = transport.open({
		event: (event) => events.push(event),
		status: (status) => statuses.push(status)
	});
	const first = FakeSocket.all[0];
	const cursor = { type: 'cursor', connection: 'c', point: { x: 1, y: 1 } } as const;

	transport.send(cursor);
	assert.deepEqual(events.at(-1), { type: 'error', status: 0, message: 'Нет связи с сервером.' });
	first.accept();
	first.onmessage?.({ data: JSON.stringify({ type: 'present', presentation: null }) });
	assert.deepEqual(events.at(-1), { type: 'present', presentation: null });
	transport.send(cursor);
	assert.deepEqual(JSON.parse(first.sent[0]), cursor);

	first.drop(1006);
	await pause(20);
	assert.equal(FakeSocket.all.length, 2, 'a dropped socket is opened again');
	FakeSocket.all[1].drop(4403, 'Доска недоступна.');
	await pause(20);
	assert.equal(FakeSocket.all.length, 2, 'a refusal is not retried');
	assert.equal(statuses.at(-1), 'offline');
	assert.deepEqual(events.at(-1), { type: 'error', status: 403, message: 'Доска недоступна.' });
	stop();
	assert.equal(FakeSocket.all[1].closedWith, 1000);
});

test('the SSE transport turns a failed POST into an error event', async (t) => {
	const global = globalThis as { EventSource?: unknown; fetch: typeof fetch };
	const { fetch: realFetch, EventSource: realSource } = global;
	t.after(async () => {
		global.fetch = realFetch;
		global.EventSource = realSource;
	});
	const opened: string[] = [];
	global.EventSource = class {
		static CLOSED = 2;
		onmessage = null;
		onerror = null;
		constructor(url: string) {
			opened.push(url);
		}
		close() {}
	};
	const statuses = [409, 403];
	global.fetch = (async () =>
		new Response(JSON.stringify({ message: 'нельзя' }), { status: statuses.shift() })) as typeof fetch;
	const events: Event[] = [];
	const transport = createSseTransport('student');
	transport.open({ event: (event) => events.push(event), status: () => {} });
	assert.deepEqual(opened, ['/api/board/student']);
	transport.send({ type: 'cursor', connection: 'c', point: { x: 1, y: 1 } });
	transport.send({ type: 'cursor', connection: 'c', point: { x: 1, y: 1 } });
	await pause(10);
	assert.deepEqual(events, [
		{ type: 'error', status: 409, message: 'нельзя' },
		{ type: 'error', status: 403, message: 'нельзя' }
	]);
});

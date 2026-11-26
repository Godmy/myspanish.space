import { error, type RequestEvent } from '@sveltejs/kit';
import { getSchool } from '../school/runtime.ts';
import { previewClient } from '../school/preview-client.ts';
import { SchoolError } from '../school/types.ts';
import { BoardError, BoardHub } from './hub.ts';
import { FileBoardStore } from './file-store.ts';
import { boardGrant, grantPermissions } from './access.ts';

let hub: Promise<BoardHub> | undefined;

/** One hub per server process, keeping its boards next to the school database. */
export function getBoardHub(): Promise<BoardHub> {
	hub ??= getSchool().then(
		(school) => new BoardHub({ store: new FileBoardStore(school.db.directory) })
	);
	return hub;
}

// A reloaded module (Vite dev) starts a new hub; end the streams of the old one.
import.meta.hot?.dispose(() => {
	void hub?.then((old) => old.close()).catch(() => {});
});

/** The signed-in school user with current rights on boards. */
export async function boardSession(event: RequestEvent) {
	if (previewClient(event))
		throw new SchoolError(503, 'Доска урока пока работает только на локальном сервере школы.');
	const school = await getSchool();
	const user = school.user(event.cookies.get('school_session'));
	if (!user) throw new SchoolError(401, 'Войдите в кабинет.');
	const grant = boardGrant(school.db, user);
	return { school, user, grant, permissions: grantPermissions(grant), hub: await getBoardHub() };
}

/** Turns school and board errors into HTTP errors. */
export function boardHttpError(cause: unknown): never {
	if (cause instanceof SchoolError || cause instanceof BoardError) error(cause.status, cause.message);
	throw cause;
}

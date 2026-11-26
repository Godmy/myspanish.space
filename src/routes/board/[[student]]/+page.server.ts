import { error, redirect } from '@sveltejs/kit';
import { boardRights } from '$lib/server/board/access';
import { boardSession } from '$lib/server/board/runtime';
import { SchoolError } from '$lib/server/school/types';
import type { PageServerLoad } from './$types';

/**
 * `/board` opens the student's own board (a parent sees the child's one);
 * a teacher picks a student and lands on `/board/<studentId>`.
 */
export const load: PageServerLoad = async (event) => {
	let session;
	try {
		session = await boardSession(event);
	} catch (cause) {
		if (cause instanceof SchoolError && cause.status === 401) redirect(303, '/login');
		if (cause instanceof SchoolError) error(cause.status, cause.message);
		throw cause;
	}
	const { school, user, permissions } = session;
	const requested = event.params.student;
	let boardId = requested;
	if (user.role === 'student') boardId = user.id;
	else if (user.role === 'parent' && !requested)
		boardId = String(
			school.db.one('SELECT student_id FROM school.guardians WHERE parent_id=? ORDER BY student_id', user.id)
				?.student_id ?? ''
		);
	if (requested && boardId !== requested) redirect(303, '/board');

	const students =
		user.role === 'teacher' || user.role === 'admin'
			? school.students(user).map((row) => ({ id: String(row.id), name: String(row.name) }))
			: [];
	const locale = event.locals.locale;
	if (!boardId) return { me: { id: user.id, name: user.name }, locale, students, board: null };

	const rights = boardRights(permissions, boardId);
	const student = school.db.one(
		"SELECT name FROM pd.users WHERE id=? AND role='student' AND active=1",
		boardId
	);
	if (!rights || !student) error(404, 'Доска не найдена.');
	return {
		me: { id: user.id, name: user.name },
		locale,
		students,
		// The Cloudflare build will answer `socket` once boards live in Durable Objects (docs/BOARD.md).
		board: { id: boardId, studentName: String(student.name), rights, transport: 'sse' as const }
	};
};

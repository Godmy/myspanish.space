import type { ContractRole } from '$stylist/access-control/interface/contract/role';
import type { ContractRoleAssignment } from '$stylist/access-control/interface/contract/role-assignment';
import type { ContractPermissionSet } from '$stylist/access-control/interface/contract/permission-set';
import { resolvePermissionSet } from '$stylist/access-control/function/resolve/permission-set';
import type { ObjectPath } from '$stylist/object-registry/type/alias/object-path';
import type { CanvasObject } from '$stylist/canvas/type/alias/canvas-object';
import type { BoardRights } from '../../board/protocol.ts';
import type { SchoolStore } from '../school/store.ts';
import type { Row, User } from '../school/types.ts';

/**
 * Who may do what on a lesson board.
 *
 * Every student has one board (`board:<studentId>`); its objects are `item:<objectId>` below it.
 * Roles are given per board: the student works on own board, the student's teachers lead it,
 * the parents watch it. A school administrator may do everything. Named rights: `pin` keeps
 * pinned material and lets pinning, `present` shows the teacher's view to everybody.
 */
export const BOARD_ROLES: readonly ContractRole[] = [
	{ id: 'board-admin', name: 'Администратор школы', permissions: [], superuser: true },
	{
		id: 'board-teacher',
		name: 'Преподаватель',
		permissions: [
			{ action: 'view', kind: '*' },
			{ action: 'create', kind: 'item' },
			{ action: 'edit', kind: 'item' },
			{ action: 'delete', kind: 'item' },
			{ action: 'lease', kind: 'item' },
			{ action: 'pin', kind: 'item' },
			{ action: 'present', kind: 'board' }
		]
	},
	{
		id: 'board-student',
		name: 'Ученик',
		permissions: [
			{ action: 'view', kind: '*' },
			{ action: 'create', kind: 'item' },
			{ action: 'edit', kind: 'item' },
			{ action: 'delete', kind: 'item' },
			{ action: 'lease', kind: 'item' }
		]
	},
	{ id: 'board-observer', name: 'Родитель', permissions: [{ action: 'view', kind: '*' }] }
];

export type { BoardRights, BoardRole } from '../../board/protocol.ts';

/**
 * Rights of one user on boards in a serializable form. The site computes it from the school
 * database; on Cloudflare the Worker passes it to the Durable Object of the board, which
 * turns it into permissions with `grantPermissions` without reaching the database.
 */
export type BoardGrant = { userId: string; assignments: ContractRoleAssignment[] };

export const boardPath = (boardId: string): ObjectPath => [{ kind: 'board', id: boardId }];
export const itemPath = (boardId: string, itemId: string): ObjectPath => [
	...boardPath(boardId),
	{ kind: 'item', id: itemId }
];

/** Role assignments of a user, derived from the school links instead of a separate table. */
export function boardAssignments(db: SchoolStore, user: User): ContractRoleAssignment[] {
	const scoped = (roleId: string, rows: Row[]) =>
		rows.map((row) => ({ userId: user.id, roleId, scope: `board:${String(row.id)}` }));
	if (user.role === 'admin') return [{ userId: user.id, roleId: 'board-admin' }];
	if (user.role === 'teacher')
		return scoped(
			'board-teacher',
			db.all('SELECT student_id id FROM school.teacher_students WHERE teacher_id=?', user.id)
		);
	if (user.role === 'parent')
		return scoped(
			'board-observer',
			db.all('SELECT student_id id FROM school.guardians WHERE parent_id=?', user.id)
		);
	if (user.role === 'student') return scoped('board-student', [{ id: user.id }]);
	return [];
}

export function boardGrant(db: SchoolStore, user: User): BoardGrant {
	return { userId: user.id, assignments: boardAssignments(db, user) };
}

export function grantPermissions(grant: BoardGrant): ContractPermissionSet {
	return resolvePermissionSet(grant.userId, BOARD_ROLES, grant.assignments);
}

export function boardPermissions(db: SchoolStore, user: User): ContractPermissionSet {
	return grantPermissions(boardGrant(db, user));
}

/** Rights on one board, or `null` when the user may not even look at it. */
export function boardRights(permissions: ContractPermissionSet, boardId: string): BoardRights | null {
	const board = boardPath(boardId);
	if (!permissions.can('view', board)) return null;
	const anyItem = itemPath(boardId, '*');
	const canPin = permissions.can('pin', anyItem);
	const canEdit = permissions.can('edit', anyItem);
	return {
		role: canPin ? 'teacher' : canEdit ? 'student' : 'observer',
		canEdit,
		canPin,
		canPresent: permissions.can('present', board)
	};
}

/**
 * Whether a change of one object is allowed. Pinned objects (before or after the change)
 * and a change of the pin itself need `pin`, so a student cannot move or remove pinned material.
 */
export function canChangeObject(
	permissions: ContractPermissionSet,
	boardId: string,
	action: 'create' | 'edit' | 'delete',
	before: CanvasObject | undefined,
	after: CanvasObject | undefined
): boolean {
	const path = itemPath(boardId, (after ?? before)?.id ?? '');
	if (!permissions.can(action, path)) return false;
	const pinned = before?.locked === true || after?.locked === true;
	return !pinned || permissions.can('pin', path);
}

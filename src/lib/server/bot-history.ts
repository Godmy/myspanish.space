import type { HistoryDatabase } from './bot-history-database.ts';

export const bots = [
	{ id: 'quiz', label: 'Квест', name: 'quiz-bot', binding: 'QUIZ_DB', maxScore: 12 },
	{ id: 'trainer', label: 'Глаголы', name: 'verb-trainer-bot', binding: 'TRAINER_DB', maxScore: 30 },
	{ id: 'phonetics', label: 'Фонетика', name: 'phonetics-bot', binding: 'PHONETICS_DB', maxScore: 12 },
] as const;

export type BotId = (typeof bots)[number]['id'];
export type BotDatabases = Partial<Record<(typeof bots)[number]['binding'], HistoryDatabase>>;
export type HistoryRow = {
	id: string | number;
	student: string;
	userId: string;
	score: string;
	bucket: string;
	status: string;
	answers: string;
	source: string;
	started: string;
	finished: string;
};
type Run = {
	id: string | number;
	user_id: number | null;
	chat_id: number;
	username: string | null;
	score: number | null;
	bucket: string | null;
	status: string;
	answers_count: number;
	correct_answers: number;
	source: string | null;
	started_at: string;
	finished_at: string | null;
};

// Each projection retains the bot's existing history, including repeated and partial runs.
const projections: Record<BotId, string> = {
	quiz: `SELECT r.id, r.tg_user_id AS user_id, r.chat_id, r.tg_username AS username,
		r.score, r.level_bucket AS bucket, r.status, r.source, r.started_at, r.finished_at,
		COALESCE(json_array_length(r.answers_json),
		 (SELECT COUNT(*) FROM quiz_events a WHERE a.run_id = r.id AND a.event_type = 'answer')) AS answers_count,
		COALESCE(r.score,
		 (SELECT COUNT(*) FROM quiz_events a WHERE a.run_id = r.id AND a.event_type = 'answer' AND a.correct = 1)) AS correct_answers
		FROM quiz_runs r`,
	trainer: `SELECT r.id, r.tg_user_id AS user_id, r.chat_id, r.tg_username AS username,
		r.score, (CASE WHEN r.verbs_mastered IS NOT NULL THEN r.verbs_mastered || '/10 глаголов · ' ELSE '' END)
		 || CASE WHEN r.mode = 'nohints' THEN 'Без подсказок' ELSE 'С подсказками' END AS bucket,
		r.status, r.source, r.started_at, r.finished_at,
		(SELECT COUNT(*) FROM trainer_answers a WHERE a.run_id = r.id) AS answers_count,
		(SELECT COUNT(*) FROM trainer_answers a WHERE a.run_id = r.id AND a.is_correct = 1) AS correct_answers
		FROM trainer_runs r`,
	phonetics: `SELECT r.id, r.user_id, r.chat_id, r.username, r.score, r.level_bucket AS bucket,
		CASE WHEN r.completed_at IS NOT NULL THEN 'completed'
		 WHEN r.active = 0 THEN 'abandoned' ELSE 'started' END AS status,
		r.source, r.started_at, r.completed_at AS finished_at,
		json_array_length(r.state_json, '$.answers') AS answers_count,
		r.score AS correct_answers FROM phonetics_runs r`,
};

export function historyFilters(params: URLSearchParams) {
	const bot = bots.find((item) => item.id === params.get('bot')) ?? bots[0];
	const status = ['started', 'completed', 'abandoned'].includes(params.get('status') ?? '')
		? params.get('status')! : '';
	const search = (params.get('search') ?? '').trim().replace(/^@/, '').slice(0, 100);
	const requestedPage = Number(params.get('page'));
	const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
	return { bot: bot.id, status, search, page };
}

export async function loadBotHistory(env: BotDatabases | undefined, params: URLSearchParams) {
	const filters = historyFilters(params);
	const bot = bots.find((item) => item.id === filters.bot)!;
	const db = env?.[bot.binding];
	const pageSize = 100;
	const empty = {
		filters, bot, rows: [] as HistoryRow[], total: 0, users: 0, completed: 0,
		average: null as number | null, page: 1, pages: 1, pageSize,
		error: null as 'binding-missing' | 'unavailable' | null,
	};
	if (!db) return { ...empty, error: 'binding-missing' as const };

	const clauses: string[] = [];
	const values: string[] = [];
	if (filters.status) { clauses.push('status = ?'); values.push(filters.status); }
	if (filters.search) {
		clauses.push(`(instr(lower(COALESCE(username, '')), lower(?)) > 0
		 OR CAST(user_id AS TEXT) = ? OR CAST(chat_id AS TEXT) = ?)`);
		values.push(filters.search, filters.search, filters.search);
	}
	const query = `WITH runs AS (${projections[bot.id]}) SELECT * FROM runs
		${clauses.length ? 'WHERE ' + clauses.join(' AND ') : ''}`;
	try {
		const summary = await db.prepare(`SELECT COUNT(*) AS total,
			COUNT(DISTINCT COALESCE(user_id, chat_id)) AS users,
			COALESCE(SUM(status = 'completed'), 0) AS completed,
			AVG(CASE WHEN status = 'completed' THEN score END) AS average FROM (${query})`)
			.bind(...values).first<{ total: number; users: number; completed: number; average: number | null }>();
		if (!summary) throw new Error('Missing history summary');
		const pages = Math.max(1, Math.ceil(summary.total / pageSize));
		const page = Math.min(filters.page, pages);
		const result = await db.prepare(`${query}
			ORDER BY COALESCE(finished_at, started_at) DESC, started_at DESC, id DESC LIMIT ? OFFSET ?`)
			.bind(...values, pageSize, (page - 1) * pageSize).all<Run>();
		const rows = result.results.map((row): HistoryRow => ({
			id: row.id,
			student: row.username ? `@${row.username}` : `id ${row.user_id ?? row.chat_id}`,
			userId: String(row.user_id ?? row.chat_id),
			score: row.score === null ? '—' : `${row.score}/${bot.maxScore}`,
			bucket: row.bucket ?? '—',
			status: ({ completed: 'Завершено', started: 'Начато', abandoned: 'Прервано' } as Record<string, string>)[row.status] ?? row.status,
			answers: `${row.correct_answers}/${row.answers_count}`,
			source: row.source || '—',
			started: row.started_at,
			finished: row.finished_at ?? '—',
		}));
		return { ...empty, ...summary, rows, page, pages, filters: { ...filters, page } };
	} catch (err) {
		console.error(`admin ${bot.name} history load failed`, err);
		return { ...empty, error: 'unavailable' as const };
	}
}

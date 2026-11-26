import type { PageServerLoad } from './$types';
import { dev } from '$app/environment';
import { isLocalBotRequest, type HistoryDatabase } from '$lib/server/bot-history-database';
import { bots, loadBotHistory } from '$lib/server/bot-history';

export type AdminQuestionRow = {
	id: number;
	order: number;
	key: string;
	location: string;
	question: string;
	options: number;
	correct: string;
	status: string;
	updated: string;
};

type QuestionQueryRow = {
	id: number;
	order_no: number;
	key: string;
	location: string;
	body: string;
	options_count: number;
	correct_option: string | null;
	is_published: number;
	updated_at: string;
};

function shortText(value: string, maxLength = 92): string {
	return value.length > maxLength ? `${value.slice(0, maxLength - 1)}...` : value;
}

function formatDate(value: string | null): string {
	if (!value) return '-';
	return value.replace('T', ' ').replace(/\.\d+Z?$/, '').replace(/Z$/, '');
}

async function loadQuestions(db: HistoryDatabase): Promise<AdminQuestionRow[]> {
	const res = await db
		.prepare(
			`SELECT
			    q.id,
			    q.question_order + 1 AS order_no,
			    q.key,
			    q.location,
			    q.body,
			    q.is_published,
			    q.updated_at,
			    COUNT(o.id) AS options_count,
			    MAX(CASE WHEN o.is_correct = 1 THEN o.body END) AS correct_option
			   FROM quiz_questions q
			   LEFT JOIN quiz_options o ON o.question_id = q.id
			  WHERE q.version_key = 'tesoro-v1'
			  GROUP BY q.id, q.question_order, q.key, q.location, q.body, q.is_published, q.updated_at
			  ORDER BY q.question_order ASC`,
		)
		.all<QuestionQueryRow>();

	return res.results.map((row: QuestionQueryRow) => ({
		id: row.id,
		order: row.order_no,
		key: row.key,
		location: row.location,
		question: shortText(row.body),
		options: row.options_count,
		correct: row.correct_option ?? '-',
		status: row.is_published ? 'published' : 'draft',
		updated: formatDate(row.updated_at),
	}));
}

export const load: PageServerLoad = async ({ locals, platform, url, getClientAddress }) => {
	let clientAddress = '';
	try { clientAddress = getClientAddress(); } catch { /* Not a loopback request. */ }
	const localPreview = isLocalBotRequest(dev, url, clientAddress);
	const local = localPreview ? await (await import('$lib/server/bot-history-local')).openLocalBotHistory() : null;
	const databases = localPreview ? local?.env : platform?.env;
	const historyPromise = loadBotHistory(databases, url.searchParams);
	const db = databases?.QUIZ_DB;
	let questions: AdminQuestionRow[] = [];
	let questionsError: string | null = null;
	try {
		if (db) {
			try {
				const available = await db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='quiz_questions'").first();
				if (available) questions = await loadQuestions(db);
				else questionsError = 'В базе квеста пока нет отдельного справочника вопросов.';
			} catch (err) {
				console.error('admin quiz questions load failed', err);
				questionsError = 'Вопросы квеста сейчас недоступны.';
			}
		} else {
			questionsError = 'Вопросы квеста сейчас недоступны.';
		}
		return { user: locals.user, bots, history: await historyPromise, questions, questionsError,
			localPreview, snapshotAt: local?.manifest?.fetchedAt ?? null, snapshotError: local?.error ?? null };
	} finally { local?.close(); }
};

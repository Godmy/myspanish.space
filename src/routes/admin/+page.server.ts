import type { PageServerLoad } from './$types';
import type { D1Database } from '@cloudflare/workers-types';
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

async function loadQuestions(db: D1Database): Promise<AdminQuestionRow[]> {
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

export const load: PageServerLoad = async ({ locals, platform, url }) => {
	const historyPromise = loadBotHistory(platform?.env, url.searchParams);
	const db = platform?.env.QUIZ_DB;
	let questions: AdminQuestionRow[] = [];
	let questionsError: string | null = null;
	if (db) {
		try {
			questions = await loadQuestions(db);
		} catch (err) {
			console.error('admin quiz questions load failed', err);
			questionsError = 'Вопросы квеста сейчас недоступны.';
		}
	} else {
		questionsError = 'Вопросы квеста сейчас недоступны.';
	}
	return { user: locals.user, bots, history: await historyPromise, questions, questionsError };
};

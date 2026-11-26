import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import type { D1Database } from '@cloudflare/workers-types';
import { bots, historyFilters, loadBotHistory } from '../src/lib/server/bot-history.ts';

function fixture(name: string) {
	const native = new DatabaseSync(':memory:');
	const migration = new URL(`../../bots/${name}/migrations/0001_init.sql`, import.meta.url);
	native.exec(readFileSync(migration, 'utf8'));
	const db = {
		prepare(sql: string) {
			return { bind(...values: (string | number)[]) {
				return {
					async first() { return native.prepare(sql).get(...values) ?? null; },
					async all() { return { results: native.prepare(sql).all(...values) }; },
				};
			} };
		},
	} as unknown as D1Database;
	return { native, db };
}

test('quiz history works before the content migration, preserves retakes and filters by student/status', async t => {
	const { native, db } = fixture('quiz-bot');
	t.after(() => native.close());
	native.exec(`INSERT INTO quiz_runs (chat_id, tg_user_id, tg_username, status, score, answers_json, finished_at)
		VALUES (101, 101, 'Alice', 'completed', 0, '[1,1]', '2026-11-21 10:00:00'),
		(101, 101, 'Alice', 'started', NULL, NULL, NULL),
		(102, 102, 'Bob', 'completed', 12, '[0,0]', '2026-11-22 10:00:00');
		INSERT INTO quiz_events (run_id, event_type, correct) VALUES (2, 'answer', 1), (2, 'question_shown', NULL);`);
	const all = await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams());
	assert.equal(all.error, null);
	assert.equal(all.total, 3);
	assert.equal(all.completed, 2);
	assert.equal(all.average, 6);
	assert.equal(all.rows.find(r => r.id === 1)?.score, '0/12');
	assert.equal(all.rows.find(r => r.id === 2)?.answers, '1/1');
	const filtered = await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams('search=@aLiCe&status=completed'));
	assert.equal(filtered.total, 1);
	assert.equal(filtered.average, 0);
	assert.equal(filtered.rows[0]?.student, '@Alice');
	assert.equal((await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams('search=102'))).total, 1);
	assert.equal((await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams("search=' OR 1=1 --"))).total, 0);
	assert.equal((await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams('search=%'))).total, 0);
});

test('trainer retains partial answers, max score and mode, with bounded stable pagination', async t => {
	const { native, db } = fixture('verb-trainer-bot');
	t.after(() => native.close());
	for (let i = 1; i <= 103; i++) native.prepare(`INSERT INTO trainer_runs
		(chat_id, tg_user_id, mode, started_at) VALUES (?, ?, 'nohints', '2026-11-23 10:00:00')`).run(i, i);
	native.exec(`UPDATE trainer_runs SET status = 'completed', score = 30, verbs_mastered = 10,
		finished_at = '2026-11-23 11:00:00' WHERE id = 1;
		INSERT INTO trainer_answers (run_id, chat_id, step_no, verb_key, chosen_idx, correct_idx, is_correct)
		VALUES (103, 103, 0, 'tener', 1, 1, 1), (103, 103, 1, 'tener', 0, 1, 0);`);
	const first = await loadBotHistory({ TRAINER_DB: db }, new URLSearchParams('bot=trainer'));
	assert.equal(first.error, null);
	assert.equal(first.rows.length, 100);
	assert.equal(first.total, 103);
	assert.equal(first.average, 30);
	assert.equal(first.rows[0]?.score, '30/30');
	assert.match(first.rows[0]!.bucket, /10\/10/);
	assert.equal(first.rows.find(r => r.id === 103)?.answers, '1/2');
	assert.equal(first.rows.find(r => r.id === 103)?.bucket, 'Без подсказок');
	const last = await loadBotHistory({ TRAINER_DB: db }, new URLSearchParams('bot=trainer&page=999'));
	assert.equal(last.page, 2);
	assert.equal(last.rows.length, 3);
	assert.equal(new Set([...first.rows, ...last.rows].map(r => r.id)).size, 103);
});

test('phonetics distinguishes completed, superseded and active attempts of the same user', async t => {
	const { native, db } = fixture('phonetics-bot');
	t.after(() => native.close());
	const insert = native.prepare(`INSERT INTO phonetics_runs
		(id, chat_id, user_id, active, content_version, state_json, score, completed_at)
		VALUES (?, 10, 20, ?, 'v1', ?, ?, ?)`);
	insert.run('complete', 0, JSON.stringify({ answers: [{ correct: true }, { correct: false }] }), 1, '2026-11-22 10:00:00');
	insert.run('abandoned', 0, '{"answers":[]}', 0, null);
	insert.run('active', 1, '{"answers":[]}', 0, null);
	const all = await loadBotHistory({ PHONETICS_DB: db }, new URLSearchParams('bot=phonetics&search=20'));
	assert.equal(all.error, null);
	assert.equal(all.total, 3);
	assert.equal(all.completed, 1);
	assert.equal(all.average, 1);
	assert.equal(all.rows.find(r => r.id === 'complete')?.status, 'Завершено');
	assert.equal(all.rows.find(r => r.id === 'complete')?.answers, '1/2');
	assert.equal(all.rows.find(r => r.id === 'active')?.status, 'Начато');
	const abandoned = await loadBotHistory({ PHONETICS_DB: db }, new URLSearchParams('bot=phonetics&status=abandoned'));
	assert.equal(abandoned.total, 1);
	assert.equal(abandoned.rows[0]?.id, 'abandoned');
	assert.equal(abandoned.average, null);
});

test('missing bindings and unavailable schemas stay distinct from empty history', async t => {
	const { native, db } = fixture('quiz-bot');
	t.after(() => native.close());
	assert.equal((await loadBotHistory({ QUIZ_DB: db }, new URLSearchParams())).error, null);
	for (const bot of bots) {
		assert.equal((await loadBotHistory(undefined, new URLSearchParams(`bot=${bot.id}`))).error, 'binding-missing');
	}
	const log = t.mock.method(console, 'error', () => {});
	assert.equal((await loadBotHistory({ PHONETICS_DB: db }, new URLSearchParams('bot=phonetics'))).error, 'unavailable');
	assert.equal(log.mock.calls.length, 1);
	assert.deepEqual(historyFilters(new URLSearchParams('bot=evil&status=evil&page=-3')), {
		bot: 'quiz', status: '', search: '', page: 1,
	});
});

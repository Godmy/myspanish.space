import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep, basename } from 'node:path';
import { isLocalBotRequest, snapshotDatabase } from '../src/lib/server/bot-history-database.ts';
import { openLocalBotHistory } from '../src/lib/server/bot-history-local.ts';
import { loadBotHistory } from '../src/lib/server/bot-history.ts';

function cleanup(directory: string) {
	assert.ok(resolve(directory).startsWith(resolve(tmpdir()) + sep));
	assert.match(basename(directory), /^myspanish-bot-/);
	rmSync(directory, { recursive: true, force: true });
}

test('local admin access requires development, a loopback hostname and a loopback socket', () => {
	assert.equal(isLocalBotRequest(true, new URL('http://localhost:5176/admin'), '::1'), true);
	assert.equal(isLocalBotRequest(true, new URL('http://127.0.0.1:5176/admin'), '127.0.0.1'), true);
	assert.equal(isLocalBotRequest(true, new URL('http://[::1]:5176/admin'), '::1'), true);
	assert.equal(isLocalBotRequest(false, new URL('http://localhost:5176/admin'), '::1'), false);
	assert.equal(isLocalBotRequest(true, new URL('https://myspanish.space/admin'), '::1'), false);
	assert.equal(isLocalBotRequest(true, new URL('http://localhost:5176/admin'), '203.0.113.1'), false);
	assert.equal(isLocalBotRequest(true, new URL('http://localhost:5176/admin'), ''), false);
});

test('private SQLite snapshot supplies real history queries and physically rejects writes', async t => {
	const directory = mkdtempSync(join(tmpdir(), 'myspanish-bot-local-'));
	t.after(() => cleanup(directory));
	const filename = 'snapshot-1-abcdef.sqlite';
	const path = join(directory, filename);
	const writable = new DatabaseSync(path);
	writable.exec(readFileSync(new URL('../../bots/quiz-bot/migrations/0001_init.sql', import.meta.url), 'utf8'));
	writable.exec(`INSERT INTO quiz_runs (chat_id,tg_user_id,tg_username,status,score,answers_json)
		VALUES (101,101,'local-test','completed',8,'[0,1]'),(101,101,'local-test','started',NULL,NULL)`);
	writable.close();
	writeFileSync(join(directory, 'manifest.json'), JSON.stringify({ version: 1, fetchedAt: '2026-11-24T12:00:00Z', filename, tables: { quiz: ['quiz_runs', 'quiz_events'] } }));
	const local = await openLocalBotHistory(directory);
	assert.equal(local.error, null);
	try {
		const history = await loadBotHistory(local.env, new URLSearchParams('bot=quiz&search=@LOCAL-TEST'));
		assert.equal(history.error, null);
		assert.equal(history.users, 1);
		assert.equal(history.total, 2);
		assert.equal(history.completed, 1);
		assert.equal(history.average, 8);
		assert.throws(() => local.env!.QUIZ_DB!.prepare('DELETE FROM quiz_runs'), /read-only/);
	} finally { local.close(); }
	const readonly = new DatabaseSync(path, { readOnly: true });
	try {
		assert.throws(() => readonly.exec('DELETE FROM quiz_runs'), /readonly|read-only/i);
		const adapter = snapshotDatabase(readonly);
		assert.equal((await adapter.prepare('SELECT COUNT(*) total FROM quiz_runs').first<{ total: number }>())?.total, 2);
	} finally { readonly.close(); }
});

test('missing or invalid snapshots report unavailable data, without opening arbitrary file paths', async t => {
	const directory = mkdtempSync(join(tmpdir(), 'myspanish-bot-invalid-'));
	t.after(() => cleanup(directory));
	assert.equal((await openLocalBotHistory(directory)).error, 'missing');
	writeFileSync(join(directory, 'manifest.json'), JSON.stringify({ version: 1, filename: '../private.sqlite', fetchedAt: new Date().toISOString(), tables: {} }));
	assert.equal((await openLocalBotHistory(directory)).error, 'unavailable');
});

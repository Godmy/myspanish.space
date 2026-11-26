import { DatabaseSync } from 'node:sqlite';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rename, readdir, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const project = fileURLToPath(new URL('../../', import.meta.url));
const directory = resolve(project, '.bot-history');
const cli = resolve(project, 'node_modules/wrangler/bin/wrangler.js');
const maxRows = 20_000;
const sources = [
	{ id: 'quiz', database: 'myspanish-quiz-db', required: 'quiz_runs', tables: ['quiz_runs', 'quiz_events', 'quiz_versions', 'quiz_questions', 'quiz_options'] },
	{ id: 'trainer', database: 'myspanish-verb-trainer-db', required: 'trainer_runs', tables: ['trainer_runs', 'trainer_answers', 'club_signups'] },
	{ id: 'phonetics', database: 'myspanish-phonetics-db', required: 'phonetics_runs', tables: ['phonetics_runs', 'phonetics_leads'] },
];
type Query = { results: Record<string, string | number | null>[]; success: boolean; meta: { rows_written: number } };

async function query(database: string, sql: string): Promise<Query[]> {
	// Only these fixed SELECT/PRAGMA statements are used; never accept SQL from a request.
	return new Promise((accept, reject) => {
		const child = spawn(process.execPath, [cli, 'd1', 'execute', database, '--remote', '--json',
			'--cwd', project, '--config', 'wrangler.production.jsonc', '--command', sql], {
			cwd: project, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' },
		});
		let output = '', errors = '';
		child.stdout.setEncoding('utf8');
		child.stderr.setEncoding('utf8');
		child.stdout.on('data', chunk => {
			output += String(chunk);
			if (output.length > 64 * 1024 * 1024) { child.kill(); reject(new Error('Snapshot exceeds the download limit')); }
		});
		child.stderr.on('data', chunk => { errors = (errors + String(chunk)).slice(-2000); });
		child.once('error', reject);
		child.once('exit', code => {
			if (code !== 0) { reject(new Error(`Production read failed for ${database}. ${errors}`)); return; }
			try {
				const data = JSON.parse(output) as Query[];
				if (!Array.isArray(data) || data.some(result => !result.success || result.meta.rows_written !== 0)) {
					throw new Error('Expected read-only query results');
				}
				accept(data);
			} catch { reject(new Error(`Invalid read-only response for ${database}`)); }
		});
	});
}

const downloads = await Promise.all(sources.map(async source => {
	console.log(`Reading ${source.id} from production…`);
	const existing = await query(source.database, `SELECT name FROM sqlite_master WHERE type='table'
		AND name IN (${source.tables.map(table => `'${table}'`).join(',')});`);
	const available = new Set(existing[0]!.results.map(row => String(row.name)));
	const tables = source.tables.filter(table => available.has(table));
	if (!tables.includes(source.required)) throw new Error(`Missing ${source.required} in production`);
	const data = await query(source.database, tables.map(table =>
		`PRAGMA table_info(${table}); SELECT * FROM ${table} LIMIT ${maxRows + 1};`).join('\n'));
	if (data.length !== tables.length * 2) throw new Error(`Incomplete snapshot for ${source.id}`);
	const result = tables.map((table, index) => ({ name: table, columns: data[index * 2]!.results, rows: data[index * 2 + 1]!.results }));
	if (result.some(table => !table.columns.length || table.rows.length > maxRows)) throw new Error(`Snapshot row limit reached for ${source.id}`);
	console.log(`${source.id}: ${result.reduce((count, table) => count + table.rows.length, 0)} rows read`);
	return { id: source.id, tables: result };
}));

await mkdir(directory, { recursive: true, mode: 0o700 });
const filename = `snapshot-${Date.now()}-${randomUUID()}.sqlite`;
const path = resolve(directory, filename);
const db = new DatabaseSync(path);
const identifier = (value: string) => `"${value.replaceAll('"', '""')}"`;
try {
	db.exec('BEGIN');
	for (const source of downloads) for (const table of source.tables) {
		const names = table.columns.map(column => String(column.name));
		const columns = table.columns.map(column => {
			const type = String(column.type).toUpperCase();
			return `${identifier(String(column.name))} ${['INTEGER', 'REAL', 'TEXT', 'BLOB', 'NUMERIC'].includes(type) ? type : 'TEXT'}`;
		});
		db.exec(`CREATE TABLE ${identifier(table.name)} (${columns.join(',')})`);
		const insert = db.prepare(`INSERT INTO ${identifier(table.name)} VALUES (${names.map(() => '?').join(',')})`);
		for (const row of table.rows) insert.run(...names.map(name => row[name] ?? null));
	}
	db.exec('COMMIT');
} catch (error) {
	db.exec('ROLLBACK');
	throw error;
} finally { db.close(); }

const manifest = { version: 1, fetchedAt: new Date().toISOString(), filename,
	tables: Object.fromEntries(downloads.map(source => [source.id, source.tables.map(table => table.name)])) };
const pending = resolve(directory, `manifest-${randomUUID()}.tmp`);
await writeFile(pending, JSON.stringify(manifest, null, 2), { mode: 0o600 });
await rename(pending, resolve(directory, 'manifest.json'));

// Keep the previous complete snapshot; remove only files created by this script.
const snapshots = (await readdir(directory)).filter(name => /^snapshot-\d+-[a-f0-9-]+\.sqlite$/.test(name)).sort().reverse();
for (const old of snapshots.slice(2)) await unlink(resolve(directory, old)).catch(() => {});
console.log(`Snapshot ready: ${manifest.fetchedAt}. Open http://localhost:5176/admin`);

import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshotDatabase } from './bot-history-database.ts';
import type { BotDatabases } from './bot-history.ts';

export interface BotSnapshotManifest {
	version: 1;
	fetchedAt: string;
	filename: string;
	tables: Record<string, string[]>;
}

export async function openLocalBotHistory(directory = resolve(fileURLToPath(new URL('../../../', import.meta.url)), '.bot-history')) {
	try {
		const manifest = JSON.parse(await readFile(resolve(directory, 'manifest.json'), 'utf8')) as BotSnapshotManifest;
		if (manifest.version !== 1 || !/^snapshot-\d+-[a-f0-9-]+\.sqlite$/.test(manifest.filename)
			|| !Number.isFinite(Date.parse(manifest.fetchedAt)) || !manifest.tables) throw new Error('Invalid bot history snapshot');
		const db = new DatabaseSync(resolve(directory, manifest.filename), { readOnly: true });
		const reader = snapshotDatabase(db);
		const env: BotDatabases = { QUIZ_DB: reader, TRAINER_DB: reader, PHONETICS_DB: reader };
		return { env, manifest, error: null, close: () => db.close() };
	} catch (err) {
		const missing = err instanceof Error && 'code' in err && err.code === 'ENOENT';
		return { env: undefined, manifest: null, error: missing ? 'missing' : 'unavailable', close() {} };
	}
}

export type HistoryValue = string | number | null;
export interface HistoryStatement {
	bind(...values: HistoryValue[]): HistoryStatement;
	first<T>(): Promise<T | null>;
	all<T>(): Promise<{ results: T[] }>;
}
export interface HistoryDatabase { prepare(sql: string): HistoryStatement }

export function isLocalBotRequest(development: boolean, url: URL, clientAddress: string): boolean {
	return development
		&& ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
		&& ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(clientAddress);
}

interface SnapshotReader {
	prepare(sql: string): {
		get(...values: HistoryValue[]): unknown;
		all(...values: HistoryValue[]): unknown[];
	};
}

/** The underlying SQLite connection must also be opened with readOnly: true. */
export function snapshotDatabase(db: SnapshotReader): HistoryDatabase {
	return { prepare(sql) {
		if (!/^\s*(SELECT|WITH)\b/i.test(sql)) throw new Error('History database is read-only');
		const statement = (values: HistoryValue[]): HistoryStatement => ({
			bind: (...bound) => statement(bound),
			async first<T>() { return (db.prepare(sql).get(...values) as T | undefined) ?? null; },
			async all<T>() { return { results: db.prepare(sql).all(...values) as T[] }; },
		});
		return statement([]);
	} };
}

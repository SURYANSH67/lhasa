import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { VastuReport } from './vastu';

export function localReportsEnabled() {
  return process.env.NODE_ENV === 'development' && !process.env.MYSQL_URL?.trim();
}

// This Next.js version ships Node typings older than the built-in SQLite API.
type Row = { data: string };
type Drawing = { plan_blob: Uint8Array; plan_name: string; plan_mime: string };
type Db = {
  exec(sql: string): void;
  close(): void;
  prepare<T = Row>(
    sql: string,
  ): {
    run(...values: (string | Buffer)[]): void;
    get(...args: string[]): T | undefined;
    all(): T[];
  };
};
export function withReports<T>(action: (db: Db) => T): T {
  if (!localReportsEnabled()) throw new Error('Local report storage disabled');
  const sqlite = process.getBuiltinModule('node:sqlite') as { DatabaseSync: new (file: string) => Db };
  const dir = path.join(process.cwd(), '.private-vastu');
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = new sqlite.DatabaseSync(path.join(dir, 'reports.sqlite3'));
  try {
    db.exec(
      'PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,data TEXT NOT NULL,filename TEXT NOT NULL,mime TEXT NOT NULL,plan BLOB NOT NULL)',
    );
    return action(db);
  } finally {
    db.close();
  }
}
export function saveLocalReport(report: VastuReport, mime: string, plan: Buffer) {
  withReports((db) =>
    db
      .prepare('INSERT INTO reports(id,data,filename,mime,plan) VALUES(?,?,?,?,?)')
      .run(report.id, JSON.stringify(report), report.planName, mime, plan),
  );
}
export function listLocalReports() {
  return withReports((db) =>
    db
      .prepare('SELECT data FROM reports ORDER BY rowid DESC LIMIT 250')
      .all()
      .map((row) => JSON.parse(row.data) as VastuReport),
  );
}
export function localPlan(id: string) {
  return withReports((db) =>
    db
      .prepare<Drawing>(
        'SELECT plan AS plan_blob,filename AS plan_name,mime AS plan_mime FROM reports WHERE id=?',
      )
      .get(id),
  );
}
export function reviewLocalReport(id: string, notes: string) {
  return withReports((db) => {
    const row = db
      .prepare(
        "UPDATE reports SET data=json_set(data,'$.status','Reviewed by architect','$.architectNotes',?) WHERE id=? RETURNING data",
      )
      .get(notes, id);
    return row ? (JSON.parse(row.data) as VastuReport) : null;
  });
}

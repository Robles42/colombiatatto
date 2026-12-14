import Database from 'better-sqlite3';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function openDatabase(path: string): Database.Database {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path);
  db.pragma('journal_mode = WAL'); db.pragma('foreign_keys = ON');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at_utc TEXT NOT NULL)');
  const already = db.prepare('SELECT version FROM schema_migrations WHERE version = ?').get(1);
  if (!already) {
    const paths = [join(process.cwd(), 'src/db/migrations/001_initial.sql'), join(process.cwd(), 'backend/src/db/migrations/001_initial.sql')];
    const migrationPath = paths.find(existsSync);
    if (!migrationPath) throw new Error('No se encontró la migración inicial de SQLite');
    const migration = readFileSync(migrationPath, 'utf8');
    db.transaction(() => { db.exec(migration); db.prepare('INSERT INTO schema_migrations(version, applied_at_utc) VALUES(1, ?)').run(new Date().toISOString()); })();
  }
  return db;
}

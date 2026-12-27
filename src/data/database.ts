import * as SQLite from 'expo-sqlite';
import { MIGRATION_001_SQL } from './migrations/001_init';
import { MIGRATION_002_SQL } from './migrations/002_onboarding';
import { MIGRATION_003_SQL } from './migrations/003_program_language';
import { MIGRATION_004_SQL } from './migrations/004_publisher_group';

export const DB_NAME = 'meeting_assignments.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    );
  `);

  const applied = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 1',
  );

  if (!applied) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATION_001_SQL);
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [1, '001_init', Date.now()],
      );
    });
  }

  const appliedV2 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 2',
  );

  if (!appliedV2) {
    await db.withTransactionAsync(async () => {
      const columns = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(congregation_settings)',
      );
      const hasOnboardingCol = columns.some(
        (col) => col.name === 'onboarding_completed',
      );
      if (!hasOnboardingCol) {
        await db.execAsync(MIGRATION_002_SQL);
      }
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [2, '002_onboarding', Date.now()],
      );
    });
  }

  const appliedV3 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 3',
  );

  if (!appliedV3) {
    await db.withTransactionAsync(async () => {
      const columns = await db.getAllAsync<{ name: string }>(
        'PRAGMA table_info(congregation_settings)',
      );
      const hasLanguageCol = columns.some(
        (col) => col.name === 'program_language',
      );
      if (!hasLanguageCol) {
        await db.execAsync(MIGRATION_003_SQL);
      }
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [3, '003_program_language', Date.now()],
      );
    });
  }

  const appliedV4 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM schema_migrations WHERE version = 4',
  );
  if (!appliedV4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATION_004_SQL);
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
        [4, '004_publisher_group', Date.now()],
      );
    });
  }
}

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await runMigrations(db);
      return db;
    })();
  }
  return dbPromise;
}

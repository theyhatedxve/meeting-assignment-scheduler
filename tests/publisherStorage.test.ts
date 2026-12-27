import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { MIGRATION_001_SQL } from '../src/data/migrations/001_init';
import { MIGRATION_004_SQL } from '../src/data/migrations/004_publisher_group';
import { parsePublishersCsv } from '../src/domain/imports/csvParser';
import { selectedPublisherDrafts } from '../src/domain/imports/publisherImport';
import { parseAndValidateBackupJson } from '../src/domain/backup/schema';

test('publisher group migration preserves old publishers and constrains new group values', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(MIGRATION_001_SQL);
    db.exec(`INSERT INTO publishers
      (id, scope, display_name, normalized_name, created_at, updated_at)
      VALUES ('old', 'midweek', 'Old Publisher', 'old publisher', 1, 1)`);
    db.exec(MIGRATION_004_SQL);
    assert.equal(db.prepare('SELECT group_number FROM publishers WHERE id = ?').get('old')?.group_number, null);
    const update = db.prepare('UPDATE publishers SET group_number = ? WHERE id = ?');
    for (const group of [null, 1, 2, 3, 4, 5]) update.run(group, 'old');
    for (const invalid of [0, 6, 1.5, '1,2']) assert.throws(() => update.run(invalid, 'old'), /CHECK constraint/);
    assert.equal(db.prepare('SELECT display_name FROM publishers WHERE id = ?').get('old')?.display_name, 'Old Publisher');
  } finally {
    db.close();
  }
});

test('imports persist groups and notes through repositories, edits, duplicates and backup restore', async () => {
  const db = new DatabaseSync(':memory:');
  // Only the native connection is adapted; production migrations, repositories
  // and SQL execute against a real SQLite database.
  const adapter = {
    async execAsync(sql: string) { db.exec(sql); },
    async runAsync(sql: string, params: SQLInputValue[] = []) { return db.prepare(sql).run(...params); },
    async getFirstAsync(sql: string, params: SQLInputValue[] = []) { return db.prepare(sql).get(...params) ?? null; },
    async getAllAsync(sql: string, params: SQLInputValue[] = []) { return db.prepare(sql).all(...params); },
    async withTransactionAsync(task: () => Promise<void>) {
      db.exec('BEGIN');
      try { await task(); db.exec('COMMIT'); } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
  };
  const testGlobal = globalThis as typeof globalThis & { __publisherImportTestDb?: typeof adapter };
  testGlobal.__publisherImportTestDb = adapter;
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      return specifier === 'expo-sqlite'
        ? { url: 'publisher-import-test:sqlite', shortCircuit: true }
        : nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      return url === 'publisher-import-test:sqlite'
        ? {
            format: 'commonjs', shortCircuit: true,
            source: 'exports.openDatabaseAsync = async () => globalThis.__publisherImportTestDb;',
          }
        : nextLoad(url, context);
    },
  });
  try {
    const repo = await import('../src/data/repositories/publisherRepo');
    const backup = await import('../src/data/repositories/backupRepo');
    const candidates = parsePublishersCsv([
      'Name,Gender,Standing,Technical,Group number,Notes',
      'Juan Dela Cruz,Brother,Baptized,TRUE,2,Confirm availability',
      'Maria Santos,Sister,Baptized,FALSE,5,',
    ].join('\n'), new Set(), 'midweek');
    const drafts = selectedPublisherDrafts('midweek', candidates);
    assert.deepEqual(await repo.batchInsertPublishers('midweek', drafts), { inserted: 2, skipped: 0 });
    assert.deepEqual(await repo.batchInsertPublishers('midweek', drafts), { inserted: 0, skipped: 2 });
    const publishers = await repo.listPublishersByScope('midweek');
    const juan = publishers.find((publisher) => publisher.displayName === 'Juan Dela Cruz');
    assert.ok(juan);
    assert.equal(juan.groupNumber, 2);
    assert.equal(juan.notes, 'Confirm availability');
    const edited = await repo.updatePublisher(juan.id, { ...juan, groupNumber: 4 });
    assert.equal(edited.groupNumber, 4);
    assert.equal(edited.notes, juan.notes);
    const added = await repo.createPublisher({ scope: 'technical', displayName: 'Pedro Reyes', groupNumber: 3 });
    assert.equal(added.groupNumber, 3);

    const archive = parseAndValidateBackupJson(JSON.stringify(await backup.exportDatabaseSnapshot()));
    assert.deepEqual(archive.publishers.map((publisher) => publisher.group_number).sort(), [3, 4, 5]);
    await backup.restoreDatabaseSnapshot(archive);
    assert.equal((await repo.listPublishersByScope('midweek')).find((publisher) => publisher.id === juan.id)?.groupNumber, 4);
    assert.equal((await repo.listPublishersByScope('technical'))[0]?.groupNumber, 3);
    const legacy = {
      ...archive,
      publishers: archive.publishers.map(({ group_number: _group, ...publisher }) => publisher),
    };
    await backup.restoreDatabaseSnapshot(parseAndValidateBackupJson(JSON.stringify(legacy)));
    assert.ok((await repo.listPublishersByScope('midweek')).every((publisher) => publisher.groupNumber === null));
    assert.throws(() => parseAndValidateBackupJson(JSON.stringify({ ...archive, publishers: [{ group_number: 6 }] })), /Group number/);

    await assert.rejects(repo.batchInsertPublishers('midweek', [
      { scope: 'midweek', displayName: 'Should Roll Back', groupNumber: 1 },
      { scope: 'midweek', displayName: 'Invalid Group', groupNumber: 6 },
    ]), /Group number/);
    assert.ok(!(await repo.listPublishersByScope('midweek')).some((publisher) => publisher.displayName === 'Should Roll Back'));
  } finally {
    hooks.deregister();
    delete testGlobal.__publisherImportTestDb;
    db.close();
  }
});

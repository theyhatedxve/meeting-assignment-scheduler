import { createId } from '../../domain/common/dates';
import {
  validatePublisherDraft,
  type Publisher,
  type PublisherCapabilities,
  type PublisherDraft,
  type PublisherGender,
  type PublisherScope,
  type PublisherStanding,
} from '../../domain/publishers/types';
import { getDatabase } from '../database';

interface PublisherRow {
  id: string;
  scope: PublisherScope;
  display_name: string;
  normalized_name: string;
  gender: PublisherGender;
  standing: PublisherStanding | null;
  group_number: number | null;
  capabilities_json: string;
  is_active: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

function parseCapabilities(raw: string): PublisherCapabilities {
  try {
    return JSON.parse(raw) as PublisherCapabilities;
  } catch {
    return {};
  }
}

function mapRow(row: PublisherRow): Publisher {
  return {
    id: row.id,
    scope: row.scope,
    displayName: row.display_name,
    normalizedName: row.normalized_name,
    gender: row.gender,
    standing: row.standing,
    groupNumber: row.group_number,
    capabilities: parseCapabilities(row.capabilities_json),
    isActive: row.is_active === 1,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listPublishersByScope(
  scope: PublisherScope,
  includeInactive = true,
): Promise<Publisher[]> {
  const db = await getDatabase();
  const sql = includeInactive
    ? 'SELECT * FROM publishers WHERE scope = ? ORDER BY is_active DESC, display_name COLLATE NOCASE ASC'
    : 'SELECT * FROM publishers WHERE scope = ? AND is_active = 1 ORDER BY display_name COLLATE NOCASE ASC';
  const rows = await db.getAllAsync<PublisherRow>(sql, [scope]);
  return rows.map(mapRow);
}

export async function createPublisher(draft: PublisherDraft): Promise<Publisher> {
  const clean = validatePublisherDraft(draft);
  const db = await getDatabase();
  const now = Date.now();
  const id = createId('pub');

  const dup = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM publishers WHERE scope = ? AND normalized_name = ? AND is_active = 1',
    [clean.scope, clean.normalizedName],
  );
  if (dup) {
    throw new Error(`"${clean.displayName}" already exists in this list.`);
  }

  await db.runAsync(
    `INSERT INTO publishers
      (id, scope, display_name, normalized_name, gender, standing, group_number, capabilities_json, is_active, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      clean.scope,
      clean.displayName,
      clean.normalizedName,
      clean.gender,
      clean.standing,
      clean.groupNumber,
      JSON.stringify(clean.capabilities),
      clean.isActive ? 1 : 0,
      clean.notes,
      now,
      now,
    ],
  );

  return {
    id,
    ...clean,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updatePublisher(
  id: string,
  draft: PublisherDraft,
): Promise<Publisher> {
  const clean = validatePublisherDraft(draft);
  const db = await getDatabase();
  const now = Date.now();

  if (clean.isActive) {
    const dup = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM publishers WHERE scope = ? AND normalized_name = ? AND is_active = 1 AND id != ?',
      [clean.scope, clean.normalizedName, id],
    );
    if (dup) {
      throw new Error(`"${clean.displayName}" already exists in this list.`);
    }
  }

  await db.runAsync(
    `UPDATE publishers
       SET display_name = ?, normalized_name = ?, gender = ?, standing = ?, group_number = ?,
           capabilities_json = ?, is_active = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    [
      clean.displayName,
      clean.normalizedName,
      clean.gender,
      clean.standing,
      clean.groupNumber,
      JSON.stringify(clean.capabilities),
      clean.isActive ? 1 : 0,
      clean.notes,
      now,
      id,
    ],
  );

  const updated = await db.getFirstAsync<PublisherRow>(
    'SELECT * FROM publishers WHERE id = ?',
    [id],
  );
  if (!updated) throw new Error('Publisher not found.');
  return mapRow(updated);
}

export async function batchInsertPublishers(
  scope: PublisherScope,
  drafts: readonly PublisherDraft[],
): Promise<{ readonly inserted: number; readonly skipped: number }> {
  const db = await getDatabase();
  let inserted = 0;
  let skipped = 0;
  const now = Date.now();

  await db.withTransactionAsync(async () => {
    for (const draft of drafts) {
      const clean = validatePublisherDraft({ ...draft, scope });
      const existing = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM publishers WHERE scope = ? AND normalized_name = ? AND is_active = 1',
        [scope, clean.normalizedName],
      );
      if (existing) {
        skipped += 1;
        continue;
      }
      await db.runAsync(
        `INSERT INTO publishers
          (id, scope, display_name, normalized_name, gender, standing, group_number, capabilities_json, is_active, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        [
          createId('pub'),
          scope,
          clean.displayName,
          clean.normalizedName,
          clean.gender,
          clean.standing,
          clean.groupNumber,
          JSON.stringify(clean.capabilities),
          clean.notes,
          now,
          now,
        ],
      );
      inserted += 1;
    }
  });

  return { inserted, skipped };
}

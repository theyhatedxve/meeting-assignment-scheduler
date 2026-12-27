import type { ThemeMode } from '../../constants/theme';
import { getDatabase } from '../database';

export interface CongregationSettings {
  readonly congregationName: string;
  readonly midweekDay: number;
  readonly weekendDay: number;
  readonly enableAuxClass: boolean;
  readonly themeMode: ThemeMode;
  readonly onboardingCompleted: boolean;
  readonly updatedAt: number;
}

interface SettingsRow {
  congregation_name: string;
  midweek_day: number;
  weekend_day: number;
  enable_aux_class: number;
  theme_mode: ThemeMode;
  onboarding_completed?: number;
  updated_at: number;
}

function mapRow(row: SettingsRow): CongregationSettings {
  return {
    congregationName: row.congregation_name,
    midweekDay: row.midweek_day,
    weekendDay: row.weekend_day,
    enableAuxClass: row.enable_aux_class === 1,
    themeMode: row.theme_mode,
    onboardingCompleted: row.onboarding_completed === 1,
    updatedAt: row.updated_at,
  };
}

export async function loadCongregationSettings(): Promise<CongregationSettings> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingsRow>(
    'SELECT * FROM congregation_settings WHERE id = 1',
  );
  if (row) return mapRow(row);

  const now = Date.now();
  await db.runAsync(
    `INSERT OR IGNORE INTO congregation_settings
      (id, congregation_name, midweek_day, weekend_day, enable_aux_class, theme_mode, onboarding_completed, updated_at)
     VALUES (1, '', 3, 7, 0, 'system', 0, ?)`,
    [now],
  );
  return {
    congregationName: '',
    midweekDay: 3,
    weekendDay: 7,
    enableAuxClass: false,
    themeMode: 'system',
    onboardingCompleted: false,
    updatedAt: now,
  };
}

export async function saveCongregationSettings(
  patch: Partial<Omit<CongregationSettings, 'updatedAt'>>,
): Promise<CongregationSettings> {
  const current = await loadCongregationSettings();
  const next: CongregationSettings = {
    congregationName: (patch.congregationName ?? current.congregationName).trim(),
    midweekDay: patch.midweekDay ?? current.midweekDay,
    weekendDay: patch.weekendDay ?? current.weekendDay,
    enableAuxClass: patch.enableAuxClass ?? current.enableAuxClass,
    themeMode: patch.themeMode ?? current.themeMode,
    onboardingCompleted: patch.onboardingCompleted ?? current.onboardingCompleted,
    updatedAt: Date.now(),
  };

  const db = await getDatabase();
  await db.runAsync(
    `UPDATE congregation_settings
       SET congregation_name = ?, midweek_day = ?, weekend_day = ?,
           enable_aux_class = ?, theme_mode = ?, onboarding_completed = ?, updated_at = ?
     WHERE id = 1`,
    [
      next.congregationName,
      next.midweekDay,
      next.weekendDay,
      next.enableAuxClass ? 1 : 0,
      next.themeMode,
      next.onboardingCompleted ? 1 : 0,
      next.updatedAt,
    ],
  );

  return next;
}

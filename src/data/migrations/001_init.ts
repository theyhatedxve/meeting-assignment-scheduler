export const MIGRATION_001_SQL = `
CREATE TABLE IF NOT EXISTS congregation_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  congregation_name TEXT NOT NULL DEFAULT '',
  midweek_day INTEGER NOT NULL DEFAULT 3 CHECK (midweek_day BETWEEN 1 AND 5),
  weekend_day INTEGER NOT NULL DEFAULT 7 CHECK (weekend_day BETWEEN 6 AND 7),
  enable_aux_class INTEGER NOT NULL DEFAULT 0 CHECK (enable_aux_class IN (0, 1)),
  theme_mode TEXT NOT NULL DEFAULT 'system' CHECK (theme_mode IN ('light', 'dark', 'system')),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS publishers (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('technical', 'midweek', 'weekend')),
  display_name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'brother' CHECK (gender IN ('brother', 'sister')),
  standing TEXT NULL CHECK (standing IS NULL OR standing IN ('unbaptized', 'baptized', 'ministerial-servant', 'elder')),
  capabilities_json TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  notes TEXT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_publishers_scope_norm_active
  ON publishers(scope, normalized_name) WHERE is_active = 1;
CREATE INDEX IF NOT EXISTS idx_publishers_norm_name
  ON publishers(normalized_name);

CREATE TABLE IF NOT EXISTS technical_schedules (
  id TEXT PRIMARY KEY,
  meeting_type TEXT NOT NULL CHECK (meeting_type IN ('midweek', 'weekend')),
  meeting_date TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  UNIQUE (meeting_type, meeting_date)
);

CREATE TABLE IF NOT EXISTS technical_assignments (
  id TEXT PRIMARY KEY,
  schedule_id TEXT NOT NULL REFERENCES technical_schedules(id) ON DELETE CASCADE,
  slot_key TEXT NOT NULL CHECK (slot_key IN (
    'mic-server-1', 'mic-server-2', 'timer',
    'microphone-adjuster', 'laptop-operator', 'sound-operator'
  )),
  publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  UNIQUE (schedule_id, slot_key)
);

CREATE INDEX IF NOT EXISTS idx_tech_assignments_pub
  ON technical_assignments(publisher_id);

CREATE TABLE IF NOT EXISTS midweek_meetings (
  id TEXT PRIMARY KEY,
  week_start_date TEXT NOT NULL UNIQUE,
  meeting_date TEXT NOT NULL,
  weekly_bible_reading TEXT NOT NULL DEFAULT '',
  opening_song TEXT NOT NULL DEFAULT '',
  middle_song TEXT NOT NULL DEFAULT '',
  closing_song TEXT NOT NULL DEFAULT '',
  chairman_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  aux_counselor_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  opening_prayer_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  closing_prayer_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  special_event TEXT NOT NULL DEFAULT 'none' CHECK (special_event IN ('none', 'co-visit', 'assembly', 'memorial')),
  notes TEXT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_midweek_meeting_date
  ON midweek_meetings(meeting_date);

CREATE TABLE IF NOT EXISTS midweek_parts (
  id TEXT PRIMARY KEY,
  midweek_meeting_id TEXT NOT NULL REFERENCES midweek_meetings(id) ON DELETE CASCADE,
  section TEXT NOT NULL CHECK (section IN ('treasures', 'ministry', 'living')),
  hall TEXT NOT NULL DEFAULT 'main' CHECK (hall IN ('main', 'aux')),
  sort_order INTEGER NOT NULL,
  title TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 5,
  study_point TEXT NULL,
  primary_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  assistant_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  is_student_part INTEGER NOT NULL DEFAULT 0 CHECK (is_student_part IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_midweek_parts_meeting
  ON midweek_parts(midweek_meeting_id, section, hall, sort_order);

CREATE TABLE IF NOT EXISTS weekend_meetings (
  id TEXT PRIMARY KEY,
  meeting_date TEXT NOT NULL UNIQUE,
  special_event TEXT NOT NULL DEFAULT 'none' CHECK (special_event IN ('none', 'co-visit', 'assembly', 'memorial')),
  chairman_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  opening_song TEXT NOT NULL DEFAULT '',
  opening_prayer_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  public_talk_theme TEXT NOT NULL DEFAULT '',
  public_talk_outline_no TEXT NOT NULL DEFAULT '',
  speaker_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  visiting_speaker_name TEXT NULL,
  visiting_congregation TEXT NULL,
  middle_song TEXT NOT NULL DEFAULT '',
  wt_study_title TEXT NOT NULL DEFAULT '',
  wt_conductor_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  wt_reader_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  closing_song TEXT NOT NULL DEFAULT '',
  closing_prayer_publisher_id TEXT NULL REFERENCES publishers(id) ON DELETE RESTRICT,
  notes TEXT NULL,
  updated_at INTEGER NOT NULL
);
`;

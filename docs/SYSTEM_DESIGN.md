# System Design — Meeting Assignments Mobile App

Date: 2026-12-27
Architecture Style: Offline-First Local Mobile Application (Single-Phone Source of Truth)

---

## 1. Real-World Business Workflow vs. Target Digitized Flow

### Current Manual / Fragmented Workflow
1. **Technical duties** (Mic 1 & 2, Timer, Adjuster, Laptop, Sound) are tracked in one app or notebook; coordinators manually count 7 days between assignments so brothers are not overworked.
2. **Midweek (OCLM) schedules** are built on a desktop web tool (like KHMS) or spreadsheets, then S-89 slips are hand-written or printed separately and photographed for Messenger.
3. **Weekend schedules** (Public Talk visiting speakers, Chairman, Watchtower Reader) live in separate notes or group chats, often causing accidental double-booking with technical duties on the same meeting day.
4. **Publisher rosters** have to be re-typed manually whenever a coordinator switches tools.

### Target Digitized Flow (This App)
1. **One Offline Android App, Three Dedicated Screens**:
   - **Technical Tab**: Pick Midweek/Weekend + Date -> Assign 6 slots with automatic **7-day cooldown** enforcement, standing checks, and rotation hints.
   - **Midweek Tab (KHMS-style)**: Pick Week or Month -> Edit Main Hall (+ optional Auxiliary Class) OCLM parts -> Auto-generate **S-140 monthly schedule** and **S-89 student assignment slips** as PNG or PDF.
   - **Weekend Tab**: Pick Weekend Date -> Set Chairman, Prayers, Public Talk (Local or Visiting Speaker + Congregation), Watchtower Conductor & Reader, or mark a Special Event (CO Visit / Assembly / Memorial).
2. **Separate Publisher Lists with Smart Auto-Import**:
   - Each screen owns its own publisher list (`technical`, `midweek`, `weekend`), managed in the **Publishers** tab.
   - Coordinators can bulk-import names offline from **CSV, PNG (on-device OCR), or PDF** files and review them before saving.
3. **Cross-Screen Soft Conflict Guard**:
   - Even though publisher lists are separate per screen, the app matches normalized names on the same meeting date to show a **soft warning** (e.g., *"Juan Dela Cruz also has Bible Reading on this date — Assign anyway?"*).
4. **Instant Messenger & Print Sharing**:
   - One tap opens a clean, theme-independent light **PNG Preview** (for Messenger) or **PDF Export** (for printing/archiving) via Android Share.

---

## 2. Core Tech Stack Overview

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Expo SDK 58 + React Native 0.88 + TypeScript | Cross-platform mobile runtime (Android-first) |
| **Navigation** | Expo Router (file-based in `src/app/`) | 5 Bottom Tabs + Stack screens for Previews & Imports |
| **Styling** | NativeWind v4 (Tailwind CSS) + Lucide Icons | Calm Console / Dark Console design system |
| **Local Database** | `expo-sqlite` (SQLite 3, WAL mode) | 100% offline ACID relational storage |
| **PNG Export** | `react-native-view-shot` + `expo-sharing` / `expo-file-system` | Full-height unclipped PNG capture & Android Share/Save |
| **PDF Export** | `expo-print` + `expo-sharing` | S-140 Monthly Midweek, Weekend, Technical, and 4-up S-89 PDFs |
| **Offline Import** | `expo-document-picker` + JS CSV parser + On-Device ML Kit OCR + local PDF text reader | Automatic publisher list import from CSV, PNG, and PDF without internet |

---

## 3. Complete Database Schema (SQLite)

```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at INTEGER NOT NULL
);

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
  meeting_date TEXT NOT NULL, -- YYYY-MM-DD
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
  week_start_date TEXT NOT NULL UNIQUE, -- Monday YYYY-MM-DD
  meeting_date TEXT NOT NULL,           -- Actual meeting day YYYY-MM-DD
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
  meeting_date TEXT NOT NULL UNIQUE, -- YYYY-MM-DD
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
```

---

## 4. Business Rules, Invariants, and Edge-Case Handling

### Technical Assignments (Strict Rules — Ported from JW-Timer)
1. **Six Fixed Slots**: `mic-server-1`, `mic-server-2`, `timer`, `microphone-adjuster`, `laptop-operator`, `sound-operator`.
2. **One Task Per Meeting**: A publisher cannot hold two slots in the same dated meeting (including both Mic 1 and Mic 2).
3. **Strict 7-Day Cooldown**: A publisher cannot be assigned to any Technical task if they hold another Technical task less than 7 calendar days before or after `meeting_date` (across both Midweek and Weekend technical schedules). Exactly 7 days apart is allowed.
4. **Standing Matrix**:
   - Mic Server 1 & 2: `ministerial-servant`, `baptized`, `unbaptized` (or unset standing).
   - Timer, Adjuster, Laptop, Sound: `ministerial-servant`, `baptized` (or unset standing).
5. **Rotation Recommendation**: Eligible publishers whose most recent prior Technical task differs from the current slot (treating Mic 1 & Mic 2 as the same task kind) are tagged **Recommended**.
6. **Empty Slots Valid**: Unassigned slots are valid and render as **Not assigned**.

### Cross-Screen Soft Conflict Rule
- Because `publishers` are scoped separately per screen (`technical`, `midweek`, `weekend`), the conflict engine normalizes names (`name.trim().toLowerCase().replace(/\s+/g, ' ')`).
- If a publisher selected for a Technical task on `YYYY-MM-DD` matches a publisher assigned to a Midweek or Weekend stage part on that exact `YYYY-MM-DD`, the UI displays a clear **Soft Warning** banner naming the conflicting part and lets the coordinator choose **Assign Anyway** or **Cancel**.
- The same soft warning appears in Midweek/Weekend pickers if the person already holds a Technical task or another speaking part on that date.

### Midweek (OCLM / KHMS) Rules
- **Auxiliary Class**: Controlled by `congregation_settings.enable_aux_class`. When enabled, Bible Reading and Apply Yourself student parts can have parallel `aux` hall rows and generate Auxiliary Class S-89 slips.
- **Special Events**:
  - `assembly`: Marks the week as *"No Midweek Meeting — Circuit Assembly / Regional Convention"*; hides parts in export.
  - `co-visit`: Keeps Treasures & Ministry, replaces Congregation Bible Study with the 30-min Circuit Overseer Service Talk.
  - `memorial`: Allows custom note / adjusted schedule.
- **S-89 Slips**: Every `midweek_parts` row where `is_student_part = 1` (Bible Reading + Apply Yourself parts) can be exported individually as a PNG/PDF slip or batched into a printable 4-up PDF sheet.

### Weekend Rules
- **Local vs. Visiting Speaker**: A Public Talk uses either `speaker_publisher_id` (from the `weekend` publisher list) OR `visiting_speaker_name` + `visiting_congregation` (free text). Setting one clears the other.
- **Special Events**: `assembly` or `memorial` replaces the standard program block with a clean notice banner on the exported schedule.

### Publisher Auto-Import Edge Cases (CSV / PNG / PDF)
- **No Blind Writes**: Every CSV, PNG (OCR), or PDF import lands on an editable **Review Imported Publishers** screen first.
- **Noise Filtering**: OCR/PDF lines containing only numbers, dates, headers (e.g., `"Page 1"`, `"Schedule"`, `"Microphone"`), or fewer than 2 letters are auto-unchecked (user can still re-check them).
- **Deduplication**: Existing active publishers in the target scope with the same `normalized_name` are flagged **Already exists** and skipped by default.
- **Deactivation vs. Deletion**: Publishers referenced by any past schedule cannot be hard-deleted (`ON DELETE RESTRICT`); they are deactivated (`is_active = 0`) so historical schedules keep their names intact.

---

## 5. Security & Data Consistency Constraints (ACID / PoLP)

- **Principle of Least Privilege (PoLP)**:
  - **Zero Network Permissions**: No internet permission is required for core app usage; all storage, OCR, and PDF/PNG generation run locally.
  - **Scoped File Access**: Uses Android Storage Access Framework (`expo-document-picker` / `expo-sharing`) instead of broad external-storage read/write permissions.
- **ACID Compliance**:
  - Foreign keys enforced (`PRAGMA foreign_keys = ON`).
  - Multi-row saves (Technical 6 slots, Midweek meeting + parts, Batch Publisher Import, JSON Backup Restore) execute inside a single SQLite transaction (`BEGIN ... COMMIT`, automatic `ROLLBACK` on any error).
  - JSON Backup Restore validates the entire JSON schema *before* touching SQLite, and replaces data atomically inside one transaction so a broken file never wipes existing records.

---

## 6. Unresolved Business / Domain Questions

| # | Question | Default Assumption for V1 | Impact |
| :--- | :--- | :--- | :--- |
| 1 | Should S-89 slips support non-English languages (e.g., Tagalog / Cebuano) in V1? | English labels first, with all slip strings isolated in `src/constants/strings/` for easy localization later. | Low (easy to add locale map later) |
| 2 | Should Midweek parts pre-fill with a standard OCLM template when opening a new week? | Yes — auto-populate standard Treasures (3 parts), Apply Yourself (3 student slots), and Living as Christians (1 talk + CBS) so the user can edit immediately. | High UX win |
| 3 | Should a single JSON backup include all 3 screens + all 3 publisher lists + settings? | Yes — one complete `meeting-assignments-backup-v1.json` snapshot restores the entire app state cleanly. | High reliability |

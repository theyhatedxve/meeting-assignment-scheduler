# Technical Plan — Meeting Assignments Mobile App

Date: 2026-12-27
Project Folder: `D:\devdeybOs\App-Project-to-build\Meeting-Assignment\meeting-assignments`
Platform: Android-first (Expo SDK 58 / React Native 0.88 / TypeScript)
Connectivity: **100% Offline, Local-Only Phone Storage (SQLite)**

---

## 1. Technical Architecture & Directory Structure

This app is a standalone, purely offline mobile application. It has **no remote server, no online database, and no user accounts**. All business logic and SQLite persistence run locally on the phone, cleanly separated into `src/domain`, `src/data`, `src/services`, and `src/ui` (plus `src/app` for Expo Router screens).

```text
meeting-assignments/
├── app.json                          # Expo config & native plugins (SQLite, Print, OCR, FileSystem)
├── package.json                      # Dependencies installed via `npx expo install`
├── tsconfig.json                     # Strict TypeScript config
├── tailwind.config.js                # NativeWind v4 Calm Console / Dark Console tokens
├── docs/                             # 6 Spec-Driven Development (SDD) documents
│   ├── TECHNICAL_PLAN.md
│   ├── SYSTEM_DESIGN.md
│   ├── SCREEN_FLOWS.md
│   ├── design_guidelines.md
│   ├── API.md
│   └── CI_CD_ROADMAP.md
├── src/
│   ├── app/                          # Expo Router file-based routes ONLY
│   │   ├── _layout.tsx               # Root layout: DB bootstrap, ThemeProvider, SafeArea
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx           # 5 Bottom Tabs: Technical, Midweek, Weekend, Publishers, Settings
│   │   │   ├── technical.tsx         # Weekly Technical Assignments (JW-Timer 6-slot model)
│   │   │   ├── midweek.tsx           # KHMS-style Midweek (OCLM) Weekly/Monthly Scheduler
│   │   │   ├── weekend.tsx           # Weekend Meeting (Public Talk + Watchtower) Scheduler
│   │   │   ├── publishers.tsx        # Segmented Publisher Lists (Technical / Midweek / Weekend)
│   │   │   └── settings.tsx          # Congregation Profile, Theme, JSON Backup/Restore, Reset
│   │   ├── preview/
│   │   │   ├── technical.tsx         # PNG & PDF preview + Save/Share for Technical Schedule
│   │   │   ├── midweek.tsx           # Monthly/Weekly S-140 preview + S-89 slips PNG/PDF export
│   │   │   └── weekend.tsx           # Weekend Schedule PNG & PDF preview + Save/Share
│   │   └── import/
│   │       └── publishers.tsx        # CSV / PNG (OCR) / PDF Publisher Import + Review screen
│   ├── domain/                       # Pure TypeScript rules (zero React / SQLite imports)
│   │   ├── common/                   # Calendar dates, normalized name matching, IDs
│   │   ├── publishers/               # Scoped publisher validation, standings, capabilities
│   │   ├── technical/                # 6 task slots, 7-day cooldown, rotation recommendations
│   │   ├── midweek/                  # OCLM sections, Main/Aux hall rules, S-89 slip builder
│   │   ├── weekend/                  # Public Talk, Watchtower, Special Event rules
│   │   ├── conflicts/                # Cross-screen same-day soft-warning matcher
│   │   ├── imports/                  # CSV parser, OCR/PDF text-to-name extractor & deduplicator
│   │   └── backup/                   # Versioned JSON backup schema validation
│   ├── data/                         # Local SQLite persistence (`expo-sqlite`)
│   │   ├── database.ts               # Connection lifecycle, WAL mode, FK enforcement
│   │   ├── migrations/               # Ordered, immutable SQL migrations (001_init.ts, ...)
│   │   └── repositories/             # One repository per aggregate
│   │       ├── congregationRepo.ts
│   │       ├── publisherRepo.ts
│   │       ├── technicalScheduleRepo.ts
│   │       ├── midweekScheduleRepo.ts
│   │       ├── weekendScheduleRepo.ts
│   │       └── backupRepo.ts
│   ├── services/                     # Orchestration & native device bridges
│   │   ├── technicalService.ts       # Transactional save + conflict evaluation
│   │   ├── midweekService.ts         # Weekly/monthly OCLM save + S-89 generation
│   │   ├── weekendService.ts         # Weekend program save + special event handling
│   │   ├── publisherImportService.ts # File picker -> CSV/PDF/PNG OCR -> preview -> batch insert
│   │   ├── exportService.ts          # HTML-to-PDF (`expo-print`), View-to-PNG (`react-native-view-shot`), Share (`expo-sharing`)
│   │   └── backupService.ts          # JSON export/import with atomic SQLite transaction
│   ├── state/                        # Lightweight single-source-of-truth React Context / hooks
│   │   ├── ThemeContext.tsx          # Light / Dark Calm Console tokens
│   │   └── AppRefreshContext.tsx     # Cross-tab invalidation bus after DB mutations
│   ├── components/                   # Reusable, accessible UI building blocks
│   │   ├── common/                   # AppScreen, AppButton, AppCard, AppInput, DateDialog, ConflictBanner
│   │   ├── technical/                # SlotRow, TechnicalPublisherModal
│   │   ├── midweek/                  # MidweekPartRow, StudentPartEditor, HallToggle, S89SlipCard
│   │   ├── weekend/                  # PublicTalkCard, WatchtowerCard, SpecialEventSelector
│   │   └── export/                   # Off-screen / printable PNG & HTML templates
│   └── constants/                    # Strings, theme palettes, default OCLM templates
└── tests/                            # Pure Node (`tsx --test`) unit & integration tests
    ├── technical.test.ts
    ├── midweek.test.ts
    ├── weekend.test.ts
    ├── conflicts.test.ts
    ├── publisherImport.test.ts
    └── backup.test.ts
```

---

## 2. Module Scaffolding Breakdown

| Module | Responsibility | Key Files |
| :--- | :--- | :--- |
| **Core & Settings** | Congregation name, default meeting days (e.g., Wed/Sun), Auxiliary Class toggle, theme mode, JSON backup/restore. | `congregationRepo.ts`, `backupService.ts`, `settings.tsx` |
| **Publishers (Scoped)** | Separate publisher rosters for `technical`, `midweek`, and `weekend` scopes; add, rename, edit standing/gender/capabilities, deactivate (never hard-delete history). | `publisherRepo.ts`, `publishers.tsx` |
| **Publisher Auto-Import** | Offline import from **CSV**, **PNG** (on-device ML Kit OCR), and **PDF** (local text extraction / OCR) into a chosen scope, with a mandatory Review & Deduplicate step. | `publisherImportService.ts`, `imports/`, `import/publishers.tsx` |
| **Technical Assignments** | JW-Timer 6-slot weekly editor (Midweek/Weekend dated), strict 7-day cooldown, standing rules, task rotation suggestions, cross-screen soft warnings. | `technical/`, `technicalService.ts`, `technical.tsx` |
| **Midweek Scheduler (KHMS)** | Full OCLM weekly/monthly editor (Main Hall + optional Auxiliary Class), dynamic Apply Yourself & Living as Christians parts, CBS Conductor/Reader, S-140 & S-89 output. | `midweek/`, `midweekService.ts`, `midweek.tsx` |
| **Weekend Scheduler** | Chairman, Prayers, Songs, Public Talk (Theme, Outline #, Speaker + Visiting Congregation), Watchtower Conductor & Reader, Special Event overrides. | `weekend/`, `weekendService.ts`, `weekend.tsx` |
| **Export & Share Engine** | Renders identical schedule cards to **PNG** (Messenger-ready) and **PDF** (S-140 monthly, Weekend, Technical, and 1-up / 4-up printable **S-89 slips**), then opens Android Share / Save. | `exportService.ts`, `components/export/`, `preview/*` |

---

## 3. Design Patterns & Principle Enforcement

- **SOLID**:
  - *Single Responsibility*: `src/domain/*` computes eligibility, cooldowns, and validations; `src/data/*` executes SQL; `src/services/*` coordinates transactions and file exports; `src/app/*` renders UI only.
  - *Open/Closed*: Schedule export templates (Technical, S-140 Midweek, Weekend, S-89 Slips) implement one shared `ExportDocumentBuilder<T>` interface so adding a new template never modifies the export runner.
  - *Dependency Inversion*: Domain rules accept plain TypeScript interfaces and repositories—never direct `expo-sqlite` handles—making every rule unit-testable in milliseconds without an emulator.
- **DRY**: Shared date helpers (`YYYY-MM-DD` calendar math), shared `PublisherPickerModal`, shared `ConflictBanner`, and one reusable `AppScreen` / `AppButton` / `AppCard` primitive library.
- **KISS**: Prefer composition of small functional components and plain SQL queries over heavy ORMs or complex state libraries (no Redux/MobX needed).
- **ACID & Single Source of Truth**: Every schedule save, publisher batch import, and JSON backup restore runs inside an explicit SQLite `withTransactionAsync` block. UI reads directly from repository queries triggered by a lightweight revision counter (`AppRefreshContext`).

---

## 4. Full List of Database Entities

All tables live in local `meeting_assignments.db` (`expo-sqlite` with `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`).

1. **`congregation_settings`** (Singleton row `id = 1`)
   - `id` (INTEGER PK, CHECK `id = 1`)
   - `congregation_name` (TEXT NOT NULL)
   - `midweek_day` (INTEGER NOT NULL, 1=Mon..5=Fri, default 3=Wed)
   - `weekend_day` (INTEGER NOT NULL, 6=Sat..7=Sun, default 7=Sun)
   - `enable_aux_class` (INTEGER NOT NULL DEFAULT 0)
   - `theme_mode` (TEXT NOT NULL DEFAULT `'system'`, `'light'|'dark'|'system'`)
   - `updated_at` (INTEGER NOT NULL)

2. **`publishers`** (Scoped per screen: `'technical' | 'midweek' | 'weekend'`)
   - `id` (TEXT PK, UUID v4)
   - `scope` (TEXT NOT NULL, CHECK IN `('technical','midweek','weekend')`)
   - `display_name` (TEXT NOT NULL)
   - `normalized_name` (TEXT NOT NULL — trimmed lowercase for cross-screen conflict matching & dedupe)
   - `gender` (TEXT NOT NULL DEFAULT `'brother'`, `'brother'|'sister'`)
   - `standing` (TEXT NULL — `'unbaptized'|'baptized'|'ministerial-servant'|'elder'`)
   - `capabilities_json` (TEXT NOT NULL DEFAULT `'{}'` — e.g., `{ chairman, prayer, bibleReading, studentTalk, assistant, cbsConductor, cbsReader, wtConductor, wtReader, publicTalk }`)
   - `is_active` (INTEGER NOT NULL DEFAULT 1)
   - `notes` (TEXT NULL)
   - `created_at` (INTEGER NOT NULL)
   - `updated_at` (INTEGER NOT NULL)

3. **`technical_schedules`**
   - `id` (TEXT PK)
   - `meeting_type` (TEXT NOT NULL, `'midweek'|'weekend'`)
   - `meeting_date` (TEXT NOT NULL, `YYYY-MM-DD`)
   - `revision` (INTEGER NOT NULL DEFAULT 1)
   - `updated_at` (INTEGER NOT NULL)
   - UNIQUE(`meeting_type`, `meeting_date`)

4. **`technical_assignments`** (6 slots per technical schedule)
   - `id` (TEXT PK)
   - `schedule_id` (TEXT NOT NULL FK -> `technical_schedules.id` ON DELETE CASCADE)
   - `slot_key` (TEXT NOT NULL, `'mic-server-1'|'mic-server-2'|'timer'|'microphone-adjuster'|'laptop-operator'|'sound-operator'`)
   - `publisher_id` (TEXT NULL FK -> `publishers.id` ON DELETE RESTRICT)
   - UNIQUE(`schedule_id`, `slot_key`)

5. **`midweek_meetings`** (One row per week)
   - `id` (TEXT PK)
   - `week_start_date` (TEXT NOT NULL, Monday `YYYY-MM-DD`, UNIQUE)
   - `meeting_date` (TEXT NOT NULL, `YYYY-MM-DD`)
   - `weekly_bible_reading` (TEXT NOT NULL DEFAULT `''`)
   - `opening_song` (TEXT NOT NULL DEFAULT `''`)
   - `middle_song` (TEXT NOT NULL DEFAULT `''`)
   - `closing_song` (TEXT NOT NULL DEFAULT `''`)
   - `chairman_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `aux_counselor_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `opening_prayer_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `closing_prayer_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `special_event` (TEXT NOT NULL DEFAULT `'none'`, `'none'|'co-visit'|'assembly'|'memorial'`)
   - `notes` (TEXT NULL)
   - `updated_at` (INTEGER NOT NULL)

6. **`midweek_parts`** (Dynamic OCLM parts for Treasures, Apply Yourself, Living as Christians)
   - `id` (TEXT PK)
   - `midweek_meeting_id` (TEXT NOT NULL FK -> `midweek_meetings.id` ON DELETE CASCADE)
   - `section` (TEXT NOT NULL, `'treasures'|'ministry'|'living'`)
   - `hall` (TEXT NOT NULL DEFAULT `'main'`, `'main'|'aux'`)
   - `sort_order` (INTEGER NOT NULL)
   - `title` (TEXT NOT NULL)
   - `duration_minutes` (INTEGER NOT NULL DEFAULT 5)
   - `study_point` (TEXT NULL — e.g., `"th study 10"`)
   - `primary_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `assistant_publisher_id` (TEXT NULL FK -> `publishers.id`) — used for Ministry assistant or CBS Reader
   - `is_student_part` (INTEGER NOT NULL DEFAULT 0 — flags S-89 slip generation)

7. **`weekend_meetings`** (One row per weekend date)
   - `id` (TEXT PK)
   - `meeting_date` (TEXT NOT NULL, `YYYY-MM-DD`, UNIQUE)
   - `special_event` (TEXT NOT NULL DEFAULT `'none'`, `'none'|'co-visit'|'assembly'|'memorial'`)
   - `chairman_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `opening_song` (TEXT NOT NULL DEFAULT `''`)
   - `opening_prayer_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `public_talk_theme` (TEXT NOT NULL DEFAULT `''`)
   - `public_talk_outline_no` (TEXT NOT NULL DEFAULT `''`)
   - `speaker_publisher_id` (TEXT NULL FK -> `publishers.id`) — for local speaker
   - `visiting_speaker_name` (TEXT NULL) — for guest speaker not in local roster
   - `visiting_congregation` (TEXT NULL)
   - `middle_song` (TEXT NOT NULL DEFAULT `''`)
   - `wt_study_title` (TEXT NOT NULL DEFAULT `''`)
   - `wt_conductor_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `wt_reader_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `closing_song` (TEXT NOT NULL DEFAULT `''`)
   - `closing_prayer_publisher_id` (TEXT NULL FK -> `publishers.id`)
   - `notes` (TEXT NULL)
   - `updated_at` (INTEGER NOT NULL)

8. **`schema_migrations`** (Tracks applied migration versions & checksums)
   - `version` (INTEGER PK)
   - `name` (TEXT NOT NULL)
   - `applied_at` (INTEGER NOT NULL)

---

## 5. Data Flow Strategy

- **Read Path**: Screen mounts or date/month changes -> Custom hook (e.g., `useTechnicalSchedule(date)`) queries Service -> Repository reads SQLite -> Domain computes eligibility/conflicts -> UI renders.
- **Write Path**: User edits draft in local component state (unsaved-change guard active) -> Taps Save -> Domain validates invariants -> Service opens SQLite transaction -> Writes rows -> Bumps `AppRefreshContext` revision -> Other tabs re-read fresh data on focus.
- **Cross-Screen Conflict Check**: When opening any publisher picker for date `D`, `conflictService` queries all 3 tables for date `D` and matches `normalized_name`.
  - Technical screen: blocks if Technical 7-day cooldown fails; shows **amber soft warning** (override allowed) if publisher has a Midweek/Weekend stage part on date `D`.
  - Midweek/Weekend screens: shows **amber soft warning** (override allowed) if publisher has a Technical task on date `D` or already has another part that day.

---

## 6. Sequenced Implementation Backlog

- **Phase 0 — Project Foundation & Tooling**: Convert entry to TypeScript + Expo Router, install SDK 58 packages (`expo-sqlite`, `nativewind`, `lucide-react-native`, `expo-print`, `expo-sharing`, `expo-document-picker`, `expo-file-system`, `react-native-view-shot`, on-device OCR plugin), configure Calm Console / Dark Console theme tokens, and verify `tsc --noEmit` + `tsx --test`.
- **Phase 1 — Database, Settings & Scoped Publishers**: Implement SQLite migrations (`001_init`), `congregation_settings`, `publishers` CRUD for all 3 scopes (`technical`, `midweek`, `weekend`), deactivate-without-deleting-history, and Settings screen.
- **Phase 2 — Publisher Auto-Import (CSV / PNG / PDF)**: Build offline CSV parser, on-device PNG OCR extractor, offline PDF text extractor, deduplication/review UI, and transactional batch import.
- **Phase 3 — Weekly Technical Assignments Screen**: Port JW-Timer's 6-slot domain rules (7-day cooldown, standing matrix, rotation recommendations, same-day soft warning), date/type selector, and PNG/PDF export.
- **Phase 4 — KHMS Midweek Meeting Scheduler Screen**: Build weekly/monthly OCLM editor (Main Hall + optional Auxiliary Class, dynamic parts, study points, CBS Conductor/Reader), last-assigned indicators, S-140 monthly PNG/PDF export, and individual/4-up **S-89 slip** PNG/PDF export.
- **Phase 5 — Weekend Meeting Scheduler Screen**: Build Weekend editor (Chairman, Prayers, Songs, Public Talk with Local/Visiting Speaker, Watchtower Conductor/Reader, Special Event modes) + PNG/PDF export.
- **Phase 6 — Local JSON Backup/Restore & Release Polish**: Build versioned JSON backup/restore with atomic rollback, App Reset, accessibility pass (TalkBack, 48dp targets, text scaling), and signed Android APK release build.

---

## 7. Assumptions & Constraints (Out of Scope)

- **Strictly Out of Scope**: Cloud sync, online databases (Firebase/Supabase), user login/accounts, LAN/Wi-Fi pairing, `.jwtschedule` view-only receiving inbox, live countdown timer (remains in JW-Timer), and automatic JW.org web scraping (app works 100% offline; users enter or copy/paste weekly workbook titles).
- **Platform Constraint**: On-device PNG/PDF OCR requires an Expo **Development Build** (`npx expo run:android` or EAS Build)—it cannot run inside stock Expo Go.
- **Timezone Constraint**: All cooldown math uses calendar dates (`YYYY-MM-DD`), never elapsed hours or UTC timestamps, preventing off-by-one bugs.

---

## 8. Testing Strategy

- **Unit Tests (`tsx --test` in `tests/`)**:
  - Technical 6-slot validation, 7-day cooldown boundary (6 days blocked, 7 days allowed), standing restrictions, rotation recommendations.
  - Cross-screen `normalized_name` soft-conflict matching.
  - OCLM Midweek part ordering, Auxiliary Class toggling, and S-89 slip data projection.
  - Weekend visiting speaker vs. local speaker validation & Special Event defaults.
  - CSV parser & OCR/PDF raw-text name cleaning + deduplication.
  - JSON backup schema validation & malformed file rejection.
- **Integration Tests**: In-memory / temp SQLite migration + repository round-trip tests (save, update, deactivate publisher, backup export & restore).
- **Manual Device Verification (Android)**: Light/Dark themes, large system font scaling, keyboard avoidance, PNG clarity in Messenger, PDF print preview (S-140 & 4-up S-89), and offline CSV/PNG/PDF publisher import with Airplane Mode enabled.

---

## 9. Deployment & Packaging Strategy

- **Local Development**: `npx expo run:android --device` (Dev Client with native SQLite, Print, ViewShot, and OCR modules).
- **Release Packaging**: Signed Android APK / AAB built locally via Gradle (`./gradlew assembleRelease`) or via EAS Build (`npx eas-cli@latest build --platform android --profile production`).
- **Distribution**: Direct APK sideloading to personal Android device(s) or internal testing track—no backend hosting required.

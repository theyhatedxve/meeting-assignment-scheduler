# Local Service & Module API — Meeting Assignments Mobile App

Date: 2026-12-27
Note: Because this app is **100% offline with zero online backend**, this document specifies the **internal TypeScript Service APIs**, local SQLite mutation contracts, native device bridges, and build-time environment variables.

---

## 1. Environment & Build Configuration References

No runtime API keys or remote URLs exist. Build-time configuration lives in `app.json` / `eas.json` (and optional `.env.local` for local build flags):

| Variable / Config Key | Default | Purpose |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_APP_ENV` | `development` | Identifies `development` vs. `production` build label in Settings |
| `expo.android.package` | `com.devdeyb.meetingassignments` | Unique Android application ID |
| `expo.version` | `1.0.0` | Semantic app version shown in Settings & JSON backups |
| `DB_NAME` (constant) | `meeting_assignments.db` | Local SQLite database filename |
| `BACKUP_FORMAT_VERSION` | `1` | Version tag embedded in exported JSON backup files |

---

## 2. Internal Service Endpoints (By Module)

### A. Settings & Congregation Module (`src/services/settingsService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read** | `getSettings(): Promise<CongregationSettings>` | Returns singleton congregation settings (auto-creates defaults if missing). | `src/data/repositories/congregationRepo.ts` |
| **Mutate** | `updateSettings(patch: Partial<CongregationSettings>): Promise<CongregationSettings>` | Updates congregation name, meeting days, Auxiliary Class flag, or theme mode. | `src/data/repositories/congregationRepo.ts` |

### B. Scoped Publishers Module (`src/services/publisherService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read** | `listPublishers(scope: PublisherScope, includeInactive?: boolean): Promise<Publisher[]>` | Lists publishers for `'technical'`, `'midweek'`, or `'weekend'`. | `src/data/repositories/publisherRepo.ts` |
| **Mutate** | `createPublisher(draft: PublisherDraft): Promise<Publisher>` | Validates name, computes `normalized_name`, checks active duplicate in scope, inserts row. | `src/domain/publishers/validation.ts` |
| **Mutate** | `updatePublisher(id: string, patch: PublisherPatch): Promise<Publisher>` | Renames publisher, updates standing/gender/capabilities, or toggles `is_active`. | `src/data/repositories/publisherRepo.ts` |
| **Mutate** | `deactivatePublisher(id: string): Promise<void>` | Marks `is_active = 0` without breaking historical schedule references. | `src/data/repositories/publisherRepo.ts` |

### C. Publisher Auto-Import Module (`src/services/publisherImportService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read/Parse** | `extractFromCsv(fileUri: string, targetScope: PublisherScope): Promise<ImportCandidate[]>` | Reads UTF-8 CSV locally, parses columns, flags duplicates & invalid rows. | `src/domain/imports/csvParser.ts` |
| **Read/Parse** | `extractFromImageOcr(fileUri: string, targetScope: PublisherScope): Promise<ImportCandidate[]>` | Runs on-device ML Kit OCR on PNG/JPG, filters header/date noise, flags duplicates. | `src/domain/imports/textNameExtractor.ts` |
| **Read/Parse** | `extractFromPdf(fileUri: string, targetScope: PublisherScope): Promise<ImportCandidate[]>` | Extracts text locally from PDF (with OCR fallback for scanned pages), flags duplicates. | `src/domain/imports/textNameExtractor.ts` |
| **Mutate** | `commitImportedPublishers(scope: PublisherScope, approved: PublisherDraft[]): Promise<ImportResult>` | Inserts all user-confirmed publishers in one atomic SQLite transaction. | `src/data/repositories/publisherRepo.ts` |

### D. Technical Assignments Module (`src/services/technicalService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read** | `getTechnicalSchedule(meetingType, meetingDate): Promise<TechnicalSchedule>` | Loads saved 6-slot schedule or empty draft for date. | `src/data/repositories/technicalScheduleRepo.ts` |
| **Read** | `getSlotCandidates(meetingType, meetingDate, slotKey): Promise<TechnicalCandidate[]>` | Computes 7-day cooldown, standing eligibility, rotation recommendations, and cross-screen soft warnings. | `src/domain/technical/assignments.ts` |
| **Mutate** | `saveTechnicalSchedule(draft: TechnicalScheduleDraft): Promise<TechnicalSchedule>` | Validates 6 slots, uniqueness, and 7-day cooldown; upserts schedule + 6 slot rows in one transaction. | `src/data/repositories/technicalScheduleRepo.ts` |

### E. Midweek (KHMS) Module (`src/services/midweekService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read** | `getMidweekWeek(weekStartDate: string): Promise<MidweekMeetingWithParts>` | Loads week or seeds default OCLM template parts. | `src/data/repositories/midweekScheduleRepo.ts` |
| **Read** | `getMidweekMonth(year: number, month: number): Promise<MidweekMeetingWithParts[]>` | Loads all 4–5 weeks in a calendar month for Month Overview & S-140 export. | `src/data/repositories/midweekScheduleRepo.ts` |
| **Read** | `getMidweekCandidates(meetingDate: string, filter?): Promise<StageCandidate[]>` | Lists `midweek` publishers with last-assigned date and same-day soft conflict info. | `src/domain/conflicts/sameDayConflicts.ts` |
| **Mutate** | `saveMidweekWeek(draft: MidweekMeetingDraft): Promise<MidweekMeetingWithParts>` | Upserts `midweek_meetings` and replaces `midweek_parts` atomically in one transaction. | `src/data/repositories/midweekScheduleRepo.ts` |

### F. Weekend Module (`src/services/weekendService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Read** | `getWeekendMeeting(meetingDate: string): Promise<WeekendMeeting>` | Loads weekend schedule or empty draft. | `src/data/repositories/weekendScheduleRepo.ts` |
| **Read** | `getWeekendCandidates(meetingDate: string): Promise<StageCandidate[]>` | Lists `weekend` publishers with last-assigned date and same-day soft conflict info. | `src/domain/conflicts/sameDayConflicts.ts` |
| **Mutate** | `saveWeekendMeeting(draft: WeekendMeetingDraft): Promise<WeekendMeeting>` | Enforces local-vs-visiting speaker exclusivity; upserts weekend row atomically. | `src/data/repositories/weekendScheduleRepo.ts` |

### G. Export & Backup Module (`src/services/exportService.ts`, `src/services/backupService.ts`)

| Operation | Signature | Description | Source Mapping |
| :--- | :--- | :--- | :--- |
| **Export** | `captureViewToPng(viewRef): Promise<string>` | Captures full-height light-surface React view to a temporary PNG file URI. | `react-native-view-shot` |
| **Export** | `generateSchedulePdf(html: string, filename: string): Promise<string>` | Generates printable PDF (S-140, Weekend, Technical, or 1-up/4-up S-89 slips). | `expo-print` |
| **Share** | `shareFile(fileUri: string, mimeType: string): Promise<'shared' | 'cancelled'>` | Opens Android Share sheet (Messenger, etc.) and treats dismissal neutrally. | `expo-sharing` |
| **Backup** | `exportJsonBackup(): Promise<string>` | Serializes all tables into `meeting-assignments-backup-YYYY-MM-DD.json` and opens Share/Save. | `src/data/repositories/backupRepo.ts` |
| **Restore** | `restoreJsonBackup(fileUri: string): Promise<RestoreSummary>` | Validates full JSON backup schema first, then atomically replaces all tables in one SQLite transaction. | `src/domain/backup/schema.ts` |
| **Reset** | `resetAllLocalData(): Promise<void>` | Clears all schedules and publishers and resets settings to defaults in one transaction. | `src/data/repositories/backupRepo.ts` |

---

## 3. Mutating Side-Effects Checklist

Every mutating service method **must** satisfy these side-effect guarantees:

| Mutation | Transaction | Validation First | UI Refresh Bus | Preserves History |
| :--- | :---: | :---: | :---: | :---: |
| `createPublisher` / `updatePublisher` | Yes | Yes | Bumps `publishers` revision | Yes (recomputes `normalized_name`) |
| `deactivatePublisher` | Yes | Yes | Bumps `publishers` revision | Yes (never deletes past schedules) |
| `commitImportedPublishers` | Yes (all-or-nothing) | Yes (skips active dupes) | Bumps `publishers` revision | Yes |
| `saveTechnicalSchedule` | Yes | Yes (7-day & unique slot) | Bumps `technical` + `conflicts` | Increments `revision` |
| `saveMidweekWeek` | Yes | Yes | Bumps `midweek` + `conflicts` | Preserves unchanged weeks |
| `saveWeekendMeeting` | Yes | Yes (speaker exclusivity) | Bumps `weekend` + `conflicts` | Preserves unchanged weekends |
| `restoreJsonBackup` | Yes (all-or-nothing) | Strict schema check before wipe | Bumps `all` revisions | Rollback on any error |
| `resetAllLocalData` | Yes | Requires double confirmation in UI | Bumps `all` revisions | Intentional full wipe |

---

## 4. Known Issues & Maintenance Rules

1. **Expo Go Limitation**: `expo-sqlite` works in Expo Go, but on-device OCR (ML Kit) requires an Expo Development Build (`npx expo run:android`). Keep the OCR adapter behind an interface (`OcrEngine`) so unit tests and fallback paths never crash if native OCR isn't linked.
2. **Never Edit Applied Migrations**: Once `001_init.ts` ships on a real phone, all future schema changes must go into `002_*.ts`, `003_*.ts`, etc.
3. **Temp Export Cleanup**: Temporary PNG/PDF files written to `FileSystem.cacheDirectory` should be cleaned up on app startup so cache storage does not grow indefinitely.

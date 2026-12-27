# Screen Flows — Meeting Assignments Mobile App

Date: 2026-12-27
Navigation Framework: Expo Router (`src/app/`)

---

## 1. Route Map & Screen Hierarchy

```text
Root Stack (`src/app/_layout.tsx`)
├── (tabs) — Bottom Tab Navigator (`src/app/(tabs)/_layout.tsx`)
│   ├── /(tabs)/technical          # Tab 1: Weekly Technical Assignments (JW-Timer 6-slot)
│   ├── /(tabs)/midweek            # Tab 2: KHMS Midweek (OCLM) Meeting Scheduler
│   ├── /(tabs)/weekend            # Tab 3: Weekend Meeting Scheduler
│   ├── /(tabs)/publishers         # Tab 4: Scoped Publisher Lists (Technical / Midweek / Weekend)
│   └── /(tabs)/settings           # Tab 5: Congregation Profile, Theme, JSON Backup & Reset
├── /preview/technical             # Stack: Technical PNG & PDF Preview + Save/Share
├── /preview/midweek               # Stack: S-140 Monthly/Weekly Preview + S-89 Slips PNG/PDF
├── /preview/weekend               # Stack: Weekend PNG & PDF Preview + Save/Share
└── /import/publishers             # Stack: Offline CSV / PNG (OCR) / PDF Publisher Import & Review
```

---

## 2. Detailed Breakdown Per Screen

### Tab 1: Weekly Technical Assignments (`/(tabs)/technical`)
- **Purpose**: Create and edit dated Midweek or Weekend technical duty assignments (6 slots).
- **Key Components**:
  - **Meeting Type Segmented Control**: `Midweek` | `Weekend`.
  - **Meeting Date Control**: Calendar picker defaulting to the congregation's next Midweek/Weekend date.
  - **Summary Header**: `"X of 6 assigned"` + subtle dirty-state indicator when unsaved edits exist.
  - **Six Slot Rows**: Microphone Server 1, Microphone Server 2, Timer, Adjuster, Laptop Operator, Amplifier/Sounds Operator (each shows assigned name or **Not assigned**).
  - **Soft Conflict Banner**: Amber notice if any assigned brother also has a Midweek/Weekend stage part on the same date.
  - **Action Bar**: `Save Assignments` (primary) and `Preview & Export` (secondary; auto-saves if dirty).
- **Modals**:
  - **Technical Publisher Picker Modal**: Search bar, **Recommended** eligible brothers first, other eligible brothers next, disabled unavailable brothers at bottom with exact 7-day cooldown reason & next eligible date, plus **Clear Assignment** button.

### Tab 2: Midweek Meeting Scheduler — KHMS Style (`/(tabs)/midweek`)
- **Purpose**: Plan weekly and monthly Our Christian Life and Ministry (OCLM) meetings and generate S-140 schedules & S-89 student assignment slips.
- **Key Components**:
  - **View Mode Toggle**: `Week Editor` | `Month Overview` (4–5 week strip for quick switching and monthly S-140 export).
  - **Special Event Bar**: `Normal` | `CO Visit` | `Assembly` | `Memorial`.
  - **Header Card**: Weekly Bible Reading, Songs (Opening, Middle, Closing), Chairman, Optional Auxiliary Class Counselor, Opening & Closing Prayers.
  - **Hall Switcher** (when Auxiliary Class is enabled in Settings): `Main Hall` | `Auxiliary Class`.
  - **Three OCLM Section Cards**:
    1. *Treasures from God's Word* (10-min talk, Spiritual Gems, Bible Reading [S-89]).
    2. *Apply Yourself to the Field Ministry* (dynamic list — Add/Remove/Reorder parts; each part has Title, Duration, Study Point, Student [S-89], and optional Assistant).
    3. *Living as Christians* (dynamic talks + Congregation Bible Study Conductor & Reader).
  - **Action Bar**: `Save Week`, `Preview S-140`, and `S-89 Slips`.
- **Modals**:
  - **Midweek Publisher Picker Modal**: Pulls from the `midweek` publisher list, shows **last assigned date** for each publisher, filters by capability/gender (with toggle to show all), and displays a soft warning if the person already has a Technical task or another part on that date.

### Tab 3: Weekend Meeting Scheduler (`/(tabs)/weekend`)
- **Purpose**: Schedule Weekend Public Talk and Watchtower Study assignments.
- **Key Components**:
  - **Weekend Date Selector** (with quick Prev/Next weekend arrows + Calendar picker).
  - **Special Event Bar**: `Normal` | `CO Visit` | `Assembly` | `Memorial`.
  - **Opening & Closing Card**: Chairman, Opening Song, Opening Prayer, Closing Song, Closing Prayer.
  - **Public Talk Card**: Talk Theme, Outline #, Speaker Source toggle (`Local Brother` vs. `Visiting Speaker`), Speaker Name (picker or text input), Visiting Congregation (when visiting).
  - **Watchtower Study Card**: Middle Song, Article Title (optional), Conductor, Reader.
  - **Action Bar**: `Save Weekend` and `Preview & Export`.

### Tab 4: Publishers (`/(tabs)/publishers`)
- **Purpose**: Manage the three independent publisher rosters cleanly in one place.
- **Key Components**:
  - **Scope Segmented Control**: `Technical` | `Midweek` | `Weekend`.
  - **Search Bar & Filter**: Search by name; toggle `Show Inactive`.
  - **Top Actions**: `+ Add Publisher` (primary) and `Import (CSV / PNG / PDF)` (secondary -> opens `/import/publishers?scope=<current>`).
  - **Publisher List**: Name, standing/gender pill, active/inactive badge, tap to edit/rename/deactivate.
- **Modals**:
  - **Add / Edit Publisher Modal**: Display Name, Standing (`Unbaptized`, `Baptized`, `Ministerial Servant`, `Elder`), Gender (for Midweek), Capability checkboxes (relevant to the selected scope), Active/Inactive toggle.

### Tab 5: Settings (`/(tabs)/settings`)
- **Purpose**: Configure congregation defaults, appearance, and offline JSON backups.
- **Key Components**:
  - **Congregation Profile Card**: Congregation Name, Default Midweek Day (Mon–Fri), Default Weekend Day (Sat–Sun), Enable Auxiliary Class toggle.
  - **Appearance Card**: `System` | `Light (Calm Console)` | `Dark (Dark Console)`.
  - **Local Backup & Restore Card**:
    - `Export JSON Backup` (saves/shares `meeting-assignments-backup-YYYY-MM-DD.json`).
    - `Restore from JSON Backup` (file picker -> validation summary -> confirmation modal -> atomic SQLite restore).
  - **Danger Zone**: `Reset All Local Data` (double-confirmed wipe).

### Stack: Preview & Export Screens (`/preview/technical`, `/preview/midweek`, `/preview/weekend`)
- **Purpose**: Render an exact, clean, light-surface schedule preview and export it as PNG or PDF.
- **Key Components**:
  - **Format Switcher**: `PNG Image (Messenger)` | `PDF Document (Print)`.
  - **Midweek Extra Toggle**: `S-140 Schedule` | `S-89 Slips (Individual / 4-Up PDF)`.
  - **Scrollable Preview Canvas**: Full unclipped schedule with zero action buttons inside the captured region.
  - **Bottom Action Bar (outside preview)**: `Save to Phone` and `Share (Messenger / Apps)`.

### Stack: Publisher Auto-Import (`/import/publishers`)
- **Purpose**: Import publishers offline from Excel (`.xlsx`, `.xls`, `.xltx`), CSV, PNG photo/screenshot, or PDF files.
- **Key Components**:
  - **Target Scope Selector**: `Technical` | `Midweek` | `Weekend`.
  - **Source Picker Buttons**: `Excel` (Excel or CSV), `PNG` (offline OCR), and `PDF`.
  - **Editable Review List**: Extracted names with checkboxes, inline rename, standing/gender quick-picker, and **Already exists** duplicate badges.
  - **Bottom Action Bar**: `Import X Selected Publishers` and `Cancel`.

#### Excel publisher templates
- Choose the target list before picking the file. Switching the target clears the previous review.
- For a multi-sheet template, import reads **All Publishers** (also accepts **All Publisher**), regardless of tab order. The derived Brothers, Sisters, Technicals, and Per Groups sheets are not imported again. Other workbooks use their first sheet.
- Recognized template columns: **Name**, **Gender**, **Standing**, **Technical**, **Group number**, and **Notes**. Hidden ordering columns and side notes are ignored.
- **Technical**: if the Technical column exists, only checked publishers are included. Native Excel checkboxes and TRUE/FALSE values are supported. Older files without that column retain the existing full-list import behavior.
- **Midweek / Weekend**: include the full master list, preserving gender, standing, group number, and notes.
- **Group number**: blank or one integer from 1 to 5. Invalid group/checkbox values appear unchecked with an explanation; correct them in the source file before importing.
- Review shows gender, standing, group number, and notes. Active duplicates in the selected scope remain unchecked and are skipped on save. Importing again does not update existing publishers.
- Group numbers appear in the publisher list, can be edited in the publisher form, and are retained in local JSON backups. Older backups without group numbers restore with no group assigned.

---

## 3. Multi-Step User Flows

### Flow A: Assign Weekly Technical Tasks & Share to Messenger
1. Open **Technical** tab -> choose `Midweek` or `Weekend` and pick date.
2. Tap **Microphone Server 1** -> modal opens with **Recommended** brothers at the top; brothers within the 7-day cooldown appear disabled with their next eligible date.
3. Select a brother; if he also has a Midweek/Weekend stage part that day, an amber soft-warning dialog asks `Assign Anyway` or `Cancel`.
4. Repeat for remaining slots -> tap `Save Assignments`.
5. Tap `Preview & Export` -> inspect clean light-theme PNG -> tap `Share` -> choose Messenger.

### Flow B: Build Monthly Midweek Schedule & Export S-89 Slips
1. Open **Midweek** tab -> pick a week (or switch to `Month Overview` to see all 4–5 weeks).
2. Enter Weekly Bible Reading, Songs, Chairman, Prayers, and fill Treasures / Apply Yourself / Living as Christians parts (add/edit student parts & study points; switch to `Auxiliary Class` if enabled).
3. Tap `Save Week` -> repeat for each week in the month.
4. Tap `Preview S-140` to export the full monthly schedule as PNG or PDF.
5. Tap `S-89 Slips` -> choose a single student slip (PNG/PDF to message that student) or `All Month Slips (4-Up PDF)` to print.

### Flow C: Auto-Import Publishers from CSV, PNG, or PDF
1. Open **Publishers** tab -> select target scope (`Technical`, `Midweek`, or `Weekend`) -> tap `Import (CSV / PNG / PDF)`.
2. Pick a `.csv`, `.png`/`.jpg`, or `.pdf` file from the phone.
3. App parses the file 100% locally (CSV parser, on-device ML Kit OCR for PNG, or local PDF text extractor).
4. Review screen shows detected names, auto-flags duplicates, and unchecks obvious header/date noise.
5. User tweaks any OCR typos, checks desired names, and taps `Import Selected` -> saved atomically to SQLite.

### Flow D: Unsaved-Change Protection
- Switching meeting date, switching meeting type, or navigating back while a schedule has unsaved edits triggers a 3-choice prompt: **Save**, **Discard**, or **Cancel**.

# CI/CD & Release Roadmap — Meeting Assignments Mobile App

Date: 2026-12-27
Target Platform: Android (Offline Local Mobile App — Expo SDK 58 + EAS / Local Gradle)

---

## 1. Twelve-Factor App Compliance Checklist (Adapted for Offline Mobile)

Because this app has **no cloud backend or VPS**, the Twelve-Factor principles are mapped directly to deterministic mobile builds and local-first engineering:

| Factor | Mobile Offline Adaptation | Status |
| :--- | :--- | :--- |
| **1. Codebase** | Single Git repo (`meeting-assignments`), tracked cleanly with `.gitignore` excluding build artifacts & keystores. | Planned (Phase 0) |
| **2. Dependencies** | Explicitly declared in `package.json` and locked via `package-lock.json`; always installed via `npx expo install`. | Planned (Phase 0) |
| **3. Config** | Build-variant settings (`development`, `preview`, `production`) stored in `app.json` / `eas.json`, never hardcoded secrets. | Planned (Phase 0) |
| **4. Backing Services** | Local SQLite DB (`expo-sqlite`) accessed strictly through repository interfaces so storage is swappable/testable. | Planned (Phase 1) |
| **5. Build, Release, Run** | Strict separation: GitHub Actions verifies code -> EAS/Gradle builds signed APK -> Device installs immutable release artifact. | Planned (Phase 6) |
| **6. Processes** | UI holds only ephemeral draft state; all durable state lives in SQLite. | Enforced by design |
| **7. Port Binding** | N/A for offline mobile (Metro dev server binds locally during dev only). | N/A |
| **8. Concurrency** | Heavy tasks (PDF rendering, PNG capture, OCR) run asynchronously with UI action locks to prevent double-writes. | Planned (Phase 2+) |
| **9. Disposability** | Fast cold start (<2s), clean SQLite WAL checkpoints, safe recovery if Android kills the app mid-edit. | Planned (Phase 1) |
| **10. Dev/Prod Parity** | Use Expo Development Builds (same native SQLite/Print/OCR binaries as Production APK), avoiding Expo Go drift. | Planned (Phase 0) |
| **11. Logs** | Structured console diagnostics in dev; silent/non-PII error messages in production (no remote telemetry). | Planned (Phase 1) |
| **12. Admin Processes** | Schema migrations (`schema_migrations`) and JSON backup/restore run as deterministic, idempotent transactions. | Planned (Phase 1) |

---

## 2. Build & Packaging Strategy (Expo CNG + Android Release)

- **Continuous Native Generation (CNG)**: Following `AGENTS.md`, do not manually edit `android/` unless a custom native module requires it; declare native capabilities via Expo Config Plugins in `app.json`.
- **No Docker / VPS Needed**: This is a purely local Android app—there is no server container or VPS deployment. Instead, reproducible builds are guaranteed via `eas.json` profiles or local Android Gradle wrapper.

### Recommended `eas.json` Profiles
- **`development`**: `developmentClient: true`, `distribution: "internal"`, builds debug APK with dev client for daily testing on your phone.
- **`preview`**: `distribution: "internal"`, `android.buildType: "apk"`, builds a standalone offline release-like APK to test on real Android phones before finalizing.
- **`production`**: `android.buildType: "apk"` (or `"app-bundle"` if publishing to Play Store), signed with your release keystore.

---

## 3. Environment Orchestration (Development vs. Preview vs. Production)

| Aspect | Development | Preview (Internal APK) | Production (Release APK) |
| :--- | :--- | :--- | :--- |
| **Package ID** | `com.devdeyb.meetingassignments.dev` | `com.devdeyb.meetingassignments.preview` | `com.devdeyb.meetingassignments` |
| **App Name** | `Assignments (Dev)` | `Assignments (Preview)` | `Meeting Assignments` |
| **SQLite DB** | Isolated dev DB | Isolated preview DB | Production phone DB |
| **Signing** | Debug keystore | Internal signing key | Release keystore (kept offline & backed up) |
| **Side-by-Side Install** | Can install alongside Production without overwriting real congregation data! | Can install alongside Production | Primary daily app |

---

## 4. CI/CD Workflow Requirements (GitHub Actions)

Create `.github/workflows/ci.yml` to run automatically on every push and pull request:

1. **Checkout & Setup Node** (Node 20 LTS with npm cache).
2. **Install Dependencies**: `npm ci`.
3. **Typecheck**: `npx tsc --noEmit`.
4. **Lint**: `npx expo lint`.
5. **Unit & Domain Tests**: `npm test` (`tsx --test tests/*.test.ts`).
6. **Expo Health Check**: `npx expo-doctor` (optional non-blocking warning step).

*(Optional Release Job on Git Tag `v*.*.*`)*: Trigger `eas build --platform android --profile production --non-interactive` using `EXPO_TOKEN` repository secret, or run local Gradle build on your Windows machine.

---

## 5. Android Release & Upgrade Choreography (Zero-Data-Loss)

Whenever shipping a new version to your phone:

1. **Pre-Upgrade Safety**: Open current app -> `Settings` -> `Export JSON Backup` and save a copy to phone storage/Downloads.
2. **Run Quality Gates**:
   - `npx tsc --noEmit`
   - `npx expo lint`
   - `npm test`
3. **Build Release APK**:
   - Cloud: `npx eas-cli@latest build --platform android --profile production`
   - Or Local: `npx expo prebuild --platform android` -> `cd android && .\gradlew assembleRelease`
4. **Install Over Existing App**: Install the new signed APK (same `applicationId` + same release keystore) so Android preserves `meeting_assignments.db` and runs any new SQLite migrations automatically on launch.
5. **Post-Upgrade Smoke Check (Airplane Mode ON)**:
   - Confirm all 3 publisher lists & existing schedules load intact.
   - Test 1 Technical save + PNG share, 1 Midweek S-89 PDF export, 1 Weekend save, and 1 CSV/PNG publisher import.
   - If anything fails, reinstall previous APK and restore the pre-upgrade JSON backup.

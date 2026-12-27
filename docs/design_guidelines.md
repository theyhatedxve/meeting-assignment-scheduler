# Design Guidelines — Meeting Assignments Mobile App

Date: 2026-12-27
Visual Direction: **Calm Console (Light) / Dark Console (Dark)** — inherited from `JW-Timer` for visual familiarity and high legibility.

---

## 1. Design Tokens (Colors, Typography, Spacing, Radii)

### Color Palette

| Role | Light (`Calm Console`) | Dark (`Dark Console`) | Usage |
| :--- | :--- | :--- | :--- |
| **App Background** | `#F4F7F6` | `#0E1514` | Root screen surface |
| **Card Surface** | `#FFFFFF` | `#16201E` | Grouped form cards & list containers |
| **Elevated Surface** | `#EDF3F1` | `#1E2B28` | Segmented controls, pills, secondary fills |
| **Primary Accent** | `#087A71` | `#2AB5A8` | Primary buttons, active tab icon, selected borders |
| **Primary Accent Pressed** | `#065E57` | `#21968B` | Active/pressed feedback |
| **Primary Soft Tint** | `#E1F3F1` | `#143532` | Recommended tag background, active pill fill |
| **Text Primary** | `#183130` | `#EDF4F2` | Headings, publisher names, slot labels |
| **Text Secondary** | `#536B65` | `#9BB0AA` | Helper text, dates, "Not assigned" labels |
| **Control Border** | `#768A83` | `#3B4F4A` | Input & button outlines (high raised-surface contrast) |
| **Hairline Divider** | `#E4EBE7` | `#243330` | Row separators inside cards (decorative only) |
| **Warning Surface** | `#FEF6E4` | `#352A14` | Cross-screen soft-conflict banners |
| **Warning Text/Border** | `#9A6300` | `#F2C14E` | Soft-warning icon & label |
| **Error / Blocked** | `#B42318` | `#F97066` | Validation errors, destructive reset |
| **Success** | `#067647` | `#47CD89` | Save confirmations, import complete |

### Exported PNG & PDF Palette (Always Light, Theme-Independent)
- Background: `#FFFFFF`, Header Accent: `#087A71`, Primary Text: `#183130`, Secondary Text: `#536B65`, Row Dividers: `#E4EBE7`, Soft Section Tint: `#F4F7F6`.
- Exported schedules **never** use Dark Mode backgrounds so they stay crisp when printed or viewed in Messenger.

### Typography (Native System Sans — Roboto on Android)
- **Screen Title**: `22sp`, SemiBold (`600`), line-height `28sp`.
- **Section Heading**: `16sp`, SemiBold (`600`), line-height `22sp`.
- **Row Primary (Publisher Name / Part Title)**: `15sp`, Medium (`500`), line-height `21sp`.
- **Row Secondary (Role Label / Date / Helper)**: `13sp`, Regular (`400`), line-height `18sp`.
- **Caption / Badge**: `12sp`, Medium (`500`), line-height `16sp`.
- **Numerals**: Use `fontVariant: ['tabular-nums']` for dates, song numbers, outline numbers, and part durations.

### Spacing & Corner Radii
- **Spacing Scale**: `4dp`, `8dp`, `12dp`, `16dp`, `20dp`, `24dp`.
- **Screen Horizontal Padding**: `16dp` (max content width `640dp` centered on tablets/landscape).
- **Card Corner Radius**: `20dp`.
- **Controls (Buttons, Inputs, Pickers)**: `14dp`.
- **Pills / Badges**: `999dp` (full pill).

---

## 2. Layout Architecture

- **Bottom Tab Bar**: 5 fixed tabs (`Technical`, `Midweek`, `Weekend`, `Publishers`, `Settings`) with Lucide icons (`2px` stroke) and clear 1-word labels. Respects Android gesture navigation bottom inset (`SafeAreaView`).
- **Screen Header**: Clean native top bar with Screen Title, optional subtitle (e.g., congregation name), and primary contextual icon if needed. No decorative hero illustrations that push working forms below the fold.
- **Sticky / Clear Action Footer**: Primary `Save` and secondary `Preview & Export` actions sit cleanly at the bottom of the scroll content (or anchored above the tab bar on long editors) with `12dp` gap.
- **Responsive Breakpoints**:
  - **Narrow Phone (`<360dp`)**: Secondary actions wrap or stack vertically; slot labels sit above assigned names.
  - **Standard Phone (`360–599dp`)**: Single-column cards with generous `16dp` padding.
  - **Landscape / Tablet (`>=600dp`)**: Centered `640dp` max-width container so rows never stretch awkwardly edge-to-edge.

---

## 3. Reusable Component Guidelines

- **`AppScreen`**: Wraps `SafeAreaView` + `KeyboardAvoidingView` + themed `ScrollView` with consistent `16dp` padding and tablet max-width centering.
- **`AppCard`**: `20dp` radius, card surface background, `1dp` hairline border, `16dp` internal padding.
- **`AppButton`**: Minimum height `48dp`, `14dp` radius. Variants: `primary` (teal fill, white text), `secondary` (elevated surface fill + `#768A83` border), `danger` (red outline/fill for delete/reset), `ghost` (text action). Supports `loading` and `disabled` states.
- **`AppInput`**: Minimum height `48dp`, `14dp` radius, explicit label above field, clear error text below, `1dp` `#768A83` border (thickens to `2dp` teal on focus).
- **`AssignmentRow`**: Full-width touchable row (`>=52dp` min height). Wraps long publisher and part names cleanly — **never truncate names with ellipsis**.
- **`ConflictBanner`**: Amber surface with `AlertTriangle` Lucide icon + plain-language text explaining the same-day conflict. Never relies on color alone.
- **`Badge`**: Soft-tinted pill for `Recommended`, `Inactive`, `Main Hall`, `Aux Class`, or `S-89`. Always pairs text with optional icon.

---

## 4. Accessibility (a11y) & Interaction Checklists

- [ ] **Touch Targets**: Every button, row, tab, checkbox, and date control is at least `48dp x 48dp`.
- [ ] **Contrast**: Normal text >= `4.5:1`; large text, icons, and input borders >= `3:1` in both Light and Dark themes.
- [ ] **No Color-Only Status**: Unavailable (7-day cooldown), Recommended, and Soft Conflict states always include explicit readable text and icons.
- [ ] **No Name Truncation**: Congregation names, talk themes, and publisher names wrap naturally under large Android system font sizes (up to 200%).
- [ ] **Screen Readers (TalkBack)**: Every assignment row announces `"<Slot or Part>, assigned to <Name or Not assigned>, double tap to change"`. Exported PNG previews provide a full text `accessibilityLabel` equivalent.
- [ ] **Neutral Cancellations**: Cancelling Android Share, Save, or Document Picker returns quietly without showing a false error alert.
- [ ] **Action Locks**: Disable Save, Import, Export, and Restore buttons while an async SQLite or file operation is running to prevent double-writes.

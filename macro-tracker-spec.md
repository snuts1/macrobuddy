# Calorie & Macro Tracker — Build Spec (v1)

A single-user, on-device PWA for fast, low-friction food logging with photo capture,
daily macro rollups, trend charts, and a snapshot-file export that a separate
home-screen widget can read later. No backend, no accounts, no money, no SDK.

---

## 0. Decision summary (read first)

| Question | Decision | Why |
|---|---|---|
| Native vs PWA | **PWA** | Everything in scope is client-side; no Android SDK, no sideloading. |
| Storage | **IndexedDB** (via Dexie.js) | Structured, queryable, holds blobs, works offline. |
| Photo handling | **Store a downscaled JPEG copy in IndexedDB**, not a path | Browsers don't expose real file paths; gallery keeps the original. |
| Charts | **Chart.js** | AI-codeable, batteries-included for time series. |
| Build tooling | **Vite + React** (primary) or single-file vanilla/Preact-CDN (lean) | Pick based on whether it should grow. |
| Hosting | Static HTTPS host (GitHub Pages / Netlify / Vercel) | Service worker + install require HTTPS; `file://` won't work. |
| Widget data handoff | **Timestamped snapshot JSON files written on save (download)** | Works on every Android Chrome today; no File System Access dependency. |
| Widget app itself | **Separate spec, built later** | Decoupled; reads the snapshot files defined in §8. |

---

## 1. Goals & non-goals

**Goals**
- Capture a food entry in under 3 seconds, with description as the only field that matters.
- "Snap now, annotate later": one-tap photo capture creates a draft to complete afterward.
- Per-day rollup of calories + protein / carbs / fat, with today's running total prominent.
- Simple trends: time series of daily totals.
- All data stays on-device; installable and usable offline.
- **Emit a today's-totals snapshot file on each save** so a future widget can display the
  running total without any live coupling to the PWA.

**Non-goals (v1)**
- No nutrition database / barcode lookup (manual macro entry).
- No sync, multi-device, or sharing.
- No goal-setting, streaks, or coaching.
- No widget app (v1 only produces the data it will read — see §8/§9).

---

## 2. Tech stack

**Primary (recommended)**
- Vite + React (function components + hooks)
- Dexie.js for IndexedDB
- Chart.js (+ `chartjs-adapter-date-fns`) for trends
- `vite-plugin-pwa` for manifest + service worker generation

**Lean alternative (zero build)**
- One `index.html` + Preact via CDN (or vanilla JS); Dexie + Chart.js via CDN
- Hand-written `manifest.json` + `sw.js`
- Trade-off: faster to host, more verbose around charts/IndexedDB.

Either way the app is 100% client-side. No server, no env vars, no API keys.

---

## 3. Data model

### `entries` (IndexedDB object store)

| Field | Type | Notes |
|---|---|---|
| `id` | string (uuid) | `crypto.randomUUID()` |
| `created_at` | string (ISO 8601) | Indexed. Logging timestamp. |
| `local_date` | string `YYYY-MM-DD` | **Indexed.** Derived from `created_at` in local TZ. Powers fast daily rollups. |
| `description` | string | The "primary" field. May be empty on a draft. |
| `calories` | number \| null | Optional. |
| `protein_g` | number \| null | Optional. |
| `carbs_g` | number \| null | Optional. |
| `fat_g` | number \| null | Optional. |
| `photo_id` | string \| null | FK into `photos` store, or null. |
| `status` | `'draft'` \| `'complete'` | Drafts surface in the inbox. |
| `tags` | string[] | Optional. Future-friendly. |
| `updated_at` | string (ISO 8601) | For edit tracking / export. |

Indexes: `created_at`, `local_date`, `status`.

> **Why `local_date` is stored, not computed on read:** daily grouping is the hottest query
> in the app, and it's also what the snapshot export keys on. Precomputing the local-timezone
> date string at write time makes "sum today" trivial and sidesteps UTC-vs-local midnight bugs.

### `photos` (separate object store)

| Field | Type | Notes |
|---|---|---|
| `id` | string (uuid) | Matches `entries.photo_id`. |
| `blob` | Blob | Downscaled JPEG (~1024px max edge, quality ~0.7). |
| `created_at` | string (ISO 8601) | |

---

## 4. Core flows

### 4.1 Quick add (text-first)
1. Tap "+". 2. Type a description; optionally fill calories / P / C / F. 3. Save →
   `status: 'complete'`, `created_at = now`, `local_date` derived. → triggers a snapshot write (§8).

### 4.2 Quick capture (photo-first — "snap now, annotate later")
1. Tap camera → `<input type="file" accept="image/*" capture="environment">`.
2. On `change`: draw to `<canvas>` scaled to max 1024px, `canvas.toBlob(..., 'image/jpeg', 0.7)`.
3. Create a `photos` record + a draft entry (`status: 'draft'`, empty description, `photo_id` set).
4. Return to main screen instantly.

> The full-resolution original stays in the device gallery (the camera saved it). The app keeps
> only the small reference copy — no path to break.

### 4.3 Drafts inbox (complete later)
- Lists all `status: 'draft'` entries (with thumbnails). Completing one fills description + macros,
  flips to `complete`, and triggers a snapshot write (§8).

### 4.4 Edit / delete
- Any entry editable; delete removes the entry and its `photos` record. Soft-confirm deletes.
- Any change that affects **today's** totals triggers a snapshot write (§8).

### 4.5 History
- Reverse-chronological list grouped by day, each day showing its rollup header.

### 4.6 Snapshot export on save
- See §8. Fires after any successful create/edit/delete that changes the current local-day totals.

---

## 5. Rollups

- **Today's running total:** sum `calories`, `protein_g`, `carbs_g`, `fat_g` over entries where
  `local_date === today`. Nulls contribute 0. Shown prominently on the home screen.
- **Per-day totals:** group by `local_date`. Feeds history headers and the trends chart.
- Macro calorie sanity hint (optional): `4*protein + 4*carbs + 9*fat` vs entered calories — a gentle
  mismatch flag, never blocking.

---

## 6. Trends (v1.5)

- Daily total **calories** over last N days (default 30, selectable 7/30/90).
- Optional stacked P/C/F grams per day; optional 7-day rolling average.
- Sparse days render as zero, not gaps.

---

## 7. Durability & backup export

- Call `navigator.storage.persist()` on first run to reduce eviction risk; surface the result quietly.
- **Backup export/import (v1.5):** distinct from the snapshot export. This is the *full* dataset —
  entries + base64 photos — written to a single downloadable `.json` on demand, with a matching import
  (merge or replace). This is the real backup/migration path. Keep it clearly separate from §8.

> Two different exports, don't conflate them:
> - **Snapshot export (§8):** automatic, on every save, *today's totals only*, for the widget.
> - **Backup export (here):** manual, on demand, *everything*, for safety/migration.

---

## 8. Snapshot export — the widget data contract (v1)

The PWA writes a small JSON file on each save. A separate widget app (built later) reads the newest
one. This is the only interface between the two; define it tightly here so the widget spec can be
written against it independently.

### 8.1 What gets written, and when
- **Trigger:** after any successful create / edit / delete that changes the **current local-day**
  totals. (Edits to past days don't need to fire it — the widget only shows today.)
- **Mechanism:** Blob + `<a download>` (works on every Android Chrome; no File System Access needed).
- **Payload:** a *cumulative snapshot* of today's totals — not a per-entry delta. Each file is
  self-contained and "latest wins," so the widget never has to sum across files or worry about a
  partial write corrupting a running tally.
- Optional refinement: debounce writes (e.g. coalesce rapid edits into one write after ~5–10s idle)
  and/or also write on `visibilitychange` when the PWA is backgrounded, to cut file count. Default
  spec is the simple per-save write.

### 8.2 File contents (`macrolog.snapshot/1`)

```json
{
  "schema": "macrolog.snapshot/1",
  "date": "2026-06-24",
  "totals": {
    "calories": 1847,
    "protein_g": 112,
    "carbs_g": 180,
    "fat_g": 61
  },
  "entryCount": 6,
  "savedAt": "2026-06-24T14:30:05.812Z",
  "tz": "America/New_York"
}
```

Field contract:
- `schema` — version string. Bump on any breaking change; the widget must check it and ignore
  unknown majors.
- `date` — local-day key (`YYYY-MM-DD`). The widget shows `totals` only if this equals the device's
  current local date; otherwise it shows zeros/dashes (clean midnight rollover with no PWA action).
- `totals` — keys mirror the `entries` model exactly. Missing macros are summed as 0, never null.
- `entryCount` — number of entries contributing today; lets the widget show "6 logged" or detect an
  empty day.
- `savedAt` — ISO 8601 with milliseconds; also the basis for the filename. Lets the widget pick the
  newest by content if it prefers that over file mtime.
- `tz` — IANA zone the `date` was computed in, in case the widget needs to reason about the boundary.

### 8.3 Filename format

```
macrolog-<savedAt, ':' and '.' replaced by '-'>.json
e.g.  macrolog-2026-06-24T14-30-05-812.json
```

- Prefix `macrolog-` so the widget can filter and bulk-prune, and so the files are distinguishable
  from the user's real downloads.
- Millisecond resolution prevents same-second collisions (which would otherwise reintroduce Chrome's
  ` (1)` / ` (2)` dedup suffixes).
- ISO-ordered name → lexicographic sort is chronological → "newest" is trivial.

### 8.4 Known constraints (call these out for the user, not bugs)
- **Lands in the Downloads root.** The download mechanism can't target a subfolder, so files mingle
  with normal downloads — hence the `macrolog-` prefix.
- **One download notification per write.** No web API suppresses it; mute it once at the OS level by
  turning off Chrome's "Downloads" notification channel in Android app settings.
- **Files accumulate** (~100 bytes each — trivial on disk). Pruning is the widget's job (§9), since
  a PWA can't delete files it downloaded.

### 8.5 Consumer notes (for the later widget spec)
- On refresh tap: list `macrolog-*.json`, take the newest (filename sort or mtime), parse, verify
  `schema`, then render `totals` iff `date === today` else zeros.
- Reading another app's file under scoped storage: one-time SAF grant — `ACTION_OPEN_DOCUMENT_TREE`
  over Downloads (then scan + optionally prune old `macrolog-*`), or `ACTION_OPEN_DOCUMENT` to pin a
  single file (less useful here since filenames change every write).

---

## 9. Widget app (separate spec, built later)

Out of scope for v1 beyond producing the §8 files. When you spec it: native Android (Kotlin +
Jetpack Glance) reading the newest snapshot via SAF, a manual refresh action, and a prune step for
old `macrolog-*` files. Everything it needs from the PWA is frozen in the §8 contract.

---

## 10. PWA shell requirements

- `manifest.json`: name, icons (192 + 512, maskable), `display: standalone`, theme/background colors,
  `shortcuts` (v1.5: "Quick Add" / "Snap").
- Service worker: precache the app shell for offline launch (data layer is already offline via
  IndexedDB).
- Must be served over HTTPS; test the install flow on Android Chrome.

---

## 11. Scope tiers

**v1 (MVP)**
- Quick add (text) + quick capture (photo → draft)
- Drafts inbox to complete later
- Entry list / history, edit, delete
- Today's running total (cal + P/C/F)
- IndexedDB + `persist()`
- **Snapshot export on save (§8) + the `macrolog.snapshot/1` contract**
- Installable, offline-capable PWA

**v1.5**
- Daily-totals trend chart
- Full backup export/import (§7)
- App Shortcuts in manifest

**v2 / later**
- Stacked macro chart + rolling average
- Widget app (separate spec) consuming §8
- Optional: USDA FoodData Central lookup (online, opt-in) to autofill macros

---

## 12. Open questions to settle in the coding session

1. Vite+React or single-file lean build?
2. Snapshot write cadence: every save, debounced, or also on `visibilitychange`?
3. Macro calorie mismatch — silent, gentle hint, or off?
4. Default trend window (7 / 30 / 90 days)?
5. Tagging in v1 or deferred?

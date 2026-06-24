# MacroBuddy

A single-user, on-device PWA for fast calorie & macro logging. Built from
[`macro-tracker-spec.md`](macro-tracker-spec.md). No backend, no accounts.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173 (vite)
npm run build    # production build + service worker (dist/)
npm run preview  # serve the production build
```

`npm run gen:icons` regenerates the PWA icons in `public/` (a zero-dependency
Node PNG encoder — swap them for real artwork whenever).

> Install / service-worker / "Snap" camera capture only work over **HTTPS**
> (or `localhost`). Deploy `dist/` to any static HTTPS host (GitHub Pages,
> Netlify, Vercel) and test the install flow on Android Chrome.

## What's built (v1 MVP, spec §11)

- **Quick add** (text-first) and **Snap** (photo → draft, downscaled JPEG in
  IndexedDB).
- **Drafts inbox** to annotate captures later; **History** grouped by local day
  with per-day rollups; tap any entry to edit/delete.
- **Today's running total** (cal + P/C/F), prominent on Home.
- **IndexedDB via Dexie** + best-effort `navigator.storage.persist()`.
- **Snapshot export on save** — the `macrolog.snapshot/1` widget contract (§8).
- Installable, offline-capable (manifest + service worker via `vite-plugin-pwa`).

## Decisions on the spec's open questions (§12)

| # | Question | Decision |
|---|---|---|
| 1 | Build tooling | **Vite + React** |
| 2 | Snapshot cadence | **Debounced ~5s, flushed on `visibilitychange`/`pagehide`** — coalesces rapid edits into one file without dropping a pending write. See [`src/lib/snapshot.js`](src/lib/snapshot.js). |
| 3 | Macro calorie mismatch | **Gentle, non-blocking hint** when entered calories diverge >15% from `4P+4C+9F`. See [`src/lib/macros.js`](src/lib/macros.js). |
| 4 | Trend window | **30 days** default (7/30/90 selectable) — deferred with the rest of trends to v1.5. |
| 5 | Tags | **Deferred.** The `tags` field stays in the data model; no UI in v1. |

## Layout

```
src/
  db.js              Dexie schema (entries, photos) — spec §3
  lib/
    dates.js         local-timezone YYYY-MM-DD keys
    image.js         canvas downscale → JPEG blob — spec §4.2
    macros.js        rollups + calorie-mismatch hint — spec §5
    snapshot.js      widget snapshot export — spec §8
    entries.js       create/update/delete + snapshot triggers — spec §4
  components/        TodayCard, EntryRow, EntrySheet, PhotoThumb
  views/             Home, Drafts, History
  App.jsx            tabs, capture input, snapshot-flush wiring
```

## Not built yet (deferred per spec)

- **v1.5:** trends chart (Chart.js), full backup export/import (§7), manifest
  App Shortcuts.
- **v2+:** stacked macro chart + rolling average, the separate widget app that
  consumes the §8 snapshots, optional USDA FoodData Central lookup.

## Note on the dev preview

This project lives in `macrobuddy/`, but the editor's preview tooling runs from
a sibling working directory. The preview is wired up via a `macrobuddy` entry in
that sibling's `.claude/launch.json` (runs vite here on port 5176). Locally,
just use `npm run dev` from this folder.

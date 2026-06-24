// Snapshot export — the widget data contract (spec §8).
//
// After any save that changes *today's* totals we emit a small, self-contained
// JSON file via Blob + <a download>. Each file is a cumulative snapshot of
// today's totals ("latest wins"), so the future widget never sums across files.
//
// Cadence (open question #2, decided): debounce ~5s so a flurry of edits
// coalesces into one write, and flush immediately on visibilitychange/pagehide
// so a backgrounded/closed app never drops a pending snapshot.

import db from '../db.js'
import { todayKey, timeZone } from './dates.js'
import { sumTotals } from './macros.js'

const SCHEMA = 'macrolog.snapshot/1'
const DEBOUNCE_MS = 5000

let pending = false
let timer = null

// Build the snapshot payload for the current local day from IndexedDB.
async function buildSnapshot() {
  const date = todayKey()
  const entries = await db.entries
    .where('local_date')
    .equals(date)
    .filter((e) => e.status === 'complete')
    .toArray()

  const totals = sumTotals(entries)
  return {
    schema: SCHEMA,
    date,
    totals: {
      calories: Math.round(totals.calories),
      protein_g: Math.round(totals.protein_g),
      carbs_g: Math.round(totals.carbs_g),
      fat_g: Math.round(totals.fat_g),
    },
    entryCount: entries.length,
    savedAt: new Date().toISOString(),
    tz: timeZone(),
  }
}

// macrolog-<savedAt with ':' and '.' -> '-'>.json  (spec §8.3)
function filenameFor(savedAt) {
  return `macrolog-${savedAt.replace(/[:.]/g, '-')}.json`
}

function triggerDownload(snapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filenameFor(snapshot.savedAt)
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Revoke after a tick so the download has grabbed the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function flush() {
  if (!pending) return
  pending = false
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  const snap = await buildSnapshot()
  triggerDownload(snap)
}

// Public: call after any create/edit/delete that affects today's totals.
export function scheduleSnapshot() {
  pending = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    flush()
  }, DEBOUNCE_MS)
}

// Flush eagerly when the app is backgrounded or closed.
export function installSnapshotFlush() {
  const onHide = () => {
    if (document.visibilityState === 'hidden') flush()
  }
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', flush)
  return () => {
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', flush)
  }
}

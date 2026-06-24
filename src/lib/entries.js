// Entry & photo operations. Every mutation that can change *today's* totals
// schedules a snapshot write (spec §4.6 / §8).

import db from '../db.js'
import { localDate, todayKey } from './dates.js'
import { downscaleToJpeg } from './image.js'
import { scheduleSnapshot } from './snapshot.js'

const uuid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2)

function numOrNull(v) {
  if (v === '' || v == null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// Normalize the macro fields coming off a form.
function macros(input) {
  return {
    calories: numOrNull(input.calories),
    protein_g: numOrNull(input.protein_g),
    carbs_g: numOrNull(input.carbs_g),
    fat_g: numOrNull(input.fat_g),
  }
}

// Quick add (text-first) — spec §4.1. Creates a complete entry.
export async function createEntry(input) {
  const now = new Date()
  const iso = now.toISOString()
  const entry = {
    id: uuid(),
    created_at: iso,
    local_date: localDate(now),
    description: (input.description || '').trim(),
    ...macros(input),
    photo_id: input.photo_id ?? null,
    status: 'complete',
    tags: [],
    updated_at: iso,
  }
  await db.entries.add(entry)
  scheduleSnapshot()
  return entry
}

// Quick capture (photo-first) — spec §4.2. Creates a draft + photo record.
export async function createDraftFromPhoto(file) {
  const blob = await downscaleToJpeg(file)
  const now = new Date()
  const iso = now.toISOString()
  const photoId = uuid()

  await db.photos.add({ id: photoId, blob, created_at: iso })
  const entry = {
    id: uuid(),
    created_at: iso,
    local_date: localDate(now),
    description: '',
    calories: null,
    protein_g: null,
    carbs_g: null,
    fat_g: null,
    photo_id: photoId,
    status: 'draft',
    tags: [],
    updated_at: iso,
  }
  await db.entries.add(entry)
  // A blank draft adds nothing to today's totals, so no snapshot yet —
  // it fires when the draft is completed.
  return entry
}

// Edit an existing entry. Completing a draft flips status to 'complete'.
export async function updateEntry(id, patch) {
  const existing = await db.entries.get(id)
  if (!existing) return
  const updated = {
    ...existing,
    description:
      patch.description != null ? patch.description.trim() : existing.description,
    ...(hasMacros(patch) ? macros(patch) : {}),
    status: patch.status ?? existing.status,
    updated_at: new Date().toISOString(),
  }
  await db.entries.put(updated)
  if (affectsToday(updated) || affectsToday(existing)) scheduleSnapshot()
  return updated
}

export async function deleteEntry(id) {
  const entry = await db.entries.get(id)
  if (!entry) return
  await db.transaction('rw', db.entries, db.photos, async () => {
    await db.entries.delete(id)
    if (entry.photo_id) await db.photos.delete(entry.photo_id)
  })
  if (affectsToday(entry)) scheduleSnapshot()
}

function hasMacros(patch) {
  return (
    'calories' in patch ||
    'protein_g' in patch ||
    'carbs_g' in patch ||
    'fat_g' in patch
  )
}

function affectsToday(entry) {
  return entry.status === 'complete' && entry.local_date === todayKey()
}

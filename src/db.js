import Dexie from 'dexie'

// IndexedDB schema — mirrors spec §3.
// entries: indexed on created_at, local_date, status (per spec §3 "Indexes").
// photos:  downscaled JPEG blobs, keyed by id (== entries.photo_id).
export const db = new Dexie('macrobuddy')

db.version(1).stores({
  entries: 'id, created_at, local_date, status',
  photos: 'id, created_at',
})

export default db

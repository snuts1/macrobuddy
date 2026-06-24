import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db.js'
import { dayLabel } from '../lib/dates.js'
import { sumTotals } from '../lib/macros.js'
import EntryRow from '../components/EntryRow.jsx'

// Reverse-chronological history grouped by local day, each with a rollup header
// (spec §4.5).
export default function History({ onOpenEntry }) {
  const all = useLiveQuery(
    () =>
      db.entries.where('status').equals('complete').sortBy('created_at'),
    [],
  )

  if (all === undefined) return null
  if (all.length === 0) {
    return <div className="empty">No history yet.</div>
  }

  // Group by local_date, newest day first, newest entry first within a day.
  const byDay = new Map()
  for (const e of all) {
    if (!byDay.has(e.local_date)) byDay.set(e.local_date, [])
    byDay.get(e.local_date).push(e)
  }
  const days = [...byDay.keys()].sort().reverse()

  return (
    <>
      {days.map((key) => {
        const entries = byDay.get(key).slice().reverse()
        const totals = sumTotals(entries)
        return (
          <div key={key}>
            <div className="day-header">
              <h3>{dayLabel(key)}</h3>
              <span className="day-total">
                {Math.round(totals.calories)} cal · {Math.round(totals.protein_g)}p ·{' '}
                {Math.round(totals.carbs_g)}c · {Math.round(totals.fat_g)}f
              </span>
            </div>
            {entries.map((e) => (
              <EntryRow key={e.id} entry={e} onOpen={onOpenEntry} showTime />
            ))}
          </div>
        )
      })}
    </>
  )
}

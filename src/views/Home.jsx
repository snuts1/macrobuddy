import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db.js'
import { todayKey } from '../lib/dates.js'
import TodayCard from '../components/TodayCard.jsx'
import EntryRow from '../components/EntryRow.jsx'

// Home: today's total, quick actions, and today's logged entries.
export default function Home({ onQuickAdd, onCapture, onOpenEntry }) {
  const todays = useLiveQuery(
    () =>
      db.entries
        .where('local_date')
        .equals(todayKey())
        .filter((e) => e.status === 'complete')
        .sortBy('created_at'),
    [],
  )

  const list = (todays ?? []).slice().reverse() // newest first

  return (
    <>
      <TodayCard />

      <div className="actions">
        <button className="btn btn--primary" onClick={onQuickAdd}>
          ＋ Quick add
        </button>
        <button className="btn" onClick={onCapture}>
          📷 Snap
        </button>
      </div>

      <div className="section-title">Today’s log</div>
      {list.length === 0 ? (
        <div className="empty">Nothing logged yet today. Tap “Quick add”.</div>
      ) : (
        list.map((e) => <EntryRow key={e.id} entry={e} onOpen={onOpenEntry} />)
      )}
    </>
  )
}

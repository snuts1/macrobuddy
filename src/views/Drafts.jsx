import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db.js'
import EntryRow from '../components/EntryRow.jsx'

// Drafts inbox (spec §4.3): photo-first captures waiting to be annotated.
export default function Drafts({ onOpenEntry }) {
  const drafts = useLiveQuery(
    () => db.entries.where('status').equals('draft').sortBy('created_at'),
    [],
  )

  const list = (drafts ?? []).slice().reverse()

  return (
    <>
      <div className="section-title">Drafts to complete</div>
      {list.length === 0 ? (
        <div className="empty">
          No drafts. Tap “Snap” on the home tab to capture a photo and fill it in later.
        </div>
      ) : (
        list.map((e) => <EntryRow key={e.id} entry={e} onOpen={onOpenEntry} />)
      )}
    </>
  )
}

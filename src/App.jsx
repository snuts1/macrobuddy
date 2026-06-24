import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import db from './db.js'
import Home from './views/Home.jsx'
import Drafts from './views/Drafts.jsx'
import History from './views/History.jsx'
import EntrySheet from './components/EntrySheet.jsx'
import { createDraftFromPhoto } from './lib/entries.js'
import { installSnapshotFlush } from './lib/snapshot.js'

export default function App() {
  const [tab, setTab] = useState('home')
  // sheet === null: closed. {} : new quick-add. entry object: edit/complete.
  const [sheet, setSheet] = useState(null)
  const fileRef = useRef(null)

  const draftCount = useLiveQuery(
    () => db.entries.where('status').equals('draft').count(),
    [],
  )

  // Flush any pending snapshot when the app is backgrounded/closed (spec §8.1).
  useEffect(() => installSnapshotFlush(), [])

  async function onPhotoPicked(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-picking the same file
    if (!file) return
    const draft = await createDraftFromPhoto(file)
    setTab('drafts')
    setSheet(draft) // jump straight into annotating
  }

  return (
    <div className="app">
      <main className="app__main">
        {tab === 'home' && (
          <Home
            onQuickAdd={() => setSheet({})}
            onCapture={() => fileRef.current?.click()}
            onOpenEntry={setSheet}
          />
        )}
        {tab === 'drafts' && <Drafts onOpenEntry={setSheet} />}
        {tab === 'history' && <History onOpenEntry={setSheet} />}
      </main>

      <nav className="nav">
        <NavBtn id="home" tab={tab} setTab={setTab} icon="🏠" label="Home" />
        <NavBtn
          id="drafts"
          tab={tab}
          setTab={setTab}
          icon="📥"
          label="Drafts"
          count={draftCount}
        />
        <NavBtn id="history" tab={tab} setTab={setTab} icon="📅" label="History" />
      </nav>

      {sheet !== null && (
        <EntrySheet
          entry={Object.keys(sheet).length ? sheet : null}
          onClose={() => setSheet(null)}
        />
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={onPhotoPicked}
      />
    </div>
  )
}

function NavBtn({ id, tab, setTab, icon, label, count }) {
  return (
    <button
      className={tab === id ? 'is-active' : ''}
      onClick={() => setTab(id)}
      aria-current={tab === id ? 'page' : undefined}
    >
      <span className="nav__icon">
        {icon}
        {count > 0 && <span className="nav__count">{count}</span>}
      </span>
      {label}
    </button>
  )
}

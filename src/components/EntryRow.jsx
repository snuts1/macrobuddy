import PhotoThumb from './PhotoThumb.jsx'
import { clockTime } from '../lib/dates.js'

// A single entry line in a list. Tapping it opens the editor.
export default function EntryRow({ entry, onOpen, showTime = true }) {
  const macroBits = [
    entry.protein_g != null && `${entry.protein_g}p`,
    entry.carbs_g != null && `${entry.carbs_g}c`,
    entry.fat_g != null && `${entry.fat_g}f`,
  ].filter(Boolean)

  const meta = [showTime && clockTime(entry.created_at), macroBits.join(' · ')]
    .filter(Boolean)
    .join('  ·  ')

  return (
    <button
      type="button"
      className="entry"
      onClick={() => onOpen(entry)}
      style={{ textAlign: 'left', width: '100%' }}
    >
      {entry.photo_id ? (
        <PhotoThumb photoId={entry.photo_id} className="entry__thumb" alt="" />
      ) : null}
      <div className="entry__body">
        <div className={'entry__desc' + (entry.description ? '' : ' is-empty')}>
          {entry.description || 'Untitled draft'}
          {entry.status === 'draft' && <span className="badge">DRAFT</span>}
        </div>
        {meta && <div className="entry__meta">{meta}</div>}
      </div>
      {entry.calories != null && (
        <div className="entry__cal">{entry.calories} cal</div>
      )}
    </button>
  )
}

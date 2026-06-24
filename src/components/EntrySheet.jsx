import { useEffect, useRef, useState } from 'react'
import PhotoThumb from './PhotoThumb.jsx'
import { calorieMismatch } from '../lib/macros.js'
import { createEntry, updateEntry, deleteEntry } from '../lib/entries.js'

const BLANK = { description: '', calories: '', protein_g: '', carbs_g: '', fat_g: '' }

function toForm(entry) {
  if (!entry) return { ...BLANK }
  const v = (n) => (n == null ? '' : String(n))
  return {
    description: entry.description || '',
    calories: v(entry.calories),
    protein_g: v(entry.protein_g),
    carbs_g: v(entry.carbs_g),
    fat_g: v(entry.fat_g),
  }
}

// Bottom-sheet form for creating a new entry or editing/completing an existing one.
export default function EntrySheet({ entry, onClose }) {
  const isEdit = !!entry
  const [form, setForm] = useState(() => toForm(entry))
  const [saving, setSaving] = useState(false)
  const descRef = useRef(null)

  useEffect(() => {
    descRef.current?.focus()
  }, [])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const mismatch = calorieMismatch(form)

  async function save() {
    setSaving(true)
    try {
      if (isEdit) {
        await updateEntry(entry.id, { ...form, status: 'complete' })
      } else {
        await createEntry(form)
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!confirm('Delete this entry?')) return
    await deleteEntry(entry.id)
    onClose()
  }

  const title = isEdit
    ? entry.status === 'draft'
      ? 'Complete draft'
      : 'Edit entry'
    : 'Quick add'

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>

        {entry?.photo_id && (
          <PhotoThumb photoId={entry.photo_id} className="sheet__photo" alt="Captured food" />
        )}

        <div className="field">
          <label htmlFor="desc">Description</label>
          <input
            id="desc"
            ref={descRef}
            value={form.description}
            onChange={set('description')}
            placeholder="What did you eat?"
            enterKeyHint="done"
          />
        </div>

        <div className="field">
          <label>Calories &amp; macros (optional)</label>
          <div className="macro-grid">
            <Num label="cal" value={form.calories} onChange={set('calories')} />
            <Num label="protein" value={form.protein_g} onChange={set('protein_g')} />
            <Num label="carbs" value={form.carbs_g} onChange={set('carbs_g')} />
            <Num label="fat" value={form.fat_g} onChange={set('fat_g')} />
          </div>
        </div>

        {mismatch && (
          <div className="hint">
            Entered {mismatch.entered} cal, but {mismatch.derived} cal from macros
            ({mismatch.pct}% off). Just a heads-up.
          </div>
        )}

        <div className="sheet__actions">
          {isEdit && (
            <button type="button" className="btn btn--danger" onClick={remove}>
              Delete
            </button>
          )}
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Num({ label, value, onChange }) {
  return (
    <div>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        value={value}
        onChange={onChange}
        placeholder={label}
        aria-label={label}
      />
    </div>
  )
}

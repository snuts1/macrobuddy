import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db.js'
import { todayKey } from '../lib/dates.js'
import { sumTotals, emptyTotals } from '../lib/macros.js'

// Prominent running total for the current local day (spec §5).
export default function TodayCard() {
  const totals = useLiveQuery(async () => {
    const entries = await db.entries
      .where('local_date')
      .equals(todayKey())
      .filter((e) => e.status === 'complete')
      .toArray()
    return sumTotals(entries)
  }, []) ?? emptyTotals()

  return (
    <section className="today">
      <div className="today__label">Today</div>
      <div className="today__cal">
        {Math.round(totals.calories)} <span>cal</span>
      </div>
      <div className="today__macros">
        <Macro label="protein" value={totals.protein_g} />
        <Macro label="carbs" value={totals.carbs_g} />
        <Macro label="fat" value={totals.fat_g} />
      </div>
    </section>
  )
}

function Macro({ label, value }) {
  return (
    <div className="macro">
      <b>{Math.round(value)}g</b>
      <small>{label}</small>
    </div>
  )
}

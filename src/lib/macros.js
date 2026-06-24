// Macro math: rollups and the gentle calorie-mismatch hint (spec §5).

const MACRO_KEYS = ['calories', 'protein_g', 'carbs_g', 'fat_g']

export function emptyTotals() {
  return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
}

// Sum a list of entries into totals. Nulls contribute 0 (spec §5).
export function sumTotals(entries) {
  const t = emptyTotals()
  for (const e of entries) {
    for (const k of MACRO_KEYS) t[k] += Number(e[k]) || 0
  }
  return t
}

// 4*P + 4*C + 9*F. Returns null if no macros were entered.
export function macrosToCalories(e) {
  const p = Number(e.protein_g) || 0
  const c = Number(e.carbs_g) || 0
  const f = Number(e.fat_g) || 0
  if (p === 0 && c === 0 && f === 0) return null
  return 4 * p + 4 * c + 9 * f
}

// Gentle, non-blocking hint: flag when entered calories diverge >15% from the
// macro-derived estimate. Returns null when there's nothing useful to say.
const MISMATCH_THRESHOLD = 0.15

export function calorieMismatch(e) {
  const entered = Number(e.calories)
  if (!entered) return null
  const derived = macrosToCalories(e)
  if (derived == null) return null
  const diff = Math.abs(entered - derived) / entered
  if (diff <= MISMATCH_THRESHOLD) return null
  return { entered, derived: Math.round(derived), pct: Math.round(diff * 100) }
}

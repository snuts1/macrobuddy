// Local-timezone date helpers. The whole app keys daily rollups on a
// `YYYY-MM-DD` string computed in the *local* zone (spec §3 note), which
// sidesteps UTC-vs-local midnight bugs.

export function localDate(d = new Date()) {
  // en-CA gives ISO-ordered YYYY-MM-DD, computed in the runtime's local zone.
  return d.toLocaleDateString('en-CA') // e.g. "2026-06-24"
}

export function timeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

export function todayKey() {
  return localDate(new Date())
}

// Friendly day label for history headers.
export function dayLabel(key) {
  const today = todayKey()
  if (key === today) return 'Today'
  const yd = new Date()
  yd.setDate(yd.getDate() - 1)
  if (key === localDate(yd)) return 'Yesterday'
  // Parse YYYY-MM-DD as a local date (avoid the UTC-parsing trap of new Date(str)).
  const [y, m, day] = key.split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function clockTime(iso) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const millisecondsPerDay = 86_400_000

export function localDateKey(date: Date) {
  return [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

// Date-only settings represent calendar dates. UTC arithmetic avoids DST-length days.
function dateOnlyTimestamp(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-'))
    return NaN
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value
    ? +date
    : NaN
}

export function isDateKey(value: string) {
  return Number.isFinite(dateOnlyTimestamp(value))
}

export function calendarDaysBetween(start: string, end: string) {
  const days =
    (dateOnlyTimestamp(end) - dateOnlyTimestamp(start)) / millisecondsPerDay
  return Number.isFinite(days) ? Math.max(0, days) : null
}

export function offsetLocalDate(offset: number, now = new Date()) {
  const date = new Date(now)
  date.setDate(now.getDate() + offset)
  return localDateKey(date)
}

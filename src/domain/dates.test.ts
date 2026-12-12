import { describe, expect, it } from 'vitest'
import {
  calendarDaysBetween,
  isDateKey,
  localDateKey,
  offsetLocalDate,
} from './dates'

describe('relationship date arithmetic', () => {
  it('counts completed calendar days including leap day', () => {
    expect(calendarDaysBetween('2024-02-28', '2024-03-01')).toBe(2)
    expect(calendarDaysBetween('2026-03-07', '2026-03-10')).toBe(3)
  })
  it('returns zero for the same date and reversed ranges', () => {
    expect(calendarDaysBetween('2025-03-09', '2025-03-09')).toBe(0)
    expect(calendarDaysBetween('2025-03-09', '2025-03-08')).toBe(0)
  })
  it('rejects invalid and ambiguous calendar inputs', () => {
    expect(calendarDaysBetween('2025-02-29', '2025-03-01')).toBeNull()
    expect(isDateKey('2026-1-01')).toBe(false)
    expect(isDateKey('0000-01-01')).toBe(false)
  })
  it('uses the local date across year boundaries', () => {
    const now = new Date(2025, 11, 31, 23)
    expect(localDateKey(now)).toBe('2025-12-31')
    expect(offsetLocalDate(1, now)).toBe('2026-01-01')
  })
})

import { describe, expect, it } from 'vitest'
import { localDay, summarizeEvents } from '../src/dashboard.js'

function event(id, date, type = 'concert') {
  return Object.freeze({ id, date, type })
}

describe('T1 dashboard calendar and event summary', () => {
  it('uses local calendar components on either side of midnight', () => {
    expect(localDay(new Date(2027, 11, 31, 23, 59, 59))).toBe('2027-12-31')
    expect(localDay(new Date(2028, 0, 1, 0, 0, 1))).toBe('2028-01-01')
    expect(localDay(new Date(2028, 1, 29))).toBe('2028-02-29')
  })

  it.each([
    ['2027-12-31', '2028-01-01', '2028-01-02'],
    ['2028-01-31', '2028-02-01', '2028-02-02'],
    ['2028-02-28', '2028-02-29', '2028-03-01'],
    ['2028-02-29', '2028-03-01', '2028-03-02'],
  ])('excludes %s and includes today (%s) and tomorrow (%s)', (before, today, after) => {
    const current = event('current', today, 'festival')
    const next = event('next', after)
    expect(summarizeEvents([next, event('previous', before), current], today)).toEqual({
      events: 3, concerts: 2, festivals: 1, upcoming: 2, past: 1, preview: [current, next],
    })
  })

  it('limits only the preview and resolves equal dates by raw ID without changing the input', () => {
    const rows = Object.freeze([
      event('a', '2029-01-01'),
      event('z', '2028-03-02'),
      event('b', '2028-03-01'),
      event('A', '2028-03-01', 'festival'),
      event('x', '2028-02-29'),
      event('y', '2028-03-03', 'festival'),
      event('past', '2027-12-31'),
    ])
    const summary = summarizeEvents(rows, '2028-02-29')
    expect(summary).toEqual({
      events: 7, concerts: 5, festivals: 2, upcoming: 6, past: 1,
      preview: [rows[4], rows[3], rows[2], rows[1], rows[5]],
    })
    expect(summary.preview[0]).toBe(rows[4])
  })

  it('distinguishes empty collections from all-past events', () => {
    expect(summarizeEvents([], '2028-01-01')).toEqual({
      events: 0, concerts: 0, festivals: 0, upcoming: 0, past: 0, preview: [],
    })
    expect(summarizeEvents([event('past', '2027-12-31', 'festival')], '2028-01-01')).toEqual({
      events: 1, concerts: 0, festivals: 1, upcoming: 0, past: 1, preview: [],
    })
  })
})

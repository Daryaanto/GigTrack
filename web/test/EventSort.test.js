import { expect, test } from 'vitest'
import { defaultEventSort, eventSortOptions, sortEvents } from '../src/eventSort.js'

const rows = Object.freeze([
  { id: 'a', name: 'echo', venue: 'Park', type: 'concert', date: '2028-02-29' },
  { id: 'x', name: 'Alba', venue: 'Zoo', type: 'festival', date: '2027-12-31' },
  { id: 'Z', name: 'ECHO', venue: 'park', type: 'concert', date: '2028-02-29' },
  { id: 'b', name: 'Zulu', venue: 'arena', type: 'festival', date: '2028-03-01' },
].map(Object.freeze))

test.each([
  ['date-asc', ['x', 'Z', 'a', 'b']],
  ['date-desc', ['b', 'Z', 'a', 'x']],
  ['name-asc', ['x', 'Z', 'a', 'b']],
  ['name-desc', ['b', 'Z', 'a', 'x']],
  ['type-asc', ['Z', 'a', 'b', 'x']],
  ['type-desc', ['b', 'x', 'Z', 'a']],
  ['venue-asc', ['b', 'Z', 'a', 'x']],
  ['venue-desc', ['x', 'Z', 'a', 'b']],
])('T5 %s preserves every record and breaks ties by ascending raw ID', (key, ids) => {
  const sorted = sortEvents(rows, key)
  expect(sorted.map(row => row.id)).toEqual(ids)
  expect(sorted).not.toBe(rows)
  for (const [index, id] of ids.entries()) {
    expect(sorted[index]).toBe(rows.find(row => row.id === id))
  }
})

test('T5 defaults missing and unknown keys to earliest and handles empty or singleton lists', () => {
  expect(defaultEventSort).toBe('date-asc')
  expect(eventSortOptions).toHaveLength(8)
  for (const key of [undefined, 'unknown', '__proto__']) {
    expect(sortEvents(rows, key).map(row => row.id)).toEqual(['x', 'Z', 'a', 'b'])
  }
  for (const { key } of eventSortOptions) {
    expect(sortEvents([], key)).toEqual([])
    expect(sortEvents([rows[0]], key)).toEqual([rows[0]])
  }
})

test('T5 text ordering distinguishes accents and is independent of date order', () => {
  const pair = [
    { ...rows[1], name: 'Écho', venue: 'Écho', id: 'A' },
    { ...rows[3], name: 'echo', venue: 'echo', id: 'z' },
  ]
  for (const field of ['venue', 'name']) {
    expect(sortEvents(pair, field + '-asc')).toEqual([pair[1], pair[0]])
    expect(sortEvents(pair, field + '-desc')).toEqual(pair)
  }
})

import { expect, test } from 'vitest'
import {
  defaultEventSort, defaultEventSortCriteria, eventSortOptions, sortEvents, validEventSort,
} from '../src/eventSort.js'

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

const tied = Object.freeze([
  { id: 'a', type: 'concert', date: '2028-03-01', name: 'echo', venue: 'Park' },
  { id: 'b', type: 'concert', date: '2028-03-01', name: 'Alba', venue: 'Arena' },
  { id: 'Z', type: 'concert', date: '2028-03-01', name: 'ECHO', venue: 'park' },
  { id: 'c', type: 'concert', date: '2028-03-01', name: 'Echo', venue: 'Zoo' },
  { id: 'd', type: 'concert', date: '2028-03-02', name: 'Aaron', venue: 'Zoo' },
  { id: 'e', type: 'festival', date: '2028-02-29', name: 'Aaron', venue: 'Zoo' },
].map(Object.freeze))
const type = Object.freeze({ field: 'type', direction: 'asc' })
const date = Object.freeze({ field: 'date', direction: 'asc' })
const name = Object.freeze({ field: 'name', direction: 'asc' })
const venue = Object.freeze({ field: 'venue', direction: 'desc' })

test.each([
  [[type, date], ['Z', 'a', 'b', 'c', 'd', 'e']],
  [[type, date, name], ['b', 'Z', 'a', 'c', 'd', 'e']],
  [[type, date, name, venue], ['b', 'c', 'Z', 'a', 'd', 'e']],
  [[date, type, name, venue], ['e', 'b', 'c', 'Z', 'a', 'd']],
  [[type, date, venue, name], ['c', 'Z', 'a', 'b', 'd', 'e']],
  [[{ ...type, direction: 'desc' }, { ...date, direction: 'desc' }, name], ['e', 'd', 'b', 'Z', 'a', 'c']],
])('T1 applies all configured priorities for %j', (criteria, ids) => {
  Object.freeze(criteria)
  expect(validEventSort(criteria)).toBe(true)
  const sorted = sortEvents(tied, criteria)
  expect(sorted.map(row => row.id)).toEqual(ids)
  expect(sorted).not.toBe(tied)
  for (const [index, id] of ids.entries()) {
    expect(sorted[index]).toBe(tied.find(row => row.id === id))
  }
  expect(tied.map(row => row.id)).toEqual(['a', 'b', 'Z', 'c', 'd', 'e'])
})

test('T1 rejects invalid configurations and sorts by the default at the comparison boundary', () => {
  expect(defaultEventSortCriteria).toEqual([date])
  const invalid = [
    null, {}, { 0: date, length: 1 }, [], [null], [['date', 'asc']],
    [{ field: 'constructor', direction: 'asc' }], [{ field: 'date', direction: 1 }],
    [date, { ...date, direction: 'desc' }], [date, type, name, venue, date],
    [date, , name],
  ]
  for (const criteria of invalid) {
    expect(validEventSort(criteria)).toBe(false)
    expect(sortEvents(rows, criteria).map(row => row.id)).toEqual(['x', 'Z', 'a', 'b'])
  }
  expect(sortEvents([], [type, name])).toEqual([])
  expect(sortEvents([rows[0]], [type, name])).toEqual([rows[0]])
})

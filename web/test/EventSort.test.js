import { expect, test } from 'vitest'
import {
  defaultEventSortCriteria, sortEvents, validEventSort,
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
  const [field, direction] = key.split('-')
  const sorted = sortEvents(rows, [{ field, direction }])
  expect(sorted.map(row => row.id)).toEqual(ids)
  expect(sorted).not.toBe(rows)
  for (const [index, id] of ids.entries()) {
    expect(sorted[index]).toBe(rows.find(row => row.id === id))
  }
})

test('T5 text ordering distinguishes accents and is independent of date order', () => {
  const pair = [
    { ...rows[1], name: 'Écho', venue: 'Écho', id: 'A' },
    { ...rows[3], name: 'echo', venue: 'echo', id: 'z' },
  ]
  for (const field of ['venue', 'name']) {
    expect(sortEvents(pair, [{ field, direction: 'asc' }])).toEqual([pair[1], pair[0]])
    expect(sortEvents(pair, [{ field, direction: 'desc' }])).toEqual(pair)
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

test('T7 newest compares full precision, breaks ties by ID and places unavailable times last', () => {
  const recent = '2028-02-29T23:59:59.000000002Z'
  const input = [
    { id: 'm', createdAt: null },
    { id: 'z', createdAt: recent },
    { id: 'a', createdAt: '2028-02-29T23:59:59.000000001Z' },
    { id: 'Z', createdAt: recent },
    { id: 'd', createdAt: '2099-02-29T23:59:59.000000000Z' },
    { id: 'f', createdAt: '9999-12-31T23:59:59Z' },
    { id: 'h', createdAt: '2028-02-29T24:00:00.000000000Z' },
    { id: 'c', createdAt: 123 },
    { id: 'b' },
  ]
  expect(validEventSort([])).toBe(true)
  expect(sortEvents(input, []).map(row => row.id)).toEqual(['Z', 'z', 'a', 'b', 'c', 'd', 'f', 'h', 'm'])
})

test('T1 rejects invalid configurations and sorts by the default at the comparison boundary', () => {
  expect(defaultEventSortCriteria).toEqual([])
  expect(Object.isFrozen(defaultEventSortCriteria)).toBe(true)
  const invalid = [
    undefined, null, 'date-desc', {}, { 0: date, length: 1 }, [null], [['date', 'asc']],
    [{ field: 'constructor', direction: 'asc' }], [{ field: 'date', direction: 1 }],
    [date, { ...date, direction: 'desc' }], [date, type, name, venue, date],
    [date, , name],
  ]
  for (const criteria of invalid) {
    expect(validEventSort(criteria)).toBe(false)
    expect(sortEvents(rows, criteria).map(row => row.id)).toEqual(['Z', 'a', 'b', 'x'])
  }
  expect(sortEvents([], [type, name])).toEqual([])
  expect(sortEvents([rows[0]], [type, name])).toEqual([rows[0]])
})

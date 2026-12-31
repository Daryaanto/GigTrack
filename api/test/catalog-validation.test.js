import assert from 'node:assert/strict'
import test from 'node:test'
import { CatalogError, validWriteId, validateCatalogBody } from '../src/catalog-validation.js'

const examples = {
  artists: { name: ' Eșantion ' },
  events: {
    name: 'Evening', venue: 'Hall', date: '2024-02-29', type: 'concert', artistIds: [' a '],
  },
  tickets: { eventId: ' show ', price: 0.01 },
}

function rejected(collection, body, partial = false, message = /./) {
  assert.throws(() => validateCatalogBody(collection, body, { partial }), error =>
    error instanceof CatalogError && error.status === 400 && message.test(error.message))
}

for (const [collection, record] of Object.entries(examples)) {
  test(`T1 ${collection} accepts complete and partial inputs unchanged and requires all create fields`, () => {
    const original = structuredClone(record)
    validateCatalogBody(collection, record)
    for (const [key, value] of Object.entries(record)) {
      const { [key]: omitted, ...rest } = record
      rejected(collection, rest, false, new RegExp(key))
      validateCatalogBody(collection, { [key]: value }, { partial: true })
      rejected(collection, { [key]: null }, true, new RegExp(key))
    }
    assert.deepEqual(record, original)
  })

  test(`T1 ${collection} rejects empty, inherited, immutable and unsupported inputs`, () => {
    for (const partial of [false, true]) {
      for (const body of [undefined, null, [], {}, 'string', true, 1, Object.create(record)]) {
        rejected(collection, body, partial)
      }
      for (const key of ['id', 'createdAt', 'ownerId', 'admin', '__proto__', 'constructor', 'unknown']) {
        rejected(collection, { ...record, [key]: 'spoof' }, partial)
      }
    }
  })
}

test('T1 strings must be well-formed and nonblank', () => {
  for (const value of ['', ' \t\n', '\ud800', 42, true, {}, ['text']]) {
    rejected('artists', { name: value })
    rejected('events', { name: value }, true)
    rejected('events', { venue: value }, true)
  }
})

test('T1 IDs reject reserved paths, invalid Unicode and excess UTF-8 bytes', () => {
  assert.equal(validWriteId('é'.repeat(750)), true)
  for (const id of ['', '  ', '.', '..', '/', 'a/b', '__reserved__', '\ud800', 'é'.repeat(751), 1, null]) {
    assert.equal(validWriteId(id), false)
    rejected('events', { artistIds: [id] }, true)
    rejected('tickets', { eventId: id }, true)
  }
})

test('T1 dates round-trip and types are exact', () => {
  for (const date of ['1900-02-29', '2025-02-29', '2024-04-31', '2024-13-01', '2024-2-9', 20240209]) {
    rejected('events', { date }, true)
  }
  for (const type of ['Concert', 'concert ', 'show', 2]) rejected('events', { type }, true)
})

test('T1 lineups use distinct IDs and validate the resulting event type', () => {
  for (const artistIds of [[], 'id', {}, ['a', 'a']]) rejected('events', { artistIds }, true)
  const festival = { ...examples.events, type: 'festival' }
  validateCatalogBody('events', { type: 'festival' }, { partial: true })
  rejected('events', festival)
  rejected('events', { ...examples.events, artistIds: ['a', 'b'] })
  for (const artistIds of [['a', 'b'], ['a', 'b', 'c', 'd']]) {
    validateCatalogBody('events', { ...festival, artistIds })
    validateCatalogBody('events', { artistIds }, { partial: true })
  }
})

test('T1 prices require finite positive numbers without coercion', () => {
  for (const price of [0, -1, Infinity, -Infinity, NaN, '1', true, [5]]) {
    rejected('tickets', { price }, true)
    rejected('tickets', { ...examples.tickets, price })
  }
})

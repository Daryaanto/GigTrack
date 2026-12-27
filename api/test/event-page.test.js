import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { eventKeys } from '../src/event-order.js'
import { parsePage } from '../src/pagination.js'
import { readRecords } from '../src/read-records.js'

function* orders(fields, prefix = []) {
  if (prefix.length) yield prefix
  for (const field of fields) {
    for (const direction of ['asc', 'desc']) {
      yield* orders(fields.filter(value => value !== field), [...prefix, { field, direction }])
    }
  }
}

// Emulate Firestore value bounds over the fields actually requested by the reader.
function sourceFor(docs, caps) {
  return {
    where(field, operator, value) {
      assert.equal(operator, '==')
      const order = []
      let bound = []
      let inclusive = true
      let limit
      function compare(doc, values) {
        for (const [i, right] of values.entries()) {
          const [field, direction] = order[i]
          const left = doc.data()[field]
          const delta = Buffer.isBuffer(left) ? left.compare(right) : left.localeCompare(right)
          if (delta) return direction === 'asc' ? delta : -delta
        }
        return 0
      }
      return {
        orderBy(field, direction) {
          order.push([field, direction])
          return this
        },
        startAfter(...values) {
          inclusive = false
          bound = values
          return this
        },
        startAt(...values) {
          bound = values
          return this
        },
        limit(size) {
          limit = size
          caps.push(size)
          return this
        },
        async get() {
          const matches = docs.filter(doc => doc.data()[field] === value &&
            compare(doc, bound) >= (inclusive ? 0 : 1))
          matches.sort((a, b) => compare(a, order.map(([key]) => b.data()[key])))
          return { docs: matches.slice(0, limit) }
        },
      }
    },
  }
}

test('all 632 event orders preserve browser ties and resume correctly across partitions', {
  skip: !process.env.EVENT_ORDER_ICU_LIBRARY && 'Requires the ICU 74.2 library',
}, async () => {
  const env = { ...process.env, EVENT_ORDER_MODE: 'ready' }
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/event-collation.json', import.meta.url)))
  const [first, second] = fixture.at(-1)
  // Browser-derived equivalence classes for the two independent text criteria.
  const rank = new Map([[first, 0], [second, 1], ['a', 0], ['A', 0], ['á', 1]])
  const docs = Array.from({ length: 16 }, (_, i) => {
    const id = String(99 - i)
    const row = {
      name: i & 1 ? second : first, venue: i & 2 ? 'á' : i & 1 ? 'A' : 'a',
      date: i & 4 ? '2027-01-02' : '2027-01-01', type: i & 8 ? 'festival' : 'concert',
      artistIds: ['artist'],
    }
    const data = { ...row, ...eventKeys(id, row, env) }
    return { id, data: () => data }
  })
  const tied = { ...docs[0].data(), ...eventKeys('00', docs[0].data(), env) }
  docs.push({ id: '00', data: () => tied })
  const caps = []
  const db = {
    collection: name => name === 'events' ? sourceFor(docs, caps) : { doc: id => ({ id }) },
    getAll: async () => [{ id: 'artist', data: () => ({ name: 'Artist' }) }],
  }
  let count = 0
  for (const order of orders(['date', 'name', 'venue', 'type'])) {
    const sort = order.map(({ field, direction }) => field + ':' + direction).join(',')
    const expected = [...docs].sort((a, b) => {
      for (const { field, direction } of order) {
        const left = a.data()[field]
        const right = b.data()[field]
        const diff = rank.has(left) ? rank.get(left) - rank.get(right) : left.localeCompare(right)
        if (diff) return direction === 'asc' ? diff : -diff
      }
      return a.id.localeCompare(b.id)
    })
    let cursor = ''
    const received = []
    do {
      caps.length = 0
      const page = parsePage('events', undefined, '?page=1&limit=3&sort=' + sort + cursor)
      const { items, pagination } = await readRecords('events', undefined, page, { db })
      assert.ok(caps.length >= 1 && caps.length <= 2 && caps.every(cap => cap === 4))
      assert.ok(items.every(item => !('orderName' in item)))
      received.push(...items.map(item => item.id))
      assert.ok(received.length <= docs.length)
      assert.equal(pagination.hasMore, received.length < docs.length)
      cursor = pagination.nextCursor ? '&cursor=' + pagination.nextCursor : ''
    } while (cursor)
    assert.deepEqual(received, expected.map(doc => doc.id), sort)
    count++
  }
  assert.equal(count, 632)
})

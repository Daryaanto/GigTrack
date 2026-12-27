import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { eventCollation, eventKeys, idKeys } from '../src/event-order.js'
import { writeRecord } from '../src/write-records.js'

const fixture = JSON.parse(readFileSync(new URL('./fixtures/event-collation.json', import.meta.url)))
const native = { skip: !process.env.EVENT_ORDER_ICU_LIBRARY && 'Requires the ICU 74.2 library' }

test('legacy mode needs no ICU path and keyed modes require an absolute library path', () => {
  assert.deepEqual(eventKeys('id', {}, {}), {})
  assert.throws(() => eventCollation({ EVENT_ORDER_MODE: 'other' }))
  assert.throws(() => eventCollation({ EVENT_ORDER_MODE: 'ready' }))
})

test('split binary ID ordering matches JavaScript strings through the maximum ID length', () => {
  const ids = ['a', 'ab', '\u{10000}', '\ue000', 'a'.repeat(750), 'a'.repeat(1500),
    'a'.repeat(749) + '\u{10000}', 'a'.repeat(751)]
  for (const a of ids) {
    const left = idKeys(a)
    assert.ok(left.orderIdFirst.length <= 1500 && left.orderIdLast.length <= 1500)
    for (const b of ids) {
      const right = idKeys(b)
      const result = left.orderIdFirst.compare(right.orderIdFirst) ||
        left.orderIdLast.compare(right.orderIdLast)
      assert.equal(result, a < b ? -1 : a > b ? 1 : 0)
    }
  }
})

test('native secondary keys match the Chromium 140 fixture', native, () => {
  const key = eventCollation({ ...process.env, EVENT_ORDER_MODE: 'ready' })
  for (const [a, b, expected] of fixture) assert.equal(key(a).compare(key(b)), expected)
  assert.throws(() => key('x'.repeat(2000), 'name'), { status: 400 })
})

test('POST and merged PATCH store keys atomically and return only public fields', native, async t => {
  const original = process.env
  t.after(() => { process.env = original })
  process.env = { ...original, EVENT_ORDER_MODE: 'key-writing' }
  const ref = { id: 'event' }
  const event = { type: 'concert', artistIds: ['a'], date: '2027-01-01', venue: 'Hall', name: 'Live' }
  let stored
  const tx = {
    get: async () => ({ exists: true, data: () => stored }),
    getAll: async () => [{ exists: true, id: 'a', data: () => ({ name: 'Artist' }) }],
    create(target, data) {
      assert.equal(target, ref)
      stored = data
    },
    update(target, data) {
      assert.equal(target, ref)
      stored = { ...stored, ...data }
    },
  }
  const connect = () => ({
    collection: () => ({ doc: () => ref }),
    runTransaction: run => run(tx),
  })
  const created = await writeRecord('events', 'POST', undefined, event, connect)
  assert.deepEqual(created, { id: ref.id, ...event })
  assert.deepEqual(stored, { ...event, ...eventKeys(ref.id, event) })
  const before = stored
  process.env.EVENT_ORDER_MODE = 'ready'
  const patch = body => writeRecord('events', 'PATCH', ref.id, body, connect)
  const updated = await patch({ name: 'Été' })
  assert.deepEqual(updated, { ...created, name: 'Été' })
  assert.deepEqual(stored.orderVenue, before.orderVenue)
  assert.notDeepEqual(stored.orderName, before.orderName)
  assert.deepEqual(stored.orderName, eventKeys(ref.id, updated).orderName)
  const committed = stored
  await assert.rejects(patch({ venue: 'v'.repeat(2000) }), { status: 400 })
  await assert.rejects(patch({ orderVersion: 3 }), { status: 400 })
  assert.equal(stored, committed)
})

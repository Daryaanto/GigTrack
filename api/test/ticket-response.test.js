import assert from 'node:assert/strict'
import test from 'node:test'
import { parsePage } from '../src/pagination.js'
import { readRecords } from '../src/read-records.js'
import { writeRecord } from '../src/write-records.js'

const concert = { name: 'Live', venue: 'Hall', date: '2028-02-29', type: 'concert' }
const festival = { ...concert, name: 'Open Air', venue: 'Park', type: 'festival' }
const ticket = { eventId: 'show', price: 4.5 }
const response = { id: 'a', ...ticket, event: concert }
const metadata = 'catalog_metadata/versions'

function fixture() {
  const data = {
    'artists/one': { name: 'One' },
    'artists/two': { name: 'Two' },
    'events/show': { ...concert, artistIds: ['one'], privateField: 'private' },
    'events/fest': { ...festival, artistIds: ['two', 'one'], privateField: 'private' },
    'tickets/a': { ...ticket, privateField: 'hidden', event: { name: 'spoof' } },
    'tickets/b': { ...ticket, price: 0 },
    'tickets/c': { eventId: 'fest', price: 12 },
    [metadata]: { ticketsVersion: 4 },
  }
  const reads = []
  const writes = []
  const snapshot = path => ({
    id: path.split('/')[1], exists: !!data[path], data: () => data[path],
  })
  const get = ref => {
    reads.push(ref.path)
    return snapshot(ref.path)
  }
  const getAll = (...refs) => {
    reads.push(refs.map(ref => ref.path))
    // Never depend on the ordering of parent snapshots.
    return refs.map(ref => snapshot(ref.path)).reverse()
  }
  const doc = path => ({ path, id: path.split('/')[1], get: () => get({ path }) })
  const tx = {
    get, getAll,
    set: (ref, fields) => writes.push(['set', ref.path, fields]),
    create: (ref, fields) => writes.push(['create', ref.path, fields]),
    update: (ref, fields) => writes.push(['update', ref.path, fields]),
    delete: ref => writes.push(['delete', ref.path]),
  }
  const db = {
    doc, getAll, runTransaction: run => run(tx),
    collection(name) {
      let limit
      return {
        doc: (id = 'new') => doc(name + '/' + id),
        orderBy() { return this },
        limit(count) { limit = count; return this },
        get() {
          reads.push([name, limit])
          return { docs: ['a', 'b', 'c'].slice(0, limit).map(id => snapshot(name + '/' + id)) }
        },
      }
    },
  }
  return { db, data, reads, writes, tx }
}

test('T6 list joins distinct event parents by ID after one shared artist lookup', async () => {
  const f = fixture()
  assert.deepEqual(await readRecords('tickets', undefined, undefined, f), [
    response, { ...response, id: 'b', price: 0 }, { id: 'c', eventId: 'fest', price: 12, event: festival },
  ])
  assert.deepEqual(f.reads, [['tickets', undefined], ['events/show', 'events/fest'], ['artists/two', 'artists/one']])
})

test('T6 page projection excludes the lookahead and reuses a repeated parent', async () => {
  const f = fixture()
  delete f.data['events/fest']
  const page = parsePage('tickets', undefined, '?page=1&limit=2')
  const result = await readRecords('tickets', undefined, page, f)
  assert.deepEqual(result.items, [response, { ...response, id: 'b', price: 0 }])
  assert.equal(result.pagination.hasMore, true)
  assert.equal(parsePage('tickets', undefined, '?page=1&cursor=' + result.pagination.nextCursor).anchor.id, 'b')
  assert.deepEqual(f.reads, [['tickets', 3], ['events/show'], ['artists/one']])
})

test('T6 detail returns the exact projection with the existing three reads', async () => {
  const f = fixture()
  assert.deepEqual(await readRecords('tickets', 'a', undefined, f), response)
  assert.deepEqual(f.reads, ['tickets/a', ['events/show'], ['artists/one']])
})

test('T6 POST only stores the submitted ticket and uses one transactional parent check', async () => {
  const f = fixture()
  const result = await writeRecord('tickets', 'POST', undefined, { ...ticket }, f)
  assert.deepEqual(result, { record: { ...response, id: 'new' }, version: 5 })
  assert.deepEqual(f.reads, ['events/show', ['artists/one'], metadata])
  assert.deepEqual(f.writes[1], ['create', 'tickets/new', ticket])
  assert.equal(f.writes.length, 2)
})

test('T6 PATCH recomputes its summary inside each transaction attempt and writes only the change', async () => {
  const f = fixture()
  f.db.runTransaction = async run => {
    const first = await run(f.tx)
    assert.deepEqual(first.record.event, festival)
    f.data['events/fest'].venue = 'Garden'
    return run(f.tx)
  }
  const change = { eventId: 'fest' }
  const result = await writeRecord('tickets', 'PATCH', 'a', change, f)
  assert.deepEqual(result, { record: { ...response, ...change, event: { ...festival, venue: 'Garden' } }, version: 5 })
  const reads = ['tickets/a', 'events/fest', ['artists/two', 'artists/one'], metadata]
  assert.deepEqual(f.reads, [...reads, ...reads])
  assert.deepEqual(f.writes.filter(([op]) => op === 'update'), Array(2).fill(['update', 'tickets/a', change]))
})

test('T6 summaries are rejected on input and DELETE returns only its version', async () => {
  const f = fixture()
  for (const [method, id] of [['POST', undefined], ['PATCH', 'a']]) {
    await assert.rejects(writeRecord('tickets', method, id, { ...ticket, event: concert }, f), { status: 400 })
  }
  assert.deepEqual(f.reads, [])
  assert.deepEqual(await writeRecord('tickets', 'DELETE', 'a', undefined, f), { version: 5 })
  assert.deepEqual(f.reads, ['tickets/a', metadata])
  assert.deepEqual(f.writes.at(-1), ['delete', 'tickets/a'])
})

for (const path of ['events/show', 'artists/one']) {
  test('T6 missing or malformed parent fails closed at ' + path, async () => {
    for (const bad of [undefined, { name: 7 }]) {
      const f = fixture()
      f.data[path] = bad
      await assert.rejects(readRecords('tickets', 'a', undefined, f))
      await assert.rejects(writeRecord('tickets', 'PATCH', 'a', { price: 3 }, f))
      assert.deepEqual(f.writes, [])
    }
  })
}

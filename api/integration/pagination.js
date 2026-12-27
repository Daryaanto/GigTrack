import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { firebaseSettings, serverFirestore, closeServerFirebase } from '../src/firebase-admin.js'
import { readRecords } from '../src/read-records.js'
import { writeRecord } from '../src/write-records.js'
import { parsePage } from '../src/pagination.js'
import { migrate } from '../scripts/migrate-event-order.js'
import { sortEvents } from '../../web/src/eventSort.js'

test('legacy migration, bounded persisted queries and deleted cursor anchors', async t => {
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const db = serverFirestore()
  const owned = []
  t.after(async () => {
    try {
      for (const ref of owned.reverse()) await ref.delete()
    } finally {
      await closeServerFirebase()
    }
  })
  for (const collection of ['events', 'artists', 'tickets']) {
    assert.ok((await db.collection(collection).limit(1).get()).empty)
  }
  async function create(collection, fields) {
    const row = await writeRecord(collection, 'POST', undefined, fields)
    owned.push(db.collection(collection).doc(row.id))
    return row
  }
  process.env.EVENT_ORDER_MODE = 'legacy'
  const artists = []
  for (let i = 0; i < 6; i++) artists.push(await create('artists', { name: 'Artist ' + i }))
  const events = []
  for (let i = 0; i < 12; i++) {
    events.push(await create('events', {
      name: ['A', 'a', 'Á'][i % 3], venue: i % 4 ? 'Hall' : 'Arena',
      date: i % 3 ? '2027-01-01' : '2027-01-02', type: i % 2 ? 'concert' : 'festival',
      artistIds: artists.slice(0, i % 2 ? 1 : 2).map(row => row.id),
    }))
  }
  process.env.EVENT_ORDER_MODE = 'key-writing'
  const run = args => migrate(args, process.env, () => db, () => {})
  assert.equal((await run([])).pending, 12)
  await run(['--apply', '--confirm-emulator', 'demo-gigtrack'])
  assert.equal((await run(['--verify'])).pending, 0)
  process.env.EVENT_ORDER_MODE = 'ready'
  events[0] = await writeRecord('events', 'PATCH', events[0].id, { venue: 'Stage' })
  await run(['--verify'])
  const fetchPage = (collection, sort, cursor) => {
    const query = new URLSearchParams({ page: '1', limit: '3' })
    if (sort) query.set('sort', sort)
    if (cursor) query.set('cursor', cursor)
    return readRecords(collection, undefined, parsePage(collection, undefined, '?' + query))
  }
  async function collect(collection, sort) {
    const rows = []
    let cursor
    do {
      const page = await fetchPage(collection, sort, cursor)
      assert.ok(page.items.length <= 3)
      rows.push(...page.items)
      assert.ok(rows.length <= 12)
      cursor = page.pagination.nextCursor
      assert.equal(Boolean(cursor), page.pagination.hasMore)
    } while (cursor)
    return rows
  }
  const byId = (a, b) => a.id < b.id ? -1 : Number(a.id > b.id)
  assert.deepEqual(await collect('artists'), artists.toSorted(byId))
  assert.deepEqual(await collect('tickets'), [])
  for (const sort of ['date:asc', 'type:asc', 'type:desc,name:asc', 'date:asc,type:desc,venue:asc',
    'name:desc,type:asc,date:desc', 'venue:desc,date:asc,type:desc', 'name:asc,venue:desc']) {
    const order = sort.split(',').map(pair => {
      const [field, direction] = pair.split(':')
      return { field, direction }
    })
    assert.deepEqual(await collect('events', sort), sortEvents(events, order), sort)
  }

  await t.test('four ordered fields preserve Chromium Unicode order across persisted page boundaries', async () => {
    const fixture = JSON.parse(readFileSync(new URL('../test/fixtures/event-collation.json', import.meta.url)))
    const [before, after, comparison] = fixture.at(-1)
    assert.equal(comparison, -1)
    const ids = events.map(row => row.id).sort()
    // Chromium 140 orders the two names distinctly. Node 22.18 treats them as equal.
    // Give the later name smaller IDs so falling back to ID order is observable.
    const expected = [...ids.slice(6), ...ids.slice(0, 6)]
    for (const [index, id] of expected.entries()) {
      const position = index % 6
      const concert = position === 5
      const row = await writeRecord('events', 'PATCH', id, {
        name: index < 6 ? before : after,
        type: concert ? 'concert' : 'festival',
        artistIds: artists.slice(0, concert ? 1 : 2).map(row => row.id),
        date: position === 4 ? '2027-01-02' : '2027-01-01',
        venue: position === 0 ? 'Zoo' : 'Arena',
      })
      events[events.findIndex(event => event.id === id)] = row
    }

    const sort = 'name:asc,type:desc,date:asc,venue:desc'
    const received = []
    const seen = new Set()
    let cursor
    for (let offset = 0; offset < expected.length; offset += 3) {
      const page = await fetchPage('events', sort, cursor)
      const ids = page.items.map(row => row.id)
      assert.deepEqual(ids, expected.slice(offset, offset + 3))
      received.push(...ids)
      cursor = page.pagination.nextCursor
      assert.equal(page.pagination.hasMore, offset + 3 < expected.length)
      if (page.pagination.hasMore) {
        assert.ok(cursor && !seen.has(cursor))
        seen.add(cursor)
        const request = parsePage('events', undefined, '?page=1&sort=' + sort + '&cursor=' + cursor)
        assert.equal(request.anchor.id, ids.at(-1))
      } else {
        assert.equal(cursor, null)
      }
    }
    assert.deepEqual(received, expected)
  })
  const first = await fetchPage('events')
  await writeRecord('events', 'DELETE', first.items.at(-1).id)
  const next = await fetchPage('events', undefined, first.pagination.nextCursor)
  assert.deepEqual(next.items, sortEvents(events).slice(3, 6))
  const tickets = []
  for (let i = 0; i < 7; i++) {
    tickets.push(await create('tickets', { price: 10 + i, eventId: first.items[0].id }))
  }
  assert.deepEqual(await collect('tickets'), tickets.toSorted(byId))
})

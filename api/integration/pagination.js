import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCreatedAt } from '../src/record-values.js'
import { firebaseSettings, serverFirestore, closeServerFirebase } from '../src/firebase-admin.js'
import { readRecords } from '../src/read-records.js'
import { writeRecord } from '../src/write-records.js'
import { parsePage } from '../src/pagination.js'

test('bounded persisted artist and ticket queries survive deleted anchors', async t => {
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
    const { record: row } = await writeRecord(collection, 'POST', undefined, fields)
    owned.push(db.collection(collection).doc(row.id))
    return row
  }
  const artists = []
  for (let i = 0; i < 6; i++) artists.push(await create('artists', { name: 'Artist ' + i }))
  async function fetchPage(collection, cursor) {
    const query = new URLSearchParams({ page: '1', limit: '3' })
    if (cursor) query.set('cursor', cursor)
    return readRecords(collection, undefined, parsePage(collection, undefined, '?' + query))
  }

  async function traverse(collection, rows) {
    const expected = rows.toSorted((a, b) => Buffer.compare(Buffer.from(a.id), Buffer.from(b.id)))
    let cursor
    for (let offset = 0; offset < expected.length; offset += 3) {
      const page = await fetchPage(collection, cursor)
      assert.deepEqual(page.items, expected.slice(offset, offset + 3))
      cursor = page.pagination.nextCursor
      assert.equal(page.pagination.hasMore, offset + 3 < expected.length)
      assert.equal(Boolean(cursor), page.pagination.hasMore)
    }
    const first = await fetchPage(collection)
    await writeRecord(collection, 'DELETE', first.items.at(-1).id)
    const next = await fetchPage(collection, first.pagination.nextCursor)
    assert.deepEqual(next.items, expected.slice(3, 6))
    return expected[0]
  }

  const artist = await traverse('artists', artists)
  const event = await create('events', {
    name: 'Concert', venue: 'Hall', date: '2027-01-01', type: 'concert', artistIds: [artist.id],
  })
  assert.deepEqual(await readRecords('events'), [event])
  assert.deepEqual(await fetchPage('tickets'), {
    items: [], pagination: { hasMore: false, nextCursor: null },
  })
  const tickets = []
  for (let i = 0; i < 7; i++) {
    const fields = { price: 10 + i, eventId: event.id }
    const row = await create('tickets', fields)
    const { name, venue, date, type } = event
    const { createdAt, ...stored } = (await db.collection('tickets').doc(row.id).get()).data()
    assert.deepEqual(row, { id: row.id, createdAt: formatCreatedAt(createdAt), ...fields, event: { name, venue, date, type } })
    assert.deepEqual(stored, fields)
    tickets.push(row)
  }
  await traverse('tickets', tickets)
})

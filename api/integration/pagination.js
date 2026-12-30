import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCreatedAt } from '../src/record-values.js'
import { firebaseSettings, serverFirestore, closeServerFirebase } from '../src/firebase-admin.js'
import { readRecords } from '../src/read-records.js'
import { Timestamp } from 'firebase-admin/firestore'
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
  function fetchPage(collection, sort, cursor, limit = 20) {
    const query = new URLSearchParams({ page: '1', limit })
    if (sort) query.set('sort', sort)
    if (cursor) query.set('cursor', cursor)
    return readRecords(collection, undefined, parsePage(collection, undefined, '?' + query))
  }

  const bytes = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b))
  const summary = { name: 'Concert', venue: 'Hall', date: '2027-01-01', type: 'concert' }
  const empty = { items: [], pagination: { hasMore: false, nextCursor: null } }
  for (const resource of ['artists', 'tickets']) {
    const artists = resource === 'artists'
    const field = artists ? 'name' : 'price'
    const inputs = artists ? ['', 'Z', 'a', 'Ab', 'é', 'A', 'alpha'] : [10, 2, 0.5, 120, 9.25, 99]
    const rows = []
    const batch = db.batch()
    if (!artists) {
      const event = db.collection('events').doc('show')
      owned.push(event)
      batch.create(event, { ...summary, artistIds: ['r0'] })
    }
    for (let i = 0; i < 45; i++) {
      const ref = db.collection(resource).doc('r' + i)
      owned.push(ref)
      const createdAt = new Timestamp(100 + i % 2, (i % 3) * 1000)
      const data = { createdAt, [field]: inputs[i % inputs.length] }
      if (!artists) data.eventId = 'show'
      batch.create(ref, data)
      const row = { ...data, id: ref.id, createdAt: formatCreatedAt(createdAt) }
      if (!artists) row.event = summary
      rows.push(row)
    }
    assert.deepEqual(await fetchPage(resource), empty)
    await batch.commit()

    for (const sort of ['newest', field + '-asc', field + '-desc']) {
      const direction = sort.endsWith('asc') ? 1 : -1
      const compare = sort === 'newest' ? (a, b) => bytes(a.createdAt, b.createdAt)
        : artists ? (a, b) => bytes(a.name, b.name) : (a, b) => a.price - b.price
      const expected = rows.toSorted((a, b) => direction * (compare(a, b) || bytes(a.id, b.id)))
      const actual = []
      let cursor
      for (const size of [20, 20, 5]) {
        const page = await fetchPage(resource, sort, cursor)
        assert.equal(page.items.length, size)
        actual.push(...page.items)
        cursor = page.pagination.nextCursor
        assert.equal(page.pagination.hasMore, size !== 5)
        assert.equal(Boolean(cursor), page.pagination.hasMore)
      }
      assert.equal(cursor, null)
      assert.deepEqual(actual, expected)
      assert.equal(new Set(actual.map(row => row.id)).size, 45)
      const exact = await fetchPage(resource, sort === 'newest' ? undefined : sort, null, 45)
      assert.deepEqual(exact, { ...empty, items: expected })

      const first = await fetchPage(resource, sort, null, 1)
      const ref = db.collection(resource).doc(first.items[0].id)
      const data = (await ref.get()).data()
      if (sort === 'name-asc') assert.equal(data.name, '')
      await ref.delete()
      const next = await fetchPage(resource, sort, first.pagination.nextCursor, 3)
      assert.deepEqual(next.items, expected.slice(1, 4))
      await ref.create(data)
    }
  }
})

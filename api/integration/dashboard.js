import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import app from '../src/app.js'
import { withIdentity } from './auth-fixtures.js'
import { closeServerFirebase, firebaseSettings, serverFirestore } from '../src/firebase-admin.js'
import { writeRecord } from '../src/write-records.js'

test('authenticated dashboard aggregates and local-day preview after CRUD', async t => {
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const db = serverFirestore()
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const owned = []
  t.after(async () => {
    server.close()
    try {
      for (const ref of owned.reverse()) await ref.delete()
    } finally {
      await closeServerFirebase()
    }
  })
  const url = 'http://127.0.0.1:' + server.address().port + '/api/dashboard?today=2027-01-01'
  assert.equal((await fetch(url)).status, 401)
  for (const name of ['artists', 'events', 'tickets']) {
    assert.ok((await db.collection(name).limit(1).get()).empty)
  }
  async function create(name, body) {
    const row = await writeRecord(name, 'POST', undefined, body)
    owned.push(db.collection(name).doc(row.id))
    return row.id
  }
  await withIdentity(true, async ({ headers }) => {
    process.env.EVENT_ORDER_MODE = 'legacy'
    assert.equal((await fetch(url, { headers })).status, 503)
    process.env.EVENT_ORDER_MODE = 'ready'
    assert.equal((await fetch(url + '&today=2027-01-01', { headers })).status, 400)
    const artists = [await create('artists', { name: 'A' }), await create('artists', { name: 'B' })]
    const ids = []
    for (let i = 0; i < 22; i++) {
      ids.push(await create('events', {
        name: 'Event ' + i, venue: 'Hall', date: i ? '2027-01-01' : '2026-12-31',
        type: i ? 'concert' : 'festival', artistIds: i ? artists.slice(0, 1) : artists,
      }))
    }
    await create('tickets', { price: 5, eventId: ids[1] })
    const response = await fetch(url, { headers })
    assert.equal(response.status, 200)
    const { preview, ...counts } = await response.json()
    assert.deepEqual(counts, { artists: 2, events: 22, tickets: 1, upcoming: 21,
      past: 1, concerts: 21, festivals: 1 })
    assert.deepEqual(preview.map(row => row.id), ids.slice(1).sort().slice(0, 5))
    // Bypass normal write validation only in the disposable emulator to simulate corrupt data.
    const artist = db.collection('artists').doc(artists[0])
    await artist.delete()
    for (const scenario of ['missing', 'malformed']) {
      if (scenario === 'malformed') await artist.set({ name: 42 })
      const failed = await fetch(url, { headers })
      assert.equal(failed.status, 500, scenario)
      assert.deepEqual(await failed.json(), { error: 'Read failed' })
    }
    await artist.set({ name: 'A' })
    assert.equal((await fetch(url, { headers })).status, 200)
    await writeRecord('events', 'PATCH', ids[0], { date: '2027-01-02' })
    await writeRecord('events', 'DELETE', ids[2])
  })
  await withIdentity(false, async ({ headers }) => {
    const data = await (await fetch(url, { headers })).json()
    assert.equal(data.events, 21)
    assert.equal(data.upcoming, 21)
    assert.equal(data.past, 0)
  })
})

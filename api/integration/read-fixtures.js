import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { promisify } from 'node:util'
import app from '../src/app.js'
import { requireEmulator } from '../src/firestore.js'
import { firebaseSettings } from '../src/firebase-admin.js'
import { closeConnection, getConnection } from '../src/read-records.js'
import { readerHeaders } from './auth-fixtures.js'
import { getApps } from 'firebase-admin/app'
import { Timestamp } from 'firebase-admin/firestore'
import { formatCreatedAt } from '../src/record-values.js'

const collections = ['artists', 'events', 'tickets']

async function cleanup(created) {
  const failures = []
  const rank = ref => collections.indexOf(ref.parent.id)
  for (const ref of created.toSorted((a, b) => rank(b) - rank(a))) {
    try {
      await ref.delete()
    } catch (error) {
      failures.push(error)
    }
    try {
      assert.equal((await ref.get()).exists, false, ref.path)
    } catch (error) {
      failures.push(error)
    }
  }
  if (failures.length) throw new AggregateError(failures, 'Fixture cleanup failed')
}

export async function withReadFixtures(run) {
  requireEmulator(process.env)
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const headers = await readerHeaders()
  assert.equal(getApps().length, 0)
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const created = []
  try {
    // All three requests start before fixture setup can initialize Admin.
    const lists = await Promise.all(collections.map(name =>
      fetch(origin + '/api/' + name, { headers, redirect: 'error', signal: AbortSignal.timeout(12_000) })))
    for (const response of lists) {
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), [], 'Expected an empty emulator')
    }

    const { db } = await getConnection()
    for (const name of collections) {
      assert.ok((await db.collection(name).limit(1).get()).empty, name + ' has existing data')
    }
    async function create(name, fields, id = randomUUID()) {
      assert.ok(collections.includes(name))
      const ref = db.collection(name).doc(id)
      const data = { createdAt: new Timestamp(100, 123456000), ...fields }
      if (data.createdAt === undefined) delete data.createdAt
      await ref.create({ ...data, id: 'spoofed', privateField: 'privateMarker' })
      created.push(ref)
      return { id, ...fields, createdAt: formatCreatedAt(data.createdAt) }
    }

    const artist = await create('artists', { name: 'Aria' }, 'Ș %2F ' + randomUUID())
    const second = await create('artists', { name: 'Echo' })
    const event = await create('events', {
      name: 'Open Air', venue: 'Park', type: 'festival', date: '2028-02-29',
      artistIds: [second.id, artist.id, second.id]
    })
    const concert = await create('events', {
      name: 'Solo', venue: 'Hall', type: 'concert', date: '2027-01-01', artistIds: []
    })
    const ticket = await create('tickets', { eventId: event.id, price: 12.5 })
    const free = await create('tickets', { eventId: event.id, price: 0 })
    await run({ origin, headers, create, artists: [artist, second], events: [event, concert],
      tickets: [ticket, free] })
  } finally {
    try {
      await cleanup(created)
    } finally {
      try {
        await promisify(server.close.bind(server))()
      } finally {
        await closeConnection()
      }
    }
  }
}

import assert from 'node:assert/strict'
import test from 'node:test'
import { requireEmulator } from '../src/firestore.js'
import { closeServerFirebase, firebaseSettings, serverFirestore } from '../src/firebase-admin.js'
import { CatalogError } from '../src/catalog-validation.js'
import { writeRecord } from '../src/write-records.js'
import { formatCreatedAt } from '../src/record-values.js'

function guard(env) {
  requireEmulator(env)
  assert.equal(firebaseSettings(env).mode, 'emulator')
}

test('T2 refuse unsafe targets before opening Firestore', () => {
  for (const override of [
    { FIREBASE_MODE: 'cloud' }, { GCLOUD_PROJECT: 'other' },
    { FIRESTORE_EMULATOR_HOST: 'localhost:8080' }, { GOOGLE_APPLICATION_CREDENTIALS: 'unused' },
    { FIREBASE_AUTH_EMULATOR_HOST: '' }
  ]) assert.throws(() => guard({ ...process.env, ...override }))
})

const event = id => ({
  name: 'Live', venue: 'Hall', date: '2028-02-29', type: 'concert', artistIds: [id]
})
const ticket = id => ({ eventId: id, price: 12 })
const failure = status => error => error instanceof CatalogError && error.status === status
const remove = (collection, id) => writeRecord(collection, 'DELETE', id)
const patch = (collection, id, fields) => writeRecord(collection, 'PATCH', id, fields)

test('T2 transactions preserve catalog references', async t => {
  guard(process.env)
  const db = serverFirestore()
  const owned = new Map()
  const ref = (collection, id) => db.collection(collection).doc(id)
  const times = new Map()
  async function read(collection, id) {
    const doc = ref(collection, id)
    const data = (await doc.get()).data()
    if (!data) return undefined
    const { createdAt, ...fields } = data
    assert.equal(formatCreatedAt(createdAt), times.get(doc.path))
    return fields
  }
  async function create(collection, fields) {
    const { record: row } = await writeRecord(collection, 'POST', undefined, fields)
    const doc = ref(collection, row.id)
    owned.set(doc.path, doc)
    times.set(doc.path, row.createdAt)
    assert.match(row.createdAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{9}Z$/)
    return row.id
  }
  const collections = ['tickets', 'events', 'artists']
  try {
    for (const key of collections) assert.ok((await db.collection(key).limit(1).get()).empty)
    const artist = await create('artists', { name: 'Original' })
    const show = await create('events', event(artist))
    const pass = await create('tickets', ticket(show))
    const summary = { name: 'Live', venue: 'Hall', date: '2028-02-29', type: 'concert' }

    await t.test('ticket reassignment returns the new event and stores only ticket fields', async () => {
      const next = await create('events', { ...event(artist), venue: 'Garden' })
      const result = await patch('tickets', pass, { eventId: next })
      assert.deepEqual(result.record, {
        id: pass, createdAt: times.get('tickets/' + pass), ...ticket(next), event: { ...summary, venue: 'Garden' }
      })
      assert.deepEqual(await read('tickets', pass), ticket(next))
      await patch('tickets', pass, { eventId: show })
      await remove('events', next)
    })

    await t.test('reject invalid merged lineups and missing parents without persisting changes', async () => {
      await assert.rejects(patch('events', show, { type: 'festival' }), failure(400))
      for (const [key, body] of [['events', event], ['tickets', ticket]]) {
        await assert.rejects(create(key, body('missing')), failure(400))
        await assert.rejects(patch(key, key === 'events' ? show : pass, body('missing')), failure(400))
      }
      assert.deepEqual(await read('events', show), event(artist))
      assert.deepEqual(await read('tickets', pass), ticket(show))
    })

    for (const [parent, child, initial, fields, link] of [
      ['artists', 'events', artist, { name: 'Guest' }, event],
      ['events', 'tickets', show, event(artist), ticket]
    ]) {
      await t.test(parent + ' deletion requires unlinking first', async () => {
        const id = await create(parent, fields)
        const dependent = await create(child, link(id))
        await assert.rejects(remove(parent, id), failure(409))
        await patch(child, dependent, link(initial))
        await remove(parent, id)
        assert.equal(await read(parent, id), undefined)
        assert.deepEqual(await read(child, dependent), link(initial))
      })

      for (const method of ['POST', 'PATCH']) {
        await t.test(child + ' ' + method + ' races destination deletion', async () => {
          const id = await create(parent, fields)
          const existing = method === 'PATCH' ? await create(child, link(initial)) : undefined
          const before = (await db.collection(child).get()).size
          const [change, deletion] = await Promise.allSettled([
            existing ? patch(child, existing, link(id)) : create(child, link(id)),
            remove(parent, id)
          ])
          if (change.status === 'fulfilled') {
            assert.equal(deletion.status, 'rejected')
            assert.ok(failure(409)(deletion.reason), deletion.reason)
            assert.deepEqual(await read(parent, id), fields)
            assert.deepEqual(await read(child, existing ?? change.value), link(id))
          } else {
            assert.ok(failure(400)(change.reason), change.reason)
            assert.equal(deletion.status, 'fulfilled')
            assert.equal(await read(parent, id), undefined)
            assert.equal((await db.collection(child).get()).size, before)
            if (existing) assert.deepEqual(await read(child, existing), link(initial))
          }
        })
      }
    }

    await t.test('PATCH cannot resurrect a deleted ticket', async () => {
      const id = await create('tickets', ticket(show))
      const [update, deletion] = await Promise.allSettled([
        patch('tickets', id, { price: 25 }), remove('tickets', id)
      ])
      assert.equal(deletion.status, 'fulfilled')
      if (update.status === 'rejected') assert.ok(failure(404)(update.reason), update.reason)
      else assert.deepEqual(update.value.record, {
        id, createdAt: times.get('tickets/' + id), ...ticket(show), price: 25, event: summary
      })
      assert.equal(await read('tickets', id), undefined)
    })

    assert.deepEqual(await read('artists', artist), { name: 'Original' })
    assert.deepEqual(await read('events', show), event(artist))
    assert.deepEqual(await read('tickets', pass), ticket(show))
    for (const doc of (await db.collection('tickets').get()).docs) {
      assert.ok(await read('events', doc.data().eventId))
    }
    for (const doc of (await db.collection('events').get()).docs) {
      for (const id of doc.data().artistIds) assert.ok(await read('artists', id))
    }
  } finally {
    try {
      for (const key of collections) {
        for (const doc of owned.values()) if (doc.parent.id === key) await doc.delete()
      }
    } finally {
      await closeServerFirebase()
    }
  }
})

import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import app from '../src/app.js'
import { Timestamp } from 'firebase-admin/firestore'
import { formatCreatedAt } from '../src/record-values.js'
import { requireEmulator } from '../src/firestore.js'
import { closeServerFirebase, firebaseSettings, serverFirestore } from '../src/firebase-admin.js'
import { generateData, parseOptions, validateData } from '../scripts/seed-data.js'
import { withIdentity } from './auth-fixtures.js'

const keys = ['artists', 'events', 'tickets']
const changes = { artists: { name: 'Updated' }, events: { venue: 'Studio' }, tickets: { price: 42.5 } }

test('T4 authenticated HTTP writes and protected reads', async t => {
  requireEmulator(process.env)
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const db = serverFirestore()
  const server = app.listen(0, '127.0.0.1')
  const owned = new Map()
  function remember(key, id) {
    const ref = db.collection(key).doc(id)
    owned.set(ref.path, ref)
    return ref
  }
  try {
    await once(server, 'listening')
    for (const key of keys) assert.ok((await db.collection(key).limit(1).get()).empty)
    const base = 'http://127.0.0.1:' + server.address().port + '/api/'
    const metadata = db.doc('catalog_metadata/versions')
    assert.equal((await metadata.get()).exists, false)
    owned.set(metadata.path, metadata)
    let expected
    async function request(headers, method, path, status, body, acknowledgements) {
      const response = await fetch(base + path, {
        method, redirect: 'error', signal: AbortSignal.timeout(20000),
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      assert.equal(response.status, status, method + ' ' + path + ' returned ' + response.status)
      const version = response.headers.get('Catalog-Version')
      if (acknowledgements) {
        acknowledgements.push(version)
      } else if (method !== 'GET' && status < 400) {
        expected ??= { artistsVersion: 0, eventsVersion: 0, ticketsVersion: 0 }
        const field = path.split('/')[0] + 'Version'
        assert.equal(version, String(++expected[field]))
      } else {
        assert.equal(version, null)
      }
      if (method !== 'GET' && !acknowledgements) assert.deepEqual((await metadata.get()).data(), expected)
      if (status === 204) return assert.equal(await response.text(), '')
      const data = await response.json()
      if (status >= 400) {
        assert.deepEqual(Object.keys(data), ['error'])
        assert.equal(typeof data.error, 'string')
        assert.ok(data.error.trim())
      }
      return data
    }

    const sentinel = remember('artists', 'untouched')
    await sentinel.create({ name: 'Unrelated' })
    const options = parseOptions(['--artists', '1', '--events', '1', '--tickets', '1'])
    const seed = generateData(options)
    validateData(options, seed)
    await withIdentity(false, async ({ headers: user }) => {
      await withIdentity(true, async ({ headers: admin }) => {
        await request({}, 'POST', 'artists', 401, { name: 'Unauthorized' })
        await request(admin, 'POST', 'tickets', 400, { eventId: 'missing', price: 12 })
        for (const source of ['seed', 'manual', 'API']) {
          await t.test(source + ' records obey the same access and deletion rules', async () => {
            const ids = {}
            let summary
            for (const key of keys) {
              const { id: seedId, ...generated } = seed[key][0]
              const fields = source === 'seed' ? generated : {
                artists: { name: 'Opener' },
                events: { name: 'Live', venue: 'Stage', date: '2028-02-29', type: 'concert', artistIds: [ids.artists] },
                tickets: { eventId: ids.events, price: 12 }
              }[key]
              const extra = { createdAt: null }
              if (key === 'tickets') extra.event = summary
              const storedMetadata = {}
              let id
              if (source === 'API') {
                await request(user, 'POST', key, 403, fields)
                await request(admin, 'POST', key, 400, { ...fields, id: 'spoof' })
                await request(admin, 'POST', key, 400, { ...fields, createdAt: null })
                const created = await request(admin, 'POST', key, 201, fields)
                id = created.id
                assert.match(id, /^[a-zA-Z0-9]{20}$/)
                const snapshot = await remember(key, id).get()
                storedMetadata.createdAt = snapshot.data().createdAt
                assert.ok(storedMetadata.createdAt instanceof Timestamp)
                extra.createdAt = formatCreatedAt(storedMetadata.createdAt)
                assert.deepEqual(created, { id, ...fields, ...extra })
              } else {
                id = source === 'seed' ? seedId : 'manual % ' + key
                await remember(key, id).create(fields)
              }
              ids[key] = id
              const path = key + '/' + encodeURIComponent(id)
              const ref = db.collection(key).doc(id)
              for (const role of [user, admin]) {
                const list = await request(role, 'GET', key, 200)
                assert.deepEqual(list.find(row => row.id === id), { id, ...fields, ...extra })
                assert.deepEqual(await request(role, 'GET', path, 200), { id, ...fields, ...extra })
              }
              await request(user, 'PATCH', path, 403, changes[key])
              await request(user, 'DELETE', path, 403)
              await request(admin, 'PATCH', path, 400, {})
              await request(admin, 'PATCH', path, 400, { ...changes[key], createdAt: extra.createdAt })
              if (key === 'tickets') {
                await request(admin, 'POST', key, 400, { ...fields, event: summary })
                await request(admin, 'PATCH', path, 400, { event: summary })
              }
              assert.deepEqual((await ref.get()).data(), { ...fields, ...storedMetadata })
              const updated = { ...fields, ...changes[key] }
              assert.deepEqual(await request(admin, 'PATCH', path, 200, changes[key]), { id, ...updated, ...extra })
              assert.deepEqual(await request(user, 'GET', path, 200), { id, ...updated, ...extra })
              assert.deepEqual((await ref.get()).data(), { ...updated, ...storedMetadata })
              if (key === 'events') {
                const { name, venue, date, type } = updated
                summary = { name, venue, date, type }
              }
            }
            for (const key of ['artists', 'events']) {
              await request(admin, 'DELETE', key + '/' + encodeURIComponent(ids[key]), 409)
            }
            for (const key of keys.toReversed()) {
              const path = key + '/' + encodeURIComponent(ids[key])
              await request(admin, 'DELETE', path, 204)
              await request(user, 'GET', path, 404)
              await request(admin, 'PATCH', path, 404, changes[key])
              await request(admin, 'DELETE', path, 404)
              assert.ok(!(await db.collection(key).doc(ids[key]).get()).exists)
            }
            assert.deepEqual((await sentinel.get()).data(), { name: 'Unrelated' })
            for (const key of keys) {
              assert.equal((await db.collection(key).get()).size, key === 'artists' ? 1 : 0)
            }
          })
        }

        await t.test('T1 concurrent commits acknowledge each collection independently', async () => {
          const artist = remember('artists', 'second')
          await artist.create({ name: 'Guest' })
          const show = remember('events', 'show')
          await show.create({ name: 'Show', venue: 'Hall', date: '2028-02-29',
            type: 'concert', artistIds: [sentinel.id] })
          const artists = []
          const events = []
          await Promise.all([
            request(admin, 'PATCH', artist.path, 200, changes.artists, artists),
            request(admin, 'PATCH', sentinel.path, 200, changes.artists, artists),
            request(admin, 'PATCH', show.path, 200, changes.events, events)
          ])
          assert.deepEqual(artists.sort(), [String(++expected.artistsVersion), String(++expected.artistsVersion)].sort())
          assert.deepEqual(events, [String(++expected.eventsVersion)])
          assert.deepEqual((await metadata.get()).data(), expected)
        })

        await t.test('T1 malformed or exhausted counters prevent both writes', async () => {
          for (const artistsVersion of [null, -1, 0.5, '1', Number.MAX_SAFE_INTEGER]) {
            expected = { artistsVersion }
            await metadata.set(expected)
            await request(admin, 'PATCH', sentinel.path, 500, { name: 'Blocked' })
            assert.deepEqual((await sentinel.get()).data(), changes.artists)
          }
        })
      })
    })
  } finally {
    server.close()
    try {
      for (const ref of [...owned.values()].reverse()) await ref.delete()
    } finally {
      await closeServerFirebase()
    }
  }
})

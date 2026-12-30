import assert from 'node:assert/strict'
import test from 'node:test'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { runCloudSeed } from '../scripts/seed-cloud.js'
import { generateData, parseOptions } from '../scripts/seed-data.js'

const env = { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-fixture' }
const confirm = ['--confirm-cloud', env.FIREBASE_PROJECT_ID]
const small = ['--artists', '2', '--events', '3', '--tickets', '5']
const write = [...confirm, ...small]
const sensitive = Object.assign(new Error('private-detail'), { code: 'private-code' })

function fixture() {
  const docs = new Map([['artists/unrelated', { name: 'Keep' }]])
  const state = { docs, opens: 0, closes: 0, batches: [], reads: [], logs: [] }
  const db = {
    collection: name => ({ doc: id => ({ path: name + '/' + id }) }),
    async getAll(...refs) {
      state.reads.push(...refs.map(ref => ref.path))
      if (state.incomplete) return []
      return refs.reverse().map(ref => ({
        ref, exists: docs.has(ref.path), data: () => docs.get(ref.path)
      }))
    },
    batch() {
      const entries = []
      state.batches.push(entries)
      return {
        create(ref, data) { entries.push([ref.path, data]) },
        async commit() {
          if (state.race) docs.set(entries[0][0], { name: 'Inserted concurrently' })
          if (state.failAt === state.batches.length || entries.some(([path]) => docs.has(path))) {
            throw sensitive
          }
          for (const [path, data] of entries) docs.set(path, data)
        }
      }
    }
  }
  state.run = (args, settings = env) => runCloudSeed(args, settings, {
    open() { state.opens++; return db },
    async close() {
      state.closes++
      if (state.failClose) throw sensitive
    },
    log(...values) { state.logs.push(values) }
  })
  return state
}

test('T5 reject unsafe configuration, missing or ambiguous confirmation and invalid options', async () => {
  const f = fixture()
  const cases = [
    [write, { FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack',
      GCLOUD_PROJECT: 'demo-gigtrack', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
      FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099' }],
    [write, { ...env, FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' }],
    [write, { ...env, GCLOUD_PROJECT: 'another-project' }],
    [[], env], [['--confirm-cloud', 'wrong-project'], env],
    [['--dry-run', ...confirm], env], [[...confirm, '--dry-run'], env],
    [[...confirm, ...confirm], env], [[...write, '--seed', '-1'], env]
  ]
  for (const [args, settings] of cases) assert.equal((await f.run(args, settings)).status, 'failure')
  assert.equal(f.opens, 0)
  assert.equal(f.closes, cases.length)
})

test('T5 dry run reads deterministic paths only and late conflict prevents every batch', async () => {
  const f = fixture()
  const rows = generateData(parseOptions(small))
  const paths = Object.entries(rows).flatMap(([name, list]) => list.map(row => name + '/' + row.id))
  assert.equal((await f.run(['--dry-run', ...small])).status, 'dry-run-success')
  assert.deepEqual(f.reads, paths)
  assert.equal(f.batches.length, 0)
  f.docs.set(paths.at(-1), { price: 99 })
  const result = await f.run(write)
  assert.equal(result.status, 'failure')
  assert.equal(result.conflicts, 1)
  assert.equal(f.batches.length, 0)
  assert.deepEqual(f.docs.get(paths.at(-1)), { price: 99 })
  f.incomplete = true
  assert.equal((await f.run(write)).status, 'failure')
  assert.equal(f.batches.length, 0)
  assert.equal(f.closes, 3)
})

test('T2 cloud seed preserves migrated and legacy rows and rejects additional fields', async () => {
  const f = fixture()
  assert.equal((await f.run(write)).confirmedWrites, 10)
  for (const path of f.reads) {
    assert.ok(FieldValue.serverTimestamp().isEqual(f.docs.get(path).createdAt))
  }
  const time = new Timestamp(123, 456)
  const artist = f.docs.get(f.reads[0])
  const ticket = f.docs.get(f.reads.at(-1))
  artist.createdAt = time
  delete ticket.createdAt
  const again = await f.run(write)
  assert.deepEqual(again.skipped, { artists: 2, events: 3, tickets: 5 })
  assert.equal(artist.createdAt, time)
  assert.ok(!Object.hasOwn(ticket, 'createdAt'))
  artist.extra = true
  f.docs.delete(f.reads[1])
  assert.equal((await f.run(write)).conflicts, 1)
  assert.equal(f.batches.length, 3)
})

test('T5 partial default run resumes parent first and a third run creates nothing', async () => {
  const f = fixture()
  f.failAt = 3
  const first = await f.run(confirm)
  assert.equal(first.status, 'failure')
  assert.equal(first.confirmedWrites, 400)
  assert.doesNotMatch(JSON.stringify([first, f.logs]), /private-/)
  const next = await f.run(confirm)
  assert.equal(next.status, 'success')
  assert.equal(next.confirmedWrites, 600)
  assert.deepEqual(f.batches.map(batch => [batch[0][0].split('/')[0], batch.length]), [
    ['artists', 100], ['events', 300], ['tickets', 500], ['tickets', 500], ['tickets', 100]
  ])
  const again = await f.run(confirm)
  assert.equal(again.status, 'success')
  assert.deepEqual(again.skipped, { artists: 100, events: 300, tickets: 600 })
  assert.equal(again.confirmedWrites, 0)
  assert.equal(f.batches.length, 5)
  assert.deepEqual(f.docs.get('artists/unrelated'), { name: 'Keep' })
  assert.equal(f.docs.size, 1001)
  assert.equal(f.closes, 3)
})

test('T5 concurrent insert survives batch failure and cleanup failure cannot report success', async () => {
  const f = fixture()
  f.race = true
  const result = await f.run(write)
  assert.equal(result.status, 'failure')
  assert.equal(result.confirmedWrites, 0)
  assert.deepEqual(f.docs.get(f.reads[0]), { name: 'Inserted concurrently' })
  assert.equal(f.docs.size, 2)
  assert.equal(f.closes, 1)
  const clean = fixture()
  clean.failClose = true
  const closed = await clean.run(['--dry-run', ...small])
  assert.equal(closed.status, 'failure')
  assert.equal(closed.stage, 'close')
  assert.doesNotMatch(JSON.stringify([closed, clean.logs]), /private-/)
})

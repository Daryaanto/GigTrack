import assert from 'node:assert/strict'
import test from 'node:test'
import { migrate, migrationOptions } from '../scripts/migrate-event-order.js'

const env = {
  FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack', GCLOUD_PROJECT: 'demo-gigtrack',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  EVENT_ORDER_MODE: 'key-writing', EVENT_ORDER_ICU_LIBRARY: process.env.EVENT_ORDER_ICU_LIBRARY,
}
const apply = ['--apply', '--confirm-emulator', 'demo-gigtrack']

test('migration cannot write without explicit matching mode, target and action', () => {
  for (const args of [['--apply'], ['--apply', '--confirm-cloud', 'demo-gigtrack'],
    ['--apply', '--confirm-emulator', 'other'], [...apply, 'extra'], ['--verify', 'extra']]) {
    assert.throws(() => migrationOptions(args, env))
  }
  for (const overrides of [{ EVENT_ORDER_MODE: 'ready' }, { EVENT_ORDER_MODE: 'legacy' },
    { FIRESTORE_EMULATOR_HOST: 'external:8080' }, { FIREBASE_MODE: 'cloud' }]) {
    assert.throws(() => migrationOptions(apply, { ...env, ...overrides }))
  }
})

test('migration preflights all pages, detects races and resumes conditional updates',
  { skip: !env.EVENT_ORDER_ICU_LIBRARY }, async () => {
    const docs = Array.from({ length: 101 }, (_, index) => {
      const row = { name: 'Live', venue: 'Hall', date: '2027-01-01', type: 'concert', artistIds: ['a'] }
      return { id: String(index), ref: row, data: () => row, updateTime: index }
    })
    let commits = 0
    const db = {
      collection(name) {
        assert.equal(name, 'events')
        return {
          orderBy() { return this },
          limit(size) {
            assert.equal(size, 100)
            return this
          },
          async get() { return { docs: docs.slice(0, 100) } },
          startAfter(id) {
            assert.equal(id, '99')
            return { get: async () => ({ docs: docs.slice(100) }) }
          },
        }
      },
      batch() {
        const writes = []
        return {
          update(row, keys, condition) {
            assert.equal(docs[condition.lastUpdateTime].ref, row)
            writes.push({ row, keys })
          },
          async commit() {
            if (++commits === 2) throw new Error('Concurrent modification')
            for (const { row, keys } of writes) Object.assign(row, keys)
          },
        }
      },
    }
    const run = args => migrate(args, env, () => db, () => {})
    assert.equal((await run([])).pending, 101)
    await assert.rejects(run(['--verify']), /Incomplete/)
    docs[100].ref.name = 'x'.repeat(2000)
    await assert.rejects(run(apply), /Incompatible/)
    assert.equal(commits, 0)
    docs[100].ref.name = 'Updated'
    await assert.rejects(run(apply), /Concurrent/)
    assert.equal((await run([])).pending, 1)
    assert.equal((await run(apply)).pending, 0)
    assert.equal((await run(['--verify'])).scanned, 101)
    await run(apply)
    assert.equal(commits, 3)
    assert.equal(docs[100].ref.name, 'Updated')
  })

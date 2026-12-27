import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { parseOptions, generateData } from '../scripts/seed-data.js'
import { newProgress, runSeed } from '../scripts/seed-store.js'

const target = { GCLOUD_PROJECT: 'demo-gigtrack', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' }
const cli = fileURLToPath(new URL('../scripts/seed.js', import.meta.url))
const small = parseOptions(['--artists', '4', '--events', '8', '--tickets', '16'])
const defaults = parseOptions([])
const marker = 'privateMarker'

function failedChild(args, settings) {
  const env = { ...process.env }
  delete env.GCLOUD_PROJECT
  delete env.FIRESTORE_EMULATOR_HOST
  const result = spawnSync(process.execPath, [cli, ...args], {
    env: { ...env, ...settings }, encoding: 'utf8', windowsHide: true, timeout: 20_000
  })
  assert.ifError(result.error)
  assert.equal(result.status, 1)
  assert.equal(result.stdout, '')
  assert.ok(!result.stderr.includes(marker))
  const summary = JSON.parse(result.stderr)
  assert.equal(summary.status, 'failure')
  assert.equal(summary.confirmedWrites, 0)
  assert.deepEqual(summary.batches, [])
  return summary
}

test('T5 CLI rejects invalid input and unsafe targets without disclosing values', () => {
  assert.equal(failedChild(['--seed', marker], target).stage, 'arguments')
  for (const settings of [{}, { ...target, GCLOUD_PROJECT: '' }, { ...target, GCLOUD_PROJECT: marker },
    { ...target, FIRESTORE_EMULATOR_HOST: '' }, { ...target, FIRESTORE_EMULATOR_HOST: marker }]) {
    const failure = failedChild([], settings)
    assert.equal(failure.stage, 'target')
    assert.equal(failure.target, null)
  }
  for (const file of ['app', 'server', 'firestore', 'read-records']) {
    assert.doesNotMatch(readFileSync(new URL('../src/' + file + '.js', import.meta.url), 'utf8'), /seed/i)
  }
})

test('T5 validation and guard precede opening Admin', async () => {
  let opened = false
  const open = () => { opened = true }
  const rows = generateData(small)
  const original = process.env
  try {
    process.env = { ...original, ...target, GCLOUD_PROJECT: marker }
    await assert.rejects(runSeed(small, rows, newProgress(), { open }), /emulator/)
    process.env = { ...original, ...target }
    rows.tickets[0].price = 0
    await assert.rejects(runSeed(small, rows, newProgress(), { open }), /Invalid seed data/)
    assert.equal(opened, false)
  } finally {
    process.env = original
  }
})

function fakeStore(hooks = {}) {
  const docs = new Map()
  const reads = []
  const commits = []
  let probes = 0
  let closed = 0
  let busy = false
  const db = {
    doc(path) {
      assert.equal(path, 'connectionChecks/seed')
      return { get: async () => { probes++ } }
    },
    collection: name => ({ doc: id => ({ path: name + '/' + id }) }),
    async getAll(...refs) {
      assert.ok(refs.length && refs.length <= 500)
      assert.equal(commits.length, 0)
      reads.push(refs.length)
      await hooks.read?.(reads.length)
      return refs.reverse().map(ref => ({
        ref, exists: docs.has(ref.path), data: () => docs.get(ref.path)
      }))
    },
    batch() {
      assert.equal(busy, false)
      const pending = new Map()
      return {
        create(ref, data) {
          assert.ok(!Object.hasOwn(data, 'id'))
          pending.set(ref.path, data)
        },
        async commit() {
          assert.ok(!busy && pending.size && pending.size <= 500)
          busy = true
          const paths = [...pending.keys()]
          const name = paths[0].split('/')[0]
          assert.ok(paths.every(path => path.startsWith(name + '/')))
          commits.push([name, pending.size])
          await hooks.before?.(commits.length, docs, paths)
          if (paths.some(path => docs.has(path))) throw new Error('Already exists')
          for (const [path, data] of pending) docs.set(path, data)
          busy = false
          await hooks.after?.(commits.length)
        }
      }
    }
  }
  return {
    docs, reads, commits, closed: () => closed, probes: () => probes,
    open: async () => ({ db, close: async () => { closed++; await hooks.close?.() } })
  }
}

// node:test isolates this file in its own process. Only fake openers are used below.
Object.assign(process.env, target)

test('keyed local seed reruns recognize identical metadata and reject stale values',
  { skip: !process.env.EVENT_ORDER_ICU_LIBRARY }, async t => {
    const original = process.env
    t.after(() => { process.env = original })
    process.env = { ...original, EVENT_ORDER_MODE: 'key-writing' }
    const rows = generateData(small)
    const store = fakeStore()
    await runSeed(small, rows, newProgress(), store)
    const event = store.docs.get('events/' + rows.events[0].id)
    assert.ok(Buffer.isBuffer(event.orderVenue))
    store.commits.length = 0
    const progress = newProgress()
    await runSeed(small, rows, progress, store)
    assert.equal(progress.confirmedWrites, 0)
    event.orderVersion = 0
    await assert.rejects(runSeed(small, rows, newProgress(), store), /Seed conflict/)
  })

test('T6 chunk boundaries never overlap or emit empty batches', async () => {
  for (const size of [0, 1, 499, 500, 501, 1000, 1001]) {
    const options = { ...small, artists: size, events: 0, tickets: 0 }
    const store = fakeStore()
    const progress = newProgress()
    await runSeed(options, generateData(options), progress, store)
    const expected = Array(Math.floor(size / 500)).fill(500)
    if (size % 500) expected.push(size % 500)
    assert.deepEqual(store.reads, expected)
    assert.equal(store.probes(), size === 0 ? 1 : 0)
    assert.deepEqual(store.commits, expected.map(count => ['artists', count]))
    assert.equal(store.closed(), 1)
    assert.equal(progress.confirmedWrites, size)
    assert.equal(progress.status, 'success')
  }
})

test('T6 path matching and default parent-first commits', async () => {
  const store = fakeStore()
  const rows = generateData(defaults)
  const progress = newProgress()
  await runSeed(defaults, rows, progress, store)
  assert.deepEqual(store.commits, [['artists', 100], ['events', 300], ['tickets', 500], ['tickets', 100]])
  assert.equal(progress.batchCount, 4)
  assert.equal(store.docs.size, 1000)
  const rerun = fakeStore()
  for (const entry of store.docs) rerun.docs.set(...entry)
  const again = newProgress()
  await runSeed(defaults, rows, again, rerun)
  assert.deepEqual(again.skipped, progress.created)
  assert.equal(again.confirmedWrites, 0)
})

test('T6 late conflict, lineup order mismatch or failed read prevents all writes', async () => {
  const rows = generateData(small)
  for (const scenario of ['extra', 'order', 'read']) {
    const store = fakeStore({ read: n => { if (scenario === 'read' && n === 3) throw new Error(marker) } })
    if (scenario === 'extra') {
      const { id, ...fields } = rows.tickets.at(-1)
      store.docs.set('tickets/' + id, { ...fields, extra: marker })
    }
    if (scenario === 'order') {
      const { id, ...fields } = rows.events[2]
      store.docs.set('events/' + id, { ...fields, artistIds: fields.artistIds.toReversed() })
    }
    const progress = newProgress()
    await assert.rejects(runSeed(small, rows, progress, store))
    assert.equal(progress.stage, scenario === 'read' ? 'read' : 'conflict')
    assert.ok(!JSON.stringify(progress).includes(marker))
    assert.equal(store.commits.length, 0)
    assert.equal(store.closed(), 1)
  }
})

test('T7 concurrent insert survives failed atomic create', async () => {
  const store = fakeStore({ before: (_, docs, paths) => docs.set(paths.at(-1), marker) })
  const progress = newProgress()
  await assert.rejects(runSeed(small, generateData(small), progress, store), /Already exists/)
  assert.deepEqual([...store.docs.values()], [marker])
  assert.equal(progress.confirmedWrites, 0)
  assert.equal(store.commits.length, 1)
})

test('T7 third batch fails before or after persistence, rerun reconciles both', async () => {
  for (const hook of ['before', 'after']) {
    const store = fakeStore({ [hook]: n => { if (n === 3) throw new Error(marker) } })
    const rows = generateData(defaults)
    const progress = newProgress()
    await assert.rejects(runSeed(defaults, rows, progress, store))
    assert.equal(store.closed(), 1)
    assert.equal(store.commits.length, 3)
    assert.equal(progress.confirmedWrites, 400)
    assert.equal(progress.batchCount, 2)
    assert.equal(progress.stage, 'commit')
    assert.equal(store.docs.size, hook === 'before' ? 400 : 900)
    const retry = fakeStore()
    for (const entry of store.docs) retry.docs.set(...entry)
    const again = newProgress()
    await runSeed(defaults, rows, again, retry)
    assert.equal(again.confirmedWrites, 1000 - store.docs.size)
  }
})

test('T7 close failure and stalled operations cannot report success', async () => {
  const stall = () => new Promise(() => {})
  for (const [stage, hooks] of [
    ['open-timeout', { open: stall }], ['read-timeout', fakeStore({ read: stall })],
    ['commit-timeout', fakeStore({ before: stall })], ['close-timeout', fakeStore({ close: stall })],
    ['close', fakeStore({ close: () => { throw new Error(marker) } })]
  ]) {
    const progress = newProgress()
    await assert.rejects(runSeed(small, generateData(small), progress, { ...hooks, timeoutMs: 30 }))
    assert.equal(progress.stage, stage)
    assert.equal(progress.status, 'failure')
    assert.equal(progress.confirmedWrites, stage.startsWith('close') ? 28 : 0)
  }
})

test('T12 unavailable emulator fails within CLI deadline', {
  skip: process.env.GIGTRACK_SEED_OFFLINE !== '1'
}, async () => {
  const probe = createServer().listen(8080, '127.0.0.1')
  await once(probe, 'listening')
  probe.close()
  await once(probe, 'close')
  for (const args of [[], ['--artists', '0', '--events', '0', '--tickets', '0']]) {
    const result = failedChild(args, target)
    assert.match(result.stage, /^read(-timeout)?$/)
    assert.deepEqual(result.target, { projectId: target.GCLOUD_PROJECT, host: '127.0.0.1', port: 8080 })
  }
})

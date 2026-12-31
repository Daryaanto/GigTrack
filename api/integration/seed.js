import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import test from 'node:test'
import { Timestamp } from 'firebase-admin/firestore'
import { fileURLToPath } from 'node:url'
import { promisify, stripVTControlCharacters } from 'node:util'
import app from '../src/app.js'
import { formatCreatedAt } from '../src/record-values.js'
import { requireEmulator } from '../src/firestore.js'
import { firebaseSettings } from '../src/firebase-admin.js'
import { readerHeaders } from './auth-fixtures.js'
import { getConnection, closeConnection } from '../src/read-records.js'
import { generateData, parseOptions } from '../scripts/seed-data.js'
import { newProgress, runSeed } from '../scripts/seed-store.js'

const api = fileURLToPath(new URL('../', import.meta.url))
const web = fileURLToPath(new URL('../../web/', import.meta.url))
const names = ['artists', 'events', 'tickets']
const example = ['--artists', '4', '--events', '8', '--tickets', '16',
  '--seed', '17', '--reference-date', '2028-02-29']
const target = requireEmulator(process.env)
assert.equal(firebaseSettings(process.env).mode, 'emulator')

function cli(args = [], success = true) {
  // All arguments are fixed test literals. Windows npm.cmd requires a shell.
  const child = spawnSync('npm', ['--silent', 'run', 'seed', '--', ...args], {
    cwd: api, encoding: 'utf8', windowsHide: true, timeout: 60_000, shell: process.platform === 'win32'
  })
  assert.ifError(child.error)
  assert.equal(child.status, success ? 0 : 1, child.stderr)
  assert.equal(success ? child.stderr : child.stdout, '')
  return JSON.parse(success ? child.stdout : child.stderr)
}

function verify(summary, args, created, batches) {
  const options = parseOptions(args)
  const { artists, events, tickets, seed, referenceDate } = options
  const requested = { artists, events, tickets }
  const skipped = Object.fromEntries(names.map(name => [name, requested[name] - created[name]]))
  const festivals = artists < 2 ? 0 : Math.floor(events / 3)
  assert.deepEqual(summary, {
    status: 'success', stage: 'complete', target, seed, referenceDate, requested, generated: requested,
    created, skipped, concerts: events - festivals, festivals,
    confirmedWrites: created.artists + created.events + created.tickets,
    batchCount: batches.length, batches: batches.map(([name, size]) => ({ name, size }))
  })
}

async function snapshot(db) {
  const docs = new Map()
  for (const name of names) {
    const result = await db.collection(name).get()
    for (const doc of result.docs) docs.set(doc.ref.path, { data: doc.data(), time: doc.updateTime })
  }
  return docs
}

function compare(docs, rows) {
  let total = 0
  for (const name of names) {
    for (const { id, ...fields } of rows[name]) {
      const path = name + '/' + id
      const { createdAt, ...stored } = docs.get(path).data
      assert.ok(createdAt instanceof Timestamp, path)
      assert.deepEqual(stored, fields, path)
      total++
    }
  }
  assert.equal(docs.size, total)
}

const zero = { artists: 0, events: 0, tickets: 0 }
const all = { artists: 100, events: 300, tickets: 600 }
const sizes = [['artists', 100], ['events', 300], ['tickets', 500], ['tickets', 100]]

async function full(db) {
  const empty = ['--artists', '0', '--events', '0', '--tickets', '0']
  verify(cli(empty), empty, zero, [])
  assert.equal((await snapshot(db)).size, 0)
  verify(cli(), [], all, sizes)
  const original = await snapshot(db)
  compare(original, generateData(parseOptions([])))
  verify(cli(), [], zero, [])
  assert.deepEqual(await snapshot(db), original)

  const migrated = db.doc(original.keys().next().value)
  await migrated.update({ createdAt: (await migrated.get()).createTime })
  const afterMigration = await snapshot(db)
  verify(cli(), [], zero, [])
  assert.deepEqual(await snapshot(db), afterMigration)

  await db.doc('artists/sentinel').create({ name: 'Preserve this record' })
  const before = await snapshot(db)
  const alternate = ['--reference-date', '2026-12-25']
  verify(cli(alternate), alternate, all, sizes)
  const added = await snapshot(db)
  for (const [path, record] of before) {
    assert.deepEqual(added.get(path), record)
    added.delete(path)
  }
  compare(added, generateData(parseOptions(alternate)))

  const { id, ...data } = generateData(parseOptions(example)).tickets.at(-1)
  const path = 'tickets/' + id
  await db.doc(path).create({ ...data, createdAt: Timestamp.now(), extra: 'privateMarker' })
  const preserved = await snapshot(db)
  const conflict = cli(example, false)
  assert.equal(conflict.status, 'failure')
  assert.equal(conflict.stage, 'conflict')
  assert.equal(conflict.conflict, path)
  assert.equal(conflict.confirmedWrites, 0)
  assert.ok(!JSON.stringify(conflict).includes('privateMarker'))
  assert.deepEqual(await snapshot(db), preserved)
  assert.equal(cli(['--artists', '0'], false).stage, 'arguments')
  assert.deepEqual(await snapshot(db), preserved)
}

function intercepted(db, before) {
  let commits = 0
  return async () => ({
    close: async () => {}, // The outer test owns this shared connection.
    db: {
      collection: name => db.collection(name),
      getAll: (...refs) => db.getAll(...refs),
      batch() {
        const batch = db.batch()
        return {
          create: (ref, data) => batch.create(ref, data),
          async commit() {
            await before(++commits)
            return batch.commit()
          }
        }
      }
    }
  })
}

async function recovery(db) {
  const options = parseOptions([])
  const rows = generateData(options)
  const interrupted = newProgress()
  const open = intercepted(db, count => {
    if (count === 4) throw new Error('Deliberate interruption')
  })
  await assert.rejects(runSeed(options, rows, interrupted, { open }), /Deliberate interruption/)
  assert.equal(interrupted.confirmedWrites, 900)
  compare(await snapshot(db), { ...rows, tickets: rows.tickets.slice(0, 500) })
  verify(cli(), [], { ...zero, tickets: 100 }, [['tickets', 100]])
  const complete = await snapshot(db)
  compare(complete, rows)
  verify(cli(), [], zero, [])
  assert.deepEqual(await snapshot(db), complete)

  const other = parseOptions(example)
  const competing = generateData(other)
  const winner = db.doc('artists/' + competing.artists.at(-1).id)
  const race = newProgress()
  await assert.rejects(runSeed(other, competing, race, {
    open: intercepted(db, () => winner.create({ name: 'First writer' }))
  }), error => error.code === 6)
  assert.equal(race.confirmedWrites, 0)
  const after = await snapshot(db)
  assert.deepEqual(after.get(winner.path).data, { name: 'First writer' })
  after.delete(winner.path)
  assert.deepEqual(after, complete)
}

async function mounted(origin, rows) {
  // Keep the event loop free to serve requests from the mounted Vue app.
  const child = spawn(process.execPath, [
    'node_modules/vitest/vitest.mjs', 'run', 'test/ReadIntegration.test.js'
  ], {
    cwd: web, windowsHide: true, timeout: 90_000, stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, GIGTRACK_READ_INTEGRATION: '1', GIGTRACK_READ_ORIGIN: origin,
      GIGTRACK_READ_RECORDS: JSON.stringify(rows) }
  })
  let output = ''
  child.stdout.setEncoding('utf8').on('data', data => { output += data })
  const [code] = await once(child, 'close')
  assert.equal(code, 0, output)
  assert.match(stripVTControlCharacters(output), /Tests\s+1 passed \(1\)/)
}

async function browse(db) {
  const headers = await readerHeaders()
  verify(cli(example), example, { artists: 4, events: 8, tickets: 16 },
    [['artists', 4], ['events', 8], ['tickets', 16]])
  const rows = generateData(parseOptions(example))
  const stored = await snapshot(db)
  compare(stored, rows)
  for (const name of names) {
    for (const row of rows[name]) row.createdAt = formatCreatedAt(stored.get(name + '/' + row.id).data.createdAt)
  }
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const origin = 'http://127.0.0.1:' + server.address().port
    async function read(path) {
      const response = await fetch(origin + '/api/' + path, { headers, redirect: 'error', signal: AbortSignal.timeout(12_000) })
      assert.equal(response.status, 200)
      assert.match(response.headers.get('content-type'), /^application\/json/)
      return response.json()
    }
    const byId = (a, b) => a.id.localeCompare(b.id)
    for (const name of names) {
      const list = await read(name)
      const expected = name !== 'tickets' ? rows[name] : rows.tickets.map(ticket => {
        const { name, venue, date, type } = rows.events.find(event => event.id === ticket.eventId)
        return { ...ticket, event: { name, venue, date, type } }
      })
      assert.deepEqual(list.toSorted(byId), expected.toSorted(byId))
      for (const row of expected) assert.deepEqual(await read(name + '/' + row.id), row)
    }
    await mounted(origin, rows)
  } finally {
    await promisify(server.close.bind(server))()
  }
}

const cases = { full, recovery, browse }
const scenario = process.argv[2]
assert.ok(Object.hasOwn(cases, scenario))
test('isolated seed scenario ' + scenario, async () => {
  try {
    const { db } = await getConnection()
    for (const name of names) assert.ok((await db.collection(name).limit(1).get()).empty, name)
    await cases[scenario](db)
  } finally {
    await closeConnection()
  }
})

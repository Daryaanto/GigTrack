import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const confirm = ['--confirm-cloud', 'offline-fixture']
const fakeAdmin = `
import { readFileSync, writeFileSync } from 'node:fs'
const rows = JSON.parse(readFileSync('rows.json'))
const state = { rows, scans: [], batches: [], updates: 0, opens: 0, closes: 0 }
const failure = new Error('private-detail')
export function firebaseSettings(env) {
  if (env.FAIL === 'config') throw failure
}
export function serverFirestore() {
  state.opens++
  return {
    collection(name) {
      return { async get() {
        state.scans.push(name)
        const docs = rows.filter(row => row.path.startsWith(name + '/')).map(row => ({
          ref: { path: row.path }, data: () => row.data,
          createTime: row.created, updateTime: row.version
        }))
        return { docs, size: docs.length }
      } }
    },
    batch() {
      const writes = []
      return {
        update(ref, patch, condition) {
          state.updates++
          writes.push({ row: rows.find(row => row.path === ref.path), patch, condition })
        },
        async commit() {
          state.batches.push(writes.length)
          if (process.env.FAIL === 'race' && state.batches.length === 2) {
            writes.at(-1).row.version++
          }
          if (writes.some(w => w.condition?.lastUpdateTime !== w.row.version)) throw failure
          for (const { row, patch } of writes) Object.assign(row.data, patch)
        }
      }
    }
  }
}
export async function closeServerFirebase() {
  state.closes++
  writeFileSync('state.json', JSON.stringify(state))
  if (process.env.FAIL === 'cleanup') throw failure
}
`

function run(rows, args = confirm, env = {}, status = 0) {
  const dir = mkdtempSync(fileURLToPath(new URL('../.backfill-', import.meta.url)))
  try {
    mkdirSync(join(dir, 'scripts'))
    mkdirSync(join(dir, 'src'))
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
    writeFileSync(join(dir, 'src/firebase-admin.js'), fakeAdmin)
    writeFileSync(join(dir, 'rows.json'), JSON.stringify(rows))
    copyFileSync(new URL('../scripts/backfill-created-at.js', import.meta.url), join(dir, 'scripts/cli.js'))
    const child = spawnSync(process.execPath, ['scripts/cli.js', ...args], {
      cwd: dir, encoding: 'utf8', windowsHide: true, timeout: 10000,
      env: { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-fixture', ...env }
    })
    assert.ifError(child.error)
    assert.equal(child.status, status, child.stderr)
    assert.doesNotMatch(child.stdout + child.stderr, /private-|Error:|at file:/)
    if (status) assert.match(child.stderr, env.FAIL === 'cleanup' ? /cleanup failed/ : /Backfill failed/)
    else assert.equal(child.stderr, '')
    const state = JSON.parse(readFileSync(join(dir, 'state.json')))
    assert.equal(state.closes, 1)
    return { ...state, output: child.stdout }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

function records(count) {
  return Array.from({ length: count }, (_, i) => ({
    path: 'artists/' + i, data: { name: 'Artist ' + i }, created: i + 1, version: i + 500
  }))
}

test('T1 rejects wrong mode, configuration and inexact arguments before opening storage', () => {
  for (const args of [[], ['--confirm-cloud', 'wrong'], [...confirm, 'extra'], ['--dry-run', ...confirm]]) {
    assert.equal(run([], args, {}, 1).opens, 0)
  }
  assert.equal(run([], confirm, { FIREBASE_MODE: 'emulator' }, 1).opens, 0)
  assert.equal(run([], confirm, { FAIL: 'config' }, 1).opens, 0)
})

test('T1 dry run and write scan all collections, skip any existing field and preserve data', () => {
  const rows = [...records(401),
    { path: 'artists/existing', data: { createdAt: 17 } },
    { path: 'events/null', data: { createdAt: null } },
    { path: 'events/e', data: { artistIds: ['0'] }, created: 12, version: 18 },
    { path: 'tickets/t', data: { eventId: 'e', price: 42 }, created: 13, version: 19 }]
  const dry = run(rows, ['--dry-run'])
  assert.deepEqual(dry.scans, ['artists', 'events', 'tickets'])
  assert.equal(dry.updates, 0)
  assert.deepEqual(dry.batches, [])
  assert.deepEqual(dry.rows, rows)
  assert.match(dry.output, /totalWouldUpdate: 403/)
  assert.match(dry.output, /totalSkipped: 2/)
  const result = run(rows)
  assert.deepEqual(result.batches, [400, 1, 1, 1])
  for (const row of rows) if (row.created) row.data.createdAt = row.created
  assert.deepEqual(result.rows, rows)
  assert.equal(run(result.rows).updates, 0)
})

test('T1 stale update aborts the whole affected batch and a fresh run reconciles', () => {
  const rows = records(402)
  const failed = run(rows, confirm, { FAIL: 'race' }, 1)
  assert.deepEqual(failed.batches, [400, 2])
  assert.deepEqual(failed.rows.slice(400).map(row => row.data), rows.slice(400).map(row => row.data))
  const retry = run(failed.rows)
  assert.deepEqual(retry.batches, [2])
  assert.ok(retry.rows.every(row => row.data.createdAt === row.created))
})

test('T1 missing metadata and cleanup failures return safe errors', () => {
  for (const key of ['created', 'version']) {
    const [row] = records(1)
    row.path = 'artists/private-marker'
    delete row[key]
    assert.equal(run([row], confirm, {}, 1).updates, 0)
  }
  run([], ['--dry-run'], { FAIL: 'cleanup' }, 1)
})

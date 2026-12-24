import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseRoleCommand, updateRole } from '../scripts/admin-role.js'
import { requireAdmin } from '../src/authorization.js'

const emulator = {
  FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack', GCLOUD_PROJECT: 'demo-gigtrack',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'
}
const args = ['grant', '--uid', 'private-user', '--project', 'demo-gigtrack']

test('role command validates exact flags, user, operation and emulator target', () => {
  assert.deepEqual(parseRoleCommand(args, emulator), { operation: 'grant', uid: 'private-user' })
  for (const invalid of [[], args.slice(0, 4), args.with(0, 'delete'), args.with(1, '--user'),
    args.with(3, '--uid'), args.with(4, 'other-project'), [...args, '--uid', 'other'],
    [...args, '--confirm-cloud', 'demo-gigtrack']]) {
    assert.throws(() => parseRoleCommand(invalid, emulator))
  }
  for (const uid of ['', ' ', ' padded', 'uid\nother', '--project', 'x'.repeat(129)]) {
    assert.throws(() => parseRoleCommand(args.with(2, uid), emulator))
  }
})

test('cloud parser requires independent matching confirmation without initializing ADC', () => {
  const cloud = { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-target' }
  const base = args.with(4, 'offline-target')
  const confirmed = [...base, '--confirm-cloud', 'offline-target']
  assert.deepEqual(parseRoleCommand(confirmed, cloud), { operation: 'grant', uid: 'private-user' })
  for (const invalid of [base, confirmed.with(4, 'other-project'), confirmed.with(5, '--yes'),
    confirmed.with(6, 'other-project'), [...confirmed, 'extra']]) {
    assert.throws(() => parseRoleCommand(invalid, cloud))
  }
})

test('standalone CLI rejects mismatched target without disclosing inputs', () => {
  const script = fileURLToPath(new URL('../scripts/admin-role.js', import.meta.url))
  const child = spawnSync(process.execPath, [script, ...args.with(4, 'private-project')],
    { env: emulator, encoding: 'utf8', timeout: 10000 })
  assert.ifError(child.error)
  assert.equal(child.status, 1)
  assert.equal(child.stdout, '')
  assert.match(child.stderr, /^Check Firebase settings/)
  assert.doesNotMatch(child.stderr, /private-|Error:|stack/)
})

test('Auth double preserves unrelated claims without mutating the returned map', async () => {
  const customClaims = Object.freeze({ tier: 'member', admin: true })
  const writes = []
  const auth = {
    getUser: async uid => {
      assert.equal(uid, 'user')
      return { customClaims }
    },
    setCustomUserClaims: async (...values) => writes.push(values)
  }
  await updateRole(auth, { operation: 'revoke', uid: 'user' })
  assert.deepEqual(writes, [['user', { tier: 'member' }]])
  auth.getUser = async () => ({})
  await updateRole(auth, { operation: 'grant', uid: 'user' })
  assert.deepEqual(writes[1], ['user', { admin: true }])
})

test('requireAdmin accepts only the verified boolean true', () => {
  for (const admin of [undefined, false, 1, 'true', true]) {
    let status
    const res = {
      status(value) { status = value; return this },
      json(body) { assert.deepEqual(body, { error: 'Forbidden' }) }
    }
    requireAdmin({ auth: { admin }, query: { admin: true } }, res, () => { status = 200 })
    assert.equal(status, admin === true ? 200 : 403)
  }
})

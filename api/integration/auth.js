import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Socket } from 'node:net'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import app from '../src/app.js'
import { closeServerFirebase, firebaseSettings, serverAuth } from '../src/firebase-admin.js'

async function offlineVerification() {
  let attempted = false
  Socket.prototype.connect = globalThis.fetch = () => {
    attempted = true
    throw new Error('Network forbidden')
  }
  const token = readFileSync(0, 'utf8')
  try {
    await assert.rejects(serverAuth().verifyIdToken(token), error =>
      error.code === 'auth/argument-error' && /has no "kid" claim/.test(error.message))
  } finally {
    await closeServerFirebase()
  }
  assert.equal(attempted, false)
}

async function exerciseRoles(uid, original, credentials) {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/admin?admin=true'
  async function check(token, status) {
    const headers = { 'X-Admin': 'true', Cookie: 'admin=true' }
    if (token) headers.Authorization = 'Bearer ' + token
    const result = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(10000) })
    assert.equal(result.status, status)
    if (status === 401) assert.equal(result.headers.get('www-authenticate'), 'Bearer')
    assert.deepEqual(await result.json(), status === 200 ? { admin: true } :
      { error: status === 403 ? 'Forbidden' : 'Unauthorized' })
  }
  function run(operation, user = uid) {
    const script = fileURLToPath(new URL('../scripts/admin-role.js', import.meta.url))
    const result = spawnSync(process.execPath, [script, operation, '--uid', user, '--project', 'demo-gigtrack'],
      { encoding: 'utf8', timeout: 20000, windowsHide: true })
    assert.ifError(result.error)
    assert.equal(result.status, user === uid ? 0 : 1)
    if (user !== uid) {
      assert.equal(result.stdout, '')
      assert.equal(result.stderr.trim(), 'Administrator update could not be confirmed')
    }
  }
  async function login() {
    const result = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credentials)
    })
    assert.equal(result.status, 200)
    return (await result.json()).idToken
  }
  try {
    await check(undefined, 401)
    await check('invalid', 401)
    await check(original, 403)
    run('grant', randomUUID())
    const auth = serverAuth()
    await auth.setCustomUserClaims(uid, { tier: 'member' })
    run('grant')
    assert.deepEqual((await auth.getUser(uid)).customClaims, { tier: 'member', admin: true })
    await check(original, 403)
    const admin = await login()
    await check(admin, 200)
    run('revoke')
    assert.deepEqual((await auth.getUser(uid)).customClaims, { tier: 'member' })
    await check(admin, 200)
    await check(await login(), 403)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await closeServerFirebase()
  }
}

if (process.argv[2] === '--offline') {
  try {
    await offlineVerification()
  } catch {
    process.exitCode = 1
  }
} else {
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const credentials = { email: randomUUID() + '@example.test', password: randomUUID(), returnSecureToken: true }
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  })
  assert.equal(response.status, 200)
  const { idToken, localId } = await response.json()
  assert.equal((await serverAuth().verifyIdToken(idToken).finally(closeServerFirebase)).aud, 'demo-gigtrack')
  const child = spawnSync(process.execPath, [process.argv[1], '--offline'], {
    env: { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-target' },
    input: idToken, timeout: 15000, windowsHide: true
  })
  assert.ifError(child.error)
  assert.equal(child.status, 0, 'Expected offline Admin rejection for missing kid')
  console.log('Auth emulator token accepted locally and rejected offline for missing kid')
  await exerciseRoles(localId, idToken, credentials)
  console.log('Administrator endpoint, role changes and token lifetime passed')
}

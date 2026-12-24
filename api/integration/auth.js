import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Socket } from 'node:net'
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

if (process.argv[2] === '--offline') {
  try {
    await offlineVerification()
  } catch {
    process.exitCode = 1
  }
} else {
  assert.equal(firebaseSettings(process.env).mode, 'emulator')
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: randomUUID() + '@example.test', password: randomUUID(), returnSecureToken: true })
  })
  assert.equal(response.status, 200)
  const { idToken } = await response.json()
  assert.equal((await serverAuth().verifyIdToken(idToken).finally(closeServerFirebase)).aud, 'demo-gigtrack')
  const child = spawnSync(process.execPath, [process.argv[1], '--offline'], {
    env: { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-target' },
    input: idToken, timeout: 15000, windowsHide: true
  })
  assert.ifError(child.error)
  assert.equal(child.status, 0, 'Expected offline Admin rejection for missing kid')
  console.log('Auth emulator token accepted locally and rejected offline for missing kid')
}

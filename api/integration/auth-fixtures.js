import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  connectAuthEmulator, createUserWithEmailAndPassword, getIdTokenResult,
  initializeAuth, inMemoryPersistence, signOut
} from 'firebase/auth'
import { firebaseSettings, serverAuth } from '../src/firebase-admin.js'

export async function withIdentity(admin, run) {
  const { mode, projectId } = firebaseSettings(process.env)
  assert.equal(mode, 'emulator')
  const client = initializeApp({ projectId, apiKey: 'demo-key' }, randomUUID())
  try {
    const auth = initializeAuth(client, { persistence: inMemoryPersistence })
    connectAuthEmulator(auth, 'http://127.0.0.1:9099')
    const { user } = await createUserWithEmailAndPassword(auth, randomUUID() + '@example.test', randomUUID())
    // Regular cold-read setup must never initialize the server Admin app.
    if (admin) await serverAuth().setCustomUserClaims(user.uid, { admin: true })
    const result = await getIdTokenResult(user, admin)
    assert.equal(result.claims.admin === true, admin)
    assert.equal(result.claims.aud, projectId)
    await run({ client, headers: { Authorization: 'Bearer ' + result.token } })
    await signOut(auth)
    assert.equal(auth.currentUser, null)
  } finally {
    await deleteApp(client)
  }
}

export async function readerHeaders() {
  let headers
  await withIdentity(false, identity => { headers = identity.headers })
  return headers
}

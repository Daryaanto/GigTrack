import assert from 'node:assert/strict'
import test from 'node:test'
import { getApps } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { closeServerFirebase, firebaseSettings, serverAuth, serverFirestore } from '../src/firebase-admin.js'

const emulator = {
  FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack',
  GCLOUD_PROJECT: 'demo-gigtrack', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099'
}
const cloud = { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-target' }

test('configuration is explicit, consistent and disconnected', () => {
  for (const settings of [emulator, cloud]) {
    assert.equal(firebaseSettings(settings).mode, settings.FIREBASE_MODE)
    for (const key of Object.keys(settings)) {
      const partial = { ...settings }
      delete partial[key]
      assert.throws(() => firebaseSettings(partial))
      assert.throws(() => firebaseSettings({ ...settings, [key]: 'wrong' }))
    }
    for (const key of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT', 'GCP_PROJECT', 'FIREBASE_CONFIG']) {
      assert.throws(() => firebaseSettings({ ...settings, [key]: 'other-project' }))
    }
    assert.throws(() => firebaseSettings({ ...settings, FIREBASE_CONFIG: '{"projectId":"other"}' }))
  }
  for (const key of ['FIRESTORE_EMULATOR_HOST', 'FIREBASE_AUTH_EMULATOR_HOST']) {
    for (const value of ['', emulator[key]]) assert.throws(() => firebaseSettings({ ...cloud, [key]: value }))
  }
  for (const id of ['', 'demo-other', 'invalid project']) {
    assert.throws(() => firebaseSettings({ ...cloud, FIREBASE_PROJECT_ID: id }))
  }
  assert.throws(() => firebaseSettings({ ...emulator, GOOGLE_APPLICATION_CREDENTIALS: '' }))
  assert.equal(getApps().length, 0)
})

test('Auth and Firestore reuse one owned app and close together', async t => {
  const original = process.env
  process.env = { ...emulator }
  t.after(async () => {
    process.env = original
    await closeServerFirebase()
  })
  const auth = serverAuth()
  assert.equal(auth, serverAuth())
  assert.equal(serverFirestore(), getFirestore(auth.app))
  assert.equal(getApps().length, 1)
  process.env = { ...cloud }
  assert.throws(serverAuth)
  await Promise.all([closeServerFirebase(), closeServerFirebase()])
  assert.equal(getApps().length, 0)
})

import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, setDoc, updateDoc,
  connectFirestoreEmulator, getFirestore, onSnapshot, terminate
} from 'firebase/firestore'
import { requireEmulator } from '../src/firestore.js'
import { closeServerFirebase, serverFirestore } from '../src/firebase-admin.js'
import { withIdentity } from './auth-fixtures.js'

const denied = operation => assert.rejects(operation, { code: 'permission-denied' })

async function checkCollection(t, environment, path, realClients) {
  const existingId = randomUUID()
  const absentId = randomUUID()
  try {
    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), path, existingId), { value: 1 })
    })

    const clients = [
      ['anonymous', environment.unauthenticatedContext()],
      ['signed in', environment.authenticatedContext('test-user')],
      ...realClients
    ]
    for (const [identity, context] of clients) {
      const documents = collection(context.firestore(), path)
      const existing = doc(documents, existingId)
      const absent = doc(documents, absentId)
      const operations = {
        get: () => getDocFromServer(existing),
        list: () => getDocsFromServer(documents),
        create: () => setDoc(absent, { value: 1 }),
        update: () => updateDoc(existing, { value: 2 }),
        delete: () => deleteDoc(existing)
      }
      for (const [name, operation] of Object.entries(operations)) {
        await t.test(`${identity} cannot ${name} in ${path}`, () => denied(operation))
      }
    }
  } finally {
    await environment.withSecurityRulesDisabled(async context => {
      const documents = collection(context.firestore(), path)
      await Promise.all([existingId, absentId].map(id => deleteDoc(doc(documents, id))))
    })
  }
}

async function listenOnce(ref) {
  let stop
  try {
    return await new Promise((resolve, reject) => {
      stop = onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
        if (!snapshot.metadata.fromCache) resolve(snapshot)
      }, reject)
    })
  } finally {
    stop?.()
  }
}

async function checkMetadata(t, environment, realClients) {
  const path = 'catalog_metadata/versions'
  const data = { artistsVersion: 1, eventsVersion: 0, ticketsVersion: 0 }
  const clients = [
    ['anonymous', environment.unauthenticatedContext()],
    ['signed in', environment.authenticatedContext('test-user')],
    ...realClients
  ].map(([identity, client]) => [identity, doc(client.firestore(), path)])
  await environment.withSecurityRulesDisabled(async context => {
    const ref = doc(context.firestore(), path)
    assert.equal((await getDocFromServer(ref)).exists(), false)
    try {
      for (const expected of [undefined, data]) {
        if (expected) await setDoc(ref, data)
        for (const [identity, versions] of clients) {
          await t.test(`${identity} metadata access when ${expected ? 'present' : 'absent'}`, async () => {
            for (const read of [getDocFromServer, listenOnce]) {
              if (identity === 'anonymous') await denied(() => read(versions))
              else assert.deepEqual((await read(versions)).data(), expected)
            }
            await denied(() => setDoc(versions, data))
            if (expected) {
              await denied(() => updateDoc(versions, { artistsVersion: 2 }))
              await denied(() => deleteDoc(versions))
            }
          })
        }
      }
    } finally {
      await deleteDoc(ref)
    }
  })
}

test('only authenticated reads of catalog versions are allowed', async t => {
  const watchdog = setTimeout(() => {
    console.error('Local Firestore rules test timed out')
    process.exit(1)
  }, 60_000)
  try {
    const { projectId, host, port } = requireEmulator(process.env)
    const environment = await initializeTestEnvironment({ projectId, firestore: { host, port } })
    try {
      const run = async clients => {
        await checkMetadata(t, environment, clients)
        for (const path of ['checks', 'checks/parent/children', 'catalog_metadata', 'artists', 'events', 'tickets']) {
          await checkCollection(t, environment, path, clients)
        }
      }
      // Retain the standalone Firestore-only test command for existing users.
      if (!('FIREBASE_MODE' in process.env) && !('FIREBASE_AUTH_EMULATOR_HOST' in process.env)) {
        await t.test('real roles require both emulators', { skip: true }, () => {})
        return await run([])
      }
      await withIdentity(false, async regular => {
        await withIdentity(true, async admin => {
          const clients = [regular, admin].map(({ client }, index) => {
            const db = getFirestore(client)
            connectFirestoreEmulator(db, host, port)
            return [index ? 'real admin' : 'real user', { firestore: () => db }]
          })
          try {
            const ref = serverFirestore().collection('checks').doc(randomUUID())
            await ref.create({ value: 1 })
            try {
              assert.equal((await ref.get()).data().value, 1)
            } finally {
              await ref.delete()
            }
            await run(clients)
          } finally {
            await Promise.all(clients.map(([, context]) => terminate(context.firestore())))
          }
        })
      })
    } finally {
      await Promise.all([environment.cleanup(), closeServerFirebase()])
    }
  } finally {
    clearTimeout(watchdog)
  }
})

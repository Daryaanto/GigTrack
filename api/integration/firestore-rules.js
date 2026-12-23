import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDocFromServer, getDocsFromServer, setDoc, updateDoc
} from 'firebase/firestore'
import { requireEmulator } from '../src/firestore.js'

const denied = operation => assert.rejects(operation, { code: 'permission-denied' })

async function checkCollection(t, environment, path) {
  const existingId = randomUUID()
  const absentId = randomUUID()
  try {
    await environment.withSecurityRulesDisabled(async context => {
      await setDoc(doc(context.firestore(), path, existingId), { value: 1 })
    })

    const clients = [
      ['anonymous', environment.unauthenticatedContext()],
      ['signed in', environment.authenticatedContext('test-user')]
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

test('direct Firestore access is denied', async t => {
  const watchdog = setTimeout(() => {
    console.error('Local Firestore rules test timed out')
    process.exit(1)
  }, 60_000)
  try {
    const { projectId, host, port } = requireEmulator(process.env)
    const environment = await initializeTestEnvironment({ projectId, firestore: { host, port } })
    try {
      for (const path of ['checks', 'checks/parent/children']) {
        await checkCollection(t, environment, path)
      }
    } finally {
      await environment.cleanup()
    }
  } finally {
    clearTimeout(watchdog)
  }
})

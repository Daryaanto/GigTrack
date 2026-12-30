import { connectFirestoreEmulator, doc, getFirestore, onSnapshot } from 'firebase/firestore'
import { browserAuth } from './firebase-auth.js'

const connected = new WeakSet()

export function subscribeCatalog(receive, failed, unconfirmed) {
  const auth = browserAuth()
  const db = getFirestore(auth.app)
  if (auth.emulatorConfig && !connected.has(db)) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connected.add(db)
  }
  const ref = doc(db, 'catalog_metadata/versions')
  return onSnapshot(ref, { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache !== false || snapshot.metadata.hasPendingWrites) {
      unconfirmed?.()
      return
    }
    const data = snapshot.data() ?? {}
    const versions = { artists: 0, events: 0, tickets: 0 }
    for (const resource of Object.keys(versions)) {
      const field = resource + 'Version'
      if (!Object.hasOwn(data, field)) continue
      const value = data[field]
      if (!Number.isSafeInteger(value) || value < 0) return failed()
      versions[resource] = value
    }
    receive(versions)
  }, failed)
}

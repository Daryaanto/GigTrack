import { randomUUID } from 'node:crypto'
import { openFirestore, requireEmulator } from '../src/firestore.js'

const watchdog = setTimeout(() => {
  console.error('Local Firestore check timed out')
  process.exit(1)
}, 10_000)

let diagnostic = 'Expected the local GigTrack Firestore emulator'
try {
  requireEmulator(process.env)
  diagnostic = 'Could not open local Firestore'
  const { db, close } = await openFirestore()
  diagnostic = 'Local Firestore read failed'
  try {
    const snapshot = await db.doc('connectionChecks/' + randomUUID()).get()
    if (snapshot.exists !== false) throw new Error('Expected an absent document')
  } finally {
    try {
      await close()
    } catch (error) {
      diagnostic = 'Could not close local Firestore'
      throw error
    }
  }
  console.log('Local Firestore read succeeded')
} catch {
  console.error(diagnostic)
  process.exitCode = 1
} finally {
  clearTimeout(watchdog)
}

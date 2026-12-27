import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { FieldPath } from 'firebase-admin/firestore'
import { firebaseSettings, serverFirestore, closeServerFirebase } from '../src/firebase-admin.js'
import { eventCollation, eventKeys, eventOrderMode } from '../src/event-order.js'
import { project } from '../src/read-records.js'

export function migrationOptions(args, env) {
  const { mode, projectId } = firebaseSettings(env)
  const [action = '--preflight', confirmation, target] = args
  if (!['--preflight', '--apply', '--verify'].includes(action)) throw new Error('Invalid action')
  const expected = mode === 'cloud' ? '--confirm-cloud' : '--confirm-emulator'
  if (action === '--apply') {
    if (args.length !== 3 || confirmation !== expected || target !== projectId ||
        eventOrderMode(env) !== 'key-writing') throw new Error('Unsafe apply configuration')
  } else if (args.length > 1) {
    throw new Error('Unexpected migration arguments')
  }
  if (!eventCollation(env)) throw new Error('Keyed profile required')
  return { action, projectId }
}

async function scan(db, env, apply, report) {
  const query = db.collection('events').orderBy(FieldPath.documentId()).limit(100)
  let after
  const result = { scanned: 0, pending: 0, invalid: 0, written: 0 }
  while (true) {
    const { docs } = await (after ? query.startAfter(after) : query).get()
    const updates = []
    for (const doc of docs) {
      result.scanned++
      const data = doc.data()
      let keys
      try {
        const event = project('events', doc)
        if (!event.name.isWellFormed() || !event.venue.isWellFormed()) throw new Error('Invalid text')
        keys = eventKeys(doc.id, event, env)
      } catch {
        result.invalid++
        report({ invalidEventId: doc.id })
        continue
      }
      if (Object.entries(keys).every(([key, value]) => isDeepStrictEqual(data[key], value))) continue
      result.pending++
      updates.push({ doc, keys })
    }

    if (apply && result.invalid) throw new Error('Event changed after preflight')
    if (apply && updates.length) {
      const batch = db.batch()
      for (const { doc, keys } of updates) {
        batch.update(doc.ref, keys, { lastUpdateTime: doc.updateTime })
      }
      await batch.commit()
      result.written += updates.length
      report({ committed: result.written })
    }
    if (docs.length < 100) return result
    after = docs.at(-1).id
  }
}

// Stop older writers before running. Every apply repeats preflight and verifies all keys.
export async function migrate(args, env, open, report) {
  const { action, projectId } = migrationOptions(args, env)
  report({ action, projectId })
  const db = open()
  const initial = await scan(db, env, false, report)
  report({ preflight: initial })
  if (initial.invalid) throw new Error('Incompatible events')
  if (action === '--preflight') return initial
  let final = initial
  if (action === '--apply') {
    await scan(db, env, true, report)
    final = await scan(db, env, false, report)
  }
  if (final.pending || final.invalid) throw new Error('Incomplete event keys')
  report({ verified: final.scanned })
  return final
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await migrate(process.argv.slice(2), process.env, serverFirestore,
      result => console.log(JSON.stringify(result)))
  } catch {
    console.error('Event order migration failed. Check the target, profile and preflight before retrying.')
    process.exitCode = 1
  } finally {
    await closeServerFirebase()
  }
}


import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { eventKeys } from '../src/event-order.js'
import { generateData, parseOptions, validateData } from './seed-data.js'
import {
  firebaseSettings,
  serverFirestore,
  closeServerFirebase
} from '../src/firebase-admin.js'

const collections = ['artists', 'events', 'tickets']
const counts = () => ({ artists: 0, events: 0, tickets: 0 })

function* chunks(rows, size = 500) {
  for (let i = 0; i < rows.length; i += size) {
    yield rows.slice(i, i + size)
  }
}

async function main(args, env, summary, open, log) {
  const { mode, projectId } = firebaseSettings(env)

  if (mode !== 'cloud') {
    throw new Error('Cloud mode is required')
  }

  const dryRun = args[0] === '--dry-run'
  const confirmed =
    args[0] === '--confirm-cloud' && args[1] === projectId

  if (!dryRun && !confirmed) {
    throw new Error('Explicit cloud confirmation is required')
  }

  summary.stage = 'generation'
  const options = parseOptions(args.slice(dryRun ? 1 : 2))
  const rows = generateData(options)

  validateData(options, rows)

  summary.project = projectId

  for (const name of collections) {
    summary.generated[name] = rows[name].length
  }

  log('Target project:', projectId)
  log('Mode:', dryRun ? 'DRY RUN' : 'CLOUD WRITE')
  log('Planned documents:', summary.generated)

  summary.stage = 'preflight'
  const db = open()
  const pending = {}

  // Check all documents before performing any writes.
  for (const name of collections) {
    pending[name] = []

    for (const group of chunks(rows[name])) {
      const refs = group.map(row =>
        db.collection(name).doc(row.id)
      )

      const snapshots = await db.getAll(...refs)
      const byPath = new Map(
        snapshots.map(snapshot => [snapshot.ref.path, snapshot])
      )

      for (const [index, row] of group.entries()) {
        const { id, ...data } = row
        if (name === 'events') Object.assign(data, eventKeys(id, data, env))
        const ref = refs[index]
        const snapshot = byPath.get(ref.path)

        if (!snapshot) {
          throw new Error('Incomplete Firestore read')
        }

        if (!snapshot.exists) {
          pending[name].push({ ref, data })
        } else if (isDeepStrictEqual(snapshot.data(), data)) {
          summary.skipped[name]++
        } else {
          summary.conflicts++
          log(`Conflict: ${name}/${id}`)
        }
      }
    }
  }

  if (summary.conflicts > 0) {
    throw new Error('Existing document conflicts. No writes performed.')
  }

  log('Missing documents:', Object.fromEntries(
    collections.map(name => [name, pending[name].length])
  ))

  if (dryRun) {
    summary.status = 'dry-run-success'
    return
  }

  // Create parents before dependent documents.
  summary.stage = 'commit'
  for (const name of collections) {
    for (const group of chunks(pending[name])) {
      const batch = db.batch()

      for (const { ref, data } of group) {
        batch.create(ref, data)
      }

      await batch.commit()

      summary.created[name] += group.length
      summary.confirmedWrites += group.length
      summary.batches++

      log(`Created ${group.length} ${name}`)
    }
  }

  summary.status = 'success'
}

export async function runCloudSeed(args, env, { open, close, log = () => {} }) {
  const summary = {
    status: 'pending', stage: 'configuration', project: null,
    generated: counts(), created: counts(), skipped: counts(),
    conflicts: 0, confirmedWrites: 0, batches: 0
  }
  try {
    await main(args, env, summary, open, log)
    summary.stage = 'complete'
  } catch {
    summary.status = 'failure'
  } finally {
    try {
      await close()
    } catch {
      summary.stage = 'close'
      summary.status = 'failure'
    }
  }
  return summary
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const summary = await runCloudSeed(process.argv.slice(2), process.env, {
    open: serverFirestore, close: closeServerFirebase, log: console.log
  })
  if (summary.status === 'failure') {
    console.error('Cloud seed failed during', summary.stage)
    if (summary.stage === 'commit') {
      console.error('Rerun with identical options to reconcile partial writes.')
    }
    process.exitCode = 1
  }
  console.log(JSON.stringify(summary, null, 2))
}

import { isDeepStrictEqual } from 'node:util'
import { eventKeys } from '../src/event-order.js'
import { openFirestore, requireEmulator } from '../src/firestore.js'
import { validateData } from './seed-data.js'

const collections = ['artists', 'events', 'tickets']
const counts = () => ({ artists: 0, events: 0, tickets: 0 })

export function newProgress() {
  return {
    status: 'failure', stage: 'arguments', target: null, seed: null, referenceDate: null,
    requested: null, generated: counts(), created: counts(), skipped: counts(),
    concerts: 0, festivals: 0, confirmedWrites: 0, batchCount: 0, batches: []
  }
}

function* chunks(rows) {
  for (let index = 0; index < rows.length; index += 500) yield rows.slice(index, index + 500)
}

async function preflight(db, rows, progress, operation) {
  const pending = {}
  // Admin opens lazily. Even an empty run must confirm the local target is reachable.
  if (collections.every(name => rows[name].length === 0)) {
    await operation('read', () => db.doc('connectionChecks/seed').get())
  }
  for (const name of collections) {
    pending[name] = []
    for (const group of chunks(rows[name])) {
      const refs = group.map(row => db.collection(name).doc(row.id))
      const snapshots = await operation('read', () => db.getAll(...refs))
      const byPath = new Map(snapshots.map(snapshot => [snapshot.ref.path, snapshot]))
      for (const [index, { id, ...data }] of group.entries()) {
        if (name === 'events') Object.assign(data, eventKeys(id, data))
        const ref = refs[index]
        const snapshot = byPath.get(ref.path)
        if (!snapshot) throw new Error('Incomplete seed read')
        if (snapshot.exists === false) pending[name].push({ ref, data })
        else if (isDeepStrictEqual(snapshot.data(), data)) progress.skipped[name]++
        else {
          progress.stage = 'conflict'
          progress.conflict = name + '/' + id
          throw new Error('Seed conflict')
        }
      }
    }
  }
  return pending
}

async function createMissing(db, pending, progress, operation) {
  for (const name of collections) {
    for (const group of chunks(pending[name])) {
      await operation('commit', async () => {
        const batch = db.batch()
        for (const { ref, data } of group) batch.create(ref, data)
        await batch.commit()
      })
      progress.created[name] += group.length
      progress.confirmedWrites += group.length
      progress.batches.push({ name, size: group.length })
      progress.batchCount++
    }
  }
}

export async function runSeed(options, rows, progress, {
  open = openFirestore, timeoutMs = 10_000, onTimeout
} = {}) {
  progress.stage = 'validation'
  validateData(options, rows)
  for (const name of collections) progress.generated[name] = rows[name].length
  progress.concerts = rows.events.filter(row => row.type === 'concert').length
  progress.festivals = rows.events.length - progress.concerts
  progress.stage = 'target'
  progress.target = requireEmulator(process.env)

  async function operation(stage, run) {
    progress.stage = stage
    let timer
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        progress.stage = stage + '-timeout'
        onTimeout?.()
        reject(new Error('Seed timeout'))
      }, timeoutMs)
    })
    try {
      return await Promise.race([run(), deadline])
    } finally {
      clearTimeout(timer)
    }
  }

  const { db, close } = await operation('open', open)
  let failure
  try {
    const pending = await preflight(db, rows, progress, operation)
    await createMissing(db, pending, progress, operation)
  } catch (error) {
    failure = progress.stage
    throw error
  } finally {
    try {
      await operation('close', close)
    } finally {
      if (failure) progress.stage = failure
    }
  }
  progress.status = 'success'
  progress.stage = 'complete'
}

import { openFirestore } from './firestore.js'

let connection

export function getConnection() {
  connection ??= openFirestore().catch(error => {
    connection = undefined
    throw error
  })
  return connection
}

export async function closeConnection() {
  if (!connection) return
  const { close } = await connection
  await close()
  connection = undefined
}

export function isValidId(id) {
  return typeof id === 'string' && id.length > 0 && id.isWellFormed() &&
    Buffer.byteLength(id) <= 1500 && !id.includes('/') &&
    id !== '.' && id !== '..' && !/^__.*__$/s.test(id)
}

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function project(collection, snapshot) {
  const { id } = snapshot
  const data = snapshot.data()
  if (!data || !isValidId(id)) throw new Error('Missing or invalid document')

  if (collection === 'artists' && typeof data.name === 'string') {
    return { id, name: data.name }
  }
  if (collection === 'events') {
    const { name, venue, type, date, artistIds } = data
    if (typeof name === 'string' && typeof venue === 'string' &&
        ['concert', 'festival'].includes(type) && isCalendarDate(date) &&
        Array.isArray(artistIds) && artistIds.every(isValidId)) {
      return { id, name, venue, type, date, artistIds }
    }
  }
  if (collection === 'tickets' && isValidId(data.eventId) && Number.isFinite(data.price)) {
    return { id, eventId: data.eventId, price: data.price }
  }
  throw new Error('Invalid document fields')
}

async function referencedRecords(db, collection, ids) {
  const refs = [...new Set(ids)].map(id => db.collection(collection).doc(id))
  if (!refs.length) return []
  const snapshots = await db.getAll(...refs)
  return snapshots.map(snapshot => project(collection, snapshot))
}

export async function readRecords(collection, id) {
  const { db } = await getConnection()
  const source = db.collection(collection)
  const detail = id !== undefined
  const docs = detail ? [await source.doc(id).get()] : (await source.get()).docs
  if (detail && !docs[0].exists) return null

  const rows = docs.map(doc => project(collection, doc))
  if (collection !== 'artists') {
    const events = collection === 'tickets'
      ? await referencedRecords(db, 'events', rows.map(row => row.eventId))
      : rows
    await referencedRecords(db, 'artists', events.flatMap(event => event.artistIds))
  }
  return detail ? rows[0] : rows
}

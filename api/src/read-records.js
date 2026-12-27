import { FieldPath } from 'firebase-admin/firestore'
import { eventAnchor, eventPage } from './event-page.js'
import { isCalendarDate, isValidId } from './record-values.js'
import { pageResponse } from './pagination.js'
export { isCalendarDate, isValidId } from './record-values.js'
import { closeServerFirebase, serverFirestore } from './firebase-admin.js'

export function getConnection() {
  return { db: serverFirestore() }
}

export const closeConnection = closeServerFirebase

export function project(collection, snapshot) {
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

export async function referencedRecords(db, collection, ids, reader = db) {
  const refs = [...new Set(ids)].map(id => db.collection(collection).doc(id))
  if (!refs.length) return []
  const snapshots = await reader.getAll(...refs)
  return snapshots.map(snapshot => project(collection, snapshot))
}

export async function readRecords(collection, id, page, { db } = getConnection()) {
  if (page && id !== undefined) {
    throw new Error('Unsupported page request')
  }
  const source = db.collection(collection)
  const detail = id !== undefined
  let docs
  if (page && collection === 'events') {
    docs = await eventPage(source, page)
  } else if (page) {
    let query = source.orderBy(FieldPath.documentId())
    if (page.anchor) query = query.startAfter(page.anchor.id)
    docs = (await query.limit(page.limit + 1).get()).docs
  } else {
    docs = detail ? [await source.doc(id).get()] : (await source.get()).docs
  }
  if (detail && !docs[0].exists) return null

  const visible = page ? docs.slice(0, page.limit) : docs
  const rows = visible.map(doc => project(collection, doc))
  if (collection !== 'artists') {
    const events = collection === 'tickets'
      ? await referencedRecords(db, 'events', rows.map(row => row.eventId))
      : rows
    await referencedRecords(db, 'artists', events.flatMap(event => event.artistIds))
  }
  if (page) {
    const anchor = collection === 'events' && visible.length ? eventAnchor(visible.at(-1)) : undefined
    return pageResponse(page, rows, docs.length > page.limit, anchor)
  }
  return detail ? rows[0] : rows
}

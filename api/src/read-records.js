import { FieldPath } from 'firebase-admin/firestore'
import { formatCreatedAt, isCalendarDate, isValidId } from './record-values.js'
import { pageAnchor, pageResponse } from './pagination.js'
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
  const createdAt = formatCreatedAt(data.createdAt)

  if (collection === 'artists' && typeof data.name === 'string') {
    return { id, createdAt, name: data.name }
  }
  if (collection === 'events') {
    const { name, venue, type, date, artistIds } = data
    if (typeof name === 'string' && typeof venue === 'string' &&
        ['concert', 'festival'].includes(type) && isCalendarDate(date) &&
        Array.isArray(artistIds) && artistIds.every(isValidId)) {
      return { id, createdAt, name, venue, type, date, artistIds }
    }
  }
  if (collection === 'tickets' && isValidId(data.eventId) && Number.isFinite(data.price)) {
    return { id, createdAt, eventId: data.eventId, price: data.price }
  }
  throw new Error('Invalid document fields')
}

export function ticketResponse(ticket, event) {
  if (!event || event.id !== ticket.eventId) throw new Error('Missing ticket event')
  const { name, venue, date, type } = event
  return { ...ticket, event: { name, venue, date, type } }
}

async function referencedRecords(db, collection, ids) {
  const refs = [...new Set(ids)].map(id => db.collection(collection).doc(id))
  if (!refs.length) return []
  const snapshots = await db.getAll(...refs)
  return snapshots.map(snapshot => project(collection, snapshot))
}

export async function readRecords(collection, id, page, { db } = getConnection()) {
  if (page && (id !== undefined || !['artists', 'tickets'].includes(collection))) {
    throw new Error('Unsupported page request')
  }
  const source = db.collection(collection)
  const detail = id !== undefined
  let docs
  if (page) {
    let query = source.orderBy(page.field, page.direction).orderBy(FieldPath.documentId(), page.direction)
    if (page.anchor) query = query.startAfter(page.anchor.value, page.anchor.id)
    docs = (await query.limit(page.limit + 1).get()).docs
  } else {
    docs = detail ? [await source.doc(id).get()] : (await source.get()).docs
  }
  if (detail && !docs[0].exists) return null

  const visible = page ? docs.slice(0, page.limit) : docs
  let anchor
  let rows = visible.map(doc => {
    if (page) anchor = pageAnchor(page, doc)
    return project(collection, doc)
  })
  if (collection !== 'artists') {
    const events = collection === 'tickets'
      ? await referencedRecords(db, 'events', rows.map(row => row.eventId))
      : rows
    await referencedRecords(db, 'artists', events.flatMap(event => event.artistIds))
    if (collection === 'tickets') {
      const byId = new Map(events.map(event => [event.id, event]))
      rows = rows.map(ticket => ticketResponse(ticket, byId.get(ticket.eventId)))
    }
  }
  if (page) return pageResponse(page, rows, docs.length > page.limit, anchor)
  return detail ? rows[0] : rows
}

import { FieldValue } from 'firebase-admin/firestore'
import { formatCreatedAt } from './record-values.js'
import { serverFirestore } from './firebase-admin.js'
import { project, ticketResponse } from './read-records.js'
import { CatalogError, catalogFields, validateCatalogBody, validWriteId } from './catalog-validation.js'

async function checkArtists(tx, db, ids, stored) {
  const refs = [...new Set(ids)].map(id => db.collection('artists').doc(id))
  if (!refs.length) return
  for (const artist of await tx.getAll(...refs)) {
    if (!artist.exists && !stored) throw new CatalogError(400, 'A referenced artist does not exist')
    project('artists', artist)
  }
}

async function checkParents(tx, db, collection, record) {
  if (collection === 'events') {
    await checkArtists(tx, db, record.artistIds, false)
  } else if (collection === 'tickets') {
    const event = await tx.get(db.collection('events').doc(record.eventId))
    if (!event.exists) throw new CatalogError(400, 'The referenced event does not exist')
    const parent = project('events', event)
    await checkArtists(tx, db, parent.artistIds, true)
    return parent
  }
}

async function checkDeletion(tx, db, collection, id) {
  if (collection === 'artists') {
    const events = db.collection('events').where('artistIds', 'array-contains', id).limit(1)
    if (!(await tx.get(events)).empty) {
      throw new CatalogError(409, 'An event still references this artist')
    }
  } else if (collection === 'events') {
    const tickets = db.collection('tickets').where('eventId', '==', id).limit(1)
    if (!(await tx.get(tickets)).empty) {
      throw new CatalogError(409, 'A ticket still references this event')
    }
  }
}

async function publishChange(tx, db, collection) {
  const ref = db.doc('catalog_metadata/versions')
  const stored = (await tx.get(ref)).data()
  const counters = { artistsVersion: 0, eventsVersion: 0, ticketsVersion: 0 }
  for (const [field, value] of Object.entries(stored ?? {})) {
    if (!Object.hasOwn(counters, field) || !Number.isSafeInteger(value) || value < 0) {
      throw new Error('Invalid catalog metadata')
    }
    counters[field] = value
  }
  const field = collection + 'Version'
  if (counters[field] === Number.MAX_SAFE_INTEGER) throw new Error('Catalog version overflow')
  const version = ++counters[field]
  tx.set(ref, counters, { merge: true })
  return version
}

export async function writeRecord(collection, method, id, body, connection) {
  if (!Object.hasOwn(catalogFields, collection) || !['POST', 'PATCH', 'DELETE'].includes(method)) {
    throw new Error('Unsupported catalog operation')
  }
  const create = method === 'POST'
  if (create ? id !== undefined : !validWriteId(id)) throw new CatalogError(400, 'Invalid document ID')
  if (method === 'DELETE') {
    if (body !== undefined) throw new CatalogError(400, 'DELETE must have no body')
  } else {
    validateCatalogBody(collection, body, { partial: !create })
  }

  const db = connection?.db ?? serverFirestore()
  const source = db.collection(collection)
  const ref = create ? source.doc() : source.doc(id)
  const committed = await db.runTransaction(async tx => {
    let record = body
    let createdAt
    if (!create) {
      const target = await tx.get(ref)
      if (!target.exists) throw new CatalogError(404, 'Record not found')
      if (method === 'DELETE') {
        await checkDeletion(tx, db, collection, id)
        const version = await publishChange(tx, db, collection)
        tx.delete(ref)
        return { version }
      }

      const data = target.data()
      createdAt = formatCreatedAt(data.createdAt)
      const current = Object.fromEntries(catalogFields[collection].map(key => [key, data[key]]))
      record = { ...current, ...body }
      validateCatalogBody(collection, record)
    }

    const parent = await checkParents(tx, db, collection, record)
    const version = await publishChange(tx, db, collection)
    if (create) tx.create(ref, { ...record, createdAt: FieldValue.serverTimestamp() })
    else tx.update(ref, body)
    const result = { id: ref.id, ...record, createdAt }
    return { record: collection === 'tickets' ? ticketResponse(result, parent) : result, version }
  })
  if (!create) return committed

  // Resolve only the server transform. A later edit must not change this response.
  const snapshot = await ref.get()
  const createdAt = formatCreatedAt(snapshot.data()?.createdAt)
  if (!createdAt) throw new Error('Unresolved creation timestamp')
  return { ...committed, record: { ...committed.record, createdAt } }
}

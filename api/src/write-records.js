import { serverFirestore } from './firebase-admin.js'
import { eventKeys } from './event-order.js'
import { project } from './read-records.js'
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
    await checkArtists(tx, db, project('events', event).artistIds, true)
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

export async function writeRecord(collection, method, id, body, connect = serverFirestore) {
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

  const db = connect()
  const source = db.collection(collection)
  const ref = create ? source.doc() : source.doc(id)
  return db.runTransaction(async tx => {
    let record = body
    if (!create) {
      const target = await tx.get(ref)
      if (!target.exists) throw new CatalogError(404, 'Record not found')
      if (method === 'DELETE') {
        await checkDeletion(tx, db, collection, id)
        tx.delete(ref)
        return
      }

      const data = target.data()
      const current = Object.fromEntries(catalogFields[collection].map(key => [key, data[key]]))
      record = { ...current, ...body }
      validateCatalogBody(collection, record)
    }

    const changes = collection === 'events' ? { ...body, ...eventKeys(ref.id, record) } : body
    await checkParents(tx, db, collection, record)
    if (create) tx.create(ref, changes)
    else tx.update(ref, changes)
    return { id: ref.id, ...record }
  })
}

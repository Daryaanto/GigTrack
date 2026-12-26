import { isCalendarDate, isValidId } from './read-records.js'

export class CatalogError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function validWriteId(value) {
  return isValidId(value) && value.trim().length > 0
}

export const catalogFields = {
  artists: ['name'],
  events: ['name', 'venue', 'type', 'date', 'artistIds'],
  tickets: ['eventId', 'price'],
}

function invalid(message) {
  throw new CatalogError(400, message)
}

function validateArtists(ids, type) {
  if (!Array.isArray(ids) || !ids.length || !ids.every(validWriteId)) {
    invalid('artistIds must be a nonempty array of valid artist IDs')
  }
  if (new Set(ids).size !== ids.length) invalid('artistIds must contain distinct IDs')
  if (type === 'concert' && ids.length !== 1) invalid('A concert requires exactly one artist')
  if (type === 'festival' && ids.length < 2) invalid('A festival requires at least two artists')
}

function validateField(field, value, body) {
  switch (field) {
    case 'name':
    case 'venue':
      if (typeof value !== 'string' || !value.isWellFormed() || !value.trim()) {
        invalid(`${field} must be a nonblank string`)
      }
      break
    case 'date':
      if (!isCalendarDate(value)) invalid('date must be a valid YYYY-MM-DD calendar date')
      break
    case 'type':
      if (value !== 'concert' && value !== 'festival') invalid('type must be concert or festival')
      break
    case 'artistIds':
      validateArtists(value, body.type)
      break
    case 'eventId':
      if (!validWriteId(value)) invalid('eventId must be a valid event ID')
      break
    case 'price':
      if (!Number.isFinite(value) || value <= 0) invalid('price must be a finite positive number')
      break
  }
}

// PATCH also requires a second, complete validation after reading the stored record.
export function validateCatalogBody(collection, body, { partial = false } = {}) {
  if (!Object.hasOwn(catalogFields, collection)) throw new Error('Unknown catalog collection')
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.getPrototypeOf(body) !== Object.prototype) {
    invalid('A JSON object is required')
  }

  const fields = catalogFields[collection]
  const keys = Object.keys(body)
  if (keys.includes('id')) invalid('The document ID cannot be supplied or changed')
  if (keys.some(key => !fields.includes(key))) {
    invalid(`Only these fields are allowed: ${fields.join(', ')}`)
  }
  if (partial && !keys.length) invalid('Supply at least one field to update')
  for (const field of fields) {
    if (Object.hasOwn(body, field)) validateField(field, body[field], body)
    else if (!partial) invalid(`${field} is required`)
  }
}

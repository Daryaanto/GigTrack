import { Timestamp } from 'firebase-admin/firestore'
import { isValidId } from './record-values.js'

const orders = new Map([
  ['artists/newest', ['createdAt', 'desc']],
  ['artists/name-asc', ['name', 'asc']],
  ['artists/name-desc', ['name', 'desc']],
  ['tickets/newest', ['createdAt', 'desc']],
  ['tickets/price-asc', ['price', 'asc']],
  ['tickets/price-desc', ['price', 'desc']],
])

function validValue(field, value) {
  if (field === 'name') {
    return typeof value === 'string' && value.isWellFormed() && Buffer.byteLength(value) <= 1500
  }
  if (field === 'price') return Number.isFinite(value)
  return value instanceof Timestamp
}

export function pageAnchor(page, snapshot) {
  const value = snapshot.get(page.field)
  if (!validValue(page.field, value)) throw new Error('Invalid stored order value')
  return { id: snapshot.id, value }
}

export class InvalidPage extends Error {}

function requireValid(condition) {
  if (!condition) throw new InvalidPage()
}

function encodeCursor(page, anchor) {
  const chunks = []
  const key = page.field === 'createdAt'
    ? JSON.stringify([anchor.value.seconds, anchor.value.nanoseconds])
    : page.field === 'price' ? JSON.stringify(anchor.value) : anchor.value
  for (const value of [page.binding, anchor.id, key]) {
    const bytes = Buffer.from(value)
    const length = Buffer.alloc(2)
    length.writeUInt16BE(bytes.length)
    chunks.push(length, bytes)
  }
  return Buffer.concat(chunks).toString('base64url')
}

function decodeValue(field, text) {
  if (field === 'name') return text
  try {
    const parsed = JSON.parse(text)
    if (field === 'price') return parsed
    requireValid(Array.isArray(parsed) && parsed.length === 2 && parsed.every(Number.isInteger))
    return new Timestamp(...parsed)
  } catch {
    throw new InvalidPage()
  }
}

function decodeCursor(page, token) {
  requireValid(token.length > 0 && token.length <= 5000)
  const bytes = Buffer.from(token, 'base64url')
  requireValid(bytes.toString('base64url') === token)
  let offset = 0
  function take(allowEmpty = false) {
    requireValid(offset + 2 <= bytes.length)
    const size = bytes.readUInt16BE(offset)
    offset += 2
    requireValid((allowEmpty || size > 0) && offset + size <= bytes.length)
    const value = bytes.subarray(offset, offset + size)
    offset += size
    return value
  }

  requireValid(take().equals(Buffer.from(page.binding)))
  const id = take().toString()
  requireValid(isValidId(id))
  const value = decodeValue(page.field, take(page.field === 'name').toString())
  requireValid(validValue(page.field, value))
  const anchor = { id, value }
  requireValid(offset === bytes.length && encodeCursor(page, anchor) === token)
  return anchor
}

export function parsePage(collection, id, url) {
  const index = url.indexOf('?')
  if (index < 0) return undefined
  requireValid(collection === 'artists' || collection === 'tickets')
  const raw = url.slice(index + 1)
  requireValid(id === undefined && raw.length > 0 && !raw.startsWith('&') &&
    !raw.endsWith('&') && !raw.includes('&&'))
  const params = new URLSearchParams(raw)
  const allowed = new Set(['page', 'limit', 'cursor', 'sort'])
  for (const key of params.keys()) requireValid(allowed.delete(key))
  requireValid(params.get('page') === '1')
  const limit = params.get('limit') ?? '20'
  requireValid(/^(?:[1-9]\d?|100)$/.test(limit))
  const sort = params.get('sort') ?? 'newest'
  const key = collection + '/' + sort
  requireValid(orders.has(key))
  const [field, direction] = orders.get(key)
  const page = { limit: Number(limit), sort, field, direction, binding: 'v2/' + key + '/' }
  if (params.has('cursor')) page.anchor = decodeCursor(page, params.get('cursor'))
  return page
}

export function pageResponse(page, items, hasMore, anchor) {
  const nextCursor = hasMore ? encodeCursor(page, anchor) : null
  return { items, pagination: { hasMore, nextCursor } }
}

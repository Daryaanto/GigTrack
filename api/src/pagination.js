import { isCalendarDate, isValidId } from './record-values.js'

export class InvalidPage extends Error {}

function requireValid(condition) {
  if (!condition) throw new InvalidPage()
}

function eventOrder(sort) {
  const criteria = []
  const fields = new Set()
  for (const criterion of sort.split(',')) {
    requireValid(/^(name|venue|type|date):(asc|desc)$/.test(criterion))
    const [field, direction] = criterion.split(':')
    requireValid(!fields.has(field))
    fields.add(field)
    criteria.push({ field, direction })
  }
  return criteria
}

// Length prefixes let binary collation keys and UTF-8 IDs share one base64url envelope.
function encodeCursor(page, anchor) {
  const chunks = []
  for (const value of [page.binding, anchor.id, ...page.order.map(({ field }) => anchor[field])]) {
    const bytes = Buffer.from(value)
    const length = Buffer.alloc(2)
    length.writeUInt16BE(bytes.length)
    chunks.push(length, bytes)
  }
  return Buffer.concat(chunks).toString('base64url')
}

function decodeCursor(page, token) {
  // Up to 1500 ID bytes, two 1024-byte keys, type, date and versioned order.
  requireValid(token.length > 0 && token.length <= 5000)
  const bytes = Buffer.from(token, 'base64url')
  requireValid(bytes.toString('base64url') === token)
  let offset = 0
  function take() {
    requireValid(offset + 2 <= bytes.length)
    const size = bytes.readUInt16BE(offset)
    offset += 2
    requireValid(size > 0 && offset + size <= bytes.length)
    const value = bytes.subarray(offset, offset + size)
    offset += size
    return value
  }

  requireValid(take().equals(Buffer.from(page.binding)))
  const id = take().toString()
  requireValid(isValidId(id))
  const anchor = { id }
  for (const { field } of page.order) {
    const value = take()
    if (field === 'date') {
      anchor.date = value.toString()
      requireValid(isCalendarDate(anchor.date))
    } else if (field === 'type') {
      anchor.type = value.toString()
      requireValid(['concert', 'festival'].includes(anchor.type))
    } else {
      requireValid(value.length <= 1024 && value.at(-1) === 0 &&
        !value.subarray(0, -1).includes(0) && value.includes(1))
      anchor[field] = value
    }
  }
  requireValid(offset === bytes.length && encodeCursor(page, anchor) === token)
  return anchor
}

export function parsePage(collection, id, url) {
  const index = url.indexOf('?')
  if (index < 0) return undefined
  const raw = url.slice(index + 1)
  requireValid(id === undefined && raw.length > 0 && !raw.startsWith('&') &&
    !raw.endsWith('&') && !raw.includes('&&'))
  const params = new URLSearchParams(raw)
  const allowed = new Set(['page', 'limit', 'cursor'])
  if (collection === 'events') allowed.add('sort')
  for (const key of params.keys()) requireValid(allowed.delete(key))
  requireValid(params.get('page') === '1')
  const limit = params.get('limit') ?? '20'
  requireValid(/^(?:[1-9]\d?|100)$/.test(limit))
  const sort = collection === 'events' ? params.get('sort') ?? 'date:asc' : ''
  const order = collection === 'events' ? eventOrder(sort) : []
  const page = { limit: Number(limit), order, binding: 'v1/' + collection + '/' + sort }
  if (params.has('cursor')) page.anchor = decodeCursor(page, params.get('cursor'))
  return page
}

export function pageResponse(page, items, hasMore, anchor = items.at(-1)) {
  const nextCursor = hasMore ? encodeCursor(page, anchor) : null
  return { items, pagination: { hasMore, nextCursor } }
}

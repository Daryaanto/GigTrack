import { isValidId } from './record-values.js'

export class InvalidPage extends Error {}

function requireValid(condition) {
  if (!condition) throw new InvalidPage()
}

function encodeCursor(page, anchor) {
  const chunks = []
  for (const value of [page.binding, anchor.id]) {
    const bytes = Buffer.from(value)
    const length = Buffer.alloc(2)
    length.writeUInt16BE(bytes.length)
    chunks.push(length, bytes)
  }
  return Buffer.concat(chunks).toString('base64url')
}

function decodeCursor(page, token) {
  // Two length prefixes, collection binding and at most 1500 UTF-8 ID bytes.
  const maxBytes = 4 + Buffer.byteLength(page.binding) + 1500
  requireValid(token.length > 0 && token.length <= Math.ceil(maxBytes * 4 / 3))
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
  const allowed = new Set(['page', 'limit', 'cursor'])
  for (const key of params.keys()) requireValid(allowed.delete(key))
  requireValid(params.get('page') === '1')
  const limit = params.get('limit') ?? '20'
  requireValid(/^(?:[1-9]\d?|100)$/.test(limit))
  const page = { limit: Number(limit), binding: 'v1/' + collection + '/' }
  if (params.has('cursor')) page.anchor = decodeCursor(page, params.get('cursor'))
  return page
}

export function pageResponse(page, items, hasMore) {
  const nextCursor = hasMore ? encodeCursor(page, items.at(-1)) : null
  return { items, pagination: { hasMore, nextCursor } }
}

import { idKeys } from './event-order.js'

const fields = { name: 'orderName', venue: 'orderVenue', date: 'date' }

export function partitionOrder(order) {
  const criteria = order.filter(item => item.field !== 'type')
  return [
    ...criteria.map(({ field, direction }) => [fields[field], direction]),
    ['orderIdFirst', 'asc'], ['orderIdLast', 'asc'],
  ]
}

export function eventAnchor(doc) {
  const data = doc.data()
  if (data.orderVersion !== 1 || !Buffer.isBuffer(data.orderName) ||
      !Buffer.isBuffer(data.orderVenue)) throw new Error('Invalid event ordering data')
  return { id: doc.id, type: data.type, date: data.date, name: data.orderName, venue: data.orderVenue }
}

function compare(a, b, direction) {
  const result = Buffer.isBuffer(a) ? a.compare(b) : Number(a > b) - Number(a < b)
  return direction === 'desc' ? -result : result
}

function compareEvents(left, right, order) {
  for (const { field, direction } of order) {
    const result = compare(left[field], right[field], direction)
    if (result) return result
  }
  return compare(left.id, right.id, 'asc')
}

function resume(query, type, { order, anchor }) {
  if (!anchor) return query
  const prefix = []
  for (const { field, direction } of order) {
    if (field !== 'type') {
      prefix.push(anchor[field])
    } else if (type !== anchor.type) {
      // Only a later type may include rows tied on the entire preceding prefix.
      const later = compare(type, anchor.type, direction) > 0
      if (!prefix.length) return later ? query : null
      return later ? query.startAt(...prefix) : query.startAfter(...prefix)
    }
  }
  const { orderIdFirst, orderIdLast } = idKeys(anchor.id)
  return query.startAfter(...prefix, orderIdFirst, orderIdLast)
}

export async function eventPage(source, page) {
  const cap = page.limit + 1
  const order = partitionOrder(page.order)
  const [concerts, festivals] = await Promise.all(['concert', 'festival'].map(async type => {
    let query = source.where('type', '==', type)
    for (const [field, direction] of order) query = query.orderBy(field, direction)
    const bounded = resume(query, type, page)
    if (!bounded) return []
    const { docs } = await bounded.limit(cap).get()
    return docs.map(doc => ({ doc, anchor: eventAnchor(doc) }))
  }))

  const result = []
  let i = 0
  let j = 0
  while (result.length < cap && (i < concerts.length || j < festivals.length)) {
    if (j === festivals.length || (i < concerts.length &&
        compareEvents(concerts[i].anchor, festivals[j].anchor, page.order) < 0)) {
      result.push(concerts[i++].doc)
    } else {
      result.push(festivals[j++].doc)
    }
  }
  return result
}

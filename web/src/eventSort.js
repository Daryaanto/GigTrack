export const eventSortFields = {
  date: { label: 'Date', directions: { asc: 'Earliest first', desc: 'Latest first' } },
  name: { label: 'Name', directions: { asc: 'A to Z', desc: 'Z to A' } },
  type: { label: 'Type', directions: { asc: 'Concerts first', desc: 'Festivals first' } },
  venue: { label: 'Venue', directions: { asc: 'A to Z', desc: 'Z to A' } },
}
const fields = new Set(Object.keys(eventSortFields))
export const defaultEventSortCriteria = Object.freeze([])

const collator = new Intl.Collator('en', { sensitivity: 'accent' })
const typeOrder = { concert: 0, festival: 1 }

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function validEventSort(criteria) {
  if (!Array.isArray(criteria) || criteria.length > fields.size) {
    return false
  }

  const seen = new Set()
  for (const criterion of criteria) {
    if (!criterion || typeof criterion !== 'object' || Array.isArray(criterion)) return false
    const { field, direction } = criterion
    if (!fields.has(field) || seen.has(field) || (direction !== 'asc' && direction !== 'desc')) {
      return false
    }
    seen.add(field)
  }
  return true
}

function compareField(field, left, right) {
  if (field === 'date') return compare(left.date, right.date)
  if (field === 'type') return compare(typeOrder[left.type], typeOrder[right.type])
  return collator.compare(left[field], right[field])
}

function creationKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{9}Z$/.test(value) ||
      value.startsWith('0000')) return ''
  const second = value.slice(0, 19)
  const date = new Date(second + 'Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(second) ? value : ''
}

export function sortEvents(rows, criteria) {
  const order = validEventSort(criteria) ? criteria : defaultEventSortCriteria
  if (!order.length) {
    const keys = new Map(rows.map(row => [row, creationKey(row.createdAt)]))
    return [...rows].sort((a, b) => compare(keys.get(b), keys.get(a)) || compare(a.id, b.id))
  }
  return [...rows].sort((a, b) => {
    for (const { field, direction } of order) {
      const result = compareField(field, a, b)
      if (result !== 0) return direction === 'desc' ? -result : result
    }
    return compare(a.id, b.id)
  })
}

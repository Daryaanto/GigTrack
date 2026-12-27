export const eventSortOptions = [
  { key: 'date-asc', label: 'Date – earliest first', field: 'date', direction: 1 },
  { key: 'date-desc', label: 'Date – latest first', field: 'date', direction: -1 },
  { key: 'name-asc', label: 'Name – A to Z', field: 'name', direction: 1 },
  { key: 'name-desc', label: 'Name – Z to A', field: 'name', direction: -1 },
  { key: 'type-asc', label: 'Type – concerts first', field: 'type', direction: 1 },
  { key: 'type-desc', label: 'Type – festivals first', field: 'type', direction: -1 },
  { key: 'venue-asc', label: 'Venue – A to Z', field: 'venue', direction: 1 },
  { key: 'venue-desc', label: 'Venue – Z to A', field: 'venue', direction: -1 },
]

export const defaultEventSort = eventSortOptions[0].key
const fields = new Set(eventSortOptions.map(({ field }) => field))
export const defaultEventSortCriteria = Object.freeze([
  Object.freeze({ field: 'date', direction: 'asc' }),
])

const collator = new Intl.Collator('en', { sensitivity: 'accent' })
const typeOrder = { concert: 0, festival: 1 }

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function validEventSort(criteria) {
  if (!Array.isArray(criteria) || criteria.length < 1 || criteria.length > fields.size) {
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

export function sortEvents(rows, criteria) {
  if (typeof criteria === 'string') {
    const option = eventSortOptions.find(({ key }) => key === criteria)
    if (option) {
      criteria = [{ field: option.field, direction: option.direction === 1 ? 'asc' : 'desc' }]
    }
  }
  const order = validEventSort(criteria) ? criteria : defaultEventSortCriteria
  return [...rows].sort((a, b) => {
    for (const { field, direction } of order) {
      const result = compareField(field, a, b)
      if (result !== 0) return direction === 'desc' ? -result : result
    }
    return compare(a.id, b.id)
  })
}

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
const collator = new Intl.Collator('en', { sensitivity: 'accent' })

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

export function sortEvents(rows, key) {
  const { field, direction } = eventSortOptions.find(option => option.key === key) ?? eventSortOptions[0]
  return [...rows].sort((a, b) => {
    const primary = field === 'date'
      ? compare(a.date, b.date) : collator.compare(a[field], b[field])
    return direction * primary || compare(a.id, b.id)
  })
}

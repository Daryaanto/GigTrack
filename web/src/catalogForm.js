const fields = {
  artists: ['name'],
  events: ['name', 'venue', 'type', 'date', 'artistIds'],
  tickets: ['eventId', 'price']
}
export const enabledResources = Object.keys(fields)

const defaults = { name: '', venue: '', type: 'concert', date: '', artistIds: [], eventId: '', price: '' }

export function editable(resource, record = defaults) {
  return Object.fromEntries(fields[resource].map(key => {
    const value = record[key]
    return [key, Array.isArray(value) ? [...value] : value]
  }))
}

export function relationshipError(resource, draft, options) {
  if (resource === 'artists') return
  if (resource === 'tickets') {
    if (!draft.eventId.trim()) return 'Choose an event.'
    if (!options?.rows?.some(row => row.id === draft.eventId)) return 'Choose an available event.'
    return
  }
  if (options?.kind !== 'list' || !options.rows.length) return 'Artist choices are unavailable.'
  const ids = draft.artistIds
  if (new Set(ids).size !== ids.length) return 'Remove duplicate artists.'
  if (ids.some(id => !id.trim() || !options.rows.some(row => row.id === id))) {
    return 'Replace or remove unavailable artists.'
  }
  if (draft.type === 'concert' && ids.length !== 1) return 'Select exactly one artist for a concert.'
  if (draft.type === 'festival' && ids.length < 2) return 'Add at least two artists for a festival.'
}

export function submission(resource, draft, baseline, options) {
  const values = editable(resource, draft)
  if (resource === 'tickets') {
    values.price = Number(values.price)
    if (!Number.isFinite(values.price) || values.price <= 0) return { error: 'Enter a price greater than zero.' }
  } else if (!values.name.trim()) return { error: 'Enter a name.' }
  if (resource === 'events') {
    if (!values.venue.trim()) return { error: 'Enter a venue.' }
    if (!['concert', 'festival'].includes(values.type)) return { error: 'Choose an event type.' }
    const date = new Date(values.date)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== values.date) return { error: 'Enter a valid calendar date.' }
  }
  const error = relationshipError(resource, values, options)
  if (error) return { error }
  const body = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
    !baseline || JSON.stringify(value) !== JSON.stringify(baseline[key])))
  if (!Object.keys(body).length) return { error: 'No changes to save.' }
  return { body }
}

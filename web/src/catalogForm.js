import { validId } from './catalogRecords.js'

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

function available(id, rows) {
  return validId(id) && id.trim() && rows.some(row => row.id === id)
}

export function relationshipError(resource, draft, options) {
  if (resource === 'artists') return
  const tickets = resource === 'tickets'
  const choices = tickets ? 'event' : 'artist'
  if (options?.kind !== 'list' || !Array.isArray(options.rows)) {
    return options?.kind === 'loading'
      ? `Wait for ${choices} choices to load.`
      : `Retry loading ${choices} choices.`
  }
  if (tickets) {
    if (typeof draft.eventId !== 'string' || !draft.eventId.trim()) return 'Choose an event.'
    if (!available(draft.eventId, options.rows)) return 'Choose an available event.'
    return
  }
  const ids = draft.artistIds
  if (!Array.isArray(ids) || !ids.length) {
    return draft.type === 'festival' ? 'Add at least two artists for a festival.' : 'Select an artist.'
  }
  if (new Set(ids).size !== ids.length) return 'Remove duplicate artists.'
  if (ids.some(id => !available(id, options.rows))) return 'Replace or remove unavailable artists.'
  if (draft.type === 'concert' && ids.length !== 1) return 'Select exactly one artist for a concert.'
  if (draft.type === 'festival' && ids.length < 2) return 'Add at least two artists for a festival.'
}

function validText(value) {
  return typeof value === 'string' && value.isWellFormed() && value.trim().length > 0
}

function dateError(value) {
  if (!value) return 'Enter a date.'
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Use YYYY-MM-DD.'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return 'Enter a valid calendar date.'
  }
}

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/

function priceError(price) {
  const raw = typeof price === 'string' ? price.trim() : price
  if (raw === '' || raw == null) return 'Enter a price.'
  const amount = typeof raw === 'number' ? raw :
    typeof raw === 'string' && decimal.test(raw) ? Number(raw) : NaN
  if (!Number.isFinite(amount)) return 'Enter a finite number for the price.'
  if (amount <= 0) return 'Enter a price greater than zero.'
}

export function fieldErrors(resource, draft, options) {
  const errors = {}
  if (resource !== 'tickets' && !validText(draft.name)) errors.name = 'Enter a name that contains more than spaces.'
  if (resource === 'events') {
    if (!validText(draft.venue)) errors.venue = 'Enter a venue that contains more than spaces.'
    if (!['concert', 'festival'].includes(draft.type)) errors.type = 'Choose concert or festival.'
    const date = dateError(draft.date)
    if (date) errors.date = date
  }
  const relationship = relationshipError(resource, draft, options)
  if (relationship) errors[resource === 'tickets' ? 'eventId' : 'artistIds'] = relationship
  if (resource === 'tickets') {
    const price = priceError(draft.price)
    if (price) errors.price = price
  }
  return errors
}

export function submission(resource, draft, baseline, options) {
  const errors = fieldErrors(resource, draft, options)
  const error = Object.values(errors)[0]
  if (error) return { error, errors }
  const values = editable(resource, draft)
  if (resource === 'tickets') values.price = Number(values.price)
  const body = Object.fromEntries(Object.entries(values).filter(([key, value]) =>
    !baseline || JSON.stringify(value) !== JSON.stringify(baseline[key])))
  if (!Object.keys(body).length) return { error: 'No changes to save.' }
  return { body }
}

export function validId(id) {
  return typeof id === 'string' && id.length > 0 && id !== '.' && id !== '..' &&
    !id.includes('/') && id.isWellFormed()
}

function validEventSummary(event) {
  return typeof event?.name === 'string' && typeof event.venue === 'string' &&
    typeof event.date === 'string' && ['concert', 'festival'].includes(event.type)
}

export function validRecord(resource, row) {
  if (!validId(row?.id)) return false
  if (resource === 'tickets') {
    return validId(row.eventId) && Number.isFinite(row.price) && validEventSummary(row.event)
  }
  if (resource === 'artists') return typeof row.name === 'string'
  return validEventSummary(row) && Array.isArray(row.artistIds) && row.artistIds.every(validId)
}

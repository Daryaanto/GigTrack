export function validId(id) {
  return typeof id === 'string' && id.length > 0 && id !== '.' && id !== '..' &&
    !id.includes('/') && id.isWellFormed()
}

export function validRecord(resource, row) {
  if (!validId(row?.id)) return false
  if (resource === 'tickets') return validId(row.eventId) && Number.isFinite(row.price)
  if (typeof row.name !== 'string') return false
  if (resource === 'artists') return true
  return typeof row.venue === 'string' && typeof row.date === 'string' &&
    ['concert', 'festival'].includes(row.type) &&
    Array.isArray(row.artistIds) && row.artistIds.every(validId)
}

import { shallowRef, watch } from 'vue'

function validId(id) {
  return typeof id === 'string' && id.length > 0 && id !== '.' && id !== '..' &&
    !id.includes('/') && id.isWellFormed()
}

function validRecord(resource, row) {
  if (!validId(row?.id)) return false
  if (resource === 'tickets') return validId(row.eventId) && Number.isFinite(row.price)
  if (typeof row.name !== 'string') return false
  if (resource === 'artists') return true
  return typeof row.venue === 'string' && typeof row.date === 'string' &&
    ['concert', 'festival'].includes(row.type) &&
    Array.isArray(row.artistIds) && row.artistIds.every(validId)
}

async function fetchState(resource, id, signal) {
  const detail = id !== undefined
  if (detail && !validId(id)) return { kind: 'error' }
  const path = '/api/' + resource + (detail ? '/' + encodeURIComponent(id) : '')
  const response = await fetch(path, { signal })
  if (detail && response.status === 404) return { kind: 'missing' }
  if (!response.ok) return { kind: 'error' }

  const data = await response.json()
  if (detail) {
    if (!validRecord(resource, data) || data.id !== id) return { kind: 'error' }
    return { kind: 'detail', record: data }
  }
  if (!Array.isArray(data) || !data.every(row => validRecord(resource, row))) {
    return { kind: 'error' }
  }
  return { kind: 'list', rows: data }
}

export function useRead(props) {
  const state = shallowRef()
  watch([() => props.resource, () => props.id], async ([resource, id], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    state.value = { kind: 'loading' }
    try {
      const result = await fetchState(resource, id, controller.signal)
      if (!controller.signal.aborted) state.value = result
    } catch {
      if (!controller.signal.aborted) state.value = { kind: 'error' }
    }
  }, { immediate: true })
  return state
}

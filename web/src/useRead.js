import { shallowRef, watch } from 'vue'
import { apiGet } from './api.js'
import { useAuthStore } from './stores/auth.js'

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

async function fetchState(auth, resource, id, signal) {
  const detail = id !== undefined
  if (detail && !validId(id)) return { kind: 'error' }
  const result = await apiGet(auth, resource, { id, signal })
  if (result.kind === 'missing' || result.kind === 'session') return result
  if (result.kind !== 'success') return { kind: 'error' }
  const { data } = result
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
  const auth = useAuthStore()
  const state = shallowRef()
  watch([() => props.resource, () => props.id, () => auth.generation], async ([resource, id, generation], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    state.value = { kind: 'loading' }
    const result = await fetchState(auth, resource, id, controller.signal)
      .catch(() => ({ kind: 'error' }))
    if (!controller.signal.aborted && generation === auth.generation) state.value = result
  }, { immediate: true })
  return state
}

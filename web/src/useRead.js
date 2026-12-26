import { shallowRef, watch } from 'vue'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

export function useRead(props, retry = () => 0) {
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const state = shallowRef()
  watch([
    () => props.resource, () => props.id, () => auth.generation, () => catalog.revision, retry
  ], async ([resource, id, generation, revision], _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    state.value = { kind: 'loading' }
    const result = await catalog.load(resource, id, controller.signal)
      .catch(() => ({ kind: 'error' }))
    if (controller.signal.aborted || generation !== auth.generation ||
        revision !== catalog.revision || result.kind === 'cancelled') return
    state.value = result.kind === 'forbidden' ? { kind: 'error' } : result
  }, { immediate: true })
  return state
}

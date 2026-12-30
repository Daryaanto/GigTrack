import { shallowRef, watch } from 'vue'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

export function watchRead(props, retry, start, getRevision, getOrder = () => undefined) {
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const currentRevision = getRevision ?? (() => catalog.revision[props.resource])
  watch([
    () => props.resource, () => props.id, () => auth.generation, currentRevision, getOrder, retry
  ], ([resource, id, generation, revision, order], previous, onCleanup) => {
    const controller = new AbortController()
    const { signal } = controller
    const refresh = previous[0] === resource && previous[1] === id &&
      previous[2] === generation && previous[3] !== revision && previous[4] === order
    const stale = () => signal.aborted || generation !== auth.generation ||
      revision !== currentRevision() || resource !== props.resource || id !== props.id || order !== getOrder()
    let timer
    onCleanup(() => {
      clearTimeout(timer)
      controller.abort()
    })

    // Each mounted reader owns one delayed retry for its replacement read.
    async function read(load, publish, canRetry = refresh) {
      if (stale()) return
      const result = await load().catch(() => ({ kind: 'error' }))
      if (stale() || result.kind === 'cancelled') return
      if (canRetry && result.kind === 'error') {
        timer = setTimeout(() => read(load, publish, false), 1000)
      } else {
        publish(result.kind === 'forbidden' ? { kind: 'error' } : result)
      }
    }
    start({ resource, id, revision, order, refresh, signal, read, stale })
  }, { immediate: true })
}

export function useRead(props, retry = () => 0) {
  const catalog = useCatalogStore()
  const state = shallowRef()
  watchRead(props, retry, ({ resource, id, revision, refresh, signal, read }) => {
    state.value = refresh && ['list', 'detail'].includes(state.value?.kind)
      ? { ...state.value, refreshing: true } : { kind: 'loading' }
    read(() => catalog.load(resource, id, signal), result => {
      state.value = { ...result, revision }
    })
  })
  return state
}

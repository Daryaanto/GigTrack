import { ref, shallowRef, watch, watchPostEffect } from 'vue'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

export function useCatalogRead(props) {
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const state = shallowRef({ kind: 'loading' })
  const sentinel = ref(null)
  const retry = ref(0)
  let next

  watch([() => props.resource, () => props.id, () => auth.generation, () => catalog.revision, retry],
    ([resource, id, generation, revision], _, cleanup) => {
      const controller = new AbortController()
      const { signal } = controller
      const paged = id === undefined && (resource === 'artists' || resource === 'tickets')
      cleanup(() => {
        controller.abort()
        next = undefined
      })

      const ids = new Set()
      const cursors = new Set()
      const stale = () => signal.aborted || generation !== auth.generation ||
        revision !== catalog.revision || resource !== props.resource || id !== props.id
      state.value = { kind: 'loading' }
      if (id === undefined) document.scrollingElement?.scrollTo?.(0, 0)

      async function request(cursor) {
        const previous = state.value
        if (stale() || previous.loadingMore) return
        if (cursor) state.value = { ...previous, loadingMore: true, failed: false }
        const call = paged ? catalog.loadPage(resource, cursor, signal)
          : catalog.load(resource, id, signal)
        const result = await call.catch(() => ({ kind: 'error' }))
        if (stale() || result.kind === 'cancelled') return
        if (!paged || result.kind === 'missing' || result.kind === 'session') {
          state.value = result.kind === 'forbidden' ? { kind: 'error' } : result
          return
        }
        if (result.kind !== 'list' || cursors.has(result.nextCursor)) {
          state.value = cursor ? { ...previous, failed: true } : { kind: 'error' }
          return
        }
        const rows = cursor ? previous.rows.slice() : []
        for (const row of result.rows) {
          if (ids.has(row.id)) continue
          ids.add(row.id)
          rows.push(row)
        }
        if (result.nextCursor) cursors.add(result.nextCursor)
        state.value = { kind: 'list', rows, nextCursor: result.nextCursor,
          manual: Boolean(cursor && rows.length === previous.rows.length) }
      }

      next = () => {
        if (state.value.nextCursor) void request(state.value.nextCursor)
      }
      void request()
    }, { immediate: true })

  watchPostEffect(cleanup => {
    const current = state.value
    if (!sentinel.value || !current.nextCursor || current.loadingMore || current.failed ||
        current.manual || typeof IntersectionObserver !== 'function') return
    const observer = new IntersectionObserver(entries => {
      if (state.value === current && entries.some(entry => entry.isIntersecting)) next?.()
    }, { rootMargin: '0px 0px 200px 0px' })
    observer.observe(sentinel.value)
    cleanup(() => observer.disconnect())
  })

  return { state, sentinel, loadMore: () => next?.(), retry: () => { retry.value++ } }
}

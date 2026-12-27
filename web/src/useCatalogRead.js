import { computed, ref, shallowRef, watch, watchPostEffect } from 'vue'
import { useAuthStore } from './stores/auth.js'
import { useCatalogStore } from './stores/catalog.js'

export function useCatalogRead(props) {
  const auth = useAuthStore()
  const catalog = useCatalogStore()
  const state = shallowRef({ kind: 'loading' })
  const sentinel = ref(null)
  const retry = ref(0)
  const sort = computed(() => props.resource === 'events' && props.id === undefined
    ? catalog.eventSort.map(({ field, direction }) => field + ':' + direction).join(',')
    : '')
  let next

  watch([() => props.resource, () => props.id, () => auth.generation, () => catalog.revision, retry],
    ([resource, id, generation, revision], _, cleanup) => {
      let controller
      let legacy = false
      let stopSort
      cleanup(() => {
        stopSort?.()
        controller?.abort()
        next = undefined
      })

      function restart() {
        if (legacy) return
        controller?.abort()
        controller = new AbortController()
        const { signal } = controller
        const order = sort.value
        const ids = new Set()
        const cursors = new Set()
        const stale = () => signal.aborted || generation !== auth.generation ||
          revision !== catalog.revision || resource !== props.resource || id !== props.id ||
          order !== sort.value
        state.value = { kind: 'loading', sorting: state.value.kind === 'list' || state.value.sorting }
        if (id === undefined) document.scrollingElement?.scrollTo?.(0, 0)

        async function request(cursor) {
          const previous = state.value
          if (stale() || previous.loadingMore) return
          if (cursor) state.value = { ...previous, loadingMore: true, failed: false }
          const call = id === undefined ? catalog.loadPage(resource, order, cursor, signal)
            : catalog.load(resource, id, signal)
          const result = await call.catch(() => ({ kind: 'error' }))
          if (stale()) return
          if (result.kind === 'detail' || result.kind === 'missing' || result.kind === 'session') {
            state.value = result
            return
          }
          if (result.kind !== 'list' || cursors.has(result.nextCursor)) {
            state.value = cursor ? { ...previous, failed: true } : { kind: 'error' }
            return
          }
          legacy = result.legacy === true
          const rows = cursor ? previous.rows.slice() : []
          for (const row of result.rows) {
            if (ids.has(row.id)) continue
            ids.add(row.id)
            rows.push(row)
          }
          if (result.nextCursor) cursors.add(result.nextCursor)
          state.value = { kind: 'list', rows, legacy, nextCursor: result.nextCursor,
            manual: Boolean(cursor && rows.length === previous.rows.length) }
        }

        next = () => {
          if (state.value.nextCursor) void request(state.value.nextCursor)
        }
        void request()
      }

      stopSort = watch(sort, restart, { immediate: true })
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

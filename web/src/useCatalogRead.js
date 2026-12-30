import { ref, shallowRef, watchPostEffect } from 'vue'
import { watchRead } from './useRead.js'
import { useCatalogStore } from './stores/catalog.js'

export function useCatalogRead(props) {
  const catalog = useCatalogStore()
  const state = shallowRef({ kind: 'loading' })
  const sentinel = ref(null)
  const retry = ref(0)
  let next

  // Only mounted ticket pages and details display the parent event summary.
  const displayRevision = () => props.resource === 'tickets'
    ? `${catalog.revision.tickets}/${catalog.revision.events}`
    : catalog.revision[props.resource]

  const displayOrder = () => props.id === undefined ? catalog.pageOrder(props.resource) : undefined
  watchRead(props, retry,
    ({ resource, id, order, refresh, signal, read, stale }) => {
      const paged = order !== undefined
      const dependency = resource === 'tickets' ? 'events' : undefined
      const ids = new Set()
      const cursors = new Set()
      const retain = refresh && !paged && ['list', 'detail'].includes(state.value.kind)
      state.value = retain ? { ...state.value, refreshing: true } : { kind: 'loading' }
      if (!retain && id === undefined) document.scrollingElement?.scrollTo?.(0, 0)

      function request(cursor) {
        const previous = state.value
        if (stale() || previous.loadingMore) return
        if (cursor) state.value = { ...previous, loadingMore: true, failed: false }
        const load = () => paged ? catalog.loadPage(resource, cursor, signal, dependency, order)
          : catalog.load(resource, id, signal, dependency)
        read(load, result => publish(result, previous, cursor), refresh && !cursor)
      }

      function publish(result, previous, cursor) {
        if (!paged || result.kind === 'missing' || result.kind === 'session') {
          state.value = result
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
    }, displayRevision, displayOrder)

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

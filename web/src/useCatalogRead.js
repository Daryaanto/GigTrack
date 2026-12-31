import { computed, ref, shallowRef, watch, watchPostEffect } from 'vue'
import { watchRead } from './useRead.js'
import { useCatalogStore } from './stores/catalog.js'

async function rebuildPages(depth, load, stale) {
  const rows = []
  const ids = new Set()
  const cursors = new Set()
  let cursor
  for (let index = 0; index < depth; index++) {
    if (stale()) return { kind: 'cancelled' }
    const page = await load(cursor)
    if (stale()) return { kind: 'cancelled' }
    if (page.kind !== 'list') return page
    for (const row of page.rows) {
      if (ids.has(row.id)) return { kind: 'error' }
      ids.add(row.id)
      rows.push(row)
    }
    cursor = page.nextCursor
    if (!cursor) break
    if (cursors.has(cursor)) return { kind: 'error' }
    cursors.add(cursor)
  }
  return { kind: 'list', rows, nextCursor: cursor, ids, cursors }
}

export function useCatalogRead(props) {
  const catalog = useCatalogStore()
  const state = shallowRef({ kind: 'loading' })
  const sentinel = ref(null)
  const retry = ref(0)
  const eventLimit = ref(20)
  const eventList = () => props.resource === 'events' && props.id === undefined
  const criteria = () => eventList() ? catalog.eventSort : undefined
  const canReveal = computed(() => eventList() && !state.value.refreshing &&
    state.value.kind === 'list' && eventLimit.value < state.value.rows.length)
  watch(criteria, (current, previous) => {
    if (!current || !previous) return
    eventLimit.value = 20
    document.scrollingElement?.scrollTo?.(0, 0)
  })
  let next
  let retryRange

  // Only mounted ticket pages and details display the parent event summary.
  const displayRevision = () => props.resource === 'tickets'
    ? `${catalog.revision.tickets}/${catalog.revision.events}`
    : catalog.revision[props.resource]

  const displayOrder = () => props.id === undefined ? catalog.pageOrder(props.resource) : undefined
  watchRead(props, retry,
    ({ resource, id, order, refresh, signal, read, stale }) => {
      const paged = order !== undefined
      if (!refresh) eventLimit.value = 20
      const dependency = resource === 'tickets' ? 'events' : undefined
      let ids = new Set()
      let cursors = new Set()
      const retain = refresh && ['list', 'detail'].includes(state.value.kind)
      retryRange = undefined

      async function loadPage(cursor) {
        const page = await catalog.loadPage(resource, cursor, signal, dependency, order)
        return page.kind === 'forbidden' ? { kind: 'session' } : page
      }

      function replaceRange() {
        if (stale()) return
        const { rows } = state.value
        const depth = Math.max(1, Math.ceil(rows.length / 20))
        state.value = { kind: 'list', rows, refreshing: true }
        read(() => rebuildPages(depth, loadPage, stale), result => {
          if (result.kind === 'session') {
            state.value = result
          } else if (result.kind !== 'list') {
            state.value = { kind: 'list', rows, refreshFailed: true }
          } else {
            ids = result.ids
            cursors = result.cursors
            state.value = { kind: 'list', rows: result.rows, nextCursor: result.nextCursor }
          }
        })
      }

      function request(cursor) {
        const previous = state.value
        if (stale() || previous.loadingMore) return
        if (cursor) state.value = { ...previous, loadingMore: true, failed: false }
        const load = () => paged ? loadPage(cursor)
          : catalog.load(resource, id, signal, dependency)
        read(load, result => publish(result, previous, cursor), refresh && !cursor)
      }

      function publish(result, previous, cursor) {
        if (!paged || result.kind === 'missing' || result.kind === 'session') {
          if (eventList() && result.kind === 'list') {
            eventLimit.value = Math.max(20, Math.min(eventLimit.value, result.rows.length))
          }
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
        if (stale()) return
        if (canReveal.value) eventLimit.value = Math.min(eventLimit.value + 20, state.value.rows.length)
        else if (state.value.nextCursor) request(state.value.nextCursor)
      }
      if (retain && paged) {
        retryRange = () => { if (state.value.refreshFailed) replaceRange() }
        replaceRange()
      } else {
        state.value = retain ? { ...state.value, refreshing: true } : { kind: 'loading' }
        if (!retain && !refresh && id === undefined) document.scrollingElement?.scrollTo?.(0, 0)
        request()
      }
    }, displayRevision, displayOrder)

  watchPostEffect(cleanup => {
    const current = state.value
    if (!sentinel.value || (!current.nextCursor && !canReveal.value) || current.loadingMore || current.failed ||
        current.manual || typeof IntersectionObserver !== 'function') return
    const order = criteria()
    const limit = eventLimit.value
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (active && state.value === current && criteria() === order && eventLimit.value === limit &&
          entries.some(entry => entry.isIntersecting)) next?.()
    }, { rootMargin: '0px 0px 200px 0px' })
    observer.observe(sentinel.value)
    cleanup(() => {
      active = false
      observer.disconnect()
    })
  })

  return {
    state, sentinel, eventLimit, canReveal, loadMore: () => next?.(), retry: () => { retry.value++ },
    retryRefresh: () => retryRange?.(),
  }
}

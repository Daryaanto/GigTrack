import { defineStore } from 'pinia'
import { computed, onScopeDispose, reactive, ref, shallowRef, watch } from 'vue'
import { apiGet, apiWrite, catalogPage } from '../api.js'
import { validId, validRecord } from '../catalogRecords.js'
import { useAuthStore } from './auth.js'
import { catalogRealtime } from '../catalog-realtime.js'
import { defaultEventSortCriteria, validEventSort } from '../eventSort.js'

export const pageOrders = Object.freeze({
  artists: Object.freeze({ newest: 'Newest first', 'name-asc': 'Name: A–Z', 'name-desc': 'Name: Z–A' }),
  tickets: Object.freeze({ newest: 'Newest first', 'price-asc': 'Price: Low to High', 'price-desc': 'Price: High to Low' }),
})

export const useCatalogStore = defineStore('catalog', () => {
  const auth = useAuthStore()
  const revision = reactive({ artists: 0, events: 0, tickets: 0 })
  const sortCriteria = shallowRef(defaultEventSortCriteria)
  const eventSort = computed(() => sortCriteria.value)
  const orders = reactive({ artists: 'newest', tickets: 'newest' })
  const pageOrder = resource => orders[resource]

  function setPageOrder(resource, order) {
    if (Object.hasOwn(pageOrders, resource) && typeof order === 'string' &&
        Object.hasOwn(pageOrders[resource], order)) orders[resource] = order
  }

  const pending = ref(false)
  const liveStatus = ref('stopped')
  const unavailable = computed(() => liveStatus.value === 'unavailable')
  let realtime
  let operation
  let notice

  function setEventSort(criteria) {
    if (!validEventSort(criteria)) return
    sortCriteria.value = Object.freeze(criteria.map(({ field, direction }) =>
      Object.freeze({ field, direction })))
  }

  function resetEventSort() {
    // A repeated reset also returns the visible range to the first group.
    sortCriteria.value = Object.freeze([])
  }

  function invalidate(resource) {
    if (resource === undefined) {
      for (const key of Object.keys(revision)) revision[key]++
    } else if (Object.hasOwn(revision, resource)) revision[resource]++
  }

  function reset() {
    operation?.abort()
    operation = undefined
    pending.value = false
    notice = undefined
    invalidate()
  }

  function stopRealtime() {
    const previous = realtime
    realtime = undefined
    previous?.dispose()
    liveStatus.value = 'stopped'
  }

  function startRealtime() {
    if (!auth.ready || !auth.signedIn) return
    if (!realtime) {
      const generation = auth.generation
      const uid = auth.user.uid
      const session = catalogRealtime(
        () => realtime === session && auth.generation === generation && auth.user?.uid === uid,
        invalidate, value => { liveStatus.value = value })
      realtime = session
    }
    realtime.attach()
  }

  watch(() => auth.generation, () => {
    stopRealtime()
    resetEventSort()
    orders.artists = orders.tickets = 'newest'
    reset()
  }, { flush: 'sync' })
  // The token observer briefly clears admin before setting rolePending.
  let wasAdmin = auth.admin
  watch([() => auth.admin, () => auth.rolePending], ([admin, resolving]) => {
    if (resolving) return
    if (wasAdmin && !admin) reset()
    wasAdmin = admin
  })
  onScopeDispose(reset)
  onScopeDispose(stopRealtime)

  function readGuard(resource, signal, dependency) {
    const version = revision[resource]
    const parentVersion = dependency && revision[dependency]
    const session = realtime
    const stale = () => signal?.aborted || version !== revision[resource] ||
      (dependency && parentVersion !== revision[dependency]) || (session && session !== realtime)
    return {
      session, stale,
      register() {
        session.reading(resource)
        if (dependency) session.reading(dependency)
      },
    }
  }

  async function load(resource, id, signal, dependency) {
    if (id !== undefined && !validId(id)) return { kind: 'error' }
    const guard = readGuard(resource, signal, dependency)
    if (guard.session) {
      await guard.session.ready
      if (guard.stale()) return { kind: 'cancelled' }
      guard.register()
    }
    const result = await apiGet(auth, resource, { id, signal })
    if (guard.stale()) return { kind: 'cancelled' }
    if (['missing', 'session', 'forbidden', 'cancelled'].includes(result.kind)) return result
    if (result.kind !== 'success') return { kind: 'error' }
    const { data } = result
    if (id !== undefined) {
      if (!validRecord(resource, data) || data.id !== id) return { kind: 'error' }
      return { kind: 'detail', record: data }
    }
    if (!Array.isArray(data) || !data.every(row => validRecord(resource, row))) {
      return { kind: 'error' }
    }
    return { kind: 'list', rows: data }
  }

  async function loadPage(resource, cursor, signal, dependency, order) {
    const guard = readGuard(resource, signal, dependency)
    if (guard.session) {
      await guard.session.ready
      if (guard.stale()) return { kind: 'cancelled' }
      guard.register()
    }
    const result = await catalogPage(auth, resource, cursor, signal, order)
    if (guard.stale()) return { kind: 'cancelled' }
    if (result.kind !== 'success') return result
    const { items, pagination } = result.data ?? {}
    if (!Array.isArray(items) || items.length > 20 || !items.every(row => validRecord(resource, row)) ||
        typeof pagination?.hasMore !== 'boolean') return { kind: 'error' }
    const { hasMore, nextCursor } = pagination
    if (hasMore && (!items.length || typeof nextCursor !== 'string' ||
        !/^[A-Za-z0-9_-]{1,5000}$/.test(nextCursor))) return { kind: 'error' }
    if (!hasMore && nextCursor !== null) return { kind: 'error' }
    return { kind: 'list', rows: items, nextCursor }
  }

  async function write(resource, options) {
    if (pending.value) return { kind: 'busy' }
    const owner = new AbortController()
    operation = owner
    pending.value = true
    try {
      const result = await apiWrite(auth, resource, { ...options, signal: owner.signal })
      if (operation !== owner) return { kind: 'cancelled' }
      if (result.kind === 'success') {
        if (realtime) realtime.acknowledge(resource, result.version)
        else invalidate(resource)
      }
      return result
    } finally {
      if (operation === owner) {
        operation = undefined
        pending.value = false
      }
    }
  }

  function create(resource, body, active) {
    return write(resource, { method: 'POST', body, active })
  }

  function update(resource, id, body, active) {
    return write(resource, { method: 'PATCH', id, body, active })
  }

  function remove(resource, id, active) {
    return write(resource, { method: 'DELETE', id, active })
  }

  function announce(path, message) {
    notice = { path, message, generation: auth.generation }
    return notice
  }

  function discardNotice(owner) {
    if (notice === owner) notice = undefined
  }

  function takeNotice(path) {
    const saved = notice
    notice = undefined
    if (saved?.generation === auth.generation && saved.path === path) return saved.message
  }

  return {
    pageOrder, setPageOrder,
    revision, eventSort, setEventSort, resetEventSort, pending, load, loadPage, create, update, remove,
    invalidate, announce, takeNotice, discardNotice, startRealtime, stopRealtime, liveStatus, unavailable,
  }
})

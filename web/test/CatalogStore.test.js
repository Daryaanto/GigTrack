import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createPinia, disposePinia, setActivePinia } from 'pinia'
import { effectScope, nextTick, ref } from 'vue'
import { useCatalogStore } from '../src/stores/catalog.js'
import { useAuthStore } from '../src/stores/auth.js'
import { useRead } from '../src/useRead.js'
import { apiGet, apiWrite, catalogPage } from '../src/api.js'
import { defaultEventSortCriteria } from '../src/eventSort.js'

vi.mock('../src/api.js', () => ({ apiGet: vi.fn(), apiWrite: vi.fn(), catalogPage: vi.fn() }))
let pinia, auth, catalog, scope
const artist = { id: 'a', name: 'Live' }
const success = data => ({ kind: 'success', data })

beforeEach(() => {
  pinia = createPinia()
  setActivePinia(pinia)
  auth = useAuthStore()
  auth.user = { uid: 'one' }
  auth.admin = true
  catalog = useCatalogStore()
  scope = effectScope()
})

afterEach(() => {
  vi.useRealTimers()
  scope.stop()
  disposePinia(pinia)
  vi.resetAllMocks()
})

test('T7 invalid parent summaries fail ticket list, page and detail checks', async () => {
  const summary = { name: 'Live', venue: 'Hall', type: 'concert', date: '2028-02-29' }
  const { signal } = new AbortController()
  for (const event of [null, undefined, {}, { ...summary, type: 'other' },
    ...['name', 'venue', 'date'].map(key => ({ ...summary, [key]: null }))]) {
    const ticket = { id: 'pass', eventId: 'show', price: 2, event }
    apiGet.mockResolvedValueOnce(success([ticket])).mockResolvedValueOnce(success(ticket))
    catalogPage.mockResolvedValueOnce(success({ items: [ticket], pagination: { hasMore: false, nextCursor: null } }))
    expect(await catalog.load('tickets')).toEqual({ kind: 'error' })
    expect(await catalog.load('tickets', 'pass')).toEqual({ kind: 'error' })
    expect(await catalog.loadPage('tickets', undefined, signal)).toEqual({ kind: 'error' })
  }
})

test('T7 event change rejects pending ticket display data even before watcher cancellation', async () => {
  const pending = Promise.withResolvers()
  apiGet.mockReturnValue(pending.promise)
  catalogPage.mockReturnValue(pending.promise)
  const { signal } = new AbortController()
  const page = catalog.loadPage('tickets', 'old', signal, 'events')
  const detail = catalog.load('tickets', 'pass', signal, 'events')
  const ordinary = catalog.load('tickets', undefined, signal)
  catalog.invalidate('events')
  pending.resolve(success([]))
  expect(await page).toEqual({ kind: 'cancelled' })
  expect(await detail).toEqual({ kind: 'cancelled' })
  expect(await ordinary).toEqual({ kind: 'list', rows: [] })
  expect(signal.aborted).toBe(false)
  expect(catalog.revision.tickets).toBe(0)
})

test('T5 page orders are independent, survive invalidations and reset synchronously on identity change', async () => {
  const orders = () => ['artists', 'tickets', 'events'].map(resource => catalog.pageOrder(resource))
  expect(orders()).toEqual(['newest', 'newest', undefined])
  catalog.setPageOrder('artists', 'name-desc')
  catalog.setPageOrder('tickets', 'price-asc')
  catalog.invalidate()
  for (const invalid of ['constructor', 'price-asc', null, ['name-asc']]) catalog.setPageOrder('artists', invalid)
  catalog.setPageOrder('events', 'newest')
  expect(orders()).toEqual(['name-desc', 'price-asc', undefined])
  const { signal } = new AbortController()
  catalogPage.mockResolvedValueOnce(success({ items: [artist], pagination: { hasMore: false, nextCursor: null } }))
  await catalog.loadPage('artists', 'cursor', signal, undefined, 'name-desc')
  expect(catalogPage).toHaveBeenCalledWith(auth, 'artists', 'cursor', signal, 'name-desc')
  auth.generation++
  expect(orders()).toEqual(['newest', 'newest', undefined])
})

test('sorting rejects invalid updates and keeps a detached preference until reset', () => {
  const candidate = [{ field: 'type', direction: 'desc' }, { field: 'name', direction: 'asc' }]
  catalog.setEventSort(candidate)
  const saved = catalog.eventSort
  expect(saved).toEqual(candidate)
  expect(Object.isFrozen(saved)).toBe(true)
  expect(Object.isFrozen(saved[0])).toBe(true)
  candidate[0].direction = 'asc'
  candidate.pop()
  for (const invalid of [
    null, [saved[0], saved[0]], [{ field: 'price', direction: 'asc' }],
    [{ field: 'type', direction: 'sideways' }], [...saved, ...saved, ...saved],
  ]) {
    catalog.setEventSort(invalid)
    expect(catalog.eventSort).toBe(saved)
  }
  catalog.invalidate()
  expect(catalog.eventSort).toBe(saved)
  expect(saved[0].direction).toBe('desc')
  catalog.setEventSort([])
  expect(catalog.eventSort).toEqual(defaultEventSortCriteria)
  for (let i = 0; i < 2; i++) {
    const previous = catalog.eventSort
    catalog.resetEventSort()
    expect(catalog.eventSort).toEqual([])
    expect(catalog.eventSort).not.toBe(previous)
    expect(Object.isFrozen(catalog.eventSort)).toBe(true)
  }
  catalog.setEventSort(saved)
  auth.generation++
  expect(catalog.eventSort).toEqual(defaultEventSortCriteria)
})

test('independent readers refetch after a write and reject pre-write replies', async () => {
  const slow = Promise.withResolvers()
  const updated = { ...artist, name: 'New' }
  apiGet.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(success([artist]))
    .mockImplementation(async (_, resource, { id }) => success(id ? updated : [updated]))
  const [detail, choices] = scope.run(() => [
    useRead({ resource: 'artists', id: 'a' }), useRead({ resource: 'artists' })
  ])
  await vi.waitFor(() => expect(choices.value.rows).toEqual([artist]))
  expect(detail.value.kind).toBe('loading')
  apiWrite.mockResolvedValueOnce(success(updated))
  await catalog.update('artists', 'a', { name: 'New' })
  expect(apiWrite).toHaveBeenCalledWith(auth, 'artists', expect.objectContaining({
    method: 'PATCH', id: 'a', body: { name: 'New' }
  }))
  await vi.waitFor(() => expect(detail.value.record).toEqual(updated))
  expect(choices.value.rows).toEqual([updated])
  expect(apiGet.mock.calls[0][2].signal.aborted).toBe(true)
  slow.resolve(success(artist))
  await slow.promise
  await nextTick()
  expect(detail.value.record).toEqual(updated)
  expect(apiGet).toHaveBeenCalledTimes(4)
})

test('T4 independent replacement reads retry once and an explicit retry cancels the timer', async () => {
  vi.useFakeTimers()
  const retry = ref(0)
  apiGet.mockResolvedValue(success([artist]))
  const [first, second] = scope.run(() => [
    useRead({ resource: 'artists' }, retry), useRead({ resource: 'artists' })
  ])
  await vi.advanceTimersByTimeAsync(0)
  apiGet.mockResolvedValueOnce({ kind: 'error' }).mockResolvedValueOnce({ kind: 'error' })
    .mockResolvedValue(success([]))
  catalog.invalidate('artists')
  await vi.advanceTimersByTimeAsync(500)
  expect(first.value.refreshing).toBe(true)
  expect(second.value.rows).toEqual([artist])
  retry.value++
  await vi.advanceTimersByTimeAsync(0)
  expect(first.value.rows).toEqual([])
  expect(second.value.refreshing).toBe(true)
  await vi.advanceTimersByTimeAsync(2500)
  expect(second.value.rows).toEqual([])
  expect(apiGet).toHaveBeenCalledTimes(6)
})

test('retry replaces a failed lookup without invalidating other consumers', async () => {
  const retry = ref(0)
  apiGet.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(success([]))
  const options = scope.run(() => useRead({ resource: 'events' }, retry))
  await vi.waitFor(() => expect(options.value.kind).toBe('error'))
  retry.value++
  await vi.waitFor(() => expect(options.value.rows).toEqual([]))
  expect(catalog.revision).toEqual({ artists: 0, events: 0, tickets: 0 })
})

test.each(['logout', 'switch', 'demotion'])('%s cancels obsolete writes without releasing a newer lock', async reason => {
  const old = Promise.withResolvers()
  const current = Promise.withResolvers()
  apiWrite.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
  catalog.announce('/artists', 'Saved')
  const first = catalog.remove('artists', 'a')
  expect(catalog.pending).toBe(true)
  expect(await catalog.remove('artists', 'a')).toEqual({ kind: 'busy' })
  expect(apiWrite).toHaveBeenCalledOnce()
  const { signal, method } = apiWrite.mock.calls[0][2]
  expect(method).toBe('DELETE')
  if (reason === 'demotion') auth.admin = false
  else {
    auth.generation++
    auth.user = reason === 'logout' ? null : { uid: 'two' }
  }
  await nextTick()
  expect(signal.aborted).toBe(true)
  expect(catalog.pending).toBe(false)
  expect(catalog.takeNotice('/artists')).toBeUndefined()
  auth.admin = true
  auth.user = { uid: 'two' }
  await nextTick()
  const version = catalog.revision.artists
  const second = catalog.create('artists', { name: 'Live' })
  old.resolve({ kind: 'success' })
  expect(await first).toEqual({ kind: 'cancelled' })
  expect(catalog.pending).toBe(true)
  expect(catalog.revision.artists).toBe(version)
  current.resolve(success(artist))
  expect(await second).toEqual(success(artist))
  expect(catalog.pending).toBe(false)
  expect(catalog.revision.artists).toBe(version + 1)
})

test('claim refresh keeps a dispatched write alive after navigation', async () => {
  const result = Promise.withResolvers()
  apiWrite.mockReturnValueOnce(result.promise)
  let mounted = true
  const active = () => mounted
  const write = catalog.create('artists', { name: 'Live' }, active)
  expect(apiWrite.mock.calls[0][2]).toMatchObject({ method: 'POST', active })
  mounted = false
  auth.admin = false
  auth.rolePending = true
  await nextTick()
  expect(catalog.pending).toBe(true)
  auth.admin = true
  auth.rolePending = false
  await nextTick()
  result.resolve(success(artist))
  expect(await write).toEqual(success(artist))
  expect(catalog.revision).toEqual({ artists: 1, events: 0, tickets: 0 })
})

test('failed actions release the lock without publishing success', async () => {
  apiWrite.mockResolvedValueOnce({ kind: 'conflict' }).mockRejectedValueOnce(new TypeError())
  expect(await catalog.remove('artists', 'a')).toEqual({ kind: 'conflict' })
  await expect(catalog.update('artists', 'a', {})).rejects.toThrow(TypeError)
  expect(catalog.pending).toBe(false)
  expect(catalog.revision).toEqual({ artists: 0, events: 0, tickets: 0 })
})

test('notices are single-use and discarded on diversion', () => {
  catalog.announce('/artists', 'Deleted')
  expect(catalog.takeNotice('/events')).toBeUndefined()
  expect(catalog.takeNotice('/artists')).toBeUndefined()
  catalog.announce('/artists', 'Deleted')
  expect(catalog.takeNotice('/artists')).toBe('Deleted')
  expect(catalog.takeNotice('/artists')).toBeUndefined()
})

test('discarding an older navigation never consumes the latest notice', () => {
  const owner = catalog.announce('/artists', 'First')
  catalog.announce('/artists', 'Second')
  catalog.discardNotice(owner)
  expect(catalog.takeNotice('/artists')).toBe('Second')
  const current = catalog.announce('/tickets', 'Saved')
  catalog.discardNotice(current)
  expect(catalog.takeNotice('/tickets')).toBeUndefined()
})

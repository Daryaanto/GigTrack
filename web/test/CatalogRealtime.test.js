import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createApp, h } from 'vue'
import { createPinia, disposePinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'
import { useRead } from '../src/useRead.js'
import { useCatalogRead } from '../src/useCatalogRead.js'
import { subscribeCatalog } from '../src/firebase-catalog.js'
import { apiGet, apiWrite, catalogPage } from '../src/api.js'

vi.mock('../src/firebase-catalog.js', () => ({ subscribeCatalog: vi.fn() }))
vi.mock('../src/api.js', () => ({ apiGet: vi.fn(), apiWrite: vi.fn(), catalogPage: vi.fn() }))

let pinia, auth, catalog, app
const advance = vi.advanceTimersByTimeAsync
const row = name => ({ id: 'a', name })
const success = name => ({ kind: 'success', data: [row(name)] })
const snapshot = (artists = 0, events = 0, tickets = 0, index = 0) =>
  subscribeCatalog.mock.calls[index][0]({ artists, events, tickets })
const acknowledge = async version => {
  apiWrite.mockResolvedValueOnce({ kind: 'success', version })
  await catalog.update('artists', 'a', { name: 'Updated' })
}

beforeEach(() => {
  vi.useFakeTimers()
  pinia = createPinia()
  setActivePinia(pinia)
  auth = useAuthStore()
  auth.ready = true
  auth.user = { uid: 'one' }
  catalog = useCatalogStore()
  subscribeCatalog.mockImplementation(() => vi.fn())
  apiGet.mockResolvedValue(success('Initial'))
  catalogPage.mockResolvedValue({ kind: 'success', data: {
    items: [], pagination: { hasMore: false, nextCursor: null },
  } })
})

afterEach(() => {
  app?.unmount()
  app = undefined
  disposePinia(pinia)
  vi.resetAllMocks()
  vi.useRealTimers()
})

function mountReader(reader = () => useRead({ resource: 'artists' })) {
  const host = document.createElement('div')
  app = createApp({
    setup() {
      const state = reader()
      return () => h('p', state.value.rows?.[0]?.name ?? state.value.kind)
    },
  }).use(pinia)
  app.mount(host)
  return host
}

test.each(['page', 'detail'])('T7 ticket %s registers late event baselines and coalesces one flush', async mode => {
  const detail = mode === 'detail'
  const request = detail ? apiGet : catalogPage
  const id = detail ? 'pass' : undefined
  apiGet.mockResolvedValue({ kind: 'success', data: {
    id, eventId: 'show', price: 2, event: { name: 'Live', venue: 'Hall', date: '2028-02-29', type: 'concert' },
  } })
  catalog.startRealtime()
  mountReader(() => useCatalogRead({ resource: 'tickets', id }).state)
  await advance(249)
  expect(request).not.toHaveBeenCalled()
  await advance(1)
  expect(request).toHaveBeenCalledOnce()
  snapshot(0, 3, 0)
  await advance(99)
  expect(request).toHaveBeenCalledOnce()
  await advance(1)
  expect(request).toHaveBeenCalledTimes(2)
  expect(catalog.revision.tickets).toBe(0)
  snapshot(0, 4, 0)
  await advance(50)
  snapshot(0, 4, 1)
  await advance(50)
  expect(request).toHaveBeenCalledTimes(3)
  expect(catalog.revision).toEqual({ artists: 0, events: 2, tickets: 1 })
  snapshot(1, 4, 1)
  await advance(100)
  expect(request).toHaveBeenCalledTimes(3)
  snapshot(1, 5, 1)
  await advance(100)
  snapshot(1, 5, 2)
  await advance(100)
  expect(request).toHaveBeenCalledTimes(5)
  expect(subscribeCatalog).toHaveBeenCalledOnce()
  expect(detail ? catalogPage : apiGet).not.toHaveBeenCalled()
  app.unmount()
  app = undefined
  snapshot(1, 6, 3)
  await advance(100)
  expect(request).toHaveBeenCalledTimes(5)
})

test('T6 combined ticket and event bursts replace the loaded range once and supersede a pending second page', async () => {
  const page = (start, nextCursor, size = 20) => ({ kind: 'success', data: {
    items: Array.from({ length: size }, (_, i) => ({
      id: String(start + i), eventId: 'show', price: start + i,
      event: { name: 'Live', venue: 'Hall', date: '2028-02-29', type: 'concert' },
    })), pagination: { hasMore: nextCursor !== null, nextCursor },
  } })
  const late = Promise.withResolvers()
  catalogPage.mockResolvedValueOnce(page(0, 'old')).mockResolvedValueOnce(page(20, 'tail'))
    .mockResolvedValueOnce(page(1, 'middle')).mockReturnValueOnce(late.promise)
    .mockResolvedValueOnce(page(2, 'new')).mockResolvedValueOnce(page(22, null, 3))
  catalog.setPageOrder('tickets', 'price-asc')
  catalog.startRealtime()
  snapshot()
  let reader
  mountReader(() => {
    reader = useCatalogRead({ resource: 'tickets' })
    return reader.state
  })
  await advance(0)
  reader.loadMore()
  await advance(0)
  const original = reader.state.value.rows
  expect(original).toHaveLength(40)
  snapshot(0, 1, 0)
  snapshot(0, 2, 1)
  await advance(100)
  expect(catalogPage).toHaveBeenCalledTimes(4)
  expect(reader.state.value.rows).toBe(original)
  reader.loadMore()
  snapshot(0, 2, 2)
  await advance(100)
  expect(catalogPage.mock.calls[3][3].aborted).toBe(true)
  late.resolve(page(21, 'obsolete'))
  await advance(0)
  expect(catalogPage.mock.calls.map(call => call[2])).toEqual([undefined, 'old', undefined, 'middle', undefined, 'new'])
  expect(catalogPage.mock.calls.every(call => call[4] === 'price-asc')).toBe(true)
  expect(reader.state.value.rows.map(row => row.price)).toEqual(Array.from({ length: 23 }, (_, i) => i + 2))
  expect(reader.state.value.nextCursor).toBeNull()
  expect(subscribeCatalog).toHaveBeenCalledOnce()
})

test('T7 local acknowledgement dispatches immediately, distinct event batch retries only once', async () => {
  catalog.startRealtime()
  snapshot()
  mountReader(() => useCatalogRead({ resource: 'tickets' }).state)
  await advance(0)
  apiWrite.mockResolvedValueOnce({ kind: 'success', version: 1 })
  await catalog.update('tickets', 'pass', { price: 5 })
  await advance(0)
  expect(catalogPage).toHaveBeenCalledTimes(2)
  snapshot(0, 0, 1)
  await advance(100)
  expect(catalogPage).toHaveBeenCalledTimes(2)
  catalogPage.mockResolvedValue({ kind: 'error' })
  snapshot(0, 1, 1)
  await advance(100)
  expect(catalogPage).toHaveBeenCalledTimes(3)
  await advance(999)
  expect(catalogPage).toHaveBeenCalledTimes(3)
  await advance(1)
  expect(catalogPage).toHaveBeenCalledTimes(4)
  await advance(3000)
  expect(catalogPage).toHaveBeenCalledTimes(4)
})

test('T7 an event revision while waiting for the baseline cancels both display reads before HTTP', async () => {
  catalog.startRealtime()
  const { signal } = new AbortController()
  const page = catalog.loadPage('tickets', undefined, signal, 'events')
  const detail = catalog.load('tickets', 'pass', signal, 'events')
  catalog.invalidate('events')
  snapshot()
  expect(await page).toEqual({ kind: 'cancelled' })
  expect(await detail).toEqual({ kind: 'cancelled' })
  expect(apiGet).not.toHaveBeenCalled()
  expect(catalogPage).not.toHaveBeenCalled()
})

test('T3 cached metadata clears confirmation without releasing reads or changing counters', async () => {
  expect(catalog.liveStatus).toBe('stopped')
  catalog.startRealtime()
  mountReader()
  const cached = subscribeCatalog.mock.calls[0][2]
  expect(catalog.liveStatus).toBe('connecting')
  cached()
  await advance(249)
  expect(apiGet).not.toHaveBeenCalled()
  await advance(1)
  expect(apiGet).toHaveBeenCalledOnce()
  expect(catalog.liveStatus).toBe('connecting')
  snapshot()
  expect(catalog.liveStatus).toBe('confirmed')
  cached()
  expect(catalog.liveStatus).toBe('connecting')
  snapshot()
  expect(catalog.liveStatus).toBe('confirmed')
  await advance(500)
  expect(catalog.revision).toEqual({ artists: 0, events: 0, tickets: 0 })
  expect(apiGet).toHaveBeenCalledOnce()
  expect(subscribeCatalog).toHaveBeenCalledOnce()
})

test('T3 only the current listener can confirm or clear the connection after retry or stop', () => {
  catalog.startRealtime()
  const [, fail, cached] = subscribeCatalog.mock.calls[0]
  snapshot()
  fail()
  expect(catalog.liveStatus).toBe('unavailable')
  snapshot()
  cached()
  expect(catalog.unavailable).toBe(true)
  catalog.startRealtime()
  expect(catalog.liveStatus).toBe('connecting')
  snapshot()
  expect(catalog.liveStatus).toBe('connecting')
  snapshot(0, 0, 0, 1)
  fail()
  cached()
  expect(catalog.liveStatus).toBe('confirmed')
  auth.generation++
  expect(catalog.liveStatus).toBe('stopped')
  snapshot(1, 0, 0, 1)
  expect(catalog.liveStatus).toBe('stopped')
  catalog.startRealtime()
  snapshot(0, 0, 0, 2)
  expect(catalog.liveStatus).toBe('confirmed')
  catalog.stopRealtime()
  subscribeCatalog.mock.calls[2][2]()
  expect(catalog.liveStatus).toBe('stopped')
  expect(catalog.unavailable).toBe(false)
})

test('T3 timely baseline releases one GET, then bursts coalesce in a fixed window', async () => {
  catalog.startRealtime()
  const host = mountReader()
  await advance(249)
  expect(apiGet).not.toHaveBeenCalled()
  snapshot(5, 6, 7)
  await advance(500)
  expect(host.textContent).toBe('Initial')
  expect(apiGet).toHaveBeenCalledOnce()
  apiGet.mockResolvedValue(success('New'))
  snapshot(6, 6, 7)
  await advance(99)
  snapshot(8, 8, 7)
  snapshot(7, 7, 7)
  expect(apiGet).toHaveBeenCalledOnce()
  await advance(1)
  expect(host.textContent).toBe('New')
  expect(catalog.revision).toEqual({ artists: 1, events: 1, tickets: 0 })
  snapshot(8, 8, 7)
  await advance(500)
  expect(apiGet).toHaveBeenCalledTimes(2)
})

test('T3 timeout reconciles only dispatched resources and never sends cancelled GETs', async () => {
  catalog.startRealtime()
  const controller = new AbortController()
  const cancelled = catalog.load('events', undefined, controller.signal)
  controller.abort()
  const page = catalog.loadPage('tickets', undefined, new AbortController().signal)
  const host = mountReader()
  await advance(249)
  expect(catalogPage).not.toHaveBeenCalled()
  await advance(1)
  expect((await cancelled).kind).toBe('cancelled')
  expect((await page).kind).toBe('list')
  expect(host.textContent).toBe('Initial')
  apiGet.mockResolvedValue(success('After timeout'))
  snapshot(2, 4, 6)
  await advance(100)
  expect(catalog.revision).toEqual({ artists: 1, events: 0, tickets: 1 })
  expect(host.textContent).toBe('After timeout')
  expect(apiGet).toHaveBeenCalledTimes(2)
})

test('T3 acknowledgement before baseline covers its own write and later advances still refresh', async () => {
  catalog.startRealtime()
  const old = catalog.load('artists')
  await acknowledge(5)
  const fresh = catalog.load('artists')
  await advance(250)
  expect((await old).kind).toBe('cancelled')
  expect((await fresh).kind).toBe('list')
  snapshot(5)
  await advance(100)
  expect(catalog.revision.artists).toBe(1)
  snapshot(6)
  snapshot(7)
  await acknowledge(6)
  expect(catalog.revision.artists).toBe(2)
  await advance(200)
  await acknowledge(7)
  expect(catalog.revision.artists).toBe(2)
  await acknowledge(8)
  snapshot(8)
  await advance(200)
  expect(catalog.revision.artists).toBe(3)
  await acknowledge(undefined)
  expect(catalog.revision.artists).toBe(4)
  snapshot(9)
  await advance(100)
  expect(catalog.revision.artists).toBe(5)
})

test('T3 equal notification and acknowledgement never suppress a failed reader’s own retry', async () => {
  catalog.startRealtime()
  snapshot()
  const host = mountReader()
  await advance(0)
  apiGet.mockResolvedValueOnce({ kind: 'error' }).mockResolvedValue(success('Recovered'))
  snapshot(1)
  await advance(100)
  expect(apiGet).toHaveBeenCalledTimes(2)
  snapshot(1)
  await acknowledge(1)
  await advance(999)
  expect(apiGet).toHaveBeenCalledTimes(2)
  await advance(1)
  expect(host.textContent).toBe('Recovered')
  await advance(3000)
  expect(apiGet).toHaveBeenCalledTimes(3)
})

test('T3 failed setup releases browsing and retries compare against prior authoritative versions', async () => {
  subscribeCatalog.mockImplementationOnce(() => { throw new Error('private') })
  catalog.startRealtime()
  expect(catalog.unavailable).toBe(true)
  expect((await catalog.load('artists')).kind).toBe('list')
  catalog.startRealtime()
  snapshot(1, 3, 0, 1)
  await advance(100)
  expect(catalog.revision.artists).toBe(1)
  subscribeCatalog.mock.calls[1][1]()
  expect(catalog.unavailable).toBe(true)
  catalog.startRealtime()
  expect(catalog.unavailable).toBe(false)
  snapshot(90, 90, 90, 1)
  snapshot(1, 6, 0, 2)
  await advance(100)
  expect(catalog.revision).toEqual({ artists: 1, events: 1, tickets: 0 })
})

test('T3 identity replacement releases waits and disposal cancels queued work and stale callbacks', async () => {
  catalog.startRealtime()
  const page = catalog.loadPage('artists', undefined, new AbortController().signal)
  auth.generation++
  auth.user = { uid: 'two' }
  catalog.startRealtime()
  expect((await page).kind).toBe('cancelled')
  expect(catalogPage).not.toHaveBeenCalled()
  snapshot(20)
  snapshot(0, 0, 0, 1)
  snapshot(1, 0, 0, 1)
  catalog.$dispose()
  const revision = { ...catalog.revision }
  snapshot(2, 0, 0, 1)
  await advance(1000)
  expect(catalog.revision).toEqual(revision)
  for (const result of subscribeCatalog.mock.results) expect(result.value).toHaveBeenCalledOnce()
})

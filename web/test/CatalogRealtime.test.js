import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createApp, h } from 'vue'
import { createPinia, disposePinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../src/stores/auth.js'
import { useCatalogStore } from '../src/stores/catalog.js'
import { useRead } from '../src/useRead.js'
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

function mountReader() {
  const host = document.createElement('div')
  app = createApp({
    setup() {
      const state = useRead({ resource: 'artists' })
      return () => h('p', state.value.rows?.[0]?.name ?? state.value.kind)
    },
  }).use(pinia)
  app.mount(host)
  return host
}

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

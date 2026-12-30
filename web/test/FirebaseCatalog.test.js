import { beforeEach, expect, test, vi } from 'vitest'
import { subscribeCatalog } from '../src/firebase-catalog.js'

const sdk = vi.hoisted(() => ({
  browserAuth: vi.fn(), getFirestore: vi.fn(), connectFirestoreEmulator: vi.fn(),
  doc: vi.fn(), onSnapshot: vi.fn(),
}))
vi.mock('../src/firebase-auth.js', () => ({ browserAuth: sdk.browserAuth }))
vi.mock('firebase/firestore', () => sdk)

beforeEach(() => {
  vi.resetAllMocks()
  sdk.getFirestore.mockReturnValue({})
  sdk.doc.mockReturnValue({})
  sdk.onSnapshot.mockReturnValue(vi.fn())
})

test.each([true, false])('T3 shares the Auth app and configures the emulator once when local=%s', local => {
  const app = {}
  sdk.browserAuth.mockReturnValue({ app, emulatorConfig: local ? {} : null })
  const receive = vi.fn()
  const failed = vi.fn()
  const stop = subscribeCatalog(receive, failed)
  expect(sdk.getFirestore).toHaveBeenCalledExactlyOnceWith(app)
  const db = sdk.getFirestore.mock.results[0].value
  expect(sdk.doc).toHaveBeenCalledExactlyOnceWith(db, 'catalog_metadata/versions')
  expect(sdk.onSnapshot).toHaveBeenCalledExactlyOnceWith(sdk.doc.mock.results[0].value,
    { includeMetadataChanges: true }, expect.any(Function), failed)
  expect(stop).toBe(sdk.onSnapshot.mock.results[0].value)
  stop()
  subscribeCatalog(receive, failed)()
  if (local) {
    expect(sdk.connectFirestoreEmulator).toHaveBeenCalledExactlyOnceWith(db, '127.0.0.1', 8080)
    expect(sdk.connectFirestoreEmulator).toHaveBeenCalledBefore(sdk.doc)
  } else expect(sdk.connectFirestoreEmulator).not.toHaveBeenCalled()
})

test('T3 signals unconfirmed metadata without reading local data or reporting a failure', () => {
  sdk.browserAuth.mockReturnValue({ app: {} })
  const receive = vi.fn()
  const failed = vi.fn()
  const unconfirmed = vi.fn()
  subscribeCatalog(receive, failed, unconfirmed)
  const data = vi.fn()
  const emit = sdk.onSnapshot.mock.calls[0][2]
  emit({ metadata: { fromCache: true }, data })
  emit({ metadata: { fromCache: false, hasPendingWrites: true }, data })
  expect(data).not.toHaveBeenCalled()
  expect(unconfirmed).toHaveBeenCalledTimes(2)
  expect(receive).not.toHaveBeenCalled()
  expect(failed).not.toHaveBeenCalled()
  emit({ metadata: { fromCache: false }, data: () => ({ artistsVersion: -1 }) })
  expect(failed).toHaveBeenCalledOnce()
  expect(receive).not.toHaveBeenCalled()
})

test('T3 ignores cache, accepts absent fields and rejects malformed counters without forwarding data', () => {
  sdk.browserAuth.mockReturnValue({ app: {} })
  const receive = vi.fn()
  const failed = vi.fn()
  subscribeCatalog(receive, failed)
  const emit = (data, fromCache = false) => sdk.onSnapshot.mock.calls[0][2]({
    metadata: { fromCache }, data: () => data,
  })
  emit({ artistsVersion: 999 }, true)
  expect(receive).not.toHaveBeenCalled()
  emit(undefined)
  emit({ ticketsVersion: 7 })
  expect(receive.mock.calls).toEqual([
    [{ artists: 0, events: 0, tickets: 0 }], [{ artists: 0, events: 0, tickets: 7 }],
  ])
  for (const eventsVersion of [null, -1, 0.1, '1', Number.MAX_SAFE_INTEGER + 1]) emit({ eventsVersion })
  expect(failed).toHaveBeenCalledTimes(5)
  expect(receive).toHaveBeenCalledTimes(2)
})

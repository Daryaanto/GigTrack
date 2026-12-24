import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { apiGet } from '../src/api.js'

let auth
let request
beforeEach(() => {
  auth = { signedIn: true, generation: 1, token: vi.fn().mockResolvedValue('first-token') }
  request = vi.fn().mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal('fetch', request)
})
afterEach(() => vi.unstubAllGlobals())

test('only fixed same-origin destinations receive the current token and abort signal', async () => {
  const { signal } = new AbortController()
  const id = 'Ș %2F ?#'
  const paths = []
  for (const resource of ['artists', 'events', 'tickets']) {
    await apiGet(auth, resource, { signal })
    await apiGet(auth, resource, { id, signal })
    paths.push('/api/' + resource, '/api/' + resource + '/' + encodeURIComponent(id))
  }
  auth.token.mockResolvedValue('new-token')
  expect(await apiGet(auth, 'admin', { signal })).toEqual({ kind: 'success', data: { ok: true } })
  paths.push('/api/auth/admin')
  expect(auth.token).toHaveBeenCalledTimes(7)
  expect(request.mock.calls).toEqual(paths.map(path => [path, {
    signal, mode: 'same-origin', redirect: 'error',
    headers: { Authorization: path === '/api/auth/admin' ? 'Bearer new-token' : 'Bearer first-token' }
  }]))
})

test('rejects unknown destinations and unsafe IDs before retrieving credentials', async () => {
  for (const resource of ['https://outside.test', '//outside.test', '/api/artists', 'artists?x',
    'artists/../admin', 'auth/admin', 'health', 'artists\\other', undefined]) {
    await expect(apiGet(auth, resource)).rejects.toThrow('Invalid API resource')
  }
  for (const id of ['', '.', '..', 'a/b', '\ud800', null, 1]) {
    await expect(apiGet(auth, 'artists', { id })).rejects.toThrow('Invalid API record ID')
  }
  await expect(apiGet(auth, 'admin', { id: 'other' })).rejects.toThrow()
  expect(auth.token).not.toHaveBeenCalled()
  expect(request).not.toHaveBeenCalled()
})

test('signed-out and missing or failed tokens never reach fetch', async () => {
  auth.signedIn = false
  expect(await apiGet(auth, 'tickets')).toEqual({ kind: 'session' })
  expect(auth.token).not.toHaveBeenCalled()
  auth.signedIn = true
  auth.token.mockResolvedValueOnce(null).mockRejectedValueOnce(new Error('private'))
  expect(await apiGet(auth, 'tickets')).toEqual({ kind: 'session' })
  expect(await apiGet(auth, 'tickets')).toEqual({ kind: 'session' })
  expect(request).not.toHaveBeenCalled()
})

test.each([
  [401, undefined, 'session'], [403, undefined, 'forbidden'], [404, 'id', 'missing'],
  [404, undefined, 'error'], [503, undefined, 'error']
])('HTTP %i for id %s is controlled without retry or private response parsing', async (status, id, kind) => {
  const json = vi.fn()
  request.mockResolvedValueOnce({ status, ok: false, json })
  expect(await apiGet(auth, 'events', { id })).toEqual({ kind })
  expect(json).not.toHaveBeenCalled()
  expect(request).toHaveBeenCalledOnce()
  expect(auth.token).toHaveBeenCalledOnce()
})

test('transport and parsing errors are sanitized', async () => {
  request.mockRejectedValueOnce(new Error('private')).mockResolvedValueOnce(new Response('private'))
  expect(await apiGet(auth, 'admin')).toEqual({ kind: 'error' })
  expect(await apiGet(auth, 'admin')).toEqual({ kind: 'error' })
})

test('abort before or during token acquisition prevents transmission', async () => {
  const controller = new AbortController()
  const options = { signal: controller.signal }
  const pending = Promise.withResolvers()
  auth.token.mockReturnValueOnce(pending.promise)
  const first = apiGet(auth, 'artists', options)
  controller.abort()
  pending.resolve('stale')
  expect(await first).toEqual({ kind: 'cancelled' })
  expect(await apiGet(auth, 'artists', options)).toEqual({ kind: 'cancelled' })
  expect(auth.token).toHaveBeenCalledOnce()
  expect(request).not.toHaveBeenCalled()
})

test('identity changes discard stale tokens, responses and parsed records', async () => {
  const first = apiGet(auth, 'artists')
  auth.generation++
  expect(await first).toEqual({ kind: 'cancelled' })
  expect(request).not.toHaveBeenCalled()
  request.mockImplementationOnce(async () => {
    auth.generation++
    return { status: 401 }
  })
  expect(await apiGet(auth, 'artists')).toEqual({ kind: 'cancelled' })
  request.mockResolvedValueOnce({ ok: true, json: async () => {
    auth.generation++
    return ['private']
  } })
  expect(await apiGet(auth, 'artists')).toEqual({ kind: 'cancelled' })
})

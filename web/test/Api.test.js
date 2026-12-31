import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { apiGet, apiWrite, catalogPage } from '../src/api.js'

let auth
let request
beforeEach(() => {
  auth = { signedIn: true, generation: 1, token: vi.fn().mockResolvedValue('first-token'),
    admin: true, rolePending: false, initialize: vi.fn().mockResolvedValue(undefined) }
  request = vi.fn().mockImplementation(async () => Response.json({ ok: true }))
  vi.stubGlobal('fetch', request)
})
afterEach(() => vi.unstubAllGlobals())

test.each([['artists', 'name'], ['tickets', 'price']])(
  'T5 %s serializes orders and cursors separately and retains the abort signal', async (resource, field) => {
    const controller = new AbortController()
    const { signal } = controller
    for (const order of [undefined, 'newest', field + '-asc', field + '-desc']) {
      await catalogPage(auth, resource, 'a&sort=x', signal, order)
    }
    const path = '/api/' + resource + '?page=1&limit=20'
    const cursor = '&cursor=a%26sort%3Dx'
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      path + cursor, path + cursor, path + '&sort=' + field + '-asc' + cursor,
      path + '&sort=' + field + '-desc' + cursor,
    ])
    for (const [, options] of request.mock.calls) {
      expect(options.signal).toBe(signal)
      expect(options.headers.Authorization).toBe('Bearer first-token')
    }
    controller.abort()
    expect(await catalogPage(auth, resource, undefined, signal, field + '-asc')).toEqual({ kind: 'cancelled' })
    expect(request).toHaveBeenCalledTimes(4)
    expect(() => catalogPage(auth, 'events')).toThrow(TypeError)
  })

const create = { method: 'POST', body: { name: 'Live' } }
const remove = { method: 'DELETE', id: 'a %2F#' }
const eventSummary = { name: 'Live', venue: 'Hall', date: '2026-01-01', type: 'concert' }

test('T3 only positive safe decimal counters acknowledge successful writes, including 204', async () => {
  for (const header of ['0', '01', '-1', '1e2', '1.2', '9007199254740992', '7']) {
    const headers = { 'Catalog-Version': header }
    request.mockResolvedValueOnce(new Response(null, { status: 204, headers }))
      .mockResolvedValueOnce(Response.json({ id: 'a', ...create.body }, { status: 201, headers }))
    for (const options of [remove, create]) {
      const result = await apiWrite(auth, 'artists', options)
      expect(result.kind).toBe('success')
      expect(result.version).toBe(header === '7' ? 7 : undefined)
    }
  }
  request.mockResolvedValueOnce(new Response(null, { status: 409, headers: { 'Catalog-Version': '8' } }))
  expect(await apiWrite(auth, 'artists', remove)).toEqual({ kind: 'conflict' })
})

test.each([
  ['artists', create.body],
  ['events', { name: 'Live', venue: 'Hall', date: '2026-01-01', type: 'concert', artistIds: ['a'] }],
  ['tickets', { price: 4.5, eventId: 'e' }]
])('writes %s with exact methods, current credentials and body framing', async (resource, body) => {
  const { id } = remove
  const data = { id, ...body }
  if (resource === 'tickets') data.event = eventSummary
  const { signal } = new AbortController()
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    const deleting = method === 'DELETE'
    const creating = method === 'POST'
    const payload = creating ? body : Object.fromEntries(Object.entries(body).slice(0, 1))
    auth.token.mockResolvedValueOnce(method)
    request.mockResolvedValueOnce(deleting ? new Response(null, { status: 204 }) :
      Response.json(data, { status: creating ? 201 : 200 }))
    const result = await apiWrite(auth, resource, { method, signal,
      id: creating ? undefined : id, body: deleting ? undefined : payload })
    expect(result).toEqual(deleting ? { kind: 'success' } : { kind: 'success', data })
    const headers = { Authorization: 'Bearer ' + method }
    const options = { method, signal, mode: 'same-origin', redirect: 'error', headers }
    if (!deleting) {
      headers['Content-Type'] = 'application/json'
      options.body = JSON.stringify(payload)
    }
    expect(request.mock.calls.at(-1)).toEqual([
      '/api/' + resource + (creating ? '' : '/' + encodeURIComponent(id)), options
    ])
  }
})

test.each(['POST', 'PATCH'])('T7 %s rejects malformed ticket summaries without replay', async method => {
  const body = { eventId: 'show', price: 4 }
  const id = method === 'POST' ? undefined : 'pass'
  const malformed = [undefined, null, {}, { ...eventSummary, type: 'unknown' },
    ...['name', 'venue', 'date'].map(field => ({ ...eventSummary, [field]: 5 }))]
  for (const event of malformed) {
    request.mockResolvedValueOnce(Response.json({ id: 'pass', ...body, event }, { status: id ? 200 : 201 }))
    expect(await apiWrite(auth, 'tickets', { method, id, body })).toEqual({ kind: 'error' })
  }
  expect(request).toHaveBeenCalledTimes(malformed.length)
})

test('rejects invalid write targets and payload shapes before token access', async () => {
  for (const resource of ['admin', '//other.test', 'artists/../admin']) {
    await expect(apiWrite(auth, resource, create)).rejects.toThrow(TypeError)
  }
  for (const options of [{ ...create, method: 'PUT' }, { ...create, id: 'x' },
    { ...remove, body: {} }, { method: 'PATCH', body: create.body },
    ...['', ' ', '..', 'a/b', null].map(id => ({ ...remove, id })),
    ...[undefined, null, [], {}, 'x', { id: 'x' }].map(body => ({ ...create, body }))]) {
    await expect(apiWrite(auth, 'artists', options)).rejects.toThrow(TypeError)
  }
  expect(auth.token).not.toHaveBeenCalled()
  expect(request).not.toHaveBeenCalled()
})

test.each([[400, 'invalid'], [401, 'session'], [403, 'forbidden'], [404, 'missing'],
  [409, 'conflict'], [500, 'service'], [503, 'service'], [200, 'error']])(
  'delete status %i never leaks response text or retries', async (status, kind) => {
    request.mockResolvedValueOnce(new Response('private', { status }))
    expect(await apiWrite(auth, 'artists', remove)).toEqual({ kind })
    expect(request).toHaveBeenCalledOnce()
  })

test('wrong status, bad projection, target mismatch and uncertain responses fail safely', async () => {
  const data = { id: 'a', name: 'Live' }
  request.mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(Response.json({ id: 'a' }, { status: 201 }))
    .mockResolvedValueOnce(new Response('private', { status: 201 }))
    .mockResolvedValueOnce(Response.json(data))
  for (const options of [create, create, create, { ...create, method: 'PATCH', id: 'b' }]) {
    expect(await apiWrite(auth, 'artists', options)).toEqual({ kind: 'error' })
  }
  expect(request).toHaveBeenCalledTimes(4)
})

test('a rejected POST fetch is distinct from an unreadable response and never replayed', async () => {
  request.mockRejectedValueOnce(new Error('private'))
  expect(await apiWrite(auth, 'artists', create)).toEqual({ kind: 'network' })
  expect(request).toHaveBeenCalledOnce()
})

test('writes require settled admin access before token acquisition and dispatch', async () => {
  const write = () => apiWrite(auth, 'artists', create)
  auth.signedIn = false
  expect(await write()).toEqual({ kind: 'session' })
  auth.signedIn = true
  auth.admin = false
  expect(await write()).toEqual({ kind: 'forbidden' })
  auth.admin = true
  auth.rolePending = true
  expect(await write()).toEqual({ kind: 'forbidden' })
  expect(auth.token).not.toHaveBeenCalled()
  auth.rolePending = false
  auth.initialize.mockImplementationOnce(async () => { auth.admin = false })
  expect(await write()).toEqual({ kind: 'forbidden' })
  expect(request).not.toHaveBeenCalled()
})

test('obsolete view, abort or session switch cancels writes before dispatch', async () => {
  for (const reason of ['view', 'abort', 'identity']) {
    const controller = new AbortController()
    let active = true
    const result = apiWrite(auth, 'artists', { ...create, signal: controller.signal, active: () => active })
    if (reason === 'view') active = false
    if (reason === 'abort') controller.abort()
    if (reason === 'identity') auth.generation++
    expect(await result).toEqual({ kind: 'cancelled' })
  }
  expect(request).not.toHaveBeenCalled()
})

test.each(['fetch', 'json'])('identity changes during %s suppress write success', async phase => {
  request.mockImplementationOnce(async () => {
    if (phase === 'fetch') auth.generation++
    return { ok: true, status: 201, json: async () => {
      if (phase === 'json') auth.generation++
      return { id: 'a', name: 'Live' }
    } }
  })
  expect(await apiWrite(auth, 'artists', create)).toEqual({ kind: 'cancelled' })
})

test.each(['revoked', 'identity', 'abort'])('rejected POST respects %s during claim refresh', async reason => {
  const controller = new AbortController()
  const refresh = Promise.withResolvers()
  request.mockImplementationOnce(async () => {
    auth.admin = false
    auth.rolePending = true
    throw new Error('private')
  })
  auth.initialize.mockImplementation(() => auth.rolePending ? refresh.promise : Promise.resolve())
  const result = apiWrite(auth, 'artists', { ...create, signal: controller.signal })
  await vi.waitFor(() => expect(auth.initialize).toHaveBeenCalledTimes(2))
  if (reason === 'identity') auth.generation++
  if (reason === 'abort') controller.abort()
  auth.rolePending = false
  refresh.resolve()
  expect(await result).toEqual({ kind: reason === 'revoked' ? 'forbidden' : 'cancelled' })
  expect(request).toHaveBeenCalledOnce()
})

test.each([true, false])('waits for claim refresh during delete, restored admin %s', async admin => {
  request.mockImplementationOnce(async () => {
    auth.admin = false
    auth.rolePending = true
    return new Response(null, { status: 204 })
  })
  auth.initialize.mockImplementation(async () => {
    if (auth.rolePending) Object.assign(auth, { admin, rolePending: false })
  })
  expect(await apiWrite(auth, 'artists', remove)).toEqual({ kind: admin ? 'success' : 'forbidden' })
})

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
    ...(path === '/api/auth/admin' ? {} : { cache: 'no-store' }),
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

import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import test from 'node:test'
import { promisify } from 'node:util'
import express from 'express'
import app from '../src/app.js'
import { isValidId } from '../src/read-records.js'
import { createReadRouter } from '../src/read-router.js'
import { logRequest } from '../src/request-logging.js'
import { createAuthentication } from '../src/authentication.js'

const authenticate = createAuthentication(async token => ({ uid: 'reader', admin: token === 'admin' }))

test('pagination authenticates first and preserves bare list reads', async t => {
  const result = { items: [], pagination: { hasMore: false, nextCursor: null } }
  const read = t.mock.fn(async (collection, id, page) => page ? result : [])
  const check = await listen(t, express().use(createReadRouter(authenticate, read)))
  await check('/api/artists?page=1&limit=0', 401, { error: 'Unauthorized' }, null)
  await check('/api/tickets?page=1&cursor=bad', 400, { error: 'Invalid pagination' })
  await check('/api/events?page=1&sort=id:asc', 400, { error: 'Invalid pagination' })
  await check('/api/events?page=1', 400, { error: 'Invalid pagination' })
  for (const path of ['artists?sort=name-asc', 'artists/x?page=1&sort=newest', 'tickets?page=1&sort=name-desc',
    'artists?page=1&sort=price-asc', 'artists?page=1&sort=newest&sort=newest']) {
    await check('/api/' + path, 400, { error: 'Invalid pagination' })
  }
  assert.equal(read.mock.callCount(), 0)
  await check('/api/artists?page=1', 200, result)
  await check('/api/tickets?page=1&limit=100&sort=price-desc', 200, result, 'admin')
  await check('/api/events', 200, [])
  assert.equal(read.mock.calls[0].arguments[2].limit, 20)
  assert.equal(read.mock.calls[0].arguments[2].sort, 'newest')
  assert.equal(read.mock.calls[1].arguments[2].sort, 'price-desc')
  assert.equal(read.mock.calls[1].arguments[2].limit, 100)
  await check('/api/artists', 200, [])
  await check('/api/tickets', 200, [])
})

async function listen(t, target) {
  const server = target.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => promisify(server.close.bind(server))())
  // A raw path keeps dot segments intact for the server.
  return async (path, status, expected, token = 'regular') => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path,
      headers: token ? { Authorization: 'Bearer ' + token } : { 'X-Admin': 'true' },
      signal: AbortSignal.timeout(5000) })
    req.end()
    const [response] = await once(req, 'response')
    let body = ''
    response.setEncoding('utf8')
    for await (const chunk of response) body += chunk
    assert.equal(response.statusCode, status, path)
    assert.match(response.headers['content-type'], /^application\/json/)
    assert.deepEqual(JSON.parse(body), expected)
  }
}

test('fixed routes decode once and reject invalid IDs before reading', async t => {
  const calls = []
  const read = async (collection, id) => {
    calls.push([collection, id])
    if (id === 'missing') return null
    return id === undefined ? [] : { id }
  }
  const check = await listen(t, express().use(createReadRouter(authenticate, read)))
  const id = ' 音 %2F ?# '
  for (const resource of ['artists', 'events', 'tickets']) {
    const path = '/api/' + resource
    for (const suffix of ['', '/item', '/%']) {
      await check(path + suffix, 401, { error: 'Unauthorized' }, null)
    }
    assert.deepEqual(calls, [])
    await check(path, 200, [])
    await check(path + '/' + encodeURIComponent(id), 200, { id })
    await check(path + '/missing', 404, { error: 'Record not found' })
    assert.deepEqual(calls.splice(0), [[resource, undefined], [resource, id], [resource, 'missing']])
    await check(path, 200, [], 'admin')
    await check(path + '/item', 200, { id: 'item' }, 'admin')
    assert.deepEqual(calls.splice(0), [[resource, undefined], [resource, 'item']])
  }
  for (const segment of ['.', '%2E%2E', 'a%2Fb', '%', '%FF', '%ED%A0%80',
    '__x__', '__%0A__', encodeURIComponent('é'.repeat(751))]) {
    await check('/api/events/' + segment, 400, { error: 'Invalid ID' })
  }
  assert.deepEqual(calls, [])
  for (const value of ['', undefined, 1, '\ud800', '\udfff']) assert.equal(isValidId(value), false)
  assert.ok(isValidId('é'.repeat(750)))
})

test('missing and unsafe emulator targets fail closed in the default app', async t => {
  const check = await listen(t, app)
  const original = process.env
  t.after(() => { process.env = original })
  process.env = {}
  assert.throws(() => createReadRouter(), /Authentication required/)
  await check('/api/artists', 503, { error: 'Authentication unavailable' })
  await check('/api/artists', 401, { error: 'Unauthorized' }, null)
  process.env.FIREBASE_MODE = 'emulator'
  process.env.FIREBASE_PROJECT_ID = 'demo-gigtrack'
  process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
  process.env.GCLOUD_PROJECT = 'demo-gigtrack'
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8081'
  await check('/api/tickets/item', 503, { error: 'Authentication unavailable' })
  await check('/api/health', 200, { ok: true })
})

test('storage errors and late completion produce one safe response and log each', async t => {
  const logs = []
  t.mock.method(console, 'log', line => logs.push(JSON.parse(line)))
  const started = Promise.withResolvers()
  const pending = Promise.withResolvers()
  const target = express().use(logRequest)
  target.get('/api/health', (req, res) => res.json({ ok: true }))
  target.use(createReadRouter(authenticate, async (collection, id) => {
    if (id === 'failure') throw new URIError('privateMarker')
    started.resolve()
    return pending.promise
  }, 200))
  const check = await listen(t, target)
  await check('/api/artists/failure', 500, { error: 'Read failed' })
  const stalled = check('/api/artists', 500, { error: 'Read failed' })
  await started.promise
  await check('/api/health', 200, { ok: true })
  await stalled
  pending.resolve([{ name: 'privateMarker' }])
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(logs.map(({ path, status }) => [path, status]), [
    ['/api/artists/failure', 500], ['/api/health', 200], ['/api/artists', 500]
  ])
  assert.doesNotMatch(JSON.stringify(logs), /privateMarker/)
})

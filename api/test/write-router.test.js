import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import test from 'node:test'
import { promisify } from 'node:util'
import express from 'express'
import { createAuthentication } from '../src/authentication.js'
import { CatalogError } from '../src/catalog-validation.js'
import { createWriteRouter } from '../src/write-router.js'

const authenticate = createAuthentication(async token => {
  if (token === 'invalid') throw { code: 'auth/invalid-id-token' }
  if (token === 'expired') throw { code: 'auth/id-token-expired' }
  if (token === 'unavailable') throw new Error('private')
  return { uid: 'user', admin: token === 'string' ? 'true' : token === 'admin' }
})

async function listen(t, write) {
  const app = express().use(createWriteRouter(authenticate, write))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => promisify(server.close.bind(server))())
  return async (method, path, status, expected, token = 'admin', body, type = 'application/json') => {
    const headers = { 'X-Admin': 'true' }
    if (token) headers.Authorization = 'Bearer ' + token
    if (type) headers['Content-Type'] = type
    if (body !== undefined) headers['Content-Length'] = Buffer.byteLength(body)
    const req = request({ host: '127.0.0.1', port: server.address().port, method, path,
      headers, signal: AbortSignal.timeout(5000) })
    req.end(body)
    const [response] = await once(req, 'response')
    let text = ''
    response.setEncoding('utf8')
    for await (const chunk of response) text += chunk
    assert.equal(response.statusCode, status, method + ' ' + path)
    assert.equal(response.headers['catalog-version'], status < 400 ? '17' : undefined)
    if (status === 204) return assert.equal(text, '')
    assert.match(response.headers['content-type'], /^application\/json/)
    assert.deepEqual(JSON.parse(text), expected)
  }
}

for (const collection of ['artists', 'events', 'tickets']) {
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    test(`T3 ${method} ${collection} checks verified admin before parsing and decodes once`, async t => {
      const calls = []
      const check = await listen(t, async (...args) => {
        calls.push(args)
        return method === 'DELETE' ? { version: 17 } : { record: { id: args[2] ?? 'created' }, version: 17 }
      })
      const base = '/api/' + collection
      const id = method === 'POST' ? undefined : ' é %2F '
      const path = id ? base + '/' + encodeURIComponent(id) : base
      for (const [token, status, error] of [
        [null, 401, 'Unauthorized'], ['invalid', 401, 'Unauthorized'],
        ['expired', 401, 'Unauthorized'], ['regular', 403, 'Forbidden'],
        ['string', 403, 'Forbidden'], ['unavailable', 503, 'Authentication unavailable'],
      ]) {
        await check(method, path, status, { error }, token, '{"admin":true}')
        await check(method, id ? base + '/%' : base, status, { error }, token, '{')
      }
      if (id) {
        for (const segment of ['', '/', '/%', '/%FF', '/a%2Fb', '/%20', '/..', '/__x__']) {
          await check(method, base + segment, 400, { error: 'Invalid ID' },
            'admin', method === 'PATCH' ? '{}' : undefined)
        }
      }
      if (method === 'DELETE') {
        for (const type of ['application/json', 'text/plain', null]) {
          await check(method, path, 400, { error: 'DELETE must have no body' }, 'admin', '{', type)
        }
      } else {
        await check(method, path, 400, { error: 'Invalid or oversized JSON body' }, 'admin', '{')
        await check(method, path, 400, { error: 'An application/json body is required' },
          'admin', '{}', 'text/plain')
      }
      assert.deepEqual(calls, [])
      const body = method === 'DELETE' ? undefined : { name: 'item' }
      const status = { POST: 201, PATCH: 200, DELETE: 204 }[method]
      await check(method, path, status, { id: id ?? 'created' }, 'admin', JSON.stringify(body))
      assert.deepEqual(calls, [[collection, method, id, body]])
    })
  }
}

test('T3 only controlled domain errors reach clients', async t => {
  assert.throws(() => createWriteRouter(), /Authentication required/)
  const check = await listen(t, async (collection, method, id) => {
    if (id === 'unexpected') throw Object.assign(new URIError('private'), { status: 400, code: 5 })
    throw new CatalogError(Number(id), 'Public error')
  })
  for (const status of [400, 404, 409]) {
    await check('DELETE', '/api/artists/' + status, status, { error: 'Public error' })
  }
  await check('DELETE', '/api/artists/unexpected', 500, { error: 'Write failed' })
})

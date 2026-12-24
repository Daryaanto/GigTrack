import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import test from 'node:test'
import express from 'express'
import { createAuthentication } from '../src/authentication.js'
import { closeServerFirebase, serverAuth } from '../src/firebase-admin.js'
import { logRequest } from '../src/request-logging.js'

async function fixture(t, verify) {
  const app = express()
  app.use(logRequest)
  app.get('/private', createAuthentication(verify), (req, res) => res.json(req.auth))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  return async authorization => {
    const headers = { 'X-Admin': 'true', 'X-Uid': 'spoof', Cookie: 'admin=true' }
    if (authorization !== undefined) headers.Authorization = authorization
    const req = request({
      host: '127.0.0.1', port: server.address().port, path: '/private?admin=true&uid=spoof',
      headers, signal: AbortSignal.timeout(5000)
    })
    req.end()
    const [res] = await once(req, 'response')
    let body = ''
    for await (const chunk of res) body += chunk
    return { status: res.statusCode, challenge: res.headers['www-authenticate'], body: JSON.parse(body) }
  }
}

const denied = { status: 401, challenge: 'Bearer', body: { error: 'Unauthorized' } }

test('missing, malformed and duplicate credentials never reach the verifier double', async t => {
  const verify = t.mock.fn()
  const get = await fixture(t, verify)
  for (const header of [undefined, '', 'Basic abc', 'Bearer', 'Bearer a b', 'Bearer\tabc',
    'Bearer a,b', 'Bearer a=bc', 'Bearer aaa, Bearer bbb', ['Bearer aaa', 'Bearer aaa']]) {
    assert.deepEqual(await get(header), denied)
  }
  assert.equal(verify.mock.callCount(), 0)
})

test('only verified uid and literal boolean admin survive the verifier double', async t => {
  let claims
  const get = await fixture(t, token => {
    assert.equal(token, 'AbC.def-_.ghi')
    return claims
  })
  for (const admin of [undefined, false, 'true', 1, true]) {
    claims = { uid: 'verified', admin, email: 'private', roles: ['admin'] }
    assert.deepEqual(await get('bEaReR AbC.def-_.ghi'), {
      status: 200, challenge: undefined, body: { uid: 'verified', admin: admin === true }
    })
  }
  for (claims of [undefined, {}, { uid: 1 }, { uid: ' ' }]) {
    assert.deepEqual(await get('Bearer AbC.def-_.ghi'), denied)
  }
})

test('verifier double failures produce sanitized responses and access logs', async t => {
  const lines = []
  t.mock.method(console, 'log', line => lines.push(JSON.parse(line)))
  let code
  const get = await fixture(t, async () => {
    throw Object.assign(new Error('private diagnostic'), { code })
  })
  for (code of ['auth/argument-error', 'auth/id-token-expired', 'auth/invalid-id-token',
    'auth/id-token-revoked', 'auth/user-disabled', 'auth/user-not-found']) {
    assert.deepEqual(await get('Bearer private-token'), denied)
  }
  for (code of ['auth/internal-error', 'app/invalid-credential', 'ECONNRESET', undefined]) {
    assert.deepEqual(await get('Bearer private-token'), {
      status: 503, challenge: undefined, body: { error: 'Authentication unavailable' }
    })
  }
  assert.equal(lines.length, 10)
  for (const [index, { durationMs, ...record }] of lines.entries()) {
    assert.ok(durationMs >= 0)
    assert.deepEqual(record, { method: 'GET', path: '/private', status: index < 6 ? 401 : 503 })
  }
})

test('real Admin verifier rejects a synthetic wrong audience offline', async t => {
  const original = process.env
  process.env = {
    FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack', GCLOUD_PROJECT: 'demo-gigtrack',
    FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'
  }
  t.after(async () => {
    process.env = original
    await closeServerFirebase()
  })
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
  const token = [encode({ alg: 'none' }), encode({ aud: 'demo-other', sub: 'test' }), ''].join('.')
  await assert.rejects(serverAuth().verifyIdToken(token), error =>
    error.code === 'auth/argument-error' && /incorrect "aud"/.test(error.message))
  const get = await fixture(t)
  assert.deepEqual(await get('Bearer ' + token), denied)
})

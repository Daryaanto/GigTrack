import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const appUrl = new URL('../src/app.js', import.meta.url).href

test('completed HTTP responses produce one JSON line each with only allowed fields', () => {
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', `
    import assert from 'node:assert/strict'
    import { once } from 'node:events'
    import { promisify } from 'node:util'
    import app from ${JSON.stringify(appUrl)}

    const server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    try {
      const base = 'http://127.0.0.1:' + server.address().port
      const request = (path, options) => fetch(base + path, {
        ...options,
        redirect: 'error',
        signal: AbortSignal.timeout(5000)
      })

      const health = await request('/api/health')
      assert.equal(health.status, 200)
      assert.deepEqual(await health.json(), { ok: true })
      const denied = await request('/api/artists?trace=queryMarker', {
        headers: { Authorization: 'Basic authMarker' }
      })
      assert.equal(denied.status, 401)
      assert.deepEqual(await denied.json(), { error: 'Unauthorized' })

      async function checkMissing(response, message) {
        assert.equal(response.status, 404)
        assert.equal(response.headers.get('content-type').split(';')[0], 'text/html')
        assert.ok((await response.text()).includes(message))
      }

      const missing = await request('/missing?trace=queryMarker', {
        method: 'POST',
        headers: { Authorization: 'Bearer authMarker', Cookie: 'id=cookieMarker' },
        body: 'bodyMarker'
      })
      await checkMissing(missing, 'Cannot POST /missing')
      await checkMissing(await request('/another-missing'), 'Cannot GET /another-missing')
    } finally {
      await promisify(server.close.bind(server))()
    }
  `], { encoding: 'utf8', timeout: 20000 })

  assert.ifError(result.error)
  assert.equal(result.signal, null, result.stderr)
  assert.equal(result.status, 0, result.stderr)
  assert.doesNotMatch(result.stdout, /queryMarker|authMarker|cookieMarker|bodyMarker/)

  const lines = result.stdout.split('\n')
  assert.equal(lines.pop(), '')
  assert.equal(lines.length, 4)
  const records = lines.map(line => {
    const { durationMs, ...fields } = JSON.parse(line)
    assert.ok(Number.isFinite(durationMs) && durationMs >= 0)
    return fields
  })
  assert.deepEqual(records, [
    { method: 'GET', path: '/api/health', status: 200 },
    { method: 'GET', path: '/api/artists', status: 401 },
    { method: 'POST', path: '/missing', status: 404 },
    { method: 'GET', path: '/another-missing', status: 404 }
  ])
})

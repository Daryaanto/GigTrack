import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { promisify } from 'node:util'
import app from '../src/app.js'

test('GET /api/health returns public liveness as JSON', async () => {
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')

  try {
    const { port } = server.address()
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    })

    assert.equal(response.status, 200)
    const contentType = response.headers.get('content-type') ?? ''
    assert.equal(contentType.split(';', 1)[0].trim().toLowerCase(), 'application/json')
    assert.deepEqual(await response.json(), { ok: true })
  } finally {
    await promisify(server.close.bind(server))()
  }
})

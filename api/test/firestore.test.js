import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { requireEmulator } from '../src/firestore.js'

const example = fileURLToPath(new URL('../.env.firestore.example', import.meta.url))
const target = parseEnv(readFileSync(example, 'utf8'))

test('the example contains only the disposable local target', () => {
  assert.deepEqual(target, {
    GCLOUD_PROJECT: 'demo-gigtrack',
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'
  })
  assert.deepEqual(requireEmulator(target), {
    projectId: 'demo-gigtrack', host: '127.0.0.1', port: 8080
  })
})

test('the guard rejects missing, blank, malformed and alternate targets', () => {
  const invalid = {
    GCLOUD_PROJECT: [undefined, '', ' ', 'gigtrack', 'demo-other', 'demo-gigtrack '],
    FIRESTORE_EMULATOR_HOST: [
      undefined, '', ' ', 'http://127.0.0.1:8080', '127.0.0.1', '127.0.0.1:8081',
      'localhost:8080', 'remote.invalid:8080', '127.0.0.1:8080/path'
    ]
  }
  for (const [name, values] of Object.entries(invalid)) {
    for (const value of values) {
      assert.throws(() => requireEmulator({ ...target, [name]: value }),
        { message: 'Expected the local GigTrack Firestore emulator' })
    }
  }
})

test('the CLI rejects unsafe overrides without exposing them', () => {
  const script = fileURLToPath(new URL('../scripts/check-firestore.js', import.meta.url))
  for (const key of Object.keys(target)) {
    const result = spawnSync(process.execPath, [`--env-file-if-exists=${example}`, script], {
      env: { [key]: 'private-marker' },
      encoding: 'utf8',
      timeout: 5000
    })
    assert.ifError(result.error)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.equal(result.stderr, 'Expected the local GigTrack Firestore emulator\n')
  }
})

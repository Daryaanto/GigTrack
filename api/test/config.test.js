import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

const emulator = {
  FIREBASE_MODE: 'emulator', FIREBASE_PROJECT_ID: 'demo-gigtrack',
  GCLOUD_PROJECT: 'demo-gigtrack', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099'
}

const configUrl = new URL('../src/config.js', import.meta.url).href

test('keyed event ordering fails closed before listening without its pinned profile', () => {
  for (const mode of ['key-writing', 'ready', 'unknown']) {
    const result = runNode(['--input-type=module', '--eval', `import '${configUrl}'`], {
      env: { EVENT_ORDER_MODE: mode, EVENT_ORDER_ICU_LIBRARY: 'private-sentinel' }, status: 1
    })
    assert.equal(result.stderr, 'Invalid event ordering configuration\n')
  }
})

function createFixture(t, contents) {
  const cwd = mkdtempSync(join(tmpdir(), 'gigtrack-config-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  if (contents !== undefined) writeFileSync(join(cwd, '.env'), contents)
  return cwd
}

function runNode(args, { cwd, env = {}, status = 0, defaults = emulator } = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd,
    env: { ...defaults, ...env },
    encoding: 'utf8',
    timeout: 5000
  })

  assert.ifError(result.error)
  assert.equal(result.signal, null)
  assert.equal(result.status, status, result.stderr)
  return result
}

test('parsePort defaults only on absence and accepts ASCII decimal ports from 1 to 65535', () => {
  runNode(['--input-type=module', '--eval', `
    import assert from 'node:assert/strict'
    import { parsePort } from ${JSON.stringify(configUrl)}

    assert.equal(parsePort(undefined), 3000)
    assert.equal(parsePort('1'), 1)
    assert.equal(parsePort('65535'), 65535)
    assert.equal(parsePort('00080'), 80)

    for (const value of [
      '', ' ', ' 80', '80 ', '80\\n', '+1', '-1', '1.5', '1e2', '0x50',
      '８０', '80x', '0', '65536', '9'.repeat(400)
    ]) {
      assert.equal(parsePort(value), undefined, JSON.stringify(value))
    }
  `])
})

function assertLoadedPort(cwd, expected, env) {
  const result = runNode(['--env-file-if-exists=.env', '--input-type=module', '--eval', `
    import { port } from ${JSON.stringify(configUrl)}
    console.log(port)
  `], { cwd, env })
  assert.equal(result.stdout, `${expected}\n`)
}

test('a missing environment file uses the default port', t => {
  assertLoadedPort(createFixture(t), 3000)
})

test('an empty environment file uses the default port', t => {
  assertLoadedPort(createFixture(t, ''), 3000)
})

test('the example supplies the default port and complete emulator settings', t => {
  const cwd = createFixture(t)
  const example = new URL('../.env.example', import.meta.url)
  assert.deepEqual(parseEnv(readFileSync(example, 'utf8')), { PORT: '3000', ...emulator })
  copyFileSync(example, join(cwd, '.env'))
  runNode(['--env-file-if-exists=.env', '--input-type=module', '--eval',
    `import ${JSON.stringify(configUrl)}`], { cwd, defaults: {} })
})

test('the environment file supplies the port', t => {
  assertLoadedPort(createFixture(t, 'PORT=4101\n'), 4101)
})

test('process PORT overrides an invalid file value', t => {
  assertLoadedPort(createFixture(t, 'PORT=invalid-sentinel\n'), 4102, { PORT: '4102' })
})

for (const entry of ['server.js', 'config.js']) {
  const script = fileURLToPath(new URL(`../src/${entry}`, import.meta.url))
  for (const [scenario, defaults] of Object.entries({
    missing: {}, mixed: { ...emulator, GOOGLE_APPLICATION_CREDENTIALS: 'private-sentinel' },
    cloudWithHost: { FIREBASE_MODE: 'cloud', FIREBASE_PROJECT_ID: 'offline-target',
      FIREBASE_AUTH_EMULATOR_HOST: '' }
  })) {
    test(`${entry} rejects ${scenario} settings before listening`, () => {
      const result = runNode([script], { defaults, status: 1 })
      assert.equal(result.stderr, 'Invalid Firebase configuration\n')
      assert.equal(result.stdout, '')
    })
  }
  for (const { scenario, contents, env } of [
    { scenario: 'invalid file PORT', contents: 'PORT=invalid-sentinel\n' },
    { scenario: 'empty process override', contents: 'PORT=4101\n', env: { PORT: '' } }
  ]) {
    test(`${entry} rejects ${scenario} with a fixed diagnostic`, t => {
      const cwd = createFixture(t, contents)
      const result = runNode(['--env-file-if-exists=.env', script], { cwd, env, status: 1 })
      assert.equal(result.stdout, '')
      assert.equal(result.stderr, 'PORT must be an integer from 1 to 65535\n')
    })
  }
}

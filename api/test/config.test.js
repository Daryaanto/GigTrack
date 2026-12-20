import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const configUrl = new URL('../src/config.js', import.meta.url).href

function createFixture(t, contents) {
  const cwd = mkdtempSync(join(tmpdir(), 'gigtrack-config-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  if (contents !== undefined) writeFileSync(join(cwd, '.env'), contents)
  return cwd
}

function runNode(args, { cwd, env = {}, status = 0 } = {}) {
  const inherited = Object.entries(process.env)
    .filter(([name]) => !/^(PORT|NODE_OPTIONS|FORCE_COLOR)$/i.test(name))
  const result = spawnSync(process.execPath, args, {
    cwd,
    env: { ...Object.fromEntries(inherited), ...env },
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

test('the example contains only the default port and works as .env', t => {
  const cwd = createFixture(t)
  const example = new URL('../.env.example', import.meta.url)
  assert.match(readFileSync(example, 'utf8'), /^PORT=3000\r?\n$/)
  copyFileSync(example, join(cwd, '.env'))
  assertLoadedPort(cwd, 3000)
})

test('the environment file supplies the port', t => {
  assertLoadedPort(createFixture(t, 'PORT=4101\n'), 4101)
})

test('process PORT overrides an invalid file value', t => {
  assertLoadedPort(createFixture(t, 'PORT=invalid-sentinel\n'), 4102, { PORT: '4102' })
})

for (const entry of ['server.js', 'config.js']) {
  const script = fileURLToPath(new URL(`../src/${entry}`, import.meta.url))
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

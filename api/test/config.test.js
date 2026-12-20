import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const configUrl = new URL('../src/config.js', import.meta.url).href

function runNode(args, { cwd, env = {}, status = 0 } = {}) {
  const inherited = Object.entries(process.env)
    .filter(([name]) => !/^(PORT|NODE_OPTIONS)$/i.test(name))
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

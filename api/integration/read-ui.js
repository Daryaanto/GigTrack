import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { withReadFixtures } from './read-fixtures.js'
import { withIdentity } from './auth-fixtures.js'

const web = fileURLToPath(new URL('../../web/', import.meta.url))

await withReadFixtures(({ origin, artists, events, tickets }) => withIdentity(true, async ({ headers }) => {
  const child = spawn(process.execPath, [
    'node_modules/vitest/vitest.mjs', 'run', 'test/ReadIntegration.test.js'
  ], {
    cwd: web,
    stdio: 'inherit',
    windowsHide: true,
    timeout: 150_000,
    env: {
      ...process.env,
      GIGTRACK_READ_INTEGRATION: '1',
      GIGTRACK_CRUD_INTEGRATION: '1',
      GIGTRACK_DEMO_ADMIN: headers.Authorization,
      GIGTRACK_READ_ORIGIN: origin,
      GIGTRACK_READ_RECORDS: JSON.stringify({ artists, events, tickets }),
    },
  })
  const [code, signal] = await once(child, 'close')
  if (code !== 0) throw new Error('Read UI integration failed with ' + (signal ?? code))
}))

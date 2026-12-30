import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import test from 'node:test'
import { withReadFixtures } from './read-fixtures.js'
import { withIdentity } from './auth-fixtures.js'

test('cleanup runs after callback failure and leaves a fresh emulator for real HTTP reads', async () => {
  const deliberate = new Error('Deliberate callback failure')
  await assert.rejects(withReadFixtures(async () => { throw deliberate }), error => error === deliberate)

  await withReadFixtures(async ({ origin, headers, create, artists, events, tickets }) => {
    async function check(name, id, status, expected, credentials = headers) {
      const path = '/api/' + name + (id ? '/' + encodeURIComponent(id) : '')
      const response = await fetch(origin + path, {
        headers: credentials, redirect: 'error', signal: AbortSignal.timeout(12_000)
      })
      assert.equal(response.status, status, path)
      assert.match(response.headers.get('content-type'), /^application\/json/)
      const actual = await response.json()
      if (Array.isArray(expected)) {
        const byId = (a, b) => a.id.localeCompare(b.id)
        assert.deepEqual(actual.toSorted(byId), expected.toSorted(byId))
      } else {
        assert.deepEqual(actual, expected)
      }
    }

    const records = { artists, events, tickets: tickets.map(ticket => {
      const { name, venue, date, type } = events.find(row => row.id === ticket.eventId)
      return { ...ticket, event: { name, venue, date, type } }
    }) }
    const page = await fetch(origin + '/api/tickets?page=1&limit=2', { headers, redirect: 'error' })
    assert.equal(page.status, 200)
    assert.deepEqual(await page.json(), {
      items: records.tickets.toSorted((a, b) => Buffer.compare(Buffer.from(a.id), Buffer.from(b.id))),
      pagination: { hasMore: false, nextCursor: null },
    })
    await withIdentity(true, async admin => {
      for (const [name, rows] of Object.entries(records)) {
        for (const id of [null, rows[0].id]) {
          await check(name, id, 401, { error: 'Unauthorized' }, { 'X-Admin': 'true' })
          await check(name, id, 200, id ? rows[0] : rows, admin.headers)
        }
      }
    })
    for (const [name, rows] of Object.entries(records)) {
      await check(name, null, 200, rows)
      for (const row of rows) await check(name, row.id, 200, row)
      await check(name, randomUUID(), 404, { error: 'Record not found' })
    }

    async function invalid(name, fields) {
      const row = await create(name, fields)
      await check(name, row.id, 500, { error: 'Read failed' })
      await check(name, null, 500, { error: 'Read failed' })
      return row.id
    }

    const { id, ...event } = events[0]
    for (const fields of [
      { eventId: id, price: Infinity }, { eventId: id, price: '12' },
      { eventId: randomUUID(), price: 1 }, { eventId: 'bad/path', price: 1 },
      { eventId: 7, price: 1 }
    ]) await invalid('tickets', fields)

    for (const artistIds of [null, ['__bad__'], [42], [randomUUID()]]) {
      const eventId = await invalid('events', { ...event, artistIds })
      await invalid('tickets', { eventId, price: 1 })
    }
    for (const fields of [
      { type: 'show' }, { venue: false }, { name: 7 },
      { date: '2027-02-29' }, { date: '2028-2-29' }
    ]) await invalid('events', { ...event, ...fields })
    await invalid('artists', { name: null })

    for (const [name, [row]] of Object.entries(records)) {
      await check(name, row.id, 200, row)
    }
  })
})

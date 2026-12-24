import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import { generateData, parseOptions, validateData } from '../scripts/seed-data.js'

const example = ['--artists', '4', '--events', '8', '--tickets', '16',
  '--seed', '17', '--reference-date', '2028-02-29']
const custom = parseOptions(example)
const collections = ['artists', 'events', 'tickets']

test('T1 defaults, equivalent decimal arguments and leap date overrides', () => {
  const defaults = parseOptions([])
  assert.deepEqual(defaults, {
    artists: 100, events: 300, tickets: 600, seed: 42, referenceDate: '2026-12-24'
  })
  assert.deepEqual(parseOptions(['--events', '0300', '--tickets', '600',
    '--seed', '042', '--artists', '100', '--reference-date', '2026-12-24']), defaults)
  assert.deepEqual(custom, {
    artists: 4, events: 8, tickets: 16, seed: 17, referenceDate: '2028-02-29'
  })
})

for (const [artists, events, tickets, seed] of [
  [0, 0, 0, 0], [3, 0, 0, 1], [1, 8, 8, 0], [2, 6, 0, 10],
  [4, 8, 16, 17], [10000, 10000, 10000, 4294967295]
]) {
  test(`T1 counts ${artists}/${events}/${tickets}, seed ${seed}`, () => {
    const options = parseOptions(['--artists', String(artists), '--events', String(events),
      '--tickets', String(tickets), '--seed', String(seed), '--reference-date', '2028-02-29'])
    assert.equal(options.seed, seed)
    const rows = generateData(options)
    assert.deepEqual(collections.map(key => rows[key].length), [artists, events, tickets])
    if (artists === 1) assert.ok(rows.events.every(event => event.type === 'concert'))
    validateData(options, rows)
  })
}

test('T2 invalid flags, numbers, dates and missing parents fail', () => {
  const invalid = [
    ['--unknown', '1'], ['--artists'], ['--artists', '--events'], ['--tickets', '1', '2'],
    ['--seed', '1', '--seed', '1'], ['--reference-date'], ['--seed', '4294967296'],
    ['--artists', '0'], ['--events', '0'], ['--artists', '0', '--events', '0'],
    ...collections.map(key => ['--' + key, '10001']),
    ...['', ' ', ' 3', '3 ', '+1', '-1', '2.0', '1e2', '0x10', 'NaN', 'Infinity']
      .map(value => ['--seed', value]),
    ...['', '2027-02-29', '1900-02-29', '2028-13-01', '2028-00-01', '2028-04-31',
      '2028-02-00', '2028-2-01', '10000-01-01', '2028-01-01Z', '2028-01-01 ']
      .map(value => ['--reference-date', value])
  ]
  for (const argv of invalid) assert.throws(() => parseOptions(argv), Error, JSON.stringify(argv))
})

test('T3 repeatable across calls, shifted clock and subprocess timezones', () => {
  const expected = generateData(custom)
  generateData(parseOptions([]))
  assert.deepEqual(generateData(custom), expected)
  const moduleUrl = new URL('../scripts/seed-data.js', import.meta.url)
  for (const [TZ, year] of [['Pacific/Honolulu', 2000], ['Asia/Tokyo', 2050]]) {
    const code = `
      const fixed = Date.UTC(${year}, 0, 1)
      globalThis.Date = class extends Date {
        constructor(...args) { super(...(args.length ? args : [fixed])) }
        static now() { return fixed }
      }
      const { generateData } = await import('${moduleUrl}')
      console.log(JSON.stringify(generateData(${JSON.stringify(custom)})))
    `
    const output = execFileSync(process.execPath, ['--input-type=module', '-e', code],
      { env: { ...process.env, TZ }, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(output), expected)
  }
})

test('T3 each effective setting separates every collection', () => {
  const original = generateData(custom)
  for (const key of [...collections, 'seed', 'referenceDate']) {
    const changed = generateData({ ...custom, [key]: key === 'referenceDate' ? '2028-03-01' : custom[key] + 1 })
    for (const name of collections) {
      const ids = new Set(original[name].map(row => row.id))
      assert.ok(changed[name].every(row => !ids.has(row.id)))
    }
  }
})

test('T3 UTC limits preserve both directions wherever possible', () => {
  for (const referenceDate of ['0000-01-01', '0000-01-02', '9999-12-30', '9999-12-31']) {
    const options = parseOptions(['--reference-date', referenceDate])
    const rows = generateData(options)
    validateData(options, rows)
    const dates = rows.events.map(event => event.date)
    assert.ok(!dates.includes(referenceDate))
    assert.equal(dates.some(date => date < referenceDate), referenceDate !== '0000-01-01')
    assert.equal(dates.some(date => date > referenceDate), referenceDate !== '9999-12-31')
  }
})

function checkText(value) {
  assert.equal(typeof value, 'string')
  assert.ok(value.length && value === value.trim())
}

test('T4 default paths, fields, diversity and complete ticket chains', () => {
  const options = parseOptions([])
  const rows = generateData(options)
  validateData(options, rows)
  const keys = {
    artists: ['id', 'name'],
    events: ['artistIds', 'date', 'id', 'name', 'type', 'venue'],
    tickets: ['eventId', 'id', 'price']
  }
  for (const key of collections) {
    assert.equal(rows[key].length, options[key])
    for (const [index, row] of rows[key].entries()) {
      assert.deepEqual(Object.keys(row).sort(), keys[key])
      assert.equal(row.id, `gigtrack-42-100-300-600-2026-12-24-${key}-${index}`)
    }
  }
  const { artists, events, tickets } = rows
  const byArtist = new Map(artists.map(row => [row.id, row]))
  const byEvent = new Map(events.map(row => [row.id, row]))
  for (const artist of artists) checkText(artist.name)
  for (const [index, event] of events.entries()) {
    checkText(event.name)
    checkText(event.venue)
    assert.match(event.date, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(new Date(event.date).toISOString().slice(0, 10), event.date)
    const days = (Date.parse(event.date) - Date.parse(options.referenceDate)) / 86400000
    assert.ok(Math.abs(days) >= 1 && Math.abs(days) <= 365)
    assert.equal(days < 0, index % 2 === 0)
    assert.equal(event.type, index % 3 === 2 ? 'festival' : 'concert')
    const lineup = event.artistIds
    assert.ok(Array.isArray(lineup))
    assert.equal(new Set(lineup).size, lineup.length)
    assert.ok(event.type === 'concert' ? lineup.length === 1 : [2, 3].includes(lineup.length))
    for (const id of lineup) assert.ok(byArtist.has(id))
    assert.equal(lineup[0], artists[index % artists.length].id)
    assert.ok(event.name.startsWith(byArtist.get(lineup[0]).name + ' - '))
  }
  for (const [index, { price, eventId }] of tickets.entries()) {
    assert.equal(eventId, events[index % events.length].id)
    assert.ok(Number.isFinite(price))
    assert.equal(price, Math.round(price * 100) / 100)
    assert.ok(byEvent.get(eventId).type === 'concert' ? price >= 15 && price <= 90 : price >= 95 && price <= 250)
  }
  for (const [records, field] of [[artists, 'name'], [events, 'name'], [events, 'venue'],
    [events, 'date'], [tickets, 'price']]) {
    assert.ok(new Set(records.map(row => row[field])).size > 1)
  }
})

test('T4 reject malformed collections, records, lineups, references and prices', () => {
  const original = generateData(custom)
  const mutations = [
    rows => { rows.extra = [] },
    rows => rows.artists.pop(),
    rows => rows.events.pop(),
    rows => rows.tickets.pop(),
    rows => { rows.artists[0].name = ' ' },
    rows => { rows.artists[0].id = rows.artists[1].id },
    rows => { rows.events[0].id = 'unexpected' },
    rows => { rows.tickets[0].id = '/' },
    rows => { rows.artists[0].genre = 'extra' },
    rows => { delete rows.events[0].venue },
    rows => { rows.events[0].venue = ' untrimmed' },
    rows => { rows.events[0].date = '2027-02-29' },
    rows => { rows.events[0].type = 'unknown' },
    rows => { rows.events[0].name = 'unrelated' },
    rows => { rows.events[0].artistIds = 'bad' },
    rows => { rows.events[0].artistIds = [] },
    rows => { rows.events[0].artistIds.push(rows.artists[1].id) },
    rows => { rows.events[2].artistIds.length = 1 },
    rows => { rows.events[2].artistIds[1] = rows.events[2].artistIds[0] },
    rows => { rows.events[2].artistIds[1] = 'missing' },
    rows => { rows.tickets[0].eventId = 'missing' },
    ...[0, -1, NaN, Infinity, '20', null].map(price => rows => { rows.tickets[0].price = price })
  ]
  for (const mutate of mutations) {
    const rows = structuredClone(original)
    mutate(rows)
    assert.throws(() => validateData(custom, rows), /Invalid seed data/, String(mutate))
  }
})

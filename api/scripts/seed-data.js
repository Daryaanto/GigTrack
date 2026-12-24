import { Faker, en } from '@faker-js/faker'
import { isValidId } from '../src/read-records.js'

const defaults = { artists: 100, events: 300, tickets: 600, seed: 42, referenceDate: '2026-12-24' }
const flags = new Map([
  ['--artists', 'artists'], ['--events', 'events'], ['--tickets', 'tickets'],
  ['--seed', 'seed'], ['--reference-date', 'referenceDate']
])

function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function parseOptions(argv) {
  const options = { ...defaults }
  const seen = new Set()
  for (let index = 0; index < argv.length; index += 2) {
    const key = flags.get(argv[index])
    const value = argv[index + 1]
    if (!key || seen.has(key) || typeof value !== 'string') throw new Error('Invalid seed arguments')
    seen.add(key)
    if (key === 'referenceDate') {
      if (!calendarDate(value)) throw new Error('Invalid reference date')
      options[key] = value
    } else {
      const maximum = key === 'seed' ? 4294967295 : 10000
      if (!/^\d+$/.test(value) || Number(value) > maximum) throw new Error('Invalid seed number')
      options[key] = Number(value)
    }
  }
  if ((options.events && !options.artists) || (options.tickets && !options.events)) {
    throw new Error('Missing seed parents')
  }
  return options
}

function recordId({ seed, artists, events, tickets, referenceDate }, collection, index) {
  return `gigtrack-${seed}-${artists}-${events}-${tickets}-${referenceDate}-${collection}-${index}`
}

const day = 86400000
const firstDay = Date.parse('0000-01-01T00:00:00Z')
const lastDay = Date.parse('9999-12-31T00:00:00Z')

function eventDate(reference, index, faker) {
  const offset = faker.number.int({ min: 1, max: 365 }) * day
  const before = reference === lastDay || (index % 2 === 0 && reference !== firstDay)
  const time = before ? Math.max(firstDay, reference - offset) : Math.min(lastDay, reference + offset)
  return new Date(time).toISOString().slice(0, 10)
}

export function generateData(options) {
  const faker = new Faker({ locale: [en] })
  faker.seed(options.seed)
  const reference = Date.parse(options.referenceDate + 'T00:00:00Z')
  const artists = Array.from({ length: options.artists }, (_, index) => ({
    id: recordId(options, 'artists', index),
    name: `${faker.word.adjective()} ${faker.word.noun()} ${index + 1}`
  }))
  const events = Array.from({ length: options.events }, (_, index) => {
    const lead = artists[index % artists.length]
    const festival = artists.length >= 2 && index % 3 === 2
    const size = festival ? faker.number.int({ min: 2, max: Math.min(3, artists.length) }) : 1
    return {
      id: recordId(options, 'events', index),
      name: `${lead.name} - ${faker.word.adjective()} nights ${index + 1}`,
      venue: `${faker.word.noun()} Hall, ${faker.location.city()}`,
      type: festival ? 'festival' : 'concert',
      date: eventDate(reference, index, faker),
      artistIds: Array.from({ length: size }, (_, slot) => artists[(index + slot) % artists.length].id)
    }
  })
  const tickets = Array.from({ length: options.tickets }, (_, index) => {
    const event = events[index % events.length]
    const range = event.type === 'concert' ? { min: 1500, max: 9000 } : { min: 9500, max: 25000 }
    return {
      id: recordId(options, 'tickets', index),
      eventId: event.id,
      price: faker.number.int(range) / 100
    }
  })
  return { artists, events, tickets }
}

function text(value) {
  return typeof value === 'string' && value.length > 0 && value.trim() === value
}

function check(condition) {
  if (!condition) throw new Error('Invalid seed data')
}

function exactKeys(row, keys) {
  return Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key))
}

export function validateData(options, rows) {
  const fields = {
    artists: ['id', 'name'],
    events: ['id', 'name', 'venue', 'type', 'date', 'artistIds'],
    tickets: ['id', 'eventId', 'price']
  }
  check(exactKeys(rows, Object.keys(fields)))
  for (const [collection, keys] of Object.entries(fields)) {
    const records = rows[collection]
    check(Array.isArray(records) && records.length === options[collection])
    for (const [index, record] of records.entries()) {
      check(exactKeys(record, keys) && isValidId(record.id))
      // Each position has its own expected path, which also guarantees uniqueness.
      check(record.id === recordId(options, collection, index))
    }
  }

  const artists = new Map(rows.artists.map(artist => [artist.id, artist.name]))
  for (const name of artists.values()) check(text(name))
  const events = new Map(rows.events.map(event => [event.id, event]))
  for (const { name, venue, date, type, artistIds } of events.values()) {
    check(text(name) && text(venue) && calendarDate(date) && Array.isArray(artistIds))
    check(type === 'concert' ? artistIds.length === 1 :
      type === 'festival' && artistIds.length >= 2 && artistIds.length <= 3)
    check(new Set(artistIds).size === artistIds.length)
    for (const id of artistIds) check(artists.has(id))
    const prefix = artists.get(artistIds[0]) + ' - '
    check(name.startsWith(prefix) && text(name.slice(prefix.length)))
  }
  for (const { eventId, price } of rows.tickets) {
    check(events.has(eventId) && Number.isFinite(price) && price > 0)
  }
}

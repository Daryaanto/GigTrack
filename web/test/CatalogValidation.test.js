import { expect, test } from 'vitest'
import { editable, fieldErrors, submission } from '../src/catalogForm.js'

const choices = { kind: 'list', rows: ['a', 'b', 'c', 'd'].map(id => ({ id })) }
const concert = {
  name: ' Original ', venue: ' Hall ', type: 'concert', date: '2000-02-29', artistIds: ['a']
}
const ticket = { eventId: 'b', price: 18.75 }

test('submission exposes every invalid field and keeps the first message for the editor', () => {
  const draft = { ...editable('events'), type: 'Concert' }
  const result = submission('events', draft, null, choices)
  expect(result.body).toBeUndefined()
  expect(Object.keys(result.errors)).toEqual(['name', 'venue', 'type', 'date', 'artistIds'])
  expect(result.error).toBe(result.errors.name)
  expect(Object.keys(fieldErrors('tickets', editable('tickets'), choices))).toEqual(['eventId', 'price'])
})

test.each(['', ' \t ', '\ud800', null, 2])('reject invalid text %j', name => {
  expect(fieldErrors('artists', { name }).name).toMatch(/name/)
  expect(fieldErrors('events', { ...concert, name, venue: name }, choices))
    .toEqual({ name: expect.any(String), venue: expect.any(String) })
})

test.each(['2023-02-29', '1900-02-29', '2020-04-31', '2020-01-00', '2022-1-01', '2022-01-01Z'])(
  'reject invalid calendar date %s', date => {
    expect(fieldErrors('events', { ...concert, date }, choices).date).toBeTruthy()
  })

test('preserve valid past dates, whitespace and an uncapped festival lineup without aliasing', () => {
  const draft = { ...concert, type: 'festival', artistIds: ['a', 'b', 'c', 'd'] }
  const { body } = submission('events', draft, null, choices)
  expect(body).toEqual(draft)
  expect(body.artistIds).not.toBe(draft.artistIds)
  expect(submission('events', { ...concert, venue: 'New' }, concert, choices))
    .toEqual({ body: { venue: 'New' } })
})

test.each([
  ['concert', [], /Select/], ['concert', ['a', 'b'], /exactly one/],
  ['festival', ['a'], /at least two/], ['festival', ['a', 'a'], /duplicate/],
  ['festival', ['a', 'z'], /unavailable/]
])('explain %s lineup %j', (type, artistIds, message) => {
  expect(fieldErrors('events', { ...concert, type, artistIds }, choices).artistIds).toMatch(message)
})

test.each([' ', '.', '..', 'a/b', '\ud800'])('reject invalid choice ID %j even if listed', id => {
  const options = { kind: 'list', rows: [{ id }] }
  expect(fieldErrors('tickets', { ...ticket, eventId: id }, options).eventId).toBeTruthy()
  expect(fieldErrors('events', { ...concert, artistIds: [id] }, options).artistIds).toBeTruthy()
})

test.each(['loading', 'error'])('block writes during %s without claiming selections vanished', kind => {
  const options = { kind, rows: [] }
  expect(submission('tickets', ticket, null, options).error).toMatch(/load/)
  expect(submission('events', concert, null, options).error).toMatch(/load/)
  expect(fieldErrors('tickets', ticket, { kind: 'list', rows: [] }).eventId).toMatch(/available event/)
})

test.each(['.', '-', '1e', '2e+', '0x10', '0b1', '12abc', '1,5', Infinity, true, [3]])(
  'reject incomplete or nondecimal price %j', price => {
    expect(fieldErrors('tickets', { ...ticket, price }, choices).price).toMatch(/finite number/)
  })

test('normalize complete decimal prices before comparing to seeded numeric values', () => {
  for (const price of [18.75, '18.750', ' 1.875e1 ']) {
    expect(submission('tickets', { ...ticket, price }, ticket, choices)).toEqual({ error: 'No changes to save.' })
  }
  expect(submission('tickets', { ...ticket, price: '.125' }, ticket, choices)).toEqual({ body: { price: 0.125 } })
})

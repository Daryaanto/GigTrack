import assert from 'node:assert/strict'
import test from 'node:test'
import { InvalidPage, pageResponse, parsePage } from '../src/pagination.js'
import { readRecords } from '../src/read-records.js'

test('bounded artist queries resume after the last visible ID and skip projecting lookahead', async () => {
  const calls = []
  const docs = ['a', 'b', 'c', 'd'].map(id => ({ id, data: () => ({ name: id }) }))
  const db = {
    collection(name) {
      assert.equal(name, 'artists')
      let start = 0
      let cap
      return {
        orderBy(field) {
          assert.equal(field.toString(), '__name__')
          return this
        },
        startAfter(id) {
          start = docs.findIndex(doc => doc.id === id) + 1
          return this
        },
        limit(size) {
          cap = size
          return this
        },
        async get() {
          calls.push([start, cap])
          return { docs: docs.slice(start, start + cap) }
        },
      }
    },
  }
  const fetchPage = query => readRecords('artists', undefined, page('&limit=2' + query, 'artists'), { db })
  const first = await fetchPage('')
  assert.deepEqual(first.items.map(row => row.id), ['a', 'b'])
  const last = await fetchPage('&cursor=' + first.pagination.nextCursor)
  assert.deepEqual(last.items.map(row => row.id), ['c', 'd'])
  assert.deepEqual(last.pagination, { hasMore: false, nextCursor: null })
  assert.deepEqual(calls, [[0, 3], [2, 3]])
})

function page(query, collection = 'events') {
  return parsePage(collection, undefined, '/api/' + collection + '?page=1' + query)
}

test('page size, event criteria, mode and parameter allowlists are strict', () => {
  assert.equal(page('').limit, 20)
  assert.deepEqual(page('').order, [{ field: 'date', direction: 'asc' }])
  for (const limit of [1, 20, 99, 100]) assert.equal(page('&limit=' + limit).limit, limit)
  for (const limit of ['', '0', '-1', '01', '101', '1.1', 'abc', '1e1', '+2', '1%00']) {
    assert.throws(() => page('&limit=' + limit), InvalidPage)
  }
  for (const query of ['&page=1', '&limit=1&%6cimit=2', '&cursor=', '&sort=', '&unknown=1',
    '&sort=date:asc,date:desc', '&sort=name:up', '&sort=id:desc', '&sort=type:asc,',
    '&sort=venue:asc&sort=name:asc', '&limit[]=1', '&&limit=2', '&']) {
    assert.throws(() => page(query), InvalidPage)
  }
  assert.throws(() => page('&sort=name:asc', 'tickets'), InvalidPage)
  assert.throws(() => parsePage('artists', undefined, '/api/artists?limit=1'), InvalidPage)
  assert.throws(() => parsePage('artists', 'x', '/api/artists/x?page=1'), InvalidPage)
})

test('cursor binds the full order and collection and survives page size changes', () => {
  const sort = '&sort=type:desc,name:asc,date:asc,venue:desc'
  const key = Buffer.alloc(1024, 5)
  key.set([1, 4, 0], 1021)
  const anchor = { id: 'a'.repeat(1500), name: key, venue: key, type: 'concert', date: '2024-02-29' }
  const token = pageResponse(page(sort), [], true, anchor).pagination.nextCursor
  assert.ok(token.length <= 5000)
  assert.deepEqual(page(sort + '&limit=1&cursor=' + token).anchor, anchor)
  for (const bad of [token.slice(1), token.slice(0, -2), token + '=', token + 'AA', 'x'.repeat(5001)]) {
    assert.throws(() => page(sort + '&cursor=' + bad), InvalidPage)
  }
  assert.throws(() => page('&cursor=' + token), InvalidPage)
  const artists = page('', 'artists')
  const id = 'é ?🎵'
  const cursor = pageResponse(artists, [{ id }], true).pagination.nextCursor
  assert.deepEqual(page('&cursor=' + cursor, 'artists').anchor, { id })
  assert.throws(() => page('&cursor=' + cursor, 'tickets'), InvalidPage)
  assert.deepEqual(pageResponse(artists, [], false), {
    items: [], pagination: { hasMore: false, nextCursor: null },
  })
})

test('reject invalid ordering values even in canonical envelopes', () => {
  const request = page('&sort=name:asc,date:asc,type:desc')
  const valid = { id: 'abc', date: '2024-01-01', type: 'festival', name: Buffer.from([1, 0]) }
  for (const change of [{ id: 'a/b' }, { date: '2024-02-31' }, { type: 'other' },
    { name: Buffer.from([1, 0, 3]) }, { name: Buffer.alloc(1025, 1) }]) {
    const token = pageResponse(request, [], true, { ...valid, ...change }).pagination.nextCursor
    assert.throws(() => page('&sort=name:asc,date:asc,type:desc&cursor=' + token), InvalidPage)
  }
})

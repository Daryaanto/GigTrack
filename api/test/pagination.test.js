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

function page(query, collection = 'artists') {
  return parsePage(collection, undefined, '/api/' + collection + '?page=1' + query)
}

test('page sizes, resources and parameters are strict', () => {
  assert.equal(page('').limit, 20)
  assert.throws(() => page('', 'events'), InvalidPage)
  for (const limit of [1, 20, 99, 100]) assert.equal(page('&limit=' + limit).limit, limit)
  for (const limit of ['', '0', '-1', '01', '101', '1.1', 'abc', '1e1', '+2', '1%00']) {
    assert.throws(() => page('&limit=' + limit), InvalidPage)
  }
  for (const query of ['&page=1', '&limit=1&%6cimit=2', '&cursor=', '&sort=', '&unknown=1',
    '&sort=date:asc', '&limit[]=1', '&&limit=2', '&']) {
    assert.throws(() => page(query), InvalidPage)
  }
  assert.throws(() => page('&sort=name:asc', 'tickets'), InvalidPage)
  assert.throws(() => parsePage('artists', undefined, '/api/artists?limit=1'), InvalidPage)
  assert.throws(() => parsePage('artists', 'x', '/api/artists/x?page=1'), InvalidPage)
})

test('cursor binds the collection and survives page size changes', () => {
  for (const resource of ['artists', 'tickets']) {
    const other = resource === 'artists' ? 'tickets' : 'artists'
    const request = page('', resource)
    for (const id of ['a'.repeat(1500), '? ???']) {
      const cursor = pageResponse(request, [{ id }], true).pagination.nextCursor
      assert.deepEqual(page('&limit=1&cursor=' + cursor, resource).anchor, { id })
      assert.throws(() => page('&cursor=' + cursor, other), InvalidPage)
      for (const bad of [cursor.slice(1), cursor.slice(0, -2), cursor + '=', cursor + 'AA', 'x'.repeat(2021)]) {
        assert.throws(() => page('&cursor=' + bad, resource), InvalidPage)
      }
    }
    for (const id of ['a/b', '..', '__reserved__']) {
      const token = pageResponse(request, [{ id }], true).pagination.nextCursor
      assert.throws(() => page('&cursor=' + token, resource), InvalidPage)
    }
    assert.deepEqual(pageResponse(request, [], false), {
      items: [], pagination: { hasMore: false, nextCursor: null },
    })
  }
})

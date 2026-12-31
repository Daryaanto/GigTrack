import assert from 'node:assert/strict'
import test from 'node:test'
import { Timestamp } from 'firebase-admin/firestore'
import { InvalidPage, pageResponse, parsePage } from '../src/pagination.js'
import { readRecords } from '../src/read-records.js'

test('bounded artist queries resume after the last visible ID and skip projecting lookahead', async () => {
  const calls = []
  const docs = ['a', 'b', 'c', 'd'].map(id => ({ id, get: () => id, data: () => ({ name: id }) }))
  const orders = []
  const db = {
    collection(name) {
      assert.equal(name, 'artists')
      let start = 0
      let cap
      return {
        orderBy(field, direction) {
          orders.push([field.toString(), direction])
          return this
        },
        startAfter(value, id) {
          assert.equal(value, 'b')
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
  const fetchPage = query => readRecords('artists', undefined, page('&sort=name-asc&limit=2' + query), { db })
  const first = await fetchPage('')
  assert.deepEqual(first.items.map(row => row.id), ['a', 'b'])
  const last = await fetchPage('&cursor=' + first.pagination.nextCursor)
  assert.deepEqual(last.items.map(row => row.id), ['c', 'd'])
  assert.deepEqual(last.pagination, { hasMore: false, nextCursor: null })
  assert.deepEqual(calls, [[0, 3], [2, 3]])
  assert.deepEqual(orders, Array(2).fill([['name', 'asc'], ['__name__', 'asc']]).flat())
  docs[0].get = () => 'é'.repeat(751)
  await assert.rejects(fetchPage(''), /Invalid stored order value/)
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
    '&sort=date:asc', '&sort=constructor', '&sort=NEWEST', '&sort=name-asc&%73ort=name-desc',
    '&sort=price-desc', '&limit[]=1', '&&limit=2', '&']) {
    assert.throws(() => page(query), InvalidPage)
  }
  assert.throws(() => page('&sort=name:asc', 'tickets'), InvalidPage)
  assert.throws(() => parsePage('artists', undefined, '/api/artists?limit=1'), InvalidPage)
  assert.throws(() => parsePage('artists', 'x', '/api/artists/x?page=1'), InvalidPage)
})

function token(...parts) {
  return Buffer.concat(parts.flatMap(part => {
    const bytes = Buffer.from(part)
    const length = Buffer.alloc(2)
    length.writeUInt16BE(bytes.length)
    return [length, bytes]
  })).toString('base64url')
}

test('T4 typed cursor binds collection and order across limit changes', () => {
  for (const [resource, sort, value] of [
    ['artists', 'newest', new Timestamp(-1, 999999999)],
    ['tickets', 'newest', new Timestamp(0, 0)],
    ['artists', 'name-asc', ''],
    ['artists', 'name-desc', 'é'.repeat(750)],
    ['tickets', 'price-asc', 0],
    ['tickets', 'price-desc', 1.2e-10],
  ]) {
    const request = page('&sort=' + sort, resource)
    for (const id of ['a'.repeat(1500), '? ???']) {
      const anchor = { id, value }
      const cursor = pageResponse(request, [{ id }], true, anchor).pagination.nextCursor
      assert.ok(cursor.length <= 5000)
      const resume = '&limit=1&cursor=' + cursor
      assert.deepEqual(page(resume + '&sort=' + sort, resource).anchor, anchor)
      if (sort === 'newest') {
        assert.deepEqual(page(resume, resource).anchor, anchor)
        assert.throws(() => page(resume, resource === 'artists' ? 'tickets' : 'artists'), InvalidPage)
      } else {
        assert.throws(() => page(resume, resource), InvalidPage)
        const opposite = sort.endsWith('asc') ? sort.replace('asc', 'desc') : sort.replace('desc', 'asc')
        assert.throws(() => page(resume + '&sort=' + opposite, resource), InvalidPage)
      }
      for (const bad of [cursor.slice(1), cursor.slice(0, -2), cursor + '=', cursor + 'AA', 'x'.repeat(5001)]) {
        assert.throws(() => page('&sort=' + sort + '&cursor=' + bad, resource), InvalidPage)
      }
    }
    assert.deepEqual(pageResponse(request, [], false), {
      items: [], pagination: { hasMore: false, nextCursor: null },
    })
  }
})

test('T4 rejects obsolete bindings, invalid UTF-8, segment errors and noncanonical values', () => {
  const name = 'v2/artists/name-asc/'
  const invalid = Buffer.from([0xff])
  for (const cursor of [
    token('v1/artists/', 'id'), token(name, 'id'), token(name, 'id', 'x', ''),
    token(name, 'id', invalid), token(name, 'id', 'é'.repeat(751)),
    ...['', 'a/b', '..', '__reserved__', 'x'.repeat(1501), invalid].map(id => token(name, id, 'x')),
  ]) assert.throws(() => page('&sort=name-asc&cursor=' + cursor), InvalidPage)

  for (const value of ['', '{}', 'true', 'null', '[]', '"2"', '1e500', '1.0', ' 2', '-0', 'bad']) {
    const cursor = token('v2/tickets/price-asc/', 'a', value)
    assert.throws(() => page('&sort=price-asc&cursor=' + cursor, 'tickets'), InvalidPage)
  }
  for (const value of ['', '{}', 'null', '[1]', '[0,0,1]', '[0,"1"]', '[0.5,0]', '[0,0.5]',
    '[253402300800,0]', '[-62135596801,0]', '[0,-1]', '[0,1000000000]', '[0, 0]', '[0,-0]']) {
    const cursor = token('v2/artists/newest/', 'a', value)
    assert.throws(() => page('&cursor=' + cursor), InvalidPage)
  }
})

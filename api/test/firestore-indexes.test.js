import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { indexFile } from '../scripts/generate-firestore-indexes.js'

test('versioned indexes cover both type partitions and the independent Dashboard preview', () => {
  const file = readFileSync(new URL('../../firestore.indexes.json', import.meta.url), 'utf8')
  assert.equal(file.replaceAll('\r\n', '\n'), indexFile())
  assert.ok(file.trim().split('\n').length <= 95)
  const { indexes, fieldOverrides } = JSON.parse(file)
  assert.equal(indexes.length, 80)
  assert.equal(new Set(indexes.map(entry => JSON.stringify(entry.fields))).size, 80)
  const counts = [0, 0, 0, 0]
  for (const { collectionGroup, queryScope, fields } of indexes) {
    assert.equal(collectionGroup, 'events')
    assert.equal(queryScope, 'COLLECTION')
    assert.deepEqual(fields.slice(-2), ['orderIdFirst', 'orderIdLast']
      .map(fieldPath => ({ fieldPath, order: 'ASCENDING' })))
    if (fields[0].fieldPath !== 'type') {
      assert.deepEqual(fields.slice(0, -2), [{ fieldPath: 'date', order: 'ASCENDING' }])
      continue
    }
    assert.equal(fields[0].order, 'ASCENDING')
    const body = fields.slice(1, -2)
    counts[body.length]++
    assert.equal(new Set(body.map(field => field.fieldPath)).size, body.length)
    for (const { fieldPath, order } of body) {
      assert.ok(['date', 'orderName', 'orderVenue'].includes(fieldPath))
      assert.ok(['ASCENDING', 'DESCENDING'].includes(order))
    }
  }
  assert.deepEqual(counts, [1, 6, 24, 48])
  assert.equal(fieldOverrides.length, 5)
  assert.ok(fieldOverrides.every(field => field.fieldPath.startsWith('order') && !field.indexes.length))
})

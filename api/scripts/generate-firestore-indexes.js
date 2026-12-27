import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { partitionOrder } from '../src/event-page.js'

function* permutations(fields, order = []) {
  yield order
  for (const field of fields) {
    const rest = fields.filter(value => value !== field)
    for (const direction of ['asc', 'desc']) {
      yield* permutations(rest, [...order, { field, direction }])
    }
  }
}

function index(order) {
  return {
    collectionGroup: 'events',
    queryScope: 'COLLECTION',
    fields: order.map(([fieldPath, direction]) => ({
      fieldPath, order: direction === 'asc' ? 'ASCENDING' : 'DESCENDING',
    })),
  }
}

export function indexFile() {
  const indexes = []
  for (const criteria of permutations(['date', 'name', 'venue'])) {
    indexes.push(index([['type', 'asc'], ...partitionOrder(criteria)]))
  }
  indexes.push(index(partitionOrder([{ field: 'date', direction: 'asc' }])))
  const overrides = ['orderName', 'orderVenue', 'orderIdFirst', 'orderIdLast', 'orderVersion']
    .map(fieldPath => ({ collectionGroup: 'events', fieldPath, indexes: [] }))
  const lines = entries => entries.map(entry => '    ' + JSON.stringify(entry)).join(',\n')
  return '{\n  "indexes": [\n' + lines(indexes) +
    '\n  ],\n  "fieldOverrides": [\n' + lines(overrides) + '\n  ]\n}\n'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('../../firestore.indexes.json', import.meta.url), indexFile())
}

import { isDeepStrictEqual } from 'node:util'
import { FieldValue } from 'firebase-admin/firestore'

export function matchesSeed({ createdAt, ...stored }, generated) {
  return isDeepStrictEqual(stored, generated)
}

export function createSeedRecord(batch, ref, data) {
  batch.create(ref, { ...data, createdAt: FieldValue.serverTimestamp() })
}

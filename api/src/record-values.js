import { Timestamp } from 'firebase-admin/firestore'

export function formatCreatedAt(value) {
  if (!(value instanceof Timestamp)) return null
  const second = new Date(value.seconds * 1000).toISOString().slice(0, 19)
  return second + '.' + String(value.nanoseconds).padStart(9, '0') + 'Z'
}

export function isValidId(id) {
  return typeof id === 'string' && id.length > 0 && id.isWellFormed() &&
    Buffer.byteLength(id) <= 1500 && !id.includes('/') &&
    id !== '.' && id !== '..' && !/^__.*__$/s.test(id)
}

export function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

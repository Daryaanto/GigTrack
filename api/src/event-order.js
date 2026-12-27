import { createRequire } from 'node:module'
import { dirname, isAbsolute, join } from 'node:path'
import { CatalogError } from './catalog-validation.js'

const require = createRequire(import.meta.url)
let profile

export function eventOrderMode(env = process.env) {
  const mode = env.EVENT_ORDER_MODE ?? 'legacy'
  if (!['legacy', 'key-writing', 'ready'].includes(mode)) throw new Error('Invalid event order mode')
  return mode
}

function checkVersion(bytes, expected) {
  if (!bytes.equals(Buffer.from(expected))) throw new Error('Incompatible ICU profile')
}

function loadProfile(path) {
  const koffi = require('koffi')
  const commonName = process.platform === 'win32' ? 'icuuc74.dll' : 'libicuuc.so.74'
  const common = koffi.load(join(dirname(path), commonName))
  const version = Buffer.alloc(4)
  common.func('void u_getVersion_74(_Out_ uint8_t *version)')(version)
  checkVersion(version, [74, 2, 0, 0])

  const library = koffi.load(path)
  const open = library.func('void *ucol_open_74(const char *locale, _Inout_ int32_t *error)')
  const close = library.func('void ucol_close_74(void *collator)')
  const set = library.func(
    'void ucol_setAttribute_74(void *collator, int32_t attr, int32_t value, _Inout_ int32_t *error)')
  const sortKey = library.func(
    'int32_t ucol_getSortKey_74(void *collator, const uint16_t *input, int32_t length, _Out_ uint8_t *result, int32_t capacity)')
  const error = new Int32Array(1)
  const collator = open('en', error)
  if (!collator || error[0] > 0) throw new Error('Cannot open English collator')

  function key(value, field) {
    const bytes = Buffer.alloc(1024)
    const length = sortKey(collator, Buffer.from(value, 'utf16le'), value.length, bytes, bytes.length)
    if (length <= 0) throw new Error('Cannot generate sort key')
    if (length > bytes.length) throw new CatalogError(400, field + ' exceeds the 1024-byte sort key limit')
    return bytes.subarray(0, length)
  }

  try {
    // ICU ucol.h constants for normalization on, case level off and secondary strength.
    for (const [attribute, value] of [[4, 17], [3, 16], [5, 1]]) {
      error[0] = 0
      set(collator, attribute, value, error)
      if (error[0] > 0) throw new Error('Cannot configure English collator')
    }
    library.func('void ucol_getVersion_74(void *collator, _Out_ uint8_t *version)')(collator, version)
    checkVersion(version, [153, 121, 0, 0])
    if (!key('A').equals(key('a')) || key('a').compare(key('á')) >= 0 ||
        key('\u{13430}').compare(key('\u{113e1}')) >= 0) {
      throw new Error('Event collation mismatch')
    }
  } catch (error) {
    close(collator)
    throw error
  }
  process.once('exit', () => close(collator))
  return { path, key }
}

export function eventCollation(env = process.env) {
  if (eventOrderMode(env) === 'legacy') return null
  const path = env.EVENT_ORDER_ICU_LIBRARY
  if (!path || !isAbsolute(path)) throw new Error('Missing ICU path')
  profile ??= loadProfile(path)
  if (profile.path !== path) throw new Error('Restart to change ICU library')
  return profile.key
}

export function idKeys(id) {
  const bytes = Buffer.from(id, 'utf16le').swap16()
  return { orderIdFirst: bytes.subarray(0, 1500), orderIdLast: bytes.subarray(1500) }
}

export function eventKeys(id, record, env = process.env) {
  const key = eventCollation(env)
  if (!key) return {}
  return {
    orderVersion: 1,
    orderName: key(record.name, 'name'),
    orderVenue: key(record.venue, 'venue'),
    ...idKeys(id),
  }
}

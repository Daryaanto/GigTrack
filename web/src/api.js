import { validId, validRecord } from './catalogRecords.js'

const resources = new Set(['artists', 'events', 'tickets'])

function requestPath(resource, id) {
  if (resource === 'admin' && id === undefined) return '/api/auth/admin'
  if (!resources.has(resource)) throw new TypeError('Invalid API resource')
  const path = '/api/' + resource
  if (id === undefined) return path
  if (!validId(id)) throw new TypeError('Invalid API record ID')
  return path + '/' + encodeURIComponent(id)
}

export async function apiGet(auth, resource, { id, signal } = {}) {
  return send(auth, resource, { id, signal })
}

export function dashboardGet(auth, today, signal) {
  return send(auth, 'dashboard', { today, signal })
}

export function catalogPage(auth, resource, sort, cursor, signal) {
  if (!resources.has(resource)) throw new TypeError('Invalid catalog resource')
  const query = new URLSearchParams({ page: '1', limit: '20' })
  if (sort) query.set('sort', sort)
  if (cursor) query.set('cursor', cursor)
  return send(auth, resource, { query, signal })
}

export async function apiWrite(auth, resource, { method, id, body, signal, active } = {}) {
  if (!resources.has(resource) || !['POST', 'PATCH', 'DELETE'].includes(method)) {
    throw new TypeError('Invalid catalog operation')
  }
  if (method === 'POST' ? id !== undefined : !validId(id) || !id.trim()) {
    throw new TypeError('Invalid API record ID')
  }
  if (method === 'DELETE' ? body !== undefined :
    !body || Object.getPrototypeOf(body) !== Object.prototype ||
    !Object.keys(body).length || Object.hasOwn(body, 'id')) {
    throw new TypeError('Invalid catalog body')
  }
  return send(auth, resource, { method, id, body, signal, active })
}

async function send(auth, resource, { method, id, body, signal, active, today, query }) {
  const path = today !== undefined
    ? '/api/dashboard?today=' + encodeURIComponent(today)
    : requestPath(resource, id) + (query ? '?' + query : '')
  const generation = auth.generation
  const stale = () => signal?.aborted || generation !== auth.generation
  function blocked() {
    if (stale()) return { kind: 'cancelled' }
    if (!auth.signedIn) return { kind: 'session' }
    if (method && (auth.admin !== true || auth.rolePending)) return { kind: 'forbidden' }
  }

  const initial = blocked()
  if (initial) return initial
  let token
  try {
    token = await auth.token()
    if (method && !stale()) await auth.initialize()
  } catch {
    return blocked() ?? { kind: 'session' }
  }
  const denied = blocked()
  if (denied) return denied
  if (!token) return { kind: 'session' }
  if (active && !active()) return { kind: 'cancelled' }

  async function failedRequest(kind) {
    // A temporary claim refresh cannot establish whether a dispatched write committed.
    if (method && !stale() && auth.rolePending) {
      try {
        await auth.initialize()
      } catch {
        return { kind: stale() ? 'cancelled' : 'session' }
      }
    }
    return blocked() ?? { kind }
  }

  try {
    const options = {
      signal, mode: 'same-origin', redirect: 'error',
      headers: { Authorization: 'Bearer ' + token }
    }
    if (method) options.method = method
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json'
      options.body = JSON.stringify(body)
    }
    let response
    try {
      response = await fetch(path, options)
    } catch {
      return failedRequest(method ? 'network' : 'error')
    }
    if (method && !stale() && auth.rolePending) await auth.initialize()
    const obsolete = blocked()
    if (obsolete) return obsolete
    const { status } = response
    if (status === 401) return { kind: 'session' }
    if (status === 403) return { kind: 'forbidden' }
    if (status === 503 && (today !== undefined || (query && resource === 'events'))) {
      const data = await response.json()
      if (data?.error === 'Event ordering unavailable') return blocked() ?? { kind: 'legacy' }
    }
    if (status === 404 && id !== undefined) return { kind: 'missing' }
    if (method && status === 400) return { kind: 'invalid' }
    if (method && status === 409) return { kind: 'conflict' }
    if (method && (status === 500 || status === 503)) return { kind: 'service' }
    if (!response.ok) return { kind: 'error' }
    if (method === 'DELETE') return { kind: status === 204 ? 'success' : 'error' }
    if (method && status !== (method === 'POST' ? 201 : 200)) return { kind: 'error' }

    const data = await response.json()
    if (method && !stale() && auth.rolePending) await auth.initialize()
    const changed = blocked()
    if (changed) return changed
    if (method && (!validRecord(resource, data) || !data.id.trim() ||
        (method === 'PATCH' && data.id !== id))) return { kind: 'error' }
    return { kind: 'success', data }
  } catch {
    return failedRequest('error')
  }
}

const resources = new Set(['artists', 'events', 'tickets'])

function requestPath(resource, id) {
  if (resource === 'admin' && id === undefined) return '/api/auth/admin'
  if (!resources.has(resource)) throw new TypeError('Invalid API resource')
  const path = '/api/' + resource
  if (id === undefined) return path
  if (typeof id !== 'string' || !id || !id.isWellFormed() ||
      id === '.' || id === '..' || id.includes('/')) {
    throw new TypeError('Invalid API record ID')
  }
  return path + '/' + encodeURIComponent(id)
}

export async function apiGet(auth, resource, { id, signal } = {}) {
  const path = requestPath(resource, id)
  const generation = auth.generation
  const stale = () => signal?.aborted || generation !== auth.generation
  if (stale()) return { kind: 'cancelled' }
  if (!auth.signedIn) return { kind: 'session' }

  let token
  try {
    token = await auth.token()
  } catch {
    return { kind: stale() ? 'cancelled' : 'session' }
  }
  if (stale()) return { kind: 'cancelled' }
  if (!auth.signedIn || !token) return { kind: 'session' }

  try {
    const response = await fetch(path, {
      signal,
      mode: 'same-origin',
      redirect: 'error',
      headers: { Authorization: 'Bearer ' + token }
    })
    if (stale()) return { kind: 'cancelled' }
    if (response.status === 401) return { kind: 'session' }
    if (response.status === 403) return { kind: 'forbidden' }
    if (response.status === 404 && id !== undefined) return { kind: 'missing' }
    if (!response.ok) return { kind: 'error' }
    const data = await response.json()
    return stale() ? { kind: 'cancelled' } : { kind: 'success', data }
  } catch {
    return { kind: stale() ? 'cancelled' : 'error' }
  }
}

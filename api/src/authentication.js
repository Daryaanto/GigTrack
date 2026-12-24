import { serverAuth } from './firebase-admin.js'

const credentialErrors = new Set([
  'auth/argument-error',
  'auth/invalid-id-token',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/user-disabled',
  'auth/user-not-found'
])

function unauthorized(res) {
  return res.set('WWW-Authenticate', 'Bearer').status(401).json({ error: 'Unauthorized' })
}

function verifyToken(token) {
  return serverAuth().verifyIdToken(token)
}

export function createAuthentication(verify = verifyToken) {
  return async function authenticate(req, res, next) {
    // Node's normalized headers can silently discard duplicate Authorization fields.
    const values = req.headersDistinct.authorization
    if (values?.length !== 1) return unauthorized(res)
    const match = /^Bearer +([a-z0-9._~+/-]+=*)$/i.exec(values[0])
    if (!match) return unauthorized(res)

    try {
      const claims = await verify(match[1])
      if (typeof claims?.uid !== 'string' || !claims.uid.trim()) return unauthorized(res)
      req.auth = { uid: claims.uid, admin: claims.admin === true }
    } catch (error) {
      if (credentialErrors.has(error?.code)) return unauthorized(res)
      return res.status(503).json({ error: 'Authentication unavailable' })
    }
    next()
  }
}

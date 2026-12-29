import { Router, json } from 'express'
import { requireAdmin } from './authorization.js'
import { CatalogError, validWriteId } from './catalog-validation.js'
import { writeRecord } from './write-records.js'

const parseJson = json({ limit: '1mb' })

function parseBody(req, res, next) {
  if (req.method === 'DELETE') {
    // JSON middleware skips untyped bodies. Check framing before any parser.
    if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] ?? 0) > 0) {
      return res.status(400).json({ error: 'DELETE must have no body' })
    }
    return next()
  }
  if (!req.is('application/json')) {
    return res.status(400).json({ error: 'An application/json body is required' })
  }
  parseJson(req, res, error => {
    if (error) return res.status(400).json({ error: 'Invalid or oversized JSON body' })
    next()
  })
}

export function createWriteRouter(authenticate, write = writeRecord) {
  if (typeof authenticate !== 'function') throw new TypeError('Authentication required')
  const router = Router()
  for (const collection of ['artists', 'events', 'tickets']) {
    const path = `/api/${collection}`
    // No captures. Express must not decode malformed IDs before both guards.
    const detail = new RegExp('^' + path + '(?:/[^/]+)?/?$', 'i')
    async function mutate(req, res) {
      let id
      if (req.method !== 'POST') {
        try {
          id = decodeURIComponent(req.path.slice(path.length + 1).replace(/\/$/, ''))
        } catch {
          return res.status(400).json({ error: 'Invalid ID' })
        }
        if (!validWriteId(id)) return res.status(400).json({ error: 'Invalid ID' })
      }

      try {
        const { record, version } = await write(collection, req.method, id, req.body)
        res.set('Catalog-Version', String(version))
        if (req.method === 'DELETE') return res.status(204).end()
        return res.status(req.method === 'POST' ? 201 : 200).json(record)
      } catch (error) {
        if (error instanceof CatalogError) {
          return res.status(error.status).json({ error: error.message })
        }
        return res.status(500).json({ error: 'Write failed' })
      }
    }
    router.post(path, authenticate, requireAdmin, parseBody, mutate)
    router.patch(detail, authenticate, requireAdmin, parseBody, mutate)
    router.delete(detail, authenticate, requireAdmin, parseBody, mutate)
  }
  return router
}

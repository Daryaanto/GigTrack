import { parsePage, InvalidPage } from './pagination.js'
import { eventOrderMode } from './event-order.js'
import { readDashboard } from './dashboard.js'
import { isCalendarDate } from './record-values.js'
import { Router } from 'express'
import { isValidId, readRecords } from './read-records.js'

async function boundedRead(read, timeoutMs) {
  let timer
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Read timeout')), timeoutMs)
    })
    return await Promise.race([read(), deadline])
  } finally {
    clearTimeout(timer)
  }
}

export function createReadRouter(authenticate, read = readRecords, timeoutMs = 10_000) {
  if (typeof authenticate !== 'function') throw new TypeError('Authentication required')
  const router = Router()
  router.get('/api/dashboard', authenticate, async (req, res) => {
    const { today } = req.query
    if (Object.keys(req.query).length !== 1 || !isCalendarDate(today)) {
      return res.status(400).json({ error: 'Invalid dashboard date' })
    }
    if (eventOrderMode() !== 'ready') {
      return res.status(503).json({ error: 'Event ordering unavailable' })
    }
    try {
      res.set('Cache-Control', 'no-store').json(await boundedRead(() => readDashboard(today), timeoutMs))
    } catch {
      res.status(500).json({ error: 'Read failed' })
    }
  })
  for (const collection of ['artists', 'events', 'tickets']) {
    const path = `/api/${collection}`
    // Avoid Express decoding a malformed route parameter before authentication.
    const matched = new RegExp('^' + path + '(?:/[^/]+)?/?$', 'i')
    router.get(matched, authenticate, async (req, res) => {
      const segment = req.path.slice(path.length + 1).replace(/\/$/, '')
      const id = segment ? decodeURIComponent(segment) : undefined
      if (id !== undefined && !isValidId(id)) {
        return res.status(400).json({ error: 'Invalid ID' })
      }

      try {
        const page = parsePage(collection, id, req.originalUrl)
        if (page && collection === 'events' && eventOrderMode() !== 'ready') {
          return res.status(503).json({ error: 'Event ordering unavailable' })
        }
        const result = await boundedRead(() => read(collection, id, page), timeoutMs)
        if (result === null) {
          return res.status(404).json({ error: 'Record not found' })
        }
        return res.json(result)
      } catch (error) {
        if (error instanceof InvalidPage) {
          return res.status(400).json({ error: 'Invalid pagination' })
        }
        return res.status(500).json({ error: 'Read failed' })
      }
    })
  }

  router.use((error, req, res, next) => {
    if (error instanceof URIError) {
      return res.status(400).json({ error: 'Invalid ID' })
    }
    next(error)
  })
  return router
}

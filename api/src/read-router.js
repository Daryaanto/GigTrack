import { Router } from 'express'
import { isValidId, readRecords } from './read-records.js'

async function boundedRead(read, collection, id, timeoutMs) {
  let timer
  try {
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Read timeout')), timeoutMs)
    })
    return await Promise.race([read(collection, id), deadline])
  } finally {
    clearTimeout(timer)
  }
}

export function createReadRouter(read = readRecords, timeoutMs = 10_000) {
  const router = Router()
  for (const collection of ['artists', 'events', 'tickets']) {
    const path = `/api/${collection}`
    router.get([path, `${path}/:id`], async (req, res) => {
      const { id } = req.params
      if (id !== undefined && !isValidId(id)) {
        return res.status(400).json({ error: 'Invalid ID' })
      }

      try {
        const result = await boundedRead(read, collection, id, timeoutMs)
        if (result === null) {
          return res.status(404).json({ error: 'Record not found' })
        }
        return res.json(result)
      } catch {
        return res.status(500).json({ error: 'Read failed' })
      }
    })
  }

  router.use((error, req, res, next) => {
    if (error instanceof URIError && error.status === 400) {
      return res.status(400).json({ error: 'Invalid ID' })
    }
    next(error)
  })
  return router
}

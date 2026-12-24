import express from 'express'
import { logRequest } from './request-logging.js'
import { createReadRouter } from './read-router.js'
import { createAuthentication } from './authentication.js'
import { requireAdmin } from './authorization.js'

const app = express()

app.use(logRequest)

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true })
})

app.get('/api/auth/admin', createAuthentication(), requireAdmin, (req, res) => {
  res.set('Cache-Control', 'no-store').json({ admin: true })
})

app.use(createReadRouter())

export default app

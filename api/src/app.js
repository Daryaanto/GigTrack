import express from 'express'
import { logRequest } from './request-logging.js'
import { createReadRouter } from './read-router.js'
import { createWriteRouter } from './write-router.js'
import { createAuthentication } from './authentication.js'
import { requireAdmin } from './authorization.js'

const app = express()

app.use(logRequest)

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true })
})

const authenticate = createAuthentication()
app.get('/api/auth/admin', authenticate, requireAdmin, (req, res) => {
  res.set('Cache-Control', 'no-store').json({ admin: true })
})

app.use(createReadRouter(authenticate))
app.use(createWriteRouter(authenticate))

export default app

import express from 'express'
import { logRequest } from './request-logging.js'
import { createReadRouter } from './read-router.js'

const app = express()

app.use(logRequest)

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true })
})

app.use(createReadRouter())

export default app

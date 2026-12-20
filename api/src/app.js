import express from 'express'
import { logRequest } from './request-logging.js'

const app = express()

app.use(logRequest)

app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true })
})

export default app

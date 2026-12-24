import app from './app.js'
import { port } from './config.js'

if (!process.exitCode) {
  app.listen(port, '127.0.0.1')
}

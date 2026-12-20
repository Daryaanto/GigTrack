import app from './app.js'
import { port } from './config.js'

if (port !== undefined) {
  app.listen(port, '127.0.0.1')
}

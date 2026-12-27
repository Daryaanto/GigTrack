import { firebaseSettings } from './firebase-admin.js'
import { eventCollation } from './event-order.js'

export function parsePort(value) {
  if (value === undefined) return 3000
  if (!/^[0-9]+$/.test(value)) return undefined

  const port = Number(value)
  return port >= 1 && port <= 65535 ? port : undefined
}

export const port = parsePort(process.env.PORT)

if (port === undefined) {
  console.error('PORT must be an integer from 1 to 65535')
  process.exitCode = 1
} else {
  try {
    firebaseSettings(process.env)
  } catch {
    console.error('Invalid Firebase configuration')
    process.exitCode = 1
  }
  if (!process.exitCode) {
    try {
      eventCollation()
    } catch {
      console.error('Invalid event ordering configuration')
      process.exitCode = 1
    }
  }
}

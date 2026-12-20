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
}

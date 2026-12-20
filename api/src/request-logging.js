export function logRequest(req, res, next) {
  const started = performance.now()
  const { method, path } = req

  res.once('finish', () => {
    const status = res.statusCode
    const durationMs = performance.now() - started
    console.log(JSON.stringify({ method, path, status, durationMs }))
  })

  next()
}

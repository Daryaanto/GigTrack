export function requireAdmin(req, res, next) {
  if (req.auth?.admin !== true) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  next()
}

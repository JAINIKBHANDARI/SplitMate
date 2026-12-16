// Only trust the published frontend and explicitly configured browser origins.
// A separate installation can replace the default with its own FRONTEND_URL.
function browserOrigins(env = process.env) {
  const configured = env.ALLOWED_ORIGINS?.trim() || env.FRONTEND_URL?.trim()
  const defaults = ['https://getsplitmate.vercel.app']
  if (!env.RENDER && env.NODE_ENV !== 'production') {
    for (const port of [5173, 4173]) {
      defaults.push('http://localhost:' + port, 'http://127.0.0.1:' + port)
    }
  }
  if (!configured) return defaults
  return configured
    .split(',')
    .filter((s) => s.trim())
    .map((value) => {
      const url = new URL(value.trim())
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
        throw new Error('Set FRONTEND_URL or ALLOWED_ORIGINS to HTTP(S) frontend origins.')
      }
      return url.origin
    })
}

module.exports = browserOrigins

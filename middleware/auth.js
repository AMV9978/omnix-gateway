const VALID_API_KEYS = new Set([process.env.API_KEY])

function requireApiKey(req, res, next) {
  const apiKey = req.headers['x-api-key']

  if (!apiKey || !VALID_API_KEYS.has(apiKey)) {
    return res.status(401).json({ error: 'Unauthorized: valid API key required' })
  }

  next()
}

module.exports = requireApiKey
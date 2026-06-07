function logRequest(req, res, next) {
  const start = Date.now()
  const timestamp = new Date().toISOString()

  res.on('finish', () => {
    const duration = Date.now() - start
    const apiKey = req.headers['x-api-key'] || 'none'
    const keyId = apiKey === 'none' ? 'none' : apiKey.slice(0, 8) + '...'

    console.log(
      `[${timestamp}] ${req.method} ${req.path} | key: ${keyId} | ${res.statusCode} | ${duration}ms`
    )
  })

  next()
}

module.exports = logRequest
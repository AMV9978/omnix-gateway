const REQUIRED_FIELDS = {
  '/api/abuseipdb': ['ip'],
  '/api/shodan': ['ip'],
  '/api/crt': ['domain'],
  '/api/hunter': ['domain'],
  '/api/whois': ['domain'],
  '/api/breach': ['email'],
  '/api/github': ['username'],
  '/api/phone': ['phone'],
  '/api/virustotal': ['query', 'type']
}
function validateInput(req, res, next) {
  const required = REQUIRED_FIELDS[req.path]

  if (!required) {
    return res.status(404).json({ error: 'Unknown endpoint' })
  }

  const missing = required.filter(field => !req.body[field])

  if (missing.length > 0) {
    return res.status(400).json({
      error: `Missing required field(s): ${missing.join(', ')}`
    })
  }

  next()
}

module.exports = validateInput
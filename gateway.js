require('dotenv').config()

const express = require('express')
const requireApiKey = require('./middleware/auth')
const limiter = require('./middleware/rateLimit')
const logRequest = require('./middleware/logger')
const validateInput = require('./middleware/validate')

const app = express()
const PORT = process.env.PORT || 3001
app.use(express.json())
app.use(logRequest)
const ENDPOINTS = [
  'abuseipdb', 'shodan', 'crt', 'hunter', 'whois',
  'breach', 'github', 'phone', 'virustotal'
]

ENDPOINTS.forEach(name => {
  app.post(`/api/${name}`,
    requireApiKey,
    limiter,
    validateInput,
    (req, res) => {
      res.json({
        gateway: 'OMNIX Gateway',
        endpoint: `/api/${name}`,
        status: 'passed all middleware checks',
        received: req.body
      })
    }
  )
})
app.get('/health', (req, res) => {
  res.json({ status: 'OMNIX Gateway is running', timestamp: new Date().toISOString() })
})

app.listen(PORT, () => {
  console.log(`OMNIX Gateway running on http://localhost:${PORT}`)
})
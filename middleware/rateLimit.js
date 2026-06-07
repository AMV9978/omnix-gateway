const rateLimit = require('express-rate-limit')
const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30, 
    standardHeaders: true,
    legacyHeaders: false, 
    message: {
        error:'Rate limit exceeded. Maximum 30 requests per minute.'
    }   
    
})

module.exports = limiter
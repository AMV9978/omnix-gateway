# OMNIX API Gateway

A lightweight API gateway built in Node.js and Express that sits in front of the OMNIX threat intelligence platform. It enforces authentication, rate limiting, input validation, and structured request logging as separate middleware layers before any request reaches the underlying API functions.

This project was built to demonstrate, from first principles, the core responsibilities of an enterprise API gateway such as Google Apigee. Each middleware layer maps directly to a corresponding Apigee policy.

## Why a gateway

Without a gateway, an API is an open door. Any caller who discovers the endpoint URL can call it without authentication, without limit, with malformed input, and with no record of having done so. A gateway introduces a controlled entry point that every request must pass through. Requests are checked, throttled, validated, and logged before they reach application logic.

The OMNIX platform calls nine upstream intelligence providers (AbuseIPDB, Shodan, crt.sh, Hunter.io, WhoisJSON, Have I Been Pwned, GitHub, IPQualityScore, and VirusTotal) through its own serverless functions. This gateway wraps those functions with a consistent security and governance layer.

## Architecture

Every request flows through an ordered middleware chain. The order is deliberate: reject as early and as cheaply as possible, and never reveal internal details to an unauthenticated caller.

```
Incoming request
      |
      v
[ express.json ]      parse the request body into req.body
      |
      v
[ logger ]            start timing, record the request when it finishes
      |
      v
[ requireApiKey ]     reject if the x-api-key header is missing or invalid  (401)
      |
      v
[ rateLimit ]         reject if the caller exceeded 30 requests in 60s       (429)
      |
      v
[ validateInput ]     reject if required fields are missing from the body    (400)
      |
      v
[ route handler ]     request reaches the actual function                    (200)
```

## Middleware to Apigee policy mapping

| Middleware file | Responsibility | Apigee equivalent |
| --- | --- | --- |
| `auth.js` | Validates the `x-api-key` header against a set of valid keys. Rejects with 401 if missing or invalid. | Verify API Key policy |
| `rateLimit.js` | Limits each caller to 30 requests per 60 second window. Returns 429 when exceeded. | Quota / Spike Arrest policy |
| `validate.js` | Checks the request body against a per-endpoint required-field map. Rejects malformed input with 400 before it reaches application logic. | JSON Threat Protection policy |
| `logger.js` | Records timestamp, method, path, partial API key, status code, and response time for every request. | Message Logging policy |

## Security design decisions

**POST for all endpoints.** Every endpoint accepts input in the request body rather than the URL. Sensitive identifiers (IP addresses, emails, domains, phone numbers) never appear in URLs, where they would be exposed in server access logs, browser history, and the HTTP Referer header.

**Authentication first in the chain.** Auth runs before rate limiting and validation. There is no reason to spend work counting requests or inspecting a payload for a caller who has not proven they are allowed in. Rejecting unauthenticated requests first also prevents information leakage: an attacker without a key learns nothing about the API's required fields or internal structure.

**Partial key logging.** The logger records only the first eight characters of the API key followed by an ellipsis. This is enough to identify which key was used during an investigation without writing a working credential into log files that may be read or shipped to other systems.

**Unauthenticated health check.** The `/health` endpoint has no middleware. It exists so that monitoring systems and load balancers can confirm the gateway is alive without credentials. If health checks required authentication and the auth system failed, monitors could not distinguish "gateway down" from "auth down."

## Endpoints

All endpoints accept `POST` with a JSON body and require a valid `x-api-key` header.

| Endpoint | Required fields |
| --- | --- |
| `/api/abuseipdb` | `ip` |
| `/api/shodan` | `ip` |
| `/api/crt` | `domain` |
| `/api/hunter` | `domain` |
| `/api/whois` | `domain` |
| `/api/breach` | `email` |
| `/api/github` | `username` |
| `/api/phone` | `phone` |
| `/api/virustotal` | `query`, `type` |

The `/health` endpoint accepts `GET` and requires no authentication.

## Running locally

```bash
npm install
```

Create a `.env` file in the project root:

```
API_KEY=your_test_key_here
PORT=3001
```

Start the gateway:

```bash
node gateway.js
```

## Testing the middleware chain

Health check (open, no key required):

```bash
curl http://localhost:3001/health
```

Request with no API key (rejected with 401):

```bash
curl -X POST http://localhost:3001/api/abuseipdb \
  -H "Content-Type: application/json" \
  -d '{"ip":"8.8.8.8"}'
```

Request with a valid API key (passes all checks):

```bash
curl -X POST http://localhost:3001/api/abuseipdb \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_test_key_here" \
  -d '{"ip":"8.8.8.8"}'
```

Request with a valid key but a missing required field (rejected with 400):

```bash
curl -X POST http://localhost:3001/api/virustotal \
  -H "Content-Type: application/json" \
  -H "x-api-key: your_test_key_here" \
  -d '{"query":"8.8.8.8"}'
```

## Tech stack

- Node.js
- Express
- express-rate-limit
- dotenv

## Related work

This gateway is part of the OMNIX project, which also includes a full OpenAPI 3.0 specification and a hosted documentation portal at `omnix.angelovasquez.net/docs`.

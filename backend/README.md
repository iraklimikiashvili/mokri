# MOKRI checkout backend (verification only; payments disabled)

The Worker routes only mokri.ge/api/checkout/*. The GitHub Pages frontend stays unchanged except the checkout page. There is no production mock OTP, no payment provider redirect, and no bank credentials.

## Run the tests
Node.js 22+:
```powershell
cd backend
node core.test.mjs
node worker.test.mjs
node --check worker.mjs
node --check ../assets/js/payment.js
```
Core tests inject a fake SMS provider and in-memory storage. HTTP tests check routing, origin, method, content-type, size and configuration guards. These do not replace a real Cloudflare runtime test, concurrency/load tests, external penetration testing, SMS delivery tests or payment sandbox tests.

## Deploy the locked Worker
In a local clone of the repository, install a current supported Wrangler 4 release, authenticate to the Cloudflare account that owns mokri.ge, and ensure the DNS record is proxied. The user must authorize access; no credentials are embedded in the repo.
```powershell
cd backend
npx wrangler@4 login
npx wrangler@4 deploy --config wrangler.toml
curl.exe -i https://mokri.ge/api/checkout/config
```
Expected status 200 and JSON {"ready":false,"verificationOnly":true,"methods":[]}. The payments remain unavailable.

## Generate secrets locally and store in Cloudflare
Generate two independent 32-byte random hex strings using a trusted local CSPRNG, one for ADMIN_TOKEN and one for STATE_HMAC_KEY. Never put them in GitHub, browser JavaScript, or chat. In the backend directory:
```powershell
npx wrangler@4 secret put ADMIN_TOKEN
npx wrangler@4 secret put STATE_HMAC_KEY
```
Use a secrets manager. Rotating STATE_HMAC_KEY invalidates existing lookup keys; do not rotate casually.

## Enable real SMS later
Create Twilio Verify service configured for six-digit SMS and verify actual +995 delivery and geo permissions. In trial mode only verified recipients are allowed. Use a restricted Verify API key where supported.
```powershell
npx wrangler@4 secret put TWILIO_VERIFY_SERVICE_SID
npx wrangler@4 secret put TWILIO_API_KEY_SID
npx wrangler@4 secret put TWILIO_API_KEY_SECRET
```
After provider setup and staging tests, change SMS_ENABLED to "true" in wrangler.toml and deploy. The public config then enables the contact and SMS verification flow, not payment. To disable, set false and redeploy. The service uses a server-generated verification challenge SID and checks the provider approval. It does not generate or store OTP codes locally.

## Order administration (no public admin UI)
POST /api/checkout/admin/order with Authorization: Bearer <ADMIN_TOKEN>, Content-Type: application/json and body {"phone":"+9955XXXXXXXX","amountTetrit":1500}. Use the actual customer's phone number and agreed amount in tetri. Response: a random 64-character orderReference, valid 7 days. Share it securely with the customer. Server validates phone binding and amount; customer-provided amounts are ignored. Do not expose the admin token to clients.
The current verification-only phase validates first name, surname and email but intentionally does not persist those fields. Phone is temporarily stored in the order and session; expired data are deleted by a scheduled alarm. Decide customer record retention/privacy notice before payment launch.

## Security and limitations
- 256-bit opaque sessions, hashed lookup keys with HMAC-SHA-256, Secure/HttpOnly/SameSite=Strict cookies, token rotation after verified OTP.
- Exact host and Origin checks, 4 KiB JSON cap, no CORS, no-store responses, method allowlist, no logging of request payloads.
- 5 minute pending expiry, 15 minute verified expiry, five OTP attempts per session, per-phone/IP/global send limits and 60-second cooldown. Rate limits are conservative fixed windows, not distributed anti-DDoS protection.
- Single durable object serializes state changes, with bounded pending queue and SMS network timeout. Suitable for initial small-volume use, not a load-tested high-availability architecture.
- No real payment, capture, refund or callback is implemented. /pay and /redirect fail closed; do not add blank clickable payment URLs. Future bank integration must include order consumption, atomic idempotency and verified callbacks.
- Before public SMS activation: add Cloudflare WAF/Turnstile enforcement, provider spend limits, admin access controls, privacy notice and real delivery tests; verify browser and mobile flows.
- Check live deployment independently with curl; do not infer deployment from a GitHub commit.

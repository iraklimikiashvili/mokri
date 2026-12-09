# MOKRI checkout integration — not live

The public checkout page is intentionally locked unless a same-origin checkout API responds with a successful readiness check. GitHub Pages cannot execute the server code. Deploy an independent backend (e.g. Cloudflare Worker on mokri.ge/api/checkout/*) before enabling it. No credentials, SMS delivery, or payment acceptance are configured by this frontend.

## Required server API
All responses are JSON with Cache-Control: no-store; no personal data in query strings. Accept POST only for state changes; check Origin and Content-Type; reject cross-origin requests. Use a random opaque session in a Secure, HttpOnly, SameSite=Lax cookie, with server-side state. Never trust UI state. Reject stale and invalid sessions.

- GET /api/checkout/config: { "ready": false, "methods": [] } until a real order store, SMS service, and a tested payment provider are configured. When ready, return only actually enabled methods from bog, tbc, apple_pay, google_pay.
- POST /api/checkout/start: {firstName,lastName,email,phone,orderReference}. Validate fields, resolve a high-entropy single-use order reference to the server-side order and agreed GEL amount, check ownership/phone binding, establish session, and send an actual six-digit OTP through the SMS provider. Only then respond {"status":"code_sent"}.
- POST /api/checkout/verify: {code}. Check actual OTP provider response, bind the verified phone and order to the session, enforce a short expiry and failed-attempt limit. Respond {"status":"verified","amountTetrit":1500,"currency":"GEL","methods":["bog"]} only after approval; amount is an integer from the order store, never from client input.
- POST /api/checkout/cancel: {}. Invalidate session and OTP challenge; apply resend cooldown and phone/IP limits.
- POST /api/checkout/pay: {method}. Require a live verified session, unchanged order, exact server-side amount and an enabled method; use provider idempotency and an atomic order/payment state transition. Create a hosted payment session server-side; store provider payment ID and approved HTTPS redirect URL. Only then return {"status":"redirect_ready"}.
- GET /api/checkout/redirect: require the same verified session and a valid, previously created payment; return a 303 to the provider's verified allowlisted hosted checkout URL. No arbitrary redirect URL or client-supplied destination.
- Bank callbacks: use each provider's documented authentication/signature checks and independently retrieve payment status, ID, order reference, currency and amount from the provider. Process idempotently. Do not mark an order paid based on the browser's return URL.

## Integration and security requirements
- Choose an SMS provider, e.g. Twilio Verify or a suitable Georgian provider. Verify actual delivery support for +995 before rollout. Use provider-side OTP generation/verification, six digits, short validity, rate limits per phone, IP and order, resend cooldown, abuse protection (e.g. Turnstile verified server-side) and spending caps.
- Apply rate limits before sending any SMS; cap OTP attempts (e.g. five) and invalidate on success. Never store/log OTP plaintext or expose it in an API response.
- Use a database for orders and atomic state transitions; amount in integer tetri and currency GEL. Generate unpredictable order references and expire them. Decide the order creation/admin workflow before activation.
- BOG and TBC are acquiring providers, not a restriction on the customer's card issuer. Apple Pay and Google Pay must be enabled by the selected provider, merchant account and supported device; do not offer unsupported methods.
- Store all merchant and SMS secrets only in backend secret storage. Never commit credentials, card data or personal customer data to GitHub.
- Use hosted payment pages, not card number/CVV inputs on MOKRI.
- Set API responses and redirects to no-store; avoid logging personal data, define retention/deletion, publish a suitable privacy notice, and review legal/merchant requirements.
- Keep readiness false until backend tests pass: invalid/expired OTP, retry and rate limit, direct payment request before verification, mismatched order, altered amount, duplicate payment, invalid callback, provider timeout, payment cancellation, mobile wallets, keyboard and mobile checkout.
- If hosting uses the repository's _headers, allow same-origin connect-src for the checkout API in addition to the existing permitted form endpoint. The checkout page already permits same-origin connections in its CSP meta tag.
- For the previously discussed pay-after-work model, explicitly choose a bank-supported preauthorization/capture workflow and define expiry, refunds and customer approval before go-live. Ordinary SMS verification is not escrow and does not guarantee payment or service quality.

## Official documentation
- Bank of Georgia: https://api.bog.ge/docs/en/ (Payment Manager / standard process)
- TBC Checkout: https://developers.tbcbank.ge/docs/checkout-overview
- TBC payment methods: https://developers.tbcbank.ge/docs/payment-methods
- Twilio Verify: https://www.twilio.com/docs/verify/api

# MOKRI security configuration

Stage 8 moves executable scripts into same-origin assets and removes unsafe-inline from script-src. Inline styles remain allowed for the current design. JSON-LD is non-executable structured data.

The _headers file is intended for Cloudflare Pages / Workers static assets. If another origin or a Worker-generated response serves the site, configure equivalent headers there. Verify actual response headers on every page after deployment. Do not assume that DNS proxying alone applies these rules. HSTS applies to this host only; subdomains and preload are deliberately excluded.

The contact form has no verified Formspree endpoint. Stage 9 provides an explicitly labeled local mailto draft fallback, which does not send messages automatically. Set FORMSPREE_URL in assets/js/contact.js to a verified endpoint for actual web submission. Client-side validation, duplicate-submit checks and POST do not replace server-side validation, rate limits or bot protection. Configure those in the form provider / edge where applicable. No credentials belong in browser code.

Check Cloudflare HTTPS mode (Full strict where applicable), edge certificate, Always Use HTTPS, WAF rules and bot controls separately in the dashboard. Check both the home page and contact page for CSP errors, language switching, navigation, splash and actual form delivery after configuration. Disable or explicitly configure any injected third-party scripts incompatible with the policy. Do not relax the policy indiscriminately.

This is source hardening, not a penetration test or proof of production security.

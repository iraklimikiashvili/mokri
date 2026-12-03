# MOKRI — IT services

Static multilingual website (KA / EN / RU). No framework or backend required.

## Preview
Run `python -m http.server 8000` and open http://localhost:8000/.

## Structure
Georgian pages at root, English in en/, Russian in ru/. Shared inner-page CSS in assets/base.css; design tokens and accessibility in assets/design.css; navigation and contact behavior in assets/site.js. Keep translated pages in sync.

## Release checklist
- Verify all contact/social links and shop.mokri.ge. Placeholder phone and WhatsApp links are hidden. Confirm info@mokri.ge works.
- Contact form opens an email draft, not an automatic submission. To enable Formspree, configure a verified endpoint in all three contact pages (data-endpoint and action), allow https://formspree.io in CSP connect-src/form-action, change the button and explanatory copy, add privacy disclosure and verify delivery/spam protection. Never commit secrets.
- Confirm GitHub Pages/custom domain settings and test all pages in Chromium/Firefox/Safari at mobile and desktop widths, keyboard navigation, zoom, reduced motion, contrast and Lighthouse/axe. No scores or WCAG certification claimed.
- GitHub Pages HTML cannot set arbitrary HTTP response headers. If using an edge proxy, configure and verify CSP frame-ancestors, X-Content-Type-Options, Referrer-Policy, Permissions-Policy and HSTS after verifying HTTPS. Do not enable preload or includeSubDomains without reviewing subdomains.
- Submit sitemap in Search Console after deployment; verify canonical/hreflang indexing and add a verified social preview image.

## Checks
`python tests/check_site.py` and `node --check assets/site.js`.

# Responsive QA

The read-only Playwright audit serves the main site, standalone blog and optional shop checkout from local files. It does not send contact messages, SMS, payment requests, or orders. It checks 21 viewport sizes (280–3840 CSS px), the three languages, header collisions, horizontal overflow, visible content containers, mobile menu and RustDesk tabs. It also checks the pricing search. Chromium, Firefox and WebKit are separate jobs. An emulated viewport is not a substitute for real-device Safari/Android testing.

Run from the main repository root:
```sh
npm install --prefix .github/tests --no-save --no-package-lock playwright@1.56.1
node .github/tests/node_modules/playwright/cli.js install chromium
SHOP_ROOT=../shop.mokri BROWSER=chromium node .github/tests/responsive.mjs
```

See the Responsive browser audit workflow in GitHub Actions for test results. No production credentials are required.

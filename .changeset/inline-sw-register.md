---
"@involvex/magic-pwa": patch
---

Inline `navigator.serviceWorker.register` via VitePWA `injectRegister: "inline"` so PWABuilder’s HTML scraper detects the service worker without Puppeteer.

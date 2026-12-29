# Testing

## Commands

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install
npm run test:browser
npm audit
```

For the installed Edge channel, set `PLAYWRIGHT_CHANNEL=msedge`. For Firefox or WebKit, set `PLAYWRIGHT_BROWSER=firefox` or `PLAYWRIGHT_BROWSER=webkit` respectively. The Playwright configuration starts a production server on loopback and supports `PLAYWRIGHT_PORT` for parallel runs.

## Verified flows

- Unit coverage for all 46 QR registry entries and sample generation for all 40 barcode variants.
- Known check-digit vectors, format restrictions, CSV/JSON parsing, identifier uniqueness within a batch, escaped vector text and invoice arithmetic.
- Browser round-trip from styled QR to PNG and back through the image scanner. Verified live EAN-13 validation and decoding.
- IndexedDB project persistence, editable vector objects, drag and undo, bulk ZIP output and duplicate reporting.
- Printing preview and repeated-copy layout, inventory transaction rejection and history, and invoice preview/export.
- Mobile-width navigation, theme, command search and offline QR editing after service-worker preparation.
- Bearer authentication, SVG response types, request-size and validation errors, health and CSP on the Node endpoint.
- Camera permission and stream cleanup using a simulated Chromium media source.

These checks ran on Edge, Playwright Firefox and Playwright WebKit on Windows. The camera simulation is Chromium-specific. Physical camera and printer testing, industrial grading, mobile-device testing, accessibility conformance, production load, Compose startup and public HTTPS deployment remain open.

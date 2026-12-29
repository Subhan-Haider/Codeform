# Codeform

Codeform is a self-hostable workspace for creating, testing, designing and printing QR codes and barcodes. The workspace runs without signup. Guest projects and inventory live in the current browser.

## Run locally

Use Node 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the loopback URL printed by Vite. For the production configuration, run `npm run build` followed by `npm start`. The production server defaults to port 8080. The service worker is registered in production builds.

## Available tools

- Static QR generator with structured payloads, logo, frame, gradient and module options. The preview reports the result of a separate software decoder.
- Barcode generator with 40 selectable variants, format validation and GTIN check-digit handling.
- Custom identifiers, UTM links and GTIN tools.
- Worker-based bulk SVG export from pasted rows, CSV, JSON or TXT.
- Single-page design canvas with editable objects, keyboard positioning, drag, resize, layers, history, templates, and SVG or PNG export.
- Image and camera scanner with local history, image rotation and contrast controls. Single-result decoding depends on the reader’s supported formats.
- Physical-dimension print sheets, browser PDF printing, and file downloads.
- Local inventory with SKU tracking, stock history and reusable labels. Printable invoices include discount, tax and JSON draft transfer.
- Optional bearer-key API for stateless QR and barcode SVG generation.

The hosted platform, team accounts, dynamic redirects, analytics and external integrations are planned. See the [release checklist and continuation sequence](TASKS.md).

## Documentation

[Research](RESEARCH.md) · [Requirements](REQUIREMENTS.md) · [Architecture](ARCHITECTURE.md) · [Database](DATABASE.md) · [Design system](DESIGN_SYSTEM.md) · [API](API_DOCUMENTATION.md) · [Security](SECURITY.md) · [Testing](TESTING.md) · [Roadmap](ROADMAP.md) · [Deployment](DEPLOYMENT.md)

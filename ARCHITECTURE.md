# Architecture

## Browser workspace

Vite builds a React and TypeScript application. QR generation uses an SVG document derived from a matrix. The barcode encoder is dynamically loaded for barcode generation. The live verifier samples rendered pixels with a separate ZXing decoder. File exports use generated SVG or browser rasterization. Batch generation runs in a module worker and can be cancelled by terminating that worker. IndexedDB stores editable projects and inventory. The production service worker precaches the app shell and local assets.

Routes use hashes to support static hosting from one document. The workspace routes are QR, barcode, identifiers, bulk, studio, projects, templates, scanner, print, inventory, invoice, settings and help. Secondary views are loaded on demand. The studio shares its SVG geometry between editor, preview, output and print. Invoices calculate in integer minor units and keep portable drafts in a versioned JSON envelope.

## Self-hosted server

A small Node HTTP server serves the site and reports process health. The optional generation API shares the encoders, has a bounded JSON input, checks an operator-managed bearer key and has a per-process rate limit. Guest generation uses the browser and does not send data to the server. Docker packages the production build. Caddy terminates public TLS and proxies requests to the Node container.

## Hosted expansion

Add server-authorized HTTP services, PostgreSQL for authoritative state, object storage for bounded attachments, and a transactional job outbox. Treat organizations as tenant boundaries. Add Redis only when measurements justify it. Render public landing pages with metadata and private workspace paths with appropriate index exclusions. Preserve local guest encoders when the hosted services are introduced.

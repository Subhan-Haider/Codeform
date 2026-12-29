# Release status and continuation

## Delivered in Codeform 0.1

- [x] Source-linked review of 15 named competitors, standards, browser capabilities and dependencies.
- [x] QR registry, payload validation, live styling, independent software decode and PNG/JPG/SVG/WebP exports.
- [x] 40 selectable barcode variants, encoded fixture coverage, GTIN check-digit validation and applicable styling.
- [x] Sequential, random and UUID identifiers, UTM links and a GTIN utility.
- [x] IndexedDB projects with rename, duplicate, favorites, import and export.
- [x] Four original templates and a single-page vector canvas with independent text, shape, image and symbol editing, layers, locking, drag, resize, numeric rotation and undo/redo.
- [x] CSV, JSON, TXT and pasted batch values, column choice, duplicate checks, ZIP export, progress and cancellation.
- [x] Local image and camera scanning, persisted scan history, CSV export, rotation and contrast.
- [x] Browser print sheets with physical dimensions, repeated copies, configurable margins and spacing, and an optional outline.
- [x] Local inventory with transactional movements, search, low-stock filter, CSV export and editable labels.
- [x] Invoices with exact minor-unit arithmetic, editable line items, printable layout and draft import/export.
- [x] Installable production shell, responsive navigation, command search, theme settings, Node server, health probe, optional authenticated API, Docker and Caddy configuration.

## Continue in this order

1. **Complete the local editing and interchange features.** Add a versioned multi-page design schema with a migration from single-page files, autosave and crash recovery. Add template categories, reusable brand kits and independent size units. Implement XLSX import/export with strict row and sheet limits, batch mapping and repeatable naming. Implement true PDF layout and physical printer calibration with supported stock sizes. Benchmark worker jobs and add regression tests for recovery, existing file formats and large inputs.
2. **Expand scanning and utilities.** Integrate locally served multi-result decoding, PDF page rendering and safe image preprocessing. Add URL inspection, code comparison, barcode dimensions, print resolution and field mapping utilities. Include known fixtures covering every advertised scanner format. Perform camera tests on iOS and Android and print checks with representative laser, inkjet and thermal devices.
3. **Provision the hosted data and identity foundation.** Create versioned Postgres migrations for users, sessions, memberships, projects and assets. Add server-enforced tenant and role boundaries, verified email, account export/deletion, storage adapters and a job outbox. Test transaction rollback, cross-tenant access and backup/restore before attaching other hosted features.
4. **Build hosted QR and pages.** Add verified domain ownership, validated and authorized destination changes, slugs, schedules, expiration and optional redemption. Add a draft/publish model, forms and spam controls. Collect privacy-conscious real scan events and build reporting from retained aggregates. Document scan metrics and validate request abuse controls before enabling redirects publicly.
5. **Extend business and developer capabilities.** Port inventory transactions to hosted workspaces and implement imports, suppliers, batches and stock alerts. Add quotes, receipts, purchase orders, tickets, coupons and secure server-side redemption. Add scoped API keys, per-workspace quotas, persistent workers, webhooks and authorized provider integrations.
6. **Complete public pages and production acceptance.** Add indexable public tool details, canonical URLs, sitemap and publication policies. Run the Compose stack and HTTPS checks on a VPS, recovery drills, browser/device coverage, WCAG 2.2 AA review, real printing tests, and measured performance budgets. Verify applicable terms and privacy disclosures before publishing.

Acceptance for unfinished features requires working entry points, documented data boundaries and passing checks. The initial server has one optional operator-managed key and stateless generation. Browser-only data has its origin as the access boundary.

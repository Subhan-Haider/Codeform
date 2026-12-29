# Requirements

## Local workspace

- Create static QR codes from URL, text, email, phone, SMS, Wi-Fi, socials, contacts, maps, events, media links, file links, business links, JSON and custom URIs. Label hosted links clearly.
- Render all exposed barcode formats through tested encoders. Validate checksums for supported GTIN formats. Preserve leading zeros. Explain product identifier assignment.
- Provide live QR and barcode previews, foreground/background colors, module styles, error correction, margins, sizing, file export and independent software decoding.
- Generate random or sequential identifiers, UUIDs and UTM links. Support prefixes and suffixes and detect duplicates within each batch.
- Store projects and templates locally. Allow opening, renaming, duplicating, favoriting, restoring via import and exporting projects.
- Build an editable design surface with text, shapes, images and embedded codes. Provide keyboard-accessible object controls, layers, history and design exports.
- Import structured data, validate rows, generate in a worker and export a ZIP. Prepare tiled label sheets with physical dimensions and browser printing.
- Decode images and cameras locally, keep scan history on the device, and show decoded text without visiting destinations.
- Build label and business document templates, inventory, tickets, coupons and membership tools in the business milestones.

## Hosted workspace

- Accounts, account recovery, verified email, sessions, OAuth, workspace roles, activity logs and lifecycle controls.
- Editable QR redirects with safe destinations, scheduling, expirations, limits, landing pages, branded domains and privacy-aware analytics.
- Hosted page editing, publishing, secure forms, media validation, spam prevention and QR assignment.
- Authenticated REST API, OpenAPI, scoped keys, quotas, bulk jobs, webhooks, widgets and real integrations.
- Inventory with transactional stock changes and ticket/coupon validation with atomic redemption.
- Public SEO pages and private workspace index exclusions.

## Acceptance

Local creation, design, scanning and downloads work without signup. Rejected inputs include a specific error. Scanner output remains inert. Permissions are checked at the server boundary for hosted operations. Production metrics come from real events. See TESTING.md for verification gates.

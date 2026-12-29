# Database

## Implemented in the browser

- IndexedDB database `codeform`, version 1. Store `projects` uses the project ID as key. Records include name, tool, versioned exportable data, updated timestamp and optional favorite flag. Saving a project uses one write transaction.
- IndexedDB database `codeform-inventory`, version 1. Store `products` uses the normalized SKU as key. Store `movements` has an auto-increment key and SKU index. Product creation with opening stock and subsequent stock adjustments update quantity and append history atomically. Metadata edits preserve the recorded quantity.
- Browser local storage holds theme selection and bounded scan history. Invoice drafts can be exported as JSON.

Browser storage is isolated by origin. Capacity, persistence and eviction depend on the browser. Export projects, inventory snapshots and invoice drafts before changing origins or clearing site data.

## Planned PostgreSQL schema

- `users`, `sessions`, `identities` and `verification_tokens` with opaque IDs and expiring token digests.
- `workspaces` and `memberships` with a unique workspace/user pair and role.
- `projects`, `project_versions`, `assets` and `brand_kits` keyed by workspace ownership. Version numbers unique within each project.
- `products`, `warehouse_locations`, `stock_movements`, `inventory_balances` and `suppliers` with a unique SKU per workspace and atomic quantity and movement updates.
- `campaigns`, `redirects`, `redirect_versions` and `domains` with slugs unique per verified host. Index state, expiration and campaign.
- `scan_daily` and `scan_events` with retention controls and workspace, redirect and time indexes. Avoid retaining raw client IP addresses as event records.
- `landing_pages`, `published_pages` and `form_submissions` with separate draft and published versions.
- `tickets`, `coupons`, `memberships`, `redemptions` and `attendance` with unique scoped token digests and conditional redemption updates.
- `api_keys`, `webhook_endpoints`, `outbox_jobs` and `audit_events`. Store key digests and revocation state. Index jobs by state and retry time.

The hosted migration gate includes least privilege roles, isolation tests, foreign keys that include workspace ownership and tested restore procedures.

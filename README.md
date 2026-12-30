<div align="center">
  <img src="public/codeform-192.png" alt="Codeform logo" width="84" height="84" />
  <h1>Codeform</h1>
  <p>Create, customize, verify and print QR codes, barcodes and labels.</p>
  <p>
    <a href="https://codeform.subhanh.com/"><strong>Open Codeform</strong></a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#getting-started">Run locally</a> ·
    <a href="https://support.subhanh.com/">Help &amp; Support</a>
  </p>
  <p>React · TypeScript · Vite · Node.js · PWA</p>
</div>

![Codeform QR Code Generator with a verified live preview](docs/screenshots/qr-generator.png)

Codeform is a self-hostable workspace for generating codes, designing artwork, managing saved projects and preparing print-ready labels. It runs without signup, and guest projects and inventory are stored in the current browser.

## Features

| Tool | What you can do |
| --- | --- |
| **QR Code Generator** | Encode links, text, contacts and other structured data. Customize colors, patterns, logos, frames and gradients, and check the live preview with a software decoder. |
| **Barcode Generator** | Generate 40 selectable barcode variants with format validation and GTIN check-digit handling. |
| **Custom Codes & Bulk Generator** | Create identifiers, UTM links and GTINs. Generate batches from pasted rows or CSV, JSON and TXT files, then export SVGs in a ZIP. |
| **Design Studio** | Edit labels and cards with text, shapes, images, QR codes and barcodes. Arrange layers, resize elements and export SVG or PNG artwork. |
| **Templates & Projects** | Start with editable templates, save projects on your device and organize them using artwork thumbnails, favorites and search. |
| **Printing Center** | Arrange artwork on sheets with physical dimensions and print or save as PDF through the browser. |
| **Inventory** | Manage SKUs, stock levels, locations and movement history. Create reusable product labels and export CSV files. |
| **Invoice Maker** | Build printable invoices with discounts, tax and line items, with support for JSON draft import and export. |
| **API** | Optionally enable a bearer-key API for stateless QR and barcode SVG generation. |

Codeform also supports light and dark themes, responsive layouts, and offline use after the production service worker has prepared the workspace.

## Screenshots

### Code generation

<table>
  <tr>
    <th>Barcode Generator</th>
    <th>Mobile QR Generator</th>
  </tr>
  <tr>
    <td width="75%" valign="top"><img src="docs/screenshots/barcode-generator.png" alt="Barcode Generator with a live Code 128 preview" /></td>
    <td width="25%" valign="top"><img src="docs/screenshots/mobile-qr.png" alt="QR Generator on a mobile screen" /></td>
  </tr>
</table>

### Design and templates

![Design Studio editing an equipment tag with an editable QR code](docs/screenshots/design-studio.png)

![Template gallery with product labels, menu cards, asset tags and business cards](docs/screenshots/templates.png)

### Inventory

![Inventory dashboard with product records, stock counts and stock status badges](docs/screenshots/inventory.png)

## Getting started

### Requirements

- Node.js 24 LTS
- npm

### Run locally

```sh
git clone https://github.com/Subhan-Haider/Codeform.git
cd Codeform
npm ci
npm run dev
```

Open the loopback URL printed by Vite.

### Production and self-hosting

```sh
npm run build
npm start
```

The production server defaults to port `8080` and binds to loopback. You can configure the host, port and optional API key for your deployment. The service worker is registered in production builds.

See the [deployment guide](DEPLOYMENT.md) for configuration and container setup.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build the production app |
| `npm run lint` | Run ESLint |
| `npm test` | Run unit tests |
| `npm run test:browser` | Run Playwright end-to-end tests |

See the [testing guide](TESTING.md) for supported browser configurations.

## Documentation

| Guides | References |
| --- | --- |
| [Requirements](REQUIREMENTS.md) | [Architecture](ARCHITECTURE.md) |
| [Roadmap](ROADMAP.md) | [Database](DATABASE.md) |
| [Deployment](DEPLOYMENT.md) | [API documentation](API_DOCUMENTATION.md) |
| [Design system](DESIGN_SYSTEM.md) | [Security](SECURITY.md) |
| [Tasks](TASKS.md) | [Research](RESEARCH.md) |

The hosted platform, team accounts, dynamic redirects, analytics and external integrations are planned. See the [release checklist](TASKS.md) for progress.

---

<div align="center">
  <a href="https://codeform.subhanh.com/">Codeform</a> ·
  <a href="https://support.subhanh.com/">Help &amp; Support</a> ·
  <a href="https://about.subhanh.com/">About</a> ·
  <a href="https://privacy.subhanh.com/">Privacy &amp; Terms</a>
</div>

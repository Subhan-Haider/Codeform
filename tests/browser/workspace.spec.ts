import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('styled QR code is verified and downloadable as PNG', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'QR Code Generator' })).toBeVisible();
  await expect(page.getByText('Scan verified')).toBeVisible();
  await page.getByLabel('Content type').selectOption('wifi');
  await expect(page.getByLabel('Network name')).toBeVisible();
  await page.getByLabel('Content type').selectOption('url');
  await page.getByLabel('Website URL').fill('https://example.org/new');
  await expect(page.getByRole('button', { name: 'Rounded', exact: true })).toBeHidden();
  await page.getByText('Customize', { exact: true }).click();
  await page.getByRole('button', { name: 'Rounded', exact: true }).click();
  await expect(page.getByText('Scan verified')).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download QR Code' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/);
  const png = await readFile(await download.path());
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect(errors).toEqual([]);
});

test('choosing a generator type focuses its first content field', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByLabel('Website URL')).not.toBeFocused();
  const types = page.getByLabel('Content type');
  await types.selectOption('mecard');
  await expect(page.getByLabel('Full name')).toBeFocused();
  await page.keyboard.type('Alex Morgan');
  await expect(page.getByLabel('Full name')).toHaveValue('Alex Morgan');

  await page.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(page.getByLabel('Plain text')).toBeFocused();
  await page.keyboard.type('Hello');
  await expect(page.getByLabel('Plain text')).toHaveValue('Hello');

  await types.selectOption('url');
  const url = page.getByLabel('Website URL');
  await expect(url).toBeFocused();
  await page.keyboard.type('https://example.org');
  await expect(url).toHaveValue('https://example.org');

  await page.goto('/#barcode');
  await page.getByLabel('Barcode format').selectOption('EAN-13');
  const barcode = page.getByLabel('Barcode value');
  await expect(barcode).toBeFocused();
  await page.keyboard.type('590123412345');
  await expect(barcode).toHaveValue('590123412345');
  await page.getByRole('button', { name: 'EAN-13', exact: true }).click();
  await expect(barcode).toBeFocused();
});

test('QR logo designer creates a customizable, scannable logo', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Customize', { exact: true }).click();
  await page.getByRole('button', { name: 'Design logo' }).click();
  await page.getByLabel('Logo initials').fill('CF');
  await page.getByLabel('Logo shape').selectOption('circle');
  await page.getByLabel('Logo background').fill('#123456');
  await expect(page.getByText('Scan verified')).toBeVisible();
  const preview = page.getByAltText('Generated QR code');
  const svg = decodeURIComponent((await preview.getAttribute('src'))!);
  expect(svg).toContain('>CF</text>');
  expect(svg).toContain('fill="#123456"');
  await page.getByLabel('Logo initials').clear();
  await expect(page.getByLabel('Logo initials')).toBeVisible();
  await page.getByLabel('Logo initials').fill('Q');
  await page.getByRole('button', { name: 'Save project' }).click();
  await page.getByLabel('Project name').fill('Logo QR');
  await page.getByRole('dialog').getByRole('button', { name: 'Save project' }).click();
  await page.getByRole('link', { name: 'My projects' }).click();
  await page.getByRole('button', { name: /Logo QR/ }).click();
  await page.getByText('Customize', { exact: true }).click();
  await expect(page.getByLabel('Logo initials')).toHaveValue('Q');
  await page.getByRole('button', { name: 'Remove logo' }).click();
  await expect(page.getByLabel('Logo initials')).toHaveCount(0);
});

test('QR logo symbols and uploaded images support additional styling', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Customize', { exact: true }).click();
  await page.getByRole('button', { name: 'Design logo' }).click();
  await page.getByRole('button', { name: 'Symbol', exact: true }).click();
  await page.getByRole('button', { name: 'Heart symbol' }).click();
  await page.getByLabel('Logo shape').selectOption('hexagon');
  await page.getByLabel('Logo symbol color').fill('#f9a8d4');
  await page.getByText('More logo options', { exact: true }).click();
  await page.getByLabel('Logo inset (%)').fill('10');
  await page.getByLabel('Logo border (%)').fill('3');
  await page.getByLabel('Logo border color').fill('#111111');
  await expect(page.getByText('Scan verified')).toBeVisible();
  const preview = page.getByAltText('Generated QR code');
  const svg = decodeURIComponent((await preview.getAttribute('src'))!);
  expect(svg).toContain('qr-logo-clip-hexagon');
  expect(svg).toContain('fill="#f9a8d4"');
  expect(svg).toContain('stroke="#111111"');

  await page.getByRole('button', { name: 'Initials', exact: true }).click();
  await page.getByLabel('Logo initials').fill('CF');
  await page.getByLabel('Logo font').selectOption('serif');
  await page.getByLabel('Logo weight').selectOption('900');
  const text = decodeURIComponent((await preview.getAttribute('src'))!);
  expect(text).toContain('font-family="serif" font-weight="900"');

  await page.getByLabel('Upload logo').setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: await readFile('public/codeform-512.png'),
  });
  await expect(page.getByLabel('Image fit')).toBeVisible();
  await page.getByLabel('Logo shape').selectOption('circle');
  await page.getByLabel('Image fit').selectOption('cover');
  const image = decodeURIComponent((await preview.getAttribute('src'))!);
  expect(image).toContain('qr-logo-clip-circle');
  expect(image).toContain('preserveAspectRatio="xMidYMid slice"');
  await expect(page.getByText('Scan verified')).toBeVisible();
});

test('social media QR logos can be customized, exported, and reopened', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByText('Customize', { exact: true }).click();
  await page.getByRole('button', { name: 'Design logo' }).click();
  await page.getByRole('button', { name: 'Social media' }).click();
  const brands = page.getByRole('group', { name: 'Social media logos' });
  await expect(brands.getByRole('button', { name: 'WhatsApp', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(brands.getByRole('button', { name: 'Instagram', exact: true })).toBeVisible();
  await expect(brands.getByRole('button', { name: 'Facebook', exact: true })).toBeVisible();
  await brands.getByRole('button', { name: 'YouTube', exact: true }).click();
  await expect(page.getByLabel('Logo background')).toHaveValue('#ff0000');
  await page.getByLabel('Logo background').fill('#4836bb');
  await page.getByRole('button', { name: 'Reset brand colors' }).click();
  await expect(page.getByLabel('Logo background')).toHaveValue('#ff0000');

  await page.getByLabel('Logo background').fill('#4836bb');
  await page.getByLabel('Logo icon color').fill('#f5d8ff');
  await page.getByLabel('Logo shape').selectOption('circle');
  await page.getByLabel('Logo size (%)').fill('16');
  await expect(page.getByText('Scan verified')).toBeVisible();
  await page.getByText('Export options', { exact: true }).click();
  await page.getByRole('complementary', { name: 'Code preview' }).getByRole('combobox', { name: /Format/ }).selectOption('svg', { timeout: 5000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download QR Code' }).click(),
  ]);
  const svg = await readFile(await download.path(), 'utf8');
  expect(svg).toContain('qr-logo-clip-circle');
  expect(svg).toContain('fill="#4836bb"');
  expect(svg).toContain('fill="#f5d8ff"');

  await page.getByRole('button', { name: 'Save project' }).click();
  await page.getByLabel('Project name').fill('YouTube QR');
  await page.getByRole('dialog').getByRole('button', { name: 'Save project' }).click();
  await page.goto('/#projects');
  await page.getByRole('button', { name: /YouTube QR/ }).click();
  await page.getByText('Customize', { exact: true }).click();
  await expect(brands.getByRole('button', { name: 'YouTube', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Logo icon color')).toHaveValue('#f5d8ff');
});

test('QR logo upload accepts valid PNG bytes and rejects a mislabeled file', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Customize', { exact: true }).click();
  await page.getByText('Advanced settings', { exact: true }).click();
  const upload = page.getByLabel('Upload logo');
  await upload.setInputFiles({
    name: 'codeform-512.png',
    mimeType: 'application/octet-stream',
    buffer: await readFile('public/codeform-512.png'),
  });
  const removeLogo = page.getByRole('button', { name: 'Remove logo' });
  await expect(removeLogo).toBeVisible();
  await expect(page.getByText('Scan verified')).toBeVisible();
  await removeLogo.click();
  await upload.setInputFiles({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('This is a text file.'),
  });
  await expect(page.getByRole('alert')).toContainText('Choose a valid PNG, JPG, WebP, GIF, BMP or AVIF image.');
  await expect(removeLogo).toHaveCount(0);
});

test('oversized images are optimized for QR logos and Studio artwork', async ({ page }) => {
  await page.goto('/');
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const context = canvas.getContext('2d')!;
    const pixels = context.createImageData(canvas.width, canvas.height);
    let seed = 12345;
    for (let index = 0; index < pixels.data.length; index += 4) {
      for (let channel = 0; channel < 3; channel++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        pixels.data[index + channel] = seed >>> 24;
      }
      pixels.data[index + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  const buffer = Buffer.from(base64, 'base64');
  expect(buffer.length).toBeGreaterThan(800000);
  const file = { name: 'large.png', mimeType: 'image/png', buffer };

  await page.getByText('Customize', { exact: true }).click();
  await page.getByText('Advanced settings', { exact: true }).click();
  await page.getByLabel('Upload logo').setInputFiles(file);
  await expect(page.getByRole('button', { name: 'Remove logo' })).toBeVisible();
  const source = await page.getByAltText('Generated QR code').getAttribute('src');
  const svg = decodeURIComponent(source!.slice(source!.indexOf(',') + 1));
  const logo = svg.match(/href="data:image\/(?:png|jpeg|webp);base64,([^"]+)"/);
  expect(logo).not.toBeNull();
  expect(Buffer.from(logo![1], 'base64').length).toBeLessThan(800000);

  await page.goto('/#studio');
  await page.getByLabel('Image', { exact: true }).setInputFiles(file);
  const artwork = page.locator('.editor-canvas image');
  await expect(artwork).toBeVisible();
  const href = await artwork.getAttribute('href');
  expect(href).toMatch(/^data:image\/(png|jpeg|webp);base64,/);
  expect(Buffer.from(href!.split(',')[1], 'base64').length).toBeLessThan(800000);

  await page.getByLabel('Image', { exact: true }).setInputFiles({
    name: 'small.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
  });
  await expect(artwork).toHaveCount(2);
  await expect(artwork.last()).toHaveAttribute('href', /^data:image\/png;base64,/);
});

test('validates barcode, saves project, and prepares print sheets', async ({ page }) => {
  await page.goto('/#barcode');
  await page.getByLabel('Barcode format').selectOption('EAN-13');
  await page.getByLabel('Barcode value').fill('5901234123450');
  await expect(page.getByText(/Invalid check digit/)).toBeVisible();
  await page.getByLabel('Barcode value').fill('590123412345');
  await expect(page.getByText('Scan verified')).toBeVisible();
  await page.getByRole('button', { name: 'Save project' }).click();
  await page.getByLabel('Project name').fill('Retail label');
  await page.getByRole('dialog').getByRole('button', { name: 'Save project' }).click();
  await page.getByRole('link', { name: 'My projects' }).click();
  await page.getByRole('button', { name: /Retail label/ }).click();
  await expect(page.getByLabel('Barcode value')).toHaveValue('590123412345');
  await page.getByText('Export options', { exact: true }).click();
  await page.getByRole('button', { name: 'Open in Printing Center' }).click();
  await expect(page.getByRole('heading', { name: 'Sheet preview' })).toBeVisible();
  await page.getByLabel('Copies').fill('25');
  await expect(page.locator('.paper-output .print-label')).toHaveCount(25);
});

test('studio object coordinates, undo, and project persistence', async ({ page }) => {
  await page.goto('/#studio');
  await page.getByRole('button', { name: 'Add your first element' }).click();
  await page.getByLabel('X', { exact: true }).fill('99');
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByLabel('X', { exact: true })).toHaveValue('24');
  await page.getByRole('button', { name: 'Rectangle', exact: true }).click();
  const canvas = page.locator('.editor-canvas');
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('Canvas unavailable.');
  const x = bounds.x + bounds.width * 60 / 560;
  const y = bounds.y + bounds.height * 60 / 340;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 35, y + 20, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByLabel('X', { exact: true })).not.toHaveValue('31');
  await page.getByRole('button', { name: 'Save project' }).click();
  await page.getByLabel('Project name').fill('Editable label');
  await page.getByRole('dialog').getByRole('button', { name: 'Save project' }).click();
  await expect(page.getByText('Design saved to this device.')).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: 'My projects' }).click();
  await page.getByRole('button', { name: /Editable label/ }).click();
  await expect(page.getByRole('heading', { name: 'Design Studio' })).toBeVisible();
  await expect(page.locator('.layer-select').filter({ hasText: 'Rectangle' })).toBeVisible();
});

test('long Studio layer labels leave room for visibility controls', async ({ page }) => {
  await page.goto('/#templates');
  await page.getByRole('article').filter({ hasText: 'Product label' }).getByRole('button', { name: 'Use template' }).click();
  const layers = page.getByRole('region', { name: 'Layers' });
  await layers.getByRole('button', { name: /Grid notebook/ }).click();
  const text = 'LongLayerName'.repeat(18);
  await page.getByRole('textbox', { name: 'Text', exact: true }).fill(text);
  const selected = layers.locator('.selected-layer');
  await expect(selected).toContainText(text);

  for (const width of [1440, 900, 390]) {
    await page.setViewportSize({ width, height: 850 });
    await expect.poll(() => layers.evaluate(panel => panel.scrollWidth - panel.clientWidth)).toBe(0);
    await selected.getByRole('button', { name: 'Hide layer' }).click();
    await selected.getByRole('button', { name: 'Show layer' }).click();
  }
});

test('bulk worker reports duplicates and exports a ZIP', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Bulk generator' })).toHaveCount(0);
  await page.getByRole('link', { name: 'All tools' }).click();
  await page.getByRole('link', { name: 'Bulk generator' }).click();
  await page.getByLabel('Values, one per line').fill('A\nB\nA');
  await page.getByRole('button', { name: 'Generate batch' }).click();
  await expect(page.getByText('2 SVG files · 1 skipped')).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download ZIP' }).click()]);
  expect(download.suggestedFilename()).toBe('codeform-batch.zip');
});

test('mobile navigation, theme, command search, and offline generation', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'QR Code Generator' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(page.getByRole('link', { name: 'All tools' })).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('combobox', { name: 'Color theme' }).selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Control+k');
  await page.getByLabel('Tool name').fill('qr code');
  await page.getByLabel('Tool name').press('Enter');
  await expect(page.getByRole('heading', { name: 'QR Code Generator' })).toBeVisible();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'QR Code Generator' })).toBeVisible();
  await page.getByLabel('Website URL').fill('https://example.org/offline');
  await expect(page.getByText('Scan verified')).toBeVisible();
});

test('inventory records an adjustment and opens an editable product label', async ({ page }) => {
  await page.goto('/#inventory');
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.getByLabel('Product name').fill('Field notebook');
  await page.getByLabel('SKU', { exact: true }).fill('FN-001');
  await page.getByLabel('Opening stock').fill('3');
  await page.getByRole('button', { name: 'Save product' }).click();
  await page.getByRole('button', { name: 'Adjust stock' }).click();
  await page.getByLabel('Adjustment', { exact: true }).fill('-4');
  await page.getByLabel('Reason').fill('Sold one');
  await page.getByRole('button', { name: 'Record adjustment' }).click();
  await expect(page.getByRole('alert')).toContainText('invalid stock quantity');
  await page.getByLabel('Adjustment', { exact: true }).fill('-1');
  await page.getByRole('button', { name: 'Record adjustment' }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByText('-1 · Sold one')).toBeVisible();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Open label for Field notebook' }).click();
  await expect(page.getByRole('heading', { name: 'Design Studio' })).toBeVisible();
});

test('invoice offers an editable print preview and portable draft', async ({ page }) => {
  await page.goto('/#invoice');
  await page.getByLabel('From', { exact: true }).fill('Example Studio');
  await page.getByLabel('Bill to', { exact: true }).fill('Example Client');
  await page.getByLabel('Unit price 1').fill('25.00');
  await page.getByLabel('Quantity 1').fill('2');
  await page.getByLabel('Discount (%)').fill('10');
  await page.getByLabel('Tax (%)').fill('10');
  await expect(page.locator('.print-interface .invoice-totals')).toContainText('$49.50');
  await expect(page.getByRole('button', { name: 'Print invoice' })).toBeEnabled();
  const [draft] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export draft' }).click()]);
  expect(draft.suggestedFilename()).toBe('codeform-invoice.json');
});

test('old scanner links fall back to the generator and the tool is absent from search', async ({ page }) => {
  await page.goto('/#scanner');
  await expect(page.getByRole('heading', { name: 'QR Code Generator' })).toBeVisible();
  await page.getByRole('link', { name: 'All tools' }).click();
  await expect(page.getByRole('heading', { name: 'All tools' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Scanner', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Search tools' }).click();
  await page.getByLabel('Tool name').fill('scanner');
  await expect(page.getByText('No matching tools.')).toBeVisible();
});

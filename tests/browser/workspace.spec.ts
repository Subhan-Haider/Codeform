import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('QR code is verified, downloadable, and decodable from an image', async ({ page }) => {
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
  const path = await download.path();
  await page.getByRole('link', { name: 'Scanner', exact: true }).click();
  await page.getByLabel('Choose image').setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: await readFile(path) });
  await expect(page.getByText('https://example.org/new', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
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
  await expect(page.getByRole('alert')).toContainText('Use a PNG, JPG or WebP image under 800 KB.');
  await expect(removeLogo).toHaveCount(0);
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

test('camera scanning requests permission on demand and releases its stream', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'The test uses a captured Chromium canvas as its camera fixture.');
  await page.goto('/');
  await expect(page.getByText('Scan verified')).toBeVisible();
  await page.evaluate(async () => {
    const code = document.querySelector<HTMLImageElement>('.symbol-paper img');
    if (!code) throw new Error('No code available.');
    await code.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const graphics = canvas.getContext('2d');
    if (!graphics) throw new Error('Canvas is unavailable.');
    let stream: MediaStream | undefined;
    window.navigator.mediaDevices.getUserMedia = async () => {
      document.body.dataset.cameraRequested = 'true';
      graphics.drawImage(code, 0, 0, 400, 400);
      stream = canvas.captureStream(12);
      const track = stream.getVideoTracks()[0];
      const stop = track.stop.bind(track);
      track.stop = () => { stop(); document.body.dataset.cameraReleased = 'true'; };
      const pulse = setInterval(() => {
        if (track.readyState === 'ended') clearInterval(pulse);
        else graphics.drawImage(code, 0, 0, 400, 400);
      }, 70);
      return stream;
    };
  });
  await page.getByRole('link', { name: 'Scanner', exact: true }).click();
  await expect(page.locator('body')).not.toHaveAttribute('data-camera-requested');
  await page.getByRole('button', { name: 'Start camera' }).click();
  await expect(page.getByText('https://example.com', { exact: true })).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-camera-released', 'true');
});

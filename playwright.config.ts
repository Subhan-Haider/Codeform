import { defineConfig } from '@playwright/test';

const port = Number(process.env.PLAYWRIGHT_PORT) || 43138;
const baseURL = 'http://127.0.0.1:' + port;
const browserName = process.env.PLAYWRIGHT_BROWSER === 'firefox' ? 'firefox' :
  process.env.PLAYWRIGHT_BROWSER === 'webkit' ? 'webkit' : 'chromium';

export default defineConfig({
  testDir: './tests/browser',
  use: {
    baseURL,
    browserName,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: {
    command: 'npm start',
    url: baseURL + '/healthz',
    env: { PORT: String(port), HOST: '127.0.0.1' },
    reuseExistingServer: !process.env.CI,
  },
});

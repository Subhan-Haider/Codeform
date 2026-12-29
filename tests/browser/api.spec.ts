import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('self-hosted API enforces authorization and validates generation requests', async () => {
  const key = randomBytes(32).toString('hex');
  const server = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, PORT: '0', HOST: '127.0.0.1', CODEFORM_API_KEY: key },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    const [chunk] = await once(server.stdout, 'data');
    const port = String(chunk).match(/port (\d+)/)?.[1];
    expect(port).toBeTruthy();
    const base = 'http://127.0.0.1:' + port;
    const health = await fetch(base + '/healthz');
    expect(await health.json()).toEqual({ status: 'ok' });
    expect(health.headers.get('content-security-policy')).toContain("script-src 'self'");
    const request = (path: string, key: string, data: object) => fetch(base + '/api/v1/' + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(data),
    });
    expect((await request('qr', 'incorrect', { fields: { value: 'demo' } })).status).toBe(401);
    expect((await request('qr', key, { type: 'url', fields: { value: 'invalid' } })).status).toBe(422);
    expect((await request('qr', key, { fields: { value: 'x'.repeat(17_000) } })).status).toBe(413);
    const qr = await request('qr', key, { type: 'url', fields: { value: 'https://example.org' } });
    expect(qr.status).toBe(200);
    expect(qr.headers.get('content-type')).toBe('image/svg+xml');
    expect(await qr.text()).toContain('<svg');
    const barcode = await request('barcode', key, { format: 'EAN-13', value: '590123412345' });
    expect(barcode.status).toBe(200);
    expect(await barcode.text()).toContain('<svg');
  } finally {
    server.kill();
  }
});

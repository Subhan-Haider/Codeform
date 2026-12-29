import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildQr } from './src/lib/symbols.ts';
import { buildBarcode } from './src/lib/barcode.ts';
import { payloadFor } from './src/lib/payload.ts';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
if (!existsSync(resolve(root, 'index.html'))) throw new Error('Run npm run build before starting the server.');
const token = process.env.CODEFORM_API_KEY ?? '';
if (token && token.length < 32) throw new Error('CODEFORM_API_KEY must be at least 32 characters.');
const headers = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; worker-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
};
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
};

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}
const failure = (response, status, code, message) => json(response, status, { error: { code, message } });
let used = 0;
let periodEnds = 0;

function authenticate(request) {
  const actual = Buffer.from(request.headers.authorization ?? '');
  const expected = Buffer.from('Bearer ' + token);
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

async function body(request) {
  let total = 0;
  const chunks = [];
  for await (const chunk of request) {
    total += chunk.length;
    if (total > 16384) return { oversized: true };
    chunks.push(chunk);
  }
  return { value: JSON.parse(Buffer.concat(chunks).toString('utf8')) };
}

async function api(request, response, path) {
  if (!token || !['/api/v1/qr', '/api/v1/barcode'].includes(path)) return failure(response, 404, 'not_found', 'Endpoint unavailable.');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return failure(response, 405, 'method_not_allowed', 'Use POST.');
  }
  const now = Date.now();
  if (now >= periodEnds) { periodEnds = now + 60_000; used = 0; }
  if (used >= 120) {
    response.setHeader('Retry-After', String(Math.ceil((periodEnds - now) / 1000)));
    return failure(response, 429, 'rate_limited', 'Try again in one minute.');
  }
  used++;
  if (!authenticate(request)) return failure(response, 401, 'unauthorized', 'A valid bearer key is required.');
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return failure(response, 415, 'unsupported_media_type', 'Use application/json.');
  if (Number(request.headers['content-length']) > 16384) return failure(response, 413, 'payload_too_large', 'Request exceeds 16 KB.');
  let input;
  try {
    const { value, oversized } = await body(request);
    if (oversized) return failure(response, 413, 'payload_too_large', 'Request exceeds 16 KB.');
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('Expected a JSON object.');
    input = value;
  } catch { return failure(response, 400, 'invalid_json', 'Send a valid JSON object.'); }
  try {
    let symbol;
    if (path.endsWith('/qr')) {
      const { type = 'text', fields } = input;
      if (!fields || Array.isArray(fields) || typeof fields !== 'object' || Object.values(fields).some(value => typeof value !== 'string')) throw new Error('Provide a fields object containing strings.');
      symbol = buildQr(payloadFor(type, fields));
    } else {
      if (typeof input.format !== 'string' || typeof input.value !== 'string') throw new Error('Provide format and value strings.');
      symbol = buildBarcode(input.format, input.value);
    }
    response.writeHead(200, { 'Content-Type': types['.svg'], 'Content-Disposition': 'attachment; filename="code.svg"', 'Cache-Control': 'no-store' });
    response.end(symbol.svg);
  } catch (error) { return failure(response, 422, 'invalid_input', String(error.message ?? error).slice(0, 240)); }
}

const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (request, response) => {
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path.startsWith('/api/')) return await api(request, response, path);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      return failure(response, 405, 'method_not_allowed', 'Use GET or HEAD.');
    }
    if (path === '/healthz') {
      if (request.method === 'HEAD') { response.writeHead(200, { 'Cache-Control': 'no-store' }); return response.end(); }
      return json(response, 200, { status: 'ok' });
    }
    if (path.includes('\\') || path.includes('\0') || path.split('/').some(segment => segment.startsWith('.'))) return failure(response, 404, 'not_found', 'File not found.');
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(resolve(root) + sep)) return failure(response, 404, 'not_found', 'File not found.');
    const contentType = types[extname(file)];
    const entry = contentType ? await stat(file).catch(() => null) : null;
    if (!entry?.isFile()) return failure(response, 404, 'not_found', 'File not found.');
    response.writeHead(200, {
      'Content-Type': contentType, 'Content-Length': entry.size,
      'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    if (request.method === 'HEAD') return response.end();
    const stream = createReadStream(file);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  } catch {
    if (!response.headersSent) return failure(response, 400, 'bad_request', 'The request could not be processed.');
    response.destroy();
  }
});
server.listen(Number(process.env.PORT ?? 8080), process.env.HOST || '127.0.0.1', () => {
  console.info('Codeform listening on port ' + server.address().port);
});

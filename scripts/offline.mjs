import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const assets = await readdir('dist/assets');
const files = ['/', '/codeform.svg', '/manifest.webmanifest', '/codeform-192.png', '/codeform-512.png', ...assets.map(name => '/assets/' + name)];
const hash = createHash('sha256');
for (const file of files) hash.update(await readFile('dist' + (file === '/' ? '/index.html' : file)));
const version = hash.digest('hex').slice(0, 16);
await writeFile('dist/sw.js', `const cacheName = 'codeform-${version}';
const appAssets = ${JSON.stringify(files)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(appAssets)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('codeform-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match('/')));
  } else if (appAssets.includes(url.pathname) && !url.search) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(request)) || fetch(request)));
  }
});
`);

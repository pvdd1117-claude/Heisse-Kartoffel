// Offline-Cache. VERSION bei jeder Änderung erhöhen, sonst bleibt der alte Stand auf dem Handy.
const VERSION = 'kartoffel-v1';
const FILES = ['./', 'index.html', 'style.css', 'ui.js', 'logic.js', 'tasks.js', 'sound.js',
  'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k.startsWith('kartoffel-') && k !== VERSION).map((k) => caches.delete(k)))));
});
self.addEventListener('fetch', (e) => {
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request)));
});

// عامل خدمة بسيط: يخلي سمرة تنزل كتطبيق. ما نخزن شي عشان التحديثات توصل على طول.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
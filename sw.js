/* Sustituye la caché antigua de Control Operacional por una versión de limpieza.
   La instalación usa manifest.json. Firebase requiere conexión y no se almacena aquí. */
function isControlOperationalCache(name) {
  return /^control-op-v\d+$/.test(name);
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    try {
      const names = await caches.keys();
      await Promise.allSettled(names.filter(isControlOperationalCache).map(name => caches.delete(name)));
      await self.clients.claim();
      const clients = await self.clients.matchAll({ type: 'window' });
      await Promise.allSettled(clients.map(client => client.navigate(client.url)));
    } finally {
      await self.registration.unregister();
    }
  })());
});

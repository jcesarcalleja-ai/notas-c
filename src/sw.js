// Template: the build fills in the version and the file list.
const CACHE = 'notas-c-__VERSION__';
const FICHEROS = __FICHEROS__;
const PROPIOS = new Set(FICHEROS.map((f) => new URL(f, location.href).pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHEROS.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n.startsWith('notas-c-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'activar') void self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const clave = request.mode === 'navigate' ? './' : request;
      const guardada = await cache.match(clave, { ignoreSearch: true, ignoreVary: true });
      if (guardada) return guardada;
      // Another site on the same origin may have emptied the cache: fill it again.
      const respuesta = await fetch(request);
      if (respuesta.ok && PROPIOS.has(new URL(request.url).pathname)) await cache.put(clave, respuesta.clone());
      return respuesta;
    }),
  );
});

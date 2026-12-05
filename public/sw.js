/*
 * Service worker do Painel do Casal.
 * - Páginas: rede primeiro; sem internet, abre o index.html guardado.
 * - /assets/ (nomes com hash, nunca mudam): cache primeiro.
 * - Supabase e outros domínios: não passam por aqui (dados sempre frescos).
 * Ao publicar uma versão nova, o app mostra "Atualizar" e manda SKIP_WAITING.
 */
const VERSAO = 'v1';
const CACHE = `painel-${VERSAO}`;
const BASICOS = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICOS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((n) => n.startsWith('painel-') && n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      (async () => {
        try {
          const resp = await fetch(req);
          const c = await caches.open(CACHE);
          c.put('/index.html', resp.clone());
          return resp;
        } catch {
          return (await caches.match('/index.html')) || (await caches.match('/')) || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(
      (async () => {
        const salvo = await caches.match(req);
        if (salvo) return salvo;
        const resp = await fetch(req);
        if (resp.ok) (await caches.open(CACHE)).put(req, resp.clone());
        return resp;
      })(),
    );
    return;
  }

  // Ícones e demais arquivos públicos: rede, com o cache como reserva
  e.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) caches.open(CACHE).then((c) => c.put(req, resp.clone()));
        return resp;
      })
      .catch(async () => (await caches.match(req)) || Response.error()),
  );
});

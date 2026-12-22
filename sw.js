/* Service worker do Controle de Tacógrafo — a app funciona sem rede.
   - Na instalação guarda TODOS os ficheiros da app (HTML, manifesto, ícones, fontes, biblioteca Excel).
     Todos são do próprio site: já não há CDN que possa falhar e estragar a instalação (cache.addAll é
     «tudo ou nada»). O tools/build.mjs confirma que esta lista está completa e que todos os ficheiros existem.
   - Página: tenta a rede (no máximo 4 s) para trazer a versão mais recente; sem rede ou rede lenta, usa a cache.
   - Restantes ficheiros: cache primeiro.
   - O tools/build.mjs acrescenta ao nome da cache um resumo (hash) dos ficheiros: qualquer alteração
     publicada muda este ficheiro e a nova versão instala-se sozinha. */
const CACHE = 'tacografo-v5.1-offline';
const ASSETS = [
  './', './index.html', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png',
  './fonts/fonts.css',
  './fonts/barlow-condensed-latin-500-normal.woff2', './fonts/barlow-condensed-latin-ext-500-normal.woff2',
  './fonts/barlow-condensed-latin-600-normal.woff2', './fonts/barlow-condensed-latin-ext-600-normal.woff2',
  './fonts/barlow-condensed-latin-700-normal.woff2', './fonts/barlow-condensed-latin-ext-700-normal.woff2',
  './fonts/ibm-plex-sans-latin-400-normal.woff2', './fonts/ibm-plex-sans-latin-ext-400-normal.woff2',
  './fonts/ibm-plex-sans-latin-500-normal.woff2', './fonts/ibm-plex-sans-latin-ext-500-normal.woff2',
  './fonts/ibm-plex-sans-latin-600-normal.woff2', './fonts/ibm-plex-sans-latin-ext-600-normal.woff2',
  './fonts/ibm-plex-sans-latin-700-normal.woff2', './fonts/ibm-plex-sans-latin-ext-700-normal.woff2',
  './fonts/ibm-plex-mono-latin-400-normal.woff2', './fonts/ibm-plex-mono-latin-ext-400-normal.woff2',
  './fonts/ibm-plex-mono-latin-500-normal.woff2', './fonts/ibm-plex-mono-latin-ext-500-normal.woff2',
  './fonts/ibm-plex-mono-latin-600-normal.woff2', './fonts/ibm-plex-mono-latin-ext-600-normal.woff2',
  './vendor/xlsx.bundle.js'
];
const PREFIXO = 'tacografo-';
const ESPERA_REDE = 4000; // ms: com rede fraca, a página abre da cache em vez de ficar à espera

self.addEventListener('install', e => {
  // cache:'reload' — vai sempre ao servidor, para não guardar uma cópia antiga da cache HTTP do browser
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // só apaga caches antigas desta app (não mexe noutras caches do mesmo site)
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const PAGINA_SEM_REDE = '<!DOCTYPE html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Sem ligação</title><body style="font:16px system-ui,sans-serif;padding:24px;text-align:center">' +
  '<h1 style="font-size:20px">Sem ligação</h1><p>A app ainda não ficou guardada neste aparelho. Abre-a uma vez com internet.</p>' +
  '<button onclick="location.reload()" style="padding:12px 20px;font-size:16px">Tentar outra vez</button></body></html>';

async function daCache(req, opts) {
  const c = await caches.open(CACHE);
  return c.match(req, opts);
}

const LENTA = Symbol('lenta');
const espera = ms => new Promise(ok => setTimeout(() => ok(LENTA), ms));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;     // nuvem (Supabase) e outros domínios: sempre pela rede, sem cache
  if (u.pathname.endsWith('.apk')) return;           // o APK é grande e só se descarrega com rede

  if (r.mode === 'navigate') {
    const ePagina = u.pathname.endsWith('/') || u.pathname.endsWith('/index.html');
    e.respondWith((async () => {
      const rede = fetch(r).then(res => {
        // guarda só a página da app (nunca outro ficheiro aberto por navegação)
        if (ePagina && res.ok && res.type === 'basic' && (res.headers.get('content-type') || '').includes('text/html')) {
          const cp = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp));
        }
        return res;
      });
      rede.catch(() => {});
      const res = await Promise.race([rede, espera(ESPERA_REDE)]).catch(() => null);
      if (res && res !== LENTA) return res;
      const hit = ePagina ? (await daCache('./index.html') || await daCache('./')) : await daCache(r, {ignoreSearch: true});
      if (hit) return hit;
      // nada em cache: se a rede só estava lenta, espera por ela
      try { return await rede; }
      catch (x) { return new Response(PAGINA_SEM_REDE, {status: 503, headers: {'Content-Type': 'text/html; charset=utf-8'}}); }
    })());
    return;
  }

  e.respondWith((async () => {
    const hit = await daCache(r, {ignoreSearch: u.pathname.endsWith('/index.html')});
    if (hit) return hit;
    try {
      const res = await fetch(r);
      if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    } catch (x) {
      return new Response('', {status: 504, statusText: 'Sem rede'});
    }
  })());
});

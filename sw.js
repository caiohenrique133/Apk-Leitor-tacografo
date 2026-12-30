/* Service worker do Controle de Tacógrafo — offline primeiro.
   - Na instalação guarda TODOS os ficheiros da app (HTML, manifesto, ícones, fontes, biblioteca Excel).
   - Serve sempre da cache: a app abre e funciona igual sem rede.
   - Versão nova: o browser vê que este ficheiro mudou, instala a nova cache em segundo plano e a página
     mostra «Nova versão». A troca só acontece quando o condutor toca em Atualizar (mensagem 'ativar').
   O tools/build.mjs acrescenta ao nome da cache um resumo (hash) de todos os ficheiros: qualquer
   alteração publicada muda este ficheiro e chega aos telemóveis, mesmo que se esqueça de subir a versão. */
const CACHE = 'tacografo-v5.7-beta';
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

self.addEventListener('install', e => {
  // cache:'reload' — vai sempre ao servidor, para não guardar uma cópia antiga da cache HTTP do browser
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'})))));
  // primeira instalação: ativa logo (não há versão antiga a substituir)
  if (!self.registration.active) self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXO) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.tipo === 'ativar') self.skipWaiting();
  else if (d.tipo === 'versao' && e.source) e.source.postMessage({tipo: 'versao', cache: CACHE});
});

const PAGINA_SEM_REDE = '<!DOCTYPE html><html lang="pt-PT"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Sem ligação</title><body style="font:16px system-ui,sans-serif;padding:24px;text-align:center">' +
  '<h1 style="font-size:20px">Sem ligação</h1><p>A app ainda não ficou guardada neste aparelho. Abre-a uma vez com internet.</p>' +
  '<button onclick="location.reload()" style="padding:12px 20px;font-size:16px">Tentar outra vez</button></body></html>';

async function daCache(req, opts) {
  const c = await caches.open(CACHE);
  return c.match(req, opts);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;     // nuvem (Supabase) e outros: sempre pela rede, sem cache
  if (u.pathname.endsWith('.apk')) return;           // o APK é grande e só se descarrega com rede

  if (r.mode === 'navigate') {
    // a página vem sempre da cache (abre logo, com ou sem rede); a atualização chega pelo sw.js novo
    e.respondWith((async () => {
      const hit = await daCache('./index.html') || await daCache('./');
      if (hit) return hit;
      try { return await fetch(r); }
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

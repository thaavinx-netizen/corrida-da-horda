// Play Hordex: guarda o jogo inteiro no aparelho, para abrir sem internet.
// LISTA é escrita por ferramentas/versao.py: rode sempre que mudar algo em site/play, senão os celulares não recebem a versão nova.
const LISTA = {
  "cena.js": "8192b0b86482d81c",
  "desenho.js": "269cde9c96eee23f",
  "fundo.webp": "3cb1f77b0a961851",
  "herois.js": "922b154322abc84d",
  "imagens.js": "b270cd914d5d76a4",
  "index.html": "f58490ffb16f2ee1",
  "lib/GLTFLoader.js": "5c15967ba830918a",
  "lib/fonte/baloo-2-latin-600-normal.woff2": "ffc22b431dcb0137",
  "lib/fonte/baloo-2-latin-800-normal.woff2": "3e36c57e37bda5b5",
  "lib/three.min.js": "9274bbcec8d96168",
  "modelos.js": "536095faf4b45625",
  "poderes.js": "1640d0e7fa5a2e54",
  "ranking.js": "bec68e9ab199c972",
  "regras.js": "2890c07a25d78e9b",
  "som.js": "6de560532087a366",
  "telas.js": "0bcfc6378be3dce1"
};
const CACHE = 'playhordex-arquivos', chave = f => new URL('_guardado/' + LISTA[f], self.registration.scope).href;
const sha = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
// só baixa o que mudou e confere cada arquivo; se algo falhar, a versão anterior continua valendo
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE); await Promise.all(Object.keys(LISTA).map(async f => {
    if (await c.match(chave(f))) return; const r = await fetch(f + '?v=' + LISTA[f], { cache: 'no-store' }); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer(); if (await sha(b) !== LISTA[f]) throw new Error(f + ' ainda não é a versão nova');
    await c.put(chave(f), new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
  }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(CACHE), usa = new Set(Object.keys(LISTA).map(chave)); for (const q of await c.keys()) if (!usa.has(q.url)) await c.delete(q); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'troca') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), raiz = new URL(self.registration.scope); if (e.request.method !== 'GET' || u.origin !== raiz.origin || !u.pathname.startsWith(raiz.pathname)) return;
  const f = u.pathname.slice(raiz.pathname.length) || 'index.html'; if (!LISTA[f]) return; e.respondWith(caches.open(CACHE).then(c => c.match(chave(f))).then(r => r || fetch(e.request)));
});

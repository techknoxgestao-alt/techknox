// Tech Knox: guarda o app no aparelho para abrir sem internet
const CACHE = 'techknox-v4';
const FOTOS = 'techknox-fotos'; // fotos dos produtos (Drive): ficam guardadas para abrir sem internet
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || /script\.google(usercontent)?\.com/.test(r.url)) return;
  // foto de produto: usa a guardada no aparelho; se não tiver, baixa uma vez e guarda
  if (/^https:\/\/lh3\.googleusercontent\.com\/d\//.test(r.url)) { e.respondWith(caches.open(FOTOS).then(async c => (await c.match(r.url)) || fetch(r).then(resp => { if (resp && (resp.ok || resp.type === 'opaque')) c.put(r.url, resp.clone()); return resp; }))); return; }
  // a página do app vem sempre da internet (versão mais nova); sem internet, usa a guardada
  if (r.mode === 'navigate') { e.respondWith(fetch(r, {cache: 'no-store'}).then(resp => { if (resp.ok) { const cp = resp.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return resp; }).catch(() => caches.match('./index.html'))); return; }
  // o resto: mostra o guardado na hora e atualiza por trás
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvo = await c.match(r, {ignoreSearch: r.mode === 'navigate'});
    const rede = fetch(r).then(resp => { if (resp && (resp.ok || resp.type === 'opaque')) c.put(r, resp.clone()); return resp; }).catch(() => salvo || (r.mode === 'navigate' ? c.match('./index.html') : undefined));
    return salvo || rede;
  }));
});

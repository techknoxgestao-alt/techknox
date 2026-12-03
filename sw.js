// Tech Knox: guarda o app no aparelho para abrir sem internet
const CACHE = 'techknox-v2';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || /script\.google(usercontent)?\.com/.test(r.url)) return;
  // mostra a versão guardada na hora e atualiza por trás quando tem internet
  e.respondWith(caches.open(CACHE).then(async c => {
    const salvo = await c.match(r, {ignoreSearch: r.mode === 'navigate'});
    const rede = fetch(r).then(resp => { if (resp && (resp.ok || resp.type === 'opaque')) c.put(r, resp.clone()); return resp; }).catch(() => salvo || (r.mode === 'navigate' ? c.match('./index.html') : undefined));
    return salvo || rede;
  }));
});

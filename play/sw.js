'use strict';
// THE WEBSITE'S GAME WITHOUT INTERNET (2026-12-25, the performance list item 49). Registered by js/quality.js, only on the website.
// The internet always comes first for the page itself, so an update is never held back; the kept copy is only opened when there is
// no answer. The game's files carry their build in the address (?v=build), so a kept one can never be an old one. The big art file
// is left out: js/boot.js keeps it in the browser itself. Everything else (the game server, online play, saves) passes by untouched.
// To switch it off for everyone: publish this file with OFF = true; it then empties its store and takes itself away.
const OFF = false, BOX = 'zch-offline';
const here = u => u.startsWith(self.registration.scope), build = u => { const m = /[?&]v=(\d+\.\d+\.\d+-\d+)$/.exec(u); return m ? m[1] : ''; };
// (a file that came on a second try has _1 after its build: kept under the plain address, the one asked for first)
const plain = u => /loadscreen\.js/.test(u) ? u.split('?')[0] : u.replace(/([?&]v=\d+\.\d+\.\d+-\d+)_\d+$/, '$1');
const within = (p, ms) => Promise.race([p, new Promise((y, n) => setTimeout(() => n(new Error('slow')), ms))]);
const page = u => u.split(/[?#]/)[0].replace(/index\.html$/, '');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(OFF ? caches.delete(BOX).then(() => self.registration.unregister()) : self.clients.claim()));
// the game tells which files it has loaded: they are put in the store (from the browser's own copy, no new download) and those of older builds go
self.addEventListener('message', e => {
  const d = e.data || {}; if (OFF || !d.build || !Array.isArray(d.keep)) return;
  e.waitUntil((async () => {
    const box = await caches.open(BOX), have = new Set((await box.keys()).map(r => r.url));
    const want = [...new Set(d.keep.map(plain))].filter(u => here(u) && !u.includes('pack.bin') && !have.has(u) && (build(u) === d.build || /\.ttf$|loadscreen\.js|\.(png|jpg|webp|json|webmanifest)$/.test(u.split('?')[0])));
    for (let i = 0; i < want.length; i += 4) await Promise.all(want.slice(i, i + 4).map(async u => { try { const r = await within(fetch(u, { cache: 'force-cache' }), 20000); if (r.ok) await box.put(u, r); } catch (x) {} }));
    try { const r = await within(fetch(d.page, { cache: 'no-cache' }), 20000), t = r.ok && await r.clone().text(); if (t && t.includes(d.build)) await box.put(page(d.page), r); } catch (x) {}
    for (const r of await box.keys()) { const b = build(r.url); if (b && b !== d.build) await box.delete(r); }
  })());
});
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url; if (OFF || q.method !== 'GET' || !here(u) || u.includes('pack.bin') || q.headers.has('range')) return;
  if (q.mode === 'navigate') { if (page(u) === self.registration.scope) e.respondWith(fetch(q).catch(async x => (await (await caches.open(BOX)).match(page(u))) || Promise.reject(x))); return; }
  // a file: the internet (or the browser's own copy) as always; the kept one only when that fails
  e.respondWith(fetch(q).catch(async x => { const box = await caches.open(BOX); return (await box.match(plain(u))) || Promise.reject(x); }));
});

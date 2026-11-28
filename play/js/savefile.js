'use strict';
// SAVE FILES AND BACKUPS (2026-11-08, before release): a browser can lose its storage (it has happened), and the disk copy
// (main.js diskSave) only exists with the local tools server. So:
//   EXPORT SAVE    (Esc ▸ SETTINGS) downloads your hero as a small .json file to keep anywhere
//   IMPORT SAVE    loads a hero from such a file (it asks first; the hero you had is kept as a backup)
//   RESTORE BACKUP the browser keeps three rolling backups (a new one at most every 10 minutes of saving); this brings back
//                  the newest one. At start-up, a save that can't be read falls back to the newest good backup (main.js safeLoad).
// Backups are [{ at, lv, name, data }], newest first.
// D3 (2026-11-27): they live in IndexedDB now (main.js BKDB: database zch_store, key 'zch_backups'), out of the ~5 MB of
// localStorage the main save needs. The ones already in localStorage 'zch_backups' move over once, and that copy is removed only
// after IndexedDB is read back holding them. Without IndexedDB (or when it fails) they stay in localStorage, as before.
// SAVEFILE.list is the IndexedDB list kept in memory, so the menu and RESTORE BACKUP read it at once.
// (J4: each hero slot keeps its own three: slot 1 'zch_backups', slot 2 'zch_backups_s2'... main.js SLOT_KEYS)
const SAVEFILE = { key: SLOT_KEYS.backups, keep: 3, every: 600000, list: null, idb: null, ready: null };
const sfLsBackups = () => { try { const L = JSON.parse(localStorage.getItem(SAVEFILE.key) || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
const sfBackups = () => (SAVEFILE.idb === true && Array.isArray(SAVEFILE.list) ? SAVEFILE.list : sfLsBackups());
const sfOk = p => p && typeof p === 'object' && p.lv && Array.isArray(p.gear);
// (D3: two lists as one, newest first, each backup once, at most SAVEFILE.keep)
function sfMerge(a, b) {
  const L = [], seen = new Set();
  for (const B of [].concat(a || [], b || [])) { if (!B || typeof B.data !== 'string' || !B.at) continue; const k = B.at + ':' + B.data.length; if (seen.has(k)) continue; seen.add(k); L.push(B); }
  L.sort((x, y) => y.at - x.at); L.length = Math.min(L.length, SAVEFILE.keep); return L;
}
// D1: the newest backup's time is kept in memory (read once), so an ordinary save no longer parses all three backups
SAVEFILE.at = null;
// D3: open IndexedDB, move any localStorage backups in (once), and keep the list in memory
SAVEFILE.ready = (typeof bkOpen === 'function' ? bkOpen() : Promise.resolve(null)).then(db => {
  if (!db) { SAVEFILE.idb = false; return; }
  const ls = sfLsBackups();
  const got = ls.length ? bkUpdate(SAVEFILE.key, cur => sfMerge(Array.isArray(cur) ? cur : [], ls)) : bkGet(SAVEFILE.key).then(v => (Array.isArray(v) ? v : []));
  return got.then(L => {
    // (the move failed: everything stays in localStorage for this session, and is tried again next time)
    if (!Array.isArray(L)) { SAVEFILE.idb = false; return; }
    SAVEFILE.list = L; SAVEFILE.idb = true;
    if (L[0] && (SAVEFILE.at == null || L[0].at > SAVEFILE.at)) SAVEFILE.at = L[0].at;
    if (!ls.length) return;
    // (the localStorage copy goes only once IndexedDB, read back, holds the newest of them and as many as there were, up to 3)
    return bkGet(SAVEFILE.key).then(V => {
      if (!Array.isArray(V) || !V.length || V[0].at < ls[0].at || V.length < Math.min(SAVEFILE.keep, ls.length)) return;
      try { if (localStorage.getItem(SAVEFILE.key) === JSON.stringify(ls)) localStorage.removeItem(SAVEFILE.key); } catch (e) {}
    });
  });
}).catch(e => { console.warn('Backups: IndexedDB unavailable', e); if (SAVEFILE.idb == null) SAVEFILE.idb = false; });
// (the old way, and the fallback: the list in localStorage; short on space, just the newest is kept)
function sfLsWrite(E) {
  const L = sfLsBackups(); L.unshift(E); while (L.length > SAVEFILE.keep) L.pop();
  try { localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e) { try { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e2) { console.warn('Backup could not be stored', e2); return false; } }
}
// D3: one backup written where the backups live; resolves true once it is stored
function sfBackupWrite(E) {
  if (SAVEFILE.idb !== true) return Promise.resolve(sfLsWrite(E));
  return bkUpdate(SAVEFILE.key, cur => { const L = Array.isArray(cur) ? cur.slice() : []; L.unshift(E); while (L.length > SAVEFILE.keep) L.pop(); return L; })
    .then(L => {
      if (Array.isArray(L)) { SAVEFILE.list = L; return true; }
      // (IndexedDB refused it: localStorage takes it instead, and the menu's list shows it too)
      const ok = sfLsWrite(E); if (ok) SAVEFILE.list = sfMerge([E], SAVEFILE.list); return ok;
    });
}
// a backup of pr, at most every SAVEFILE.every unless forced; returns a promise that resolves once it is stored (D3: IndexedDB
// is asynchronous, so sfUse waits for it before the page reloads)
function sfBackup(pr, force, json) {
  if (!sfOk(pr)) return Promise.resolve(false);
  if (SAVEFILE.at == null) { const L0 = sfBackups(); SAVEFILE.at = L0[0] && L0[0].at || 0; }
  if (!force && Date.now() - SAVEFILE.at < SAVEFILE.every) return Promise.resolve(false);
  // (D3: while IndexedDB is still opening, an ordinary backup waits for a later save; a forced one waits for it to open)
  if (SAVEFILE.idb == null && !force) return Promise.resolve(false);
  // (json: the text saveGame has just written, reused; the backup is the hero as it is now, even if it is stored a moment later)
  // (backups are kept compact: only this version and later read them)
  const data = typeof saveJson === 'function' ? saveJson(pr, true) : (json || JSON.stringify(pr));
  const E = { at: Date.now(), lv: pr.lv, name: (pr.look && pr.look.name) || 'Hero', data };
  SAVEFILE.at = E.at;
  return (SAVEFILE.idb == null ? SAVEFILE.ready.then(() => sfBackupWrite(E)) : sfBackupWrite(E)).catch(e => { console.warn('Backup could not be stored', e); return false; });
}
// every real save may also make a backup (a co-op guest's or a test's stubbed save never reaches saveGame through here)
// A6: when the browser is out of room for the save itself, the older backups make way (the newest one stays) and the save
// is tried once more; the player is told once per session (core.js saveFullWarn)
{ const sg = saveGame; saveGame = s => {
  let ok = sg(s);
  if (ok === false) {
    // (D3: only backups still kept in localStorage take room there; IndexedDB ones do not)
    try { const L = sfLsBackups(); if (L.length > 1) { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); ok = sg(s); } } catch (e) {}
    try { saveFullWarn(); } catch (e) {}
  }
  try { sfBackup(s, false, SAVEQ.obj === s ? SAVEQ.json : null); } catch (e) {}
  return ok;
}; }
const sfAgo = at => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
// D5: a save file holds the hero in the saved (compact) form, made by core.js saveJson like every other copy; IMPORT expands it
const sfFileText = pr => `{"zenoniaSave":1,"at":${Date.now()},"profile":${saveJson(pr)}}`;
function sfExport() {
  const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
  if (GAME.profile) GAME.save();
  // D1: an export writes the queued save straight away
  try { saveFlush(); } catch (e) {}
  const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const url = URL.createObjectURL(new Blob([sfFileText(pr)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `zenonia_${name}_lv${pr.lv}_${stamp}.json`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  GAME.toast(`Saved ${a.download}: keep it somewhere safe`, '#8fffb0');
}
// put a hero in place and restart into the title (CONTINUE picks it up); the hero you had is backed up first
function sfUse(p, what) {
  let m; try { m = migrateProfile(JSON.parse(JSON.stringify(p))); } catch (e) { m = null; }
  if (!sfOk(m)) { GAME.toast(`That ${what} can't be read`, '#ff8a8a'); return; }
  // (D3: the backup is stored asynchronously; the reload below waits for it, at most 4 s)
  const cur = GAME.profile || GAME.saved, bk = sfOk(cur) ? sfBackup(cur, true) : null;
  if (!confirm(`Load ${(m.look && m.look.name) || 'this hero'} (Lv ${m.lv}) from the ${what}?\nThe hero you have now is kept as a backup.`)) return;
  // D1: the hero in play's queued save lands first (as it did when every save was written at once), then the new hero over it
  try { saveFlush(); } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, saveJson(m)); } catch (e) { GAME.toast('The browser would not store it', '#ff8a8a'); return; }
  if (typeof diskSave === 'function') try { diskSave(m); } catch (e) {}
  GAME.save = () => {};   // (the hero in play must not write over it while the page reloads)
  // (diary.js's closing page must not write the old hero back either)
  GAME.heroMoving = true;
  Promise.race([Promise.resolve(bk).catch(() => {}), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => location.reload(), 300));
}
function sfImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 8e6) { GAME.toast('That file is too big to be a save', '#ff8a8a'); return; }
    f.text().then(s => { let j; try { j = JSON.parse(s); } catch (e) { j = null; } sfUse(j && j.profile ? j.profile : j, 'save file'); });
  };
  inp.click();
}
function sfRestore() {
  // (D3: the backups are still being read from IndexedDB, a moment after start-up)
  if (SAVEFILE.idb == null) { GAME.toast('Backups are still loading: try again in a moment', '#c9c1a8'); return; }
  const L = sfBackups(); if (!L.length) { GAME.toast('No backups yet: one is made as you play', '#c9c1a8'); return; }
  let p; try { p = JSON.parse(L[0].data); } catch (e) { p = null; }
  sfUse(p, `backup from ${sfAgo(L[0].at)}`);
}
SET_ROWS.push(
  { id: 'export', name: 'EXPORT SAVE', steps: null, label: () => 'Download a save file', act: () => sfExport() },
  { id: 'import', name: 'IMPORT SAVE', steps: null, label: () => 'Load a save file', act: () => sfImport() },
  { id: 'backup', name: 'RESTORE BACKUP', steps: null, label: () => { const L = sfBackups(); return L.length ? `Lv ${L[0].lv} · ${sfAgo(L[0].at)}` : 'None yet'; }, act: () => sfRestore() },
);

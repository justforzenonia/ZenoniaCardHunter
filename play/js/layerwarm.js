'use strict';
// THE LAYER'S FIRST FRAMES MADE READY (2026-12-27, lag report JEAW4Y, the user: "BUILD IT"). On the user's S22 single frames of 120-180 ms in the
// Abyss Tower's fights. Two drawings of a Layer stood out on this PC (31 ms and 17 ms in the frame they came in):
//   the column of light (layerswords.js lpowColumn) was drawn anew every frame on a canvas resized every frame, two of them at the release. Now each
//     colour's column is drawn once (LCOL) and stretched to size: the same light, a plain picture to draw.
//   the hero in white (world.js whiteBanks) had their whole picture sheet recoloured in the frame the Layer began. Now it is done beforehand, a few
//     rows per idle moment (perfmemo.js PWARM), for the Layer you have picked; if it is not ready in time it is made then, as before.
const LWARM = { on: true, W: 64, H: 512, rows: 24, cols: new Map(), made: 0 };
function lcolPic(rgb) {
  let c = LWARM.cols.get(rgb); if (c) return c;
  c = document.createElement('canvas'); const W = c.width = LWARM.W, H = c.height = LWARM.H, g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, W, 0); hg.addColorStop(0, `rgba(${rgb},0)`); hg.addColorStop(0.5, `rgba(${rgb},1)`); hg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = hg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, H, 0, 0); for (let i = 0; i <= 10; i++) { const v = i / 10, k = Math.min(1, v / 0.12) * Math.pow(1 - v, 1.6); vg.addColorStop(v, `rgba(0,0,0,${Math.min(1, k * 1.6)})`); }
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (LWARM.cols.size > 24) LWARM.cols.clear(); LWARM.cols.set(rgb, c); return c;
}
{
  const base = lpowColumn;
  lpowColumn = (x, y, h, wd, rgb, al) => {
    if (!LWARM.on) return base(x, y, h, wd, rgb, al); if (h < 2 || al <= 0) return;
    const W = Math.max(2, Math.ceil(wd * 2)), H = Math.ceil(h);
    ctx.save(); ctx.globalAlpha = al; ctx.imageSmoothingEnabled = true; ctx.drawImage(lcolPic(rgb), Math.round(x - W / 2), Math.round(y - H), W, H); ctx.restore();
  };
}
// one job per hero sheet and Layer: style.js recolorBank, with the same key and the same colours, in steps
function lwarmBody(bank, outfitId) {
  const src = bank.canvas || img(bank.img || (bank.imgs && bank.imgs[0])), key = (bank.img || (bank.imgs && bank.imgs[0])) + '|ascendHair|' + outfitId, hair = STYLE_COLORS.ascendHair, outfit = STYLE_COLORS[outfitId];
  if (STYLE_CACHE[key]) return true; if (!src || (src.complete === false) || !(src.naturalWidth || src.width)) return false;
  let J = LWARM.job; if (!J || J.key !== key || J.src !== src) {
    const c = document.createElement('canvas'); c.width = src.naturalWidth || src.width; c.height = src.naturalHeight || src.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0); LWARM.job = { key, src, c, g, y: 0 }; return 'step';
  }
  const h = Math.min(LWARM.rows, J.c.height - J.y);
  if (h > 0) {
    const id = J.g.getImageData(0, J.y, J.c.width, h), px = id.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue; const [hh, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]), part = pixelPart(hh, s, l), rgb = part === 'hair' ? applyColor(hh, s, l, hair) : part === 'outfit' && outfit && outfit.h != null ? applyColor(hh, s, l, outfit) : null;
      if (rgb) { px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; }
    }
    J.g.putImageData(id, 0, J.y); J.y += h; return 'step';
  }
  const out = document.createElement('canvas'); out.width = J.c.width; out.height = J.c.height; out.getContext('2d').drawImage(J.c, 0, 0); pwarmGpu(out);
  if (!STYLE_CACHE[key]) STYLE_CACHE[key] = { ...bank, canvas: out }; LWARM.job = null; LWARM.made++; return true;
}
{
  const base = pwarmWatch;
  pwarmWatch = () => {
    base(); if (!LWARM.on) return;
    const w = GAME.world, p = w && w.player, B = p && p.banks && p.banks.body; if (!B || GAME.scene !== 'world' || typeof layerElementOf !== 'function') return;
    const el = layerElementOf(p), L = LAYER_ELS[el]; if (!L) return;
    pwarmAdd('lcol:' + el, () => { for (const c of [L.glow, cssRgba(L.inner).slice(0, 3).join(',')]) pwarmGpu(lcolPic(c)); return true; });
    if (L.cloth) pwarmAdd('lbody:' + (B.img || (B.imgs && B.imgs[0])) + '|' + L.cloth, () => lwarmBody(B, L.cloth));
  };
}
// THE FIRST TINTED EFFECT of a session cost 13-20 ms on this PC, whichever it was, and the ones after it 0.3 ms: the browser gets the big effect sheet and
// its colour filter ready then. One small drawing a sheet, in an idle moment at the title or the hub, does it before any fight.
setTimeout(() => {
  if (!LWARM.on || typeof pwarmAdd !== 'function') return; const B = D.fx && D.fx.skill, sheets = [D.spellcraft, B && !B.canvas && (B.imgs ? B.imgs[0] : B.img)].filter(Boolean);
  for (const s of sheets) { pwarmImg(s); pwarmAdd('fxtint:' + s, () => {
    const im = img(s); if (!im || !im.complete || !im.naturalWidth) return false;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.filter = 'hue-rotate(40deg) saturate(1.2)'; g.drawImage(im, 0, 0, 32, 32, 0, 0, 32, 32); pwarmGpu(c); return true;
  }); }
}, 3000);

'use strict';
// CREDITS and the VERSION (2026-11-08, release prep). Esc ▸ SETTINGS ▸ CREDITS lists everything the game is built from, with
// each licence; the version shows on the title screen and at the top of the credits. Licence texts sit in assets/ and
// assets/fonts/. CC-BY work (the farm animals) must stay credited here.
const GAME_VERSION = '1.0.0';
const GAME_RELEASE = 'November 20, 2026';
// H10: the date shown comes from the build stamp (window.ZCH_BUILD, e.g. '1.0.0-20261127184057', tools/build_release.py);
// with no stamp (a dev copy run from the folder) it says "dev build" and today's date.
const GAME_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function gameBuildDate() {
  const m = /(\d{4})(\d{2})(\d{2})\d*$/.exec(String(window.ZCH_BUILD || ''));
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${GAME_MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
  const d = new Date(); return `dev build · ${GAME_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function gameVersionLine() { return `Version ${GAME_VERSION} · ${gameBuildDate()}`; }
const CREDITS = [
  // H10: sub is filled in by creditRows (gameVersionLine)
  { name: 'Zenonia Card Hunters', sub: `Version ${GAME_VERSION}`, col: '#ffd23f', ver: true },
  { name: 'Original sprites, maps and music', sub: 'Zenonia and Zenonia 2 by Gamevil (2009). A fan project, not for sale' },
  { name: 'Fredoka (the title screen)', sub: 'The Fredoka Project Authors · SIL Open Font License 1.1' },
  { name: 'Dela Gothic One (the summon kanji)', sub: 'The Dela Gothic One Project Authors · SIL Open Font License 1.1' },
  { name: 'HUD art: Tiny RPG - Mana Soul GUI', sub: 'tiopalada · CC0' },
  { name: 'Window frames: Fantasy Borders', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Glows: Particle Pack', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Spell effects: Elemental Spellcraft', sub: 'NogitsuneGurl, made in The Pixel Loom · free for games' },
  { name: 'Ki aura: Aura38', sub: 'Soluna Software · CC0' },
  { name: 'Quest bubbles: Animated emote bubbles', sub: 'Romain Oltra (OpenGameArt) · CC0' },
  { name: 'Coins: 3D Spinning Gold Coin Sprite', sub: 'OpenGameArt · CC0' },
  { name: 'Farm animals: LPC style farm animals', sub: 'Daniel Eddeland (daneeklu), commissioned by tebruno99 · CC-BY 3.0' },
  // H10: the effect packs added 2026-11-26 (tools/art/vfx_dl/SOURCES.txt; all CC0, credited with thanks)
  { name: 'Level-card effects: PVFX Foundry', sub: 'nerijs (itch.io) · CC0 1.0' },
  { name: 'Raid spell effects: Gothicvania Magic Pack 9', sub: 'ansimuz (OpenGameArt) · CC0' },
  { name: 'Hit sparks and bursts: Free Pixel Effects', sub: 'cs5475 (Godot Asset Store) · CC0 1.0' },
  { name: 'Rare-drop twinkles: Pixel FX Pack', sub: 'CodeManu (OpenGameArt) · CC0' },
  { name: 'Debuff icons: Status Effect Icons', sub: 'GlitchedSpirit (itch.io) · CC-BY 3.0, some recoloured' },
  { name: 'Relic icons: Ancient Artifacts, 30 Relics', sub: 'Kelano Studio (itch.io), free pack' },
  { name: 'WANDER and TOGETHER icons: Free Pirate Stuff Icons', sub: 'CraftPix (craftpix.net), free pack' },
  { name: 'Phone button pictures', sub: '7Soul1 and ArlanTR (OpenGameArt) · CC0; the backpack by the creator, with Google Gemini' },
  { name: 'Casino hall backdrop', sub: 'Generated with Pollinations' },
  // H10: art the creator designed and painted with Google Gemini (DESIGN.md)
  { name: 'Painted art: title logo, Ki, journey map, Relic Hall, card frames, cars, event pictures', sub: 'Designed by the creator, painted with Google Gemini' },
  { name: 'Made with care', sub: 'Thank you for playing. Rest well, hunter', col: '#9fe8a8' },
];
function creditsMenu() { return { type: 'credits', cur: 0, scroll: 0, tab: 0 }; }
function creditRows() { return CREDITS.map(c => ({ name: c.name, sub: c.ver ? gameVersionLine() : c.sub, col: c.col || '#f4ecd8' })); }
function updateCredits(game, m) { const nav = panelNav(m, CREDITS.length, 0); if (nav.back) game.closeMenu(); }
function drawCredits(game, m, now) { panelMenu(m, { title: 'CREDITS', rows: creditRows(), keys: '↑↓ scroll · Esc close' }, now); }
SET_ROWS.push({ id: 'credits', name: 'CREDITS', steps: null, label: () => `v${GAME_VERSION}`, act: () => GAME.openMenu(creditsMenu()) });

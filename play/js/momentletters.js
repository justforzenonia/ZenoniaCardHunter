'use strict';
// K6 LETTERS AFTER BIG MOMENTS (batch 6, 2026-11-27, the user said BUILD IT): someone writes a short warm letter after
//   a zone Guardian falls for the first time (journey.js journeyKill)          key ml-guard-<zone>
//   a story chapter ends, each chapter (chapters.js storyTick, S.ch moves on)  key ml-ch-<chapter>
//   a level card reaches LV 10 for the first time (hollowsoul.js hsoulLevelUp) key ml-lv10-<card kind>
// Your partner writes after a Guardian and a LV 10 card (if you have one with you, alive; signed with their name), else someone
// from town (mail.js MAIL_FOLK, each in their own voice); a chapter's end is always the town's letter. Each letter is sent once
// (mail.js sendMail key) and carries a small gift at most: a loaf of bread or a coin or two. Nothing here is saved beyond the
// mailbox's own keys.
const MOML = {
  // each townsperson's voice: news is a short phrase ("the Guardian of the Fields has fallen"); g is their small gift
  folk: {
    'Farmer Tilda': { g: { items: { bread: 1 } }, t: n => `Word reached the farm that ${n}. I baked a loaf the moment I heard. It is still warm, so eat it now.` },
    'Little Pip': { g: { coins: 1 }, t: n => `Everyone is saying ${n}! I told them I knew you first. Here is my lucky coin. You can give it back when you are famous.` },
    'Washer Bree': { g: { items: { bread: 1 } }, t: n => `I heard ${n}. Bring me whatever you tore doing it and I will mend it. I am proud of you, you know.` },
    'Old Corvin': { g: { coins: 1 }, t: n => `The fish were jumping this morning, and then the news came: ${n}. Sit by the water a while. You have earned the quiet.` },
    'Lamplighter Ves': { g: { coins: 1 }, t: n => `I lit an extra lamp on your road tonight, because ${n}. Walk home slow, and walk home safe.` },
    'Sable the Bard': { g: { coins: 2 }, t: n => `${momlCap(n)}, and I have a new verse already. It rhymes "brave" with "came home safe". I will sing it for you soon.` },
    'Herbalist Oona': { g: { items: { bread: 1 } }, t: n => `The spirit trees hummed louder today. I think they knew ${n}. Rest well tonight, hunter.` },
    'Grandfather Rook': { g: { coins: 1 }, t: n => `I hear ${n}. A fine move. Come to the Lantern Table some evening and tell me how you played it.` },
    'Foundrywoman Hale': { g: { coins: 2 }, t: n => `The engines rang like bells when the news came in: ${n}. The whole foundry cheered. A coin or two for your pocket.` },
    'Auntie Ragna': { g: { items: { bread: 1 } }, t: n => `${momlCap(n)}, and I suppose you have not eaten. Here, bread. Eat all of it. Then sleep.` },
    'Tam Two-Mittens': { g: { coins: 1 }, t: n => `I still have not found my mitten, but I did hear ${n}! That is better news than mittens. Much better.` },
    'Young Bram': { g: { coins: 1 }, t: n => `${momlCap(n)}! The Master let me ring the anvil for you. Three times. Very loud.` },
  },
  // the partner's letters, by moment (P: the partner's name, H: the hero's)
  partner: {
    guard: (P, H, what) => `${H}, I saw it fall. ${what} is gone, and we are both still standing. I keep thinking about it. Thank you for letting me walk beside you. There is bread in here, because you forget to eat. Yours, ${P}`,
    lv10: (P, H, what) => `${H}, your ${what} glowed so bright tonight I had to look away. LV 10! I knew it would. I am a little jealous, and very proud. Yours, ${P}`,
  },
  gift: { guard: { items: { bread: 1 } }, lv10: { coins: 1 } },
};
const momlCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const momlHash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// a writer from town (the same one for the same moment: it is picked from the letter's key)
// (avoid: a writer not to use again, so a chapter's letter never comes from the one who just wrote about its Guardian)
function momlFolk(key, avoid) {
  const names = (typeof MAIL_FOLK !== 'undefined' ? MAIL_FOLK.map(F => F.from) : []).filter(n => MOML.folk[n]);
  const L = names.length ? names : Object.keys(MOML.folk), i = momlHash(key) % L.length;
  return L[i] === avoid && L.length > 1 ? L[(i + 1) % L.length] : L[i];
}
function momlSend(game, kind, key, news, what) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[key]) return null;
  const P = typeof partnerOf === 'function' ? partnerOf(pr) : null, hero = (pr.look && pr.look.name) || 'Hero';
  if (P && !P.dead && P.name && MOML.partner[kind]) {
    return sendMail(game, { key, from: P.name, title: `A letter from ${P.name}`, text: MOML.partner[kind](P.name, hero, what), gifts: JSON.parse(JSON.stringify(MOML.gift[kind] || {})) });
  }
  const who = momlFolk(key), F = MOML.folk[who];
  return sendMail(game, { key, from: who, title: `A letter from ${who}`, text: F.t(news), gifts: JSON.parse(JSON.stringify(F.g)) });
}
// 1. a zone Guardian's first fall
{
  const base = journeyKill;
  journeyKill = (game, w, m, ...a) => {
    const pr = game && game.profile, zi = m && !m.trial ? m.guardian : null, first = zi != null && pr && pr.cleared && !pr.cleared[zi];
    const r = base(game, w, m, ...a);
    if (first && pr.cleared[zi]) {
      try { const Z = ZONES[zi] ? ZONES[zi].name : 'that land'; momlSend(game, 'guard', `ml-guard-${zi}`, `the Guardian of ${Z} has fallen`, `The Guardian of ${Z}`); } catch (e) { console.warn('moment letter', e); }
    }
    return r;
  };
}
// 2. a story chapter's end
{
  const base = storyTick;
  storyTick = (game, w, ...a) => {
    const pr = game && game.profile, S = pr && pr.story, ch = S ? S.ch : null;
    const r = base(game, w, ...a);
    const S2 = pr && pr.story;
    if (ch != null && S2 && S2.ch > ch) {
      try {
        const C = CHAPTERS[ch], title = C && C.title ? C.title.replace(' · ', ': ') : `Chapter ${ch + 1}`;
        const pr2 = game.profile, key = `ml-ch-${ch}`, who = momlFolk(key, C && C.zone != null ? momlFolk(`ml-guard-${C.zone}`) : null), F = MOML.folk[who];
        if (pr2 && !(pr2.mailKeys || {})[key] && typeof sendMail === 'function')
          sendMail(game, { key, from: who, title: `A letter from ${who}`, text: F.t(`you finished ${title}`), gifts: JSON.parse(JSON.stringify(F.g)) });
      } catch (e) { console.warn('chapter letter', e); }
    }
    return r;
  };
}
// 3. a level card reaching LV 10
{
  const base = hsoulLevelUp;
  hsoulLevelUp = (game, w, c, ...a) => {
    const r = base(game, w, c, ...a);
    if (c && c.hl && c.hl.lv === 10) {
      try { const theme = typeof hsTheme === 'function' ? hsTheme(c) : 'dark', name = typeof cardName === 'function' ? cardName(c) : 'level card';
        momlSend(game, 'lv10', `ml-lv10-${theme}`, `your ${name} card has reached LV 10`, `${name} card`); } catch (e) { console.warn('level card letter', e); }
    }
    return r;
  };
}

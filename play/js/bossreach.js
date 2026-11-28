'use strict';
// A SWORD ALWAYS REACHES A BIG BOSS (2026-11-27, the user: "can't hit bear", the week's Ember Lord at a cliff edge; then BUILD
// IT). Plateaus (plateaus.js platApart) stop a blade between a fighter up on a plateau and one below its cliff, judged by the
// point each stands on. A big boss (scale 1.5 or more: the season Lords, raid bosses, Guardians) is drawn so large that its body
// covers the edge while its standing point is on the other level, so every swing was thrown away. For a big boss the cliff rule
// is lifted: if your blow reaches its body, it lands. Ordinary monsters keep the rule.
{
  const base = platApart;
  const big = o => !!(o && o.boss && (o.scale || 1) >= 1.5);
  platApart = (a, b) => (big(a) || big(b) ? false : base(a, b));
}

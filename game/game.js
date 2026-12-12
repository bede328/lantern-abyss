'use strict';
/* Lantern Abyss — an original roguelike deckbuilder.
   You are the last lantern-keeper of a drowned lighthouse, diving three
   acts of branching sea-caves to relight the dawn from the Leviathan.
   Everything is local: no network, no assets, seeded runs. */

/* ================= seeded randomness ================= */
function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function makeRng(seedText) {
  let state = hashSeed(String(seedText)) || 987654321;
  return function nextRandom() {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}
let rng = makeRng('lantern');
function randInt(low, high) { return low + Math.floor(rng() * (high - low + 1)); }
function pick(list) { return list[Math.floor(rng() * list.length)]; }
function shuffle(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}
function sample(list, count) { return shuffle(list).slice(0, count); }

/* ================= card catalogue (24 unique cards) ================= */
/* fx keys: dmg, hits, all, block, draw, energy, weak, vuln, burn, str,
   heal, thorns, exhaustSelf, loseHp, gold. target: enemy|all|self */
const CARD_DEFS = [
  { id:'flare',      name:'Lantern Flare',   cost:1, type:'attack', rarity:'common',   icon:'🔥', target:'enemy', fx:{dmg:7},               text:'Deal <b>7</b> damage.' },
  { id:'anchor',     name:'Anchor Drop',     cost:2, type:'attack', rarity:'common',   icon:'⚓', target:'enemy', fx:{dmg:14},              text:'Deal <b>14</b> damage.' },
  { id:'tide',       name:'Tide Guard',      cost:1, type:'skill',  rarity:'common',   icon:'🌊', target:'self',  fx:{block:9},             text:'Gain <b>9</b> Block.' },
  { id:'shell',      name:'Shell Aegis',     cost:2, type:'skill',  rarity:'common',   icon:'🐚', target:'self',  fx:{block:16},            text:'Gain <b>16</b> Block.' },
  { id:'spark',      name:'Spark Jab',       cost:0, type:'attack', rarity:'common',   icon:'✨', target:'enemy', fx:{dmg:4},               text:'Deal <b>4</b> damage.' },
  { id:'net',        name:'Kelp Net',        cost:1, type:'skill',  rarity:'common',   icon:'🪢', target:'enemy', fx:{weak:2},              text:'Apply <b>2 Weak</b>.' },
  { id:'oil',        name:'Lamp Oil',        cost:1, type:'skill',  rarity:'common',   icon:'🪔', target:'enemy', fx:{burn:4},              text:'Apply <b>4 Burn</b>.' },
  { id:'gaze',       name:'Abyssal Gaze',    cost:1, type:'skill',  rarity:'common',   icon:'👁️', target:'enemy', fx:{vuln:2},              text:'Apply <b>2 Vulnerable</b>.' },
  { id:'current',    name:'Swift Current',   cost:1, type:'skill',  rarity:'common',   icon:'🌀', target:'self',  fx:{draw:2},              text:'Draw <b>2</b> cards.' },
  { id:'harpoon',    name:'Harpoon Toss',    cost:1, type:'attack', rarity:'uncommon', icon:'🔱', target:'enemy', fx:{dmg:9,vuln:1},        text:'Deal <b>9</b> damage. Apply <b>1 Vulnerable</b>.' },
  { id:'double',     name:'Twin Beams',      cost:1, type:'attack', rarity:'uncommon', icon:'🔦', target:'enemy', fx:{dmg:5,hits:2},        text:'Deal <b>5</b> damage <b>twice</b>.' },
  { id:'wave',       name:'Crashing Wave',   cost:2, type:'attack', rarity:'uncommon', icon:'🌊', target:'all',   fx:{dmg:9,all:true},      text:'Deal <b>9</b> damage to <b>ALL</b> enemies.' },
  { id:'reef',       name:'Coral Reef',      cost:1, type:'skill',  rarity:'uncommon', icon:'🪸', target:'self',  fx:{block:7,thorns:3},    text:'Gain <b>7</b> Block and <b>3 Thorns</b>.' },
  { id:'surge',      name:'Power Surge',     cost:0, type:'skill',  rarity:'uncommon', icon:'⚡', target:'self',  fx:{energy:2,exhaustSelf:true}, text:'Gain <b>2 Energy</b>. Exhaust.' },
  { id:'feast',      name:'Brine Feast',     cost:1, type:'skill',  rarity:'uncommon', icon:'🦐', target:'self',  fx:{heal:7,exhaustSelf:true},   text:'Heal <b>7</b> HP. Exhaust.' },
  { id:'maelstrom',  name:'Maelstrom',       cost:2, type:'attack', rarity:'uncommon', icon:'🌪️', target:'all',   fx:{dmg:6,all:true,weak:1},    text:'Deal <b>6</b> to <b>ALL</b>. Apply <b>1 Weak</b> to all.' },
  { id:'pressure',   name:'Crush Depth',     cost:2, type:'attack', rarity:'uncommon', icon:'🫧', target:'enemy', fx:{dmg:11,burn:3},       text:'Deal <b>11</b> damage. Apply <b>3 Burn</b>.' },
  { id:'beacon',     name:'Beacon Heart',    cost:2, type:'power',  rarity:'rare',     icon:'💛', target:'self',  fx:{str:2},               text:'Gain <b>2 Strength</b> for this fight.' },
  { id:'furnace',    name:'Glass Furnace',   cost:1, type:'power',  rarity:'rare',     icon:'🏮', target:'self',  fx:{burnAll:3},           text:'Apply <b>3 Burn</b> to <b>ALL</b> enemies.' },
  { id:'leviathan',  name:'Leviathan Bite',  cost:3, type:'attack', rarity:'rare',     icon:'🦈', target:'enemy', fx:{dmg:26},              text:'Deal <b>26</b> damage.' },
  { id:'dawn',       name:'First Dawn',      cost:2, type:'skill',  rarity:'rare',     icon:'🌅', target:'self',  fx:{block:12,draw:2},     text:'Gain <b>12</b> Block. Draw <b>2</b>.' },
  { id:'bloodtide',  name:'Blood Tide',      cost:1, type:'attack', rarity:'rare',     icon:'🩸', target:'enemy', fx:{dmg:16,loseHp:3},     text:'Lose <b>3</b> HP. Deal <b>16</b> damage.' },
  { id:'treasure',   name:'Sunken Cache',    cost:1, type:'skill',  rarity:'uncommon', icon:'💰', target:'self',  fx:{gold:18,exhaustSelf:true}, text:'Gain <b>18 gold</b>. Exhaust.' },
  { id:'phoenix',    name:'Phoenix Wick',    cost:2, type:'power',  rarity:'rare',     icon:'🕯️', target:'self',  fx:{str:1,heal:6},        text:'Gain <b>1 Strength</b>. Heal <b>6</b> HP.' },
];
const CARD_BY_ID = {};
for (const def of CARD_DEFS) CARD_BY_ID[def.id] = def;
function upgradedDef(def) {
  const up = JSON.parse(JSON.stringify(def));
  up.name = def.name + '+';
  const f = up.fx;
  if (f.dmg) f.dmg += 3;
  if (f.block) f.block += 4;
  if (f.burn) f.burn += 2;
  if (f.burnAll) f.burnAll += 2;
  if (f.heal) f.heal += 4;
  if (f.str) f.str += 1;
  if (f.draw) f.draw += 1;
  if (f.weak) f.weak += 1;
  if (f.vuln) f.vuln += 1;
  up.text = def.text.replace(/<b>(\d+)<\/b>/, (m, n) => '<b>' + (Number(n) + 3) + '</b>');
  return up;
}
function makeCard(id, upgraded) {
  const base = CARD_BY_ID[id];
  return { uid: Math.floor(rng() * 1e9), id, upgraded: !!upgraded, def: upgraded ? upgradedDef(base) : base };
}
function starterDeck() {
  return ['flare','flare','flare','flare','tide','tide','tide','tide','anchor','oil']
    .map((id) => makeCard(id, false));
}
function rewardPool() {
  return CARD_DEFS.filter((d) => d.rarity !== 'common' || rng() < 0.4);
}
function rollCardChoices(count) {
  const weighted = [];
  for (const def of CARD_DEFS) {
    const copies = def.rarity === 'common' ? 5 : def.rarity === 'uncommon' ? 3 : 1;
    for (let i = 0; i < copies; i++) weighted.push(def.id);
  }
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const id = pick(weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => makeCard(id, false));
}

/* ================= relics (8) ================= */
const RELIC_DEFS = [
  { id:'brass-key',   name:'Brass Key',     icon:'🗝️', text:'Start each fight with 8 Block.' },
  { id:'ember-core',  name:'Ember Core',    icon:'🔶', text:'+1 Energy on your first turn.' },
  { id:'tide-pearl',  name:'Tide Pearl',    icon:'🔮', text:'Draw 1 extra card on your first turn.' },
  { id:'gold-compass',name:'Gold Compass',  icon:'🧭', text:'Gain 25% more gold from fights.' },
  { id:'kelp-charm',  name:'Kelp Charm',    icon:'🌿', text:'Heal 6 HP after every fight.' },
  { id:'iron-lung',   name:'Iron Lung',     icon:'🫁', text:'+14 Max HP (heal 14 now).' },
  { id:'storm-bell',  name:'Storm Bell',    icon:'🔔', text:'Start each fight with 1 Strength.' },
  { id:'thorn-coral', name:'Thorn Coral',   icon:'🪸', text:'Start each fight with 3 Thorns.' },
];
const RELIC_BY_ID = {};
for (const relic of RELIC_DEFS) RELIC_BY_ID[relic.id] = relic;
function hasRelic(id) { return G.relics.includes(id); }
function gainRelic(id) {
  if (hasRelic(id)) { G.gold += 40; return; }
  G.relics.push(id);
  if (id === 'iron-lung') { G.maxHp += 14; G.hp = Math.min(G.maxHp, G.hp + 14); }
}
function unownedRelics() { return RELIC_DEFS.filter((r) => !hasRelic(r.id)); }

/* ================= enemies ================= */
/* pattern steps: {kind:'attack'|'block'|'buff'|'curse', amount, label} */
const ENEMY_DEFS = {
  angler:  { name:'Gloom Angler',  kind:'angler',  hp:[34,42], pattern:[{kind:'attack',amount:8},{kind:'attack',amount:11},{kind:'buff',amount:2}] },
  jelly:   { name:'Hex Jelly',     kind:'jelly',   hp:[28,36], pattern:[{kind:'curse',amount:1},{kind:'attack',amount:7},{kind:'attack',amount:9}] },
  crab:    { name:'Vault Crab',    kind:'crab',    hp:[40,50], pattern:[{kind:'block',amount:12},{kind:'attack',amount:10},{kind:'attack',amount:13}] },
  eel:     { name:'Static Eel',    kind:'eel',     hp:[30,38], pattern:[{kind:'attack',amount:6},{kind:'attack',amount:6},{kind:'attack',amount:14}] },
  squid:   { name:'Ink Squid',     kind:'squid',   hp:[36,46], pattern:[{kind:'curse',amount:1},{kind:'attack',amount:12},{kind:'block',amount:10}] },
  shark:   { name:'Reef Mauler',   kind:'shark',   hp:[48,58], pattern:[{kind:'attack',amount:13},{kind:'buff',amount:3},{kind:'attack',amount:16}] },
  turtle:  { name:'Drowned Turtle',kind:'turtle',  hp:[62,74], pattern:[{kind:'block',amount:16},{kind:'attack',amount:12},{kind:'attack',amount:15}] },
  leviathan:{ name:'THE LEVIATHAN',kind:'leviathan',hp:[170,170], pattern:[{kind:'attack',amount:16},{kind:'curse',amount:2},{kind:'attack',amount:21},{kind:'buff',amount:3},{kind:'attack',amount:18}] },
};
const ACT_POOLS = [
  ['angler','jelly','crab','eel'],
  ['eel','squid','crab','shark','jelly'],
  ['shark','turtle','squid','angler'],
];
const ELITE_POOLS = [['crab','angler'], ['shark','jelly'], ['turtle','squid']];
function spawnEnemy(id, act, elite) {
  const def = ENEMY_DEFS[id];
  const scale = id === 'leviathan' ? 1 : 1 + (act - 1) * 0.22 + (elite ? 0.45 : 0);
  const hp = Math.round(randInt(def.hp[0], def.hp[1]) * scale);
  return {
    id, name: (elite ? 'Elite ' : '') + def.name, kind: def.kind,
    hp, maxHp: hp, block: 0, burn: 0, weak: 0, vuln: 0, str: 0,
    pattern: def.pattern, step: randInt(0, def.pattern.length - 1), elite: !!elite,
  };
}
function enemyIntent(enemy) {
  const step = enemy.pattern[enemy.step % enemy.pattern.length];
  const amount = step.kind === 'attack'
    ? Math.max(1, Math.round((step.amount + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)))
    : step.amount;
  return { kind: step.kind, amount };
}
function intentLabel(intent) {
  if (intent.kind === 'attack') return '⚔ ' + intent.amount;
  if (intent.kind === 'block') return '🛡 ' + intent.amount;
  if (intent.kind === 'buff') return '↑ +' + intent.amount + ' STR';
  return '☠ Curse ×' + intent.amount;
}

/* ================= creature & hero art (inline SVG) ================= */
function heroArt() {
  return `<svg class="hero-art" viewBox="0 0 230 300" role="img" aria-label="Lantern keeper">
    <ellipse cx="115" cy="286" rx="82" ry="13" fill="rgba(0,0,0,.45)"/>
    <circle cx="168" cy="128" r="62" fill="rgba(255,196,84,.28)"/>
    <circle cx="168" cy="128" r="40" fill="rgba(255,214,120,.34)"/>
    <path d="M62 292 L74 150 Q78 108 112 104 Q148 108 154 150 L166 292 Q114 306 62 292Z" fill="#14586b"/>
    <path d="M74 292 L84 158 Q88 124 112 120 Q138 124 143 158 L152 292 Q113 300 74 292Z" fill="#1d7f8c"/>
    <path d="M60 292 Q114 272 168 292 L166 300 Q114 310 62 300Z" fill="#0b3d4c"/>
    <rect x="82" y="196" width="64" height="15" rx="7" fill="#8a4d05"/>
    <rect x="104" y="192" width="22" height="23" rx="4" fill="#ffc84d" stroke="#8a4d05" stroke-width="3"/>
    <circle cx="114" cy="76" r="37" fill="#f2c79b"/>
    <path d="M72 74 Q76 30 114 28 Q152 30 156 74 Q132 56 114 58 Q94 56 72 74Z" fill="#e9a83c"/>
    <rect x="66" y="68" width="96" height="13" rx="6" fill="#c47f16"/>
    <circle cx="100" cy="80" r="4.6" fill="#24303a"/><circle cx="128" cy="80" r="4.6" fill="#24303a"/>
    <path d="M102 96 Q114 104 126 96" stroke="#8a5a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M86 104 Q114 122 142 104 L138 132 Q114 144 90 132Z" fill="#d96f4e"/>
    <path d="M146 150 Q172 142 180 116" stroke="#f2c79b" stroke-width="17" fill="none" stroke-linecap="round"/>
    <path d="M84 152 Q62 190 66 224" stroke="#f2c79b" stroke-width="17" fill="none" stroke-linecap="round"/>
    <g>
      <path d="M168 84 q14 -16 28 0" stroke="#5a3a08" stroke-width="6" fill="none"/>
      <rect x="146" y="86" width="44" height="12" rx="5" fill="#5a3a08"/>
      <rect x="150" y="98" width="36" height="58" rx="9" fill="#ffe9a8" stroke="#8a4d05" stroke-width="5"/>
      <path d="M168 112 q13 18 0 34 q-13 -16 0 -34Z" fill="#ff9d2e"/>
      <circle cx="168" cy="136" r="7" fill="#fff3cf"/>
      <rect x="146" y="156" width="44" height="11" rx="5" fill="#5a3a08"/>
    </g>
  </svg>`;
}
function enemyArt(kind) {
  const arts = {
    angler: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="248" rx="86" ry="13" fill="rgba(0,0,0,.45)"/>
      <path d="M196 150 Q236 118 228 76 Q206 116 182 128Z" fill="#2c5f74"/>
      <ellipse cx="116" cy="162" rx="96" ry="76" fill="#2e6b80"/><ellipse cx="98" cy="188" rx="66" ry="44" fill="#3f8a96"/>
      <path d="M96 92 Q104 34 152 30" stroke="#1d4356" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="158" cy="32" r="21" fill="rgba(255,214,120,.35)"/><circle cx="158" cy="32" r="12" fill="#ffd977"/>
      <circle cx="66" cy="140" r="13" fill="#ffe9a8"/><circle cx="66" cy="140" r="6.5" fill="#14232c"/>
      <path d="M18 188 Q74 224 128 196 Q74 246 26 214Z" fill="#571f1a"/>
      <path d="M34 200 l9 20 10-17 10 21 10-18 10 20 10-17" stroke="#fff6dd" stroke-width="7" fill="none" stroke-linejoin="round"/>
      <path d="M118 226 q26 30 58 22 q-30 26 -64 6Z" fill="#ff8a5c"/><circle cx="150" cy="128" r="7" fill="#7fd4c9" opacity=".8"/>
      <circle cx="178" cy="158" r="5" fill="#7fd4c9" opacity=".7"/></svg>`,
    jelly: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="252" rx="72" ry="11" fill="rgba(0,0,0,.4)"/>
      <path d="M36 128 Q40 38 120 34 Q200 38 204 128 Q172 108 146 128 Q120 106 94 128 Q64 108 36 128Z" fill="#c77fd6"/>
      <path d="M56 118 Q62 58 120 54 Q178 58 184 118 Q150 96 120 116 Q88 96 56 118Z" fill="#e3a8ef"/>
      <circle cx="92" cy="96" r="10" fill="#2a1238"/><circle cx="148" cy="96" r="10" fill="#2a1238"/>
      <circle cx="95" cy="92" r="3.5" fill="#fff"/><circle cx="151" cy="92" r="3.5" fill="#fff"/>
      <path d="M104 118 q16 10 32 0" stroke="#5e2a72" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M58 128 q-14 62 8 104 M92 132 q-10 58 6 108 M124 132 q2 62 -6 104 M156 132 q12 58 -2 106 M186 126 q16 56 -4 98"
        stroke="#a85fc0" stroke-width="13" fill="none" stroke-linecap="round" opacity=".9"/>
      <circle cx="74" cy="72" r="8" fill="#ffd9f2" opacity=".85"/><circle cx="164" cy="64" r="6" fill="#ffd9f2" opacity=".8"/></svg>`,
    crab: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="250" rx="94" ry="13" fill="rgba(0,0,0,.45)"/>
      <path d="M52 208 l-34 34 M76 222 l-22 30 M188 208 l34 34 M164 222 l22 30" stroke="#b34a2e" stroke-width="15" stroke-linecap="round"/>
      <ellipse cx="120" cy="172" rx="88" ry="62" fill="#d96f4e"/><ellipse cx="120" cy="156" rx="70" ry="46" fill="#e88a5c"/>
      <path d="M58 140 Q30 96 58 62 Q92 84 84 128Z" fill="#c95a38"/><path d="M182 140 Q210 96 182 62 Q148 84 156 128Z" fill="#c95a38"/>
      <path d="M58 62 q-24 -18 -34 4 q18 16 40 12Z M182 62 q24 -18 34 4 q-18 16 -40 12Z" fill="#a83e24"/>
      <path d="M96 118 v-34 M144 118 v-34" stroke="#8a3a20" stroke-width="9" stroke-linecap="round"/>
      <circle cx="96" cy="76" r="14" fill="#fff6dd"/><circle cx="144" cy="76" r="14" fill="#fff6dd"/>
      <circle cx="96" cy="78" r="7" fill="#241612"/><circle cx="144" cy="78" r="7" fill="#241612"/>
      <path d="M92 196 q28 16 56 0" stroke="#7a2d18" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="152" r="9" fill="#ffb26b"/><circle cx="154" cy="152" r="9" fill="#ffb26b"/></svg>`,
    eel: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="250" rx="80" ry="12" fill="rgba(0,0,0,.42)"/>
      <path d="M52 238 Q20 160 76 132 Q140 100 118 52 Q104 20 142 14 Q196 8 204 56 Q210 104 158 122"
        stroke="#2e9e7a" stroke-width="42" fill="none" stroke-linecap="round"/>
      <path d="M52 238 Q20 160 76 132 Q140 100 118 52" stroke="#57c79b" stroke-width="18" fill="none" stroke-linecap="round"/>
      <circle cx="172" cy="58" r="34" fill="#35b086"/>
      <circle cx="160" cy="50" r="8" fill="#ffe9a8"/><circle cx="160" cy="50" r="4" fill="#10241c"/>
      <path d="M182 72 q18 4 24 -8 M186 80 l6 12 M196 74 l4 12" stroke="#fff6dd" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M96 96 l-16 -26 M66 150 l-28 -12 M150 128 l10 28" stroke="#ffd24d" stroke-width="7" stroke-linecap="round"/>
      <circle cx="104" cy="176" r="6" fill="#b7f0d4"/><circle cx="82" cy="206" r="5" fill="#b7f0d4"/></svg>`,
    squid: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="252" rx="76" ry="11" fill="rgba(0,0,0,.42)"/>
      <path d="M120 14 Q178 70 172 150 L68 150 Q62 70 120 14Z" fill="#7a4fc0"/>
      <path d="M120 34 Q160 78 156 142 L84 142 Q80 78 120 34Z" fill="#9a6fd6"/>
      <circle cx="94" cy="122" r="15" fill="#fff6dd"/><circle cx="146" cy="122" r="15" fill="#fff6dd"/>
      <circle cx="94" cy="124" r="7.5" fill="#1d1030"/><circle cx="146" cy="124" r="7.5" fill="#1d1030"/>
      <path d="M76 150 q-18 56 4 92 M104 154 q-8 58 8 94 M136 154 q8 58 -8 94 M164 150 q18 56 -4 92"
        stroke="#6a3fb0" stroke-width="17" fill="none" stroke-linecap="round"/>
      <circle cx="84" cy="204" r="5" fill="#dcbcff"/><circle cx="112" cy="224" r="5" fill="#dcbcff"/>
      <circle cx="142" cy="210" r="5" fill="#dcbcff"/><circle cx="160" cy="196" r="5" fill="#dcbcff"/>
      <circle cx="104" cy="66" r="8" fill="#c9a6f2"/><circle cx="140" cy="88" r="6" fill="#c9a6f2"/></svg>`,
    shark: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="248" rx="92" ry="13" fill="rgba(0,0,0,.45)"/>
      <path d="M198 132 L238 84 L232 160 L238 214 L196 176Z" fill="#3d6b84"/>
      <path d="M14 158 Q60 92 140 96 Q206 100 214 142 Q206 196 132 206 Q52 212 14 158Z" fill="#5b8aa6"/>
      <path d="M30 176 Q92 214 168 192 Q110 228 48 202Z" fill="#dceef2"/>
      <path d="M112 98 L140 44 L166 100Z" fill="#3d6b84"/>
      <path d="M104 196 L84 244 L140 214Z" fill="#3d6b84"/>
      <circle cx="66" cy="138" r="9" fill="#101c24"/><circle cx="69" cy="135" r="3" fill="#fff"/>
      <path d="M16 164 Q58 190 104 178 L96 196 Q50 202 22 182Z" fill="#571f1a"/>
      <path d="M30 176 l8 16 9-14 9 16 9-14 9 15 9-13" stroke="#fff" stroke-width="6" fill="none" stroke-linejoin="round"/>
      <path d="M96 124 q10 22 0 44 M112 122 q10 24 0 48" stroke="#3d6b84" stroke-width="6" fill="none"/></svg>`,
    turtle: `<svg class="enemy-art" viewBox="0 0 240 270"><ellipse cx="120" cy="250" rx="94" ry="13" fill="rgba(0,0,0,.45)"/>
      <path d="M44 216 q-30 16 -40 34 l44 2Z M196 216 q30 16 40 34 l-44 2Z" fill="#3f7a52"/>
      <ellipse cx="120" cy="168" rx="96" ry="72" fill="#2e6b45"/>
      <ellipse cx="120" cy="156" rx="78" ry="56" fill="#3f8a5a"/>
      <path d="M72 118 h96 M62 156 h116 M84 196 h72 M120 102 v108 M84 108 l-8 96 M156 108 l8 96" stroke="#24573a" stroke-width="7"/>
      <circle cx="120" cy="66" r="34" fill="#57a874"/>
      <circle cx="106" cy="60" r="6.5" fill="#12291a"/><circle cx="134" cy="60" r="6.5" fill="#12291a"/>
      <path d="M104 82 q16 10 32 0" stroke="#24573a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="88" cy="76" r="8" fill="#ffb3a0" opacity=".8"/><circle cx="152" cy="76" r="8" fill="#ffb3a0" opacity=".8"/>
      <path d="M96 38 q24 -18 48 0" stroke="#ffd977" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`,
    leviathan: `<svg class="enemy-art" viewBox="0 0 460 400"><ellipse cx="230" cy="376" rx="190" ry="18" fill="rgba(0,0,0,.5)"/>
      <path d="M380 250 Q452 190 438 96 Q402 186 348 214Z" fill="#1d4356"/>
      <path d="M60 300 Q30 170 140 116 Q280 52 392 140 Q440 210 372 288 Q250 372 110 344 Q70 332 60 300Z" fill="#24586e"/>
      <path d="M96 318 Q190 368 320 306 Q220 384 116 348Z" fill="#3f8a96"/>
      <path d="M150 104 L186 34 L224 96 L262 26 L296 92 L336 40 L356 116" stroke="#12303f" stroke-width="17" fill="none" stroke-linejoin="round"/>
      <circle cx="150" cy="196" r="27" fill="#ffd24d"/><circle cx="150" cy="196" r="13" fill="#1a0f04"/>
      <circle cx="159" cy="187" r="5" fill="#fff"/>
      <path d="M52 268 Q150 336 268 288 Q170 380 72 322Z" fill="#571f1a"/>
      <path d="M76 292 l14 34 16-30 16 36 16-31 16 34 16-29 16 32 16-27" stroke="#fff6dd" stroke-width="11" fill="none" stroke-linejoin="round"/>
      <path d="M196 322 q44 52 104 40 q-52 48 -118 12Z" fill="#ff8a5c"/>
      <circle cx="286" cy="168" r="11" fill="#7fd4c9"/><circle cx="338" cy="216" r="8" fill="#7fd4c9"/>
      <circle cx="240" cy="132" r="7" fill="#a8e6dc"/>
      <path d="M118 140 q-16 -52 26 -78" stroke="#12303f" stroke-width="11" fill="none" stroke-linecap="round"/>
      <circle cx="150" cy="56" r="17" fill="#ffd977"/><circle cx="150" cy="56" r="30" fill="rgba(255,214,120,.3)"/></svg>`,
  };
  return arts[kind] || arts.angler;
}
function lanternMark(size) {
  return `<svg class="title-lantern" viewBox="0 0 150 190" width="${size || 150}">
    <path d="M75 8 q26 22 0 44 q-26 -22 0 -44Z" fill="none" stroke="#8a4d05" stroke-width="8"/>
    <rect x="34" y="52" width="82" height="18" rx="8" fill="#5a3a08"/>
    <rect x="42" y="70" width="66" height="92" rx="14" fill="#ffe9a8" stroke="#8a4d05" stroke-width="8"/>
    <path d="M75 88 q24 32 0 58 q-24 -26 0 -58Z" fill="#ff9d2e"/>
    <circle cx="75" cy="128" r="12" fill="#fff3cf"/>
    <rect x="34" y="162" width="82" height="17" rx="8" fill="#5a3a08"/></svg>`;
}

/* ================= run state ================= */
let G = null;
function newRun(seedText) {
  rng = makeRng(seedText);
  G = {
    seed: String(seedText), screen: 'title', act: 1, floor: 0,
    hp: 72, maxHp: 72, gold: 99, deck: starterDeck(), relics: [],
    map: null, nodeId: null, visited: [], combat: null, pending: null,
    kills: 0, cardsPlayed: 0, turns: 0, sound: true, log: '',
  };
  return G;
}
function generateMap(act) {
  const cols = 7, rows = 4, nodes = [], links = [];
  const kindsByCol = [
    ['fight','fight','fight','event'],
    ['fight','event','fight','shop'],
    ['elite','fight','rest','fight'],
    ['fight','shop','fight','event'],
    ['rest','elite','fight','fight'],
    ['fight','event','elite','rest'],
    ['rest','shop','rest','fight'],
  ];
  for (let c = 0; c < cols; c++) {
    const kinds = shuffle(kindsByCol[c]);
    for (let r = 0; r < rows; r++) {
      nodes.push({ id: c + '-' + r, col: c, row: r, kind: kinds[r],
        x: 92 + c * 148, y: 92 + r * 118 + (c % 2 ? 26 : 0) });
    }
  }
  nodes.push({ id: 'boss', col: 7, row: 1.5, kind: 'boss', x: 1148, y: 302 });
  for (const node of nodes) {
    if (node.col >= cols) continue;
    const nextCol = nodes.filter((n) => n.col === node.col + 1);
    const near = nextCol.filter((n) => Math.abs(n.row - node.row) <= 1);
    const targets = sample(near.length ? near : nextCol, Math.min(near.length, randInt(1, 2)));
    for (const target of targets) links.push([node.id, target.id]);
  }
  for (let r = 0; r < rows; r++) {
    const last = nodes.find((n) => n.col === cols - 1 && n.row === r);
    if (!links.some((l) => l[0] === last.id)) links.push([last.id, 'boss']);
  }
  for (const node of nodes) {
    if (node.col > 0 && node.kind !== 'boss' && !links.some((l) => l[1] === node.id)) {
      const prev = pick(nodes.filter((n) => n.col === node.col - 1));
      links.push([prev.id, node.id]);
    }
  }
  return { act, nodes, links };
}
function mapNode(id) { return G.map.nodes.find((n) => n.id === id); }
function availableNodes() {
  if (!G.nodeId) return G.map.nodes.filter((n) => n.col === 0);
  return G.map.links.filter((l) => l[0] === G.nodeId).map((l) => mapNode(l[1]));
}

/* ================= sound (WebAudio, local only) ================= */
let audioCtx = null;
function beep(freq, dur, type, gain) {
  if (!G || !G.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), amp = audioCtx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.06, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.14));
    osc.connect(amp); amp.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + (dur || 0.14));
  } catch (err) { /* sound is optional */ }
}
function soundPlay(kind) {
  if (kind === 'card') beep(520, 0.1, 'triangle');
  else if (kind === 'hit') { beep(150, 0.16, 'sawtooth', 0.05); beep(90, 0.2, 'square', 0.04); }
  else if (kind === 'block') beep(320, 0.12, 'sine');
  else if (kind === 'gold') { beep(880, 0.1, 'sine'); setTimeout(() => beep(1320, 0.14, 'sine'), 80); }
  else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle'), i * 120));
  else if (kind === 'lose') [392, 330, 262, 196].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'sine'), i * 170));
  else beep(440, 0.08, 'sine');
}

/* ================= chrome / helpers ================= */
const $ = (sel) => document.querySelector(sel);
function esc(text) { return String(text).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
let toastTimer = null;
function toast(message) {
  const el = $('#toast');
  el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
function actName(act) { return ['Act I · Sunken Stairs', 'Act II · Kelp Cathedral', 'Act III · The Lightless Deep'][act - 1]; }
function refreshTopbar() {
  $('#hp-text').textContent = Math.max(0, G.hp) + '/' + G.maxHp;
  $('#hp-fill').style.width = Math.max(0, Math.min(100, G.hp / G.maxHp * 100)) + '%';
  $('#gold-text').textContent = G.gold;
  $('#deck-count').textContent = G.deck.length;
  $('#act-stat').textContent = actName(G.act) + ' · Floor ' + Math.max(1, G.floor);
  $('#relic-tray').innerHTML = G.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
}
function cardHtml(card, opts) {
  const o = opts || {}, d = card.def;
  const classes = ['card', d.type, 'rarity-' + d.rarity];
  if (card.upgraded) classes.push('upgraded');
  if (o.selected) classes.push('selected');
  if (o.unaffordable) classes.push('unaffordable');
  const key = o.key ? `<span class="key-hint">${o.key}</span>` : '';
  return `<div class="${classes.join(' ')}" ${o.attrs || ''} role="button" tabindex="0"
      aria-label="${esc(d.name)}, cost ${d.cost}">
    <span class="cost">${d.cost}</span>${key}
    <div class="card-name">${esc(d.name)}</div>
    <div class="card-art">${d.icon}</div>
    <div class="card-type">${d.type} · ${d.rarity}</div>
    <div class="card-text">${d.text}</div>
    <span class="rarity-gem"></span></div>`;
}
function statusChips(unit, isHero) {
  const chips = [];
  if (unit.block > 0) chips.push(`<span class="status-chip st-block">🛡 Block ${unit.block}</span>`);
  if (unit.str > 0) chips.push(`<span class="status-chip st-str">💪 Str ${unit.str}</span>`);
  if (unit.burn > 0) chips.push(`<span class="status-chip st-burn">🔥 Burn ${unit.burn}</span>`);
  if (unit.weak > 0) chips.push(`<span class="status-chip st-weak">🌀 Weak ${unit.weak}</span>`);
  if (unit.vuln > 0) chips.push(`<span class="status-chip st-vuln">🎯 Vuln ${unit.vuln}</span>`);
  if (isHero && unit.thorns > 0) chips.push(`<span class="status-chip st-thorns">🌵 Thorns ${unit.thorns}</span>`);
  return chips.join('');
}
function floatNumber(anchorEl, text, cls) {
  if (!anchorEl) return;
  const stage = $('#stage').getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const scale = stage.width / 1280;
  const el = document.createElement('div');
  el.className = 'float-num ' + (cls || '');
  el.textContent = text;
  el.style.left = ((rect.left - stage.left) / scale + rect.width / scale / 2 - 30 + randInt(-24, 24)) + 'px';
  el.style.top = ((rect.top - stage.top) / scale + 30) + 'px';
  $('#stage').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/* ================= screens ================= */
function showTitle() {
  G.screen = 'title'; refreshTopbar();
  $('#screen').innerHTML = `<div class="title-wrap">
    ${lanternMark(150)}
    <div class="game-title">LANTERN ABYSS</div>
    <p class="game-tag">A roguelike deckbuilder beneath a drowned lighthouse.
      Draft light, tide and anchor cards, read every monster's intent,
      and take the dawn back from the Leviathan.</p>
    <div class="title-features"><span>🃏 24 cards</span><span>🗺 3 branching acts</span>
      <span>⚔ intent combat</span><span>🏺 8 relics</span><span>🐙 1 Leviathan</span></div>
    <div class="title-row">
      <button class="big-btn" id="start-btn">▶ Start the Dive</button>
      <label class="seed-box">Seed <input id="seed-input" value="${esc(G.seed)}" maxlength="12"></label>
      <button class="ghost-btn" id="title-help">How to play</button>
    </div></div>`;
  $('#start-btn').onclick = () => {
    const seed = $('#seed-input').value.trim() || 'lantern';
    const keepSound = G.sound;
    newRun(seed); G.sound = keepSound;
    G.map = generateMap(1);
    soundPlay('win'); showMap();
  };
  $('#title-help').onclick = () => $('#help-modal').classList.remove('hidden');
}
const NODE_ICONS = { fight:'⚔', elite:'👑', shop:'🛒', rest:'🔥', event:'❓', boss:'🐙' };
const NODE_LABELS = { fight:'FIGHT', elite:'ELITE', shop:'SHOP', rest:'REST', event:'EVENT', boss:'BOSS' };
function showMap() {
  G.screen = 'map'; refreshTopbar();
  const available = availableNodes().map((n) => n.id);
  const links = G.map.links.map(([a, b]) => {
    const from = mapNode(a), to = mapNode(b);
    const walked = G.visited.includes(a) && (G.visited.includes(b) || G.nodeId === b);
    const open = G.nodeId === a || (!G.nodeId && from.col === 0);
    const color = walked ? '#ffd977' : open ? 'rgba(255,217,119,.75)' : 'rgba(168,220,210,.4)';
    return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${color}"
      stroke-width="${walked ? 6 : 4}" stroke-dasharray="${walked ? '0' : '9 8'}" stroke-linecap="round"/>`;
  }).join('');
  const nodes = G.map.nodes.map((node) => {
    const cls = ['map-node'];
    if (node.kind === 'boss') cls.push('boss-node');
    if (G.visited.includes(node.id)) cls.push('done');
    if (G.nodeId === node.id) cls.push('current');
    if (available.includes(node.id)) cls.push('available');
    return `<button class="${cls.join(' ')}" data-node="${node.id}"
      style="left:${node.x}px;top:${node.y}px" title="${NODE_LABELS[node.kind]}">
      ${NODE_ICONS[node.kind]}<small>${NODE_LABELS[node.kind]}</small></button>`;
  }).join('');
  $('#screen').innerHTML = `<div class="map-wrap">
    <div class="screen-title">${actName(G.act).toUpperCase()}</div>
    <p class="screen-sub">Choose your next room — every path ends at the ${G.act === 3 ? 'Leviathan' : 'act boss'}.
      HP ${Math.max(0, G.hp)}/${G.maxHp} · ${G.gold} gold · deck of ${G.deck.length}</p>
    <div class="map-board"><svg class="links" viewBox="0 0 1212 560" preserveAspectRatio="none">${links}</svg>${nodes}</div>
    <div class="map-legend"><span><b>⚔</b> Fight</span><span><b>👑</b> Elite = relic</span>
      <span><b>🛒</b> Shop</span><span><b>🔥</b> Rest / upgrade</span><span><b>❓</b> Event</span>
      <span><b>🐙</b> Boss</span></div></div>`;
  document.querySelectorAll('.map-node.available').forEach((el) => {
    el.onclick = () => enterNode(mapNode(el.dataset.node));
  });
}
function enterNode(node) {
  if (G.nodeId) G.visited.push(G.nodeId);
  G.nodeId = node.id;
  G.floor += 1;
  soundPlay('card');
  if (node.kind === 'fight') startCombat(false, false);
  else if (node.kind === 'elite') startCombat(true, false);
  else if (node.kind === 'boss') startCombat(false, true);
  else if (node.kind === 'shop') showShop();
  else if (node.kind === 'rest') showRest();
  else showEvent();
}
function afterNode() {
  if (G.hp <= 0) return showEnd(false);
  showMap();
}

/* ================= combat ================= */
function startCombat(elite, boss) {
  let enemies;
  if (boss) {
    enemies = G.act === 3
      ? [spawnEnemy('leviathan', 3, false)]
      : [spawnEnemy(pick(ELITE_POOLS[G.act - 1]), G.act, true),
         spawnEnemy(pick(ACT_POOLS[G.act - 1]), G.act, false)];
    if (G.act === 3) { enemies[0].name = 'THE LEVIATHAN'; }
  } else if (elite) {
    enemies = [spawnEnemy(pick(ELITE_POOLS[G.act - 1]), G.act, true),
               spawnEnemy(pick(ACT_POOLS[G.act - 1]), G.act, false)];
  } else {
    const count = randInt(2, 3);
    enemies = sample(ACT_POOLS[G.act - 1], Math.min(count, 3))
      .map((id) => spawnEnemy(id, G.act, false));
    while (enemies.length < count) enemies.push(spawnEnemy(pick(ACT_POOLS[G.act - 1]), G.act, false));
  }
  G.combat = {
    enemies, elite, boss, turn: 0, energy: 3, maxEnergy: 3,
    drawPile: shuffle(G.deck), hand: [], discard: [], exhaust: [],
    hero: { block: hasRelic('brass-key') ? 8 : 0, str: hasRelic('storm-bell') ? 1 : 0,
            burn: 0, weak: 0, vuln: 0, thorns: hasRelic('thorn-coral') ? 3 : 0 },
    selected: -1, busy: false, over: false,
  };
  G.log = boss ? (G.act === 3 ? 'The Leviathan rises. Take back the dawn!' : 'The act boss bars the way!')
    : elite ? 'An elite guards a relic!' : 'Creatures of the deep approach…';
  beginPlayerTurn(true);
}
function drawCards(count) {
  const c = G.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(c.discard); c.discard = [];
      G.log = 'Discard shuffled back into the deck.';
    }
    c.hand.push(c.drawPile.pop());
  }
}
function beginPlayerTurn(first) {
  const c = G.combat;
  c.turn += 1; G.turns += 1;
  c.hero.block = first ? c.hero.block : 0;
  c.energy = c.maxEnergy + (first && hasRelic('ember-core') ? 1 : 0);
  if (c.hero.burn > 0) {
    damageHero(c.hero.burn, true);
    c.hero.burn = Math.max(0, c.hero.burn - 1);
    if (G.hp <= 0) return showEnd(false);
  }
  drawCards(5 + (first && hasRelic('tide-pearl') ? 1 : 0));
  c.selected = -1; c.busy = false;
  showCombat(first ? (c.boss ? 'BOSS FIGHT' : c.elite ? 'ELITE FIGHT' : 'FIGHT!') : 'YOUR TURN');
}
function showCombat(banner) {
  G.screen = 'combat'; refreshTopbar();
  const c = G.combat;
  const enemyHtml = c.enemies.map((enemy, i) => {
    const intent = enemyIntent(enemy);
    const intentCls = intent.kind === 'attack' ? '' : intent.kind === 'buff' ? 'buff'
      : intent.kind === 'block' ? 'block-intent' : 'curse';
    const targetable = c.selected >= 0 && c.hand[c.selected] &&
      c.hand[c.selected].def.target === 'enemy';
    return `<div class="enemy ${enemy.kind === 'leviathan' ? 'boss' : ''} ${targetable ? 'targetable' : ''}"
        data-enemy="${i}">
      <div class="intent ${intentCls}">${intentLabel(intent)}</div>
      ${enemyArt(enemy.kind)}
      <div class="plate"><div class="name">${esc(enemy.name)}</div>
        <div class="hp-line">♥ ${Math.max(0, enemy.hp)}/${enemy.maxHp}</div>
        <div class="mini-track"><div class="mini-fill" style="width:${Math.max(0, enemy.hp / enemy.maxHp * 100)}%"></div></div>
        <div class="status-row">${statusChips(enemy, false)}</div></div></div>`;
  }).join('');
  const handHtml = c.hand.map((card, i) => cardHtml(card, {
    key: i + 1, selected: c.selected === i,
    unaffordable: card.def.cost > c.energy,
    attrs: `data-hand="${i}"`,
  })).join('');
  $('#screen').innerHTML = `<div class="combat">
    <div class="arena">
      <div class="combat-log">${esc(G.log)}</div>
      <div class="hero-zone" id="hero-zone">${heroArt()}
        <div class="plate hero-plate"><div class="name">Lantern Keeper</div>
          <div class="hp-line">♥ ${Math.max(0, G.hp)}/${G.maxHp}</div>
          <div class="mini-track"><div class="mini-fill" style="width:${Math.max(0, G.hp / G.maxHp * 100)}%"></div></div>
          <div class="status-row">${statusChips(c.hero, true)}</div></div></div>
      <div class="enemy-row">${enemyHtml}</div>
      ${banner ? `<div class="turn-banner">${banner}</div>` : ''}
    </div>
    <div class="hand-zone">
      <div class="energy-orb"><div><b>${c.energy}/${c.maxEnergy}</b><small>ENERGY</small></div></div>
      <div class="pile pile-draw"><div class="pile-card">${c.drawPile.length}</div><label>Draw pile</label></div>
      <div class="hand">${handHtml}</div>
      <div class="pile pile-discard discard-pile"><div class="pile-card">${c.discard.length}</div><label>Discard</label></div>
      <div class="pile pile-exhaust exhaust-pile"><div class="pile-card">${c.exhaust.length}</div><label>Exhaust</label></div>
      <button class="big-btn end-turn" id="end-turn-btn">End Turn ⏎</button>
    </div></div>`;
  document.querySelectorAll('[data-hand]').forEach((el) => {
    el.onclick = () => clickCard(Number(el.dataset.hand));
  });
  document.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => clickEnemy(Number(el.dataset.enemy));
  });
  $('#end-turn-btn').onclick = endTurn;
}
function clickCard(index) {
  const c = G.combat;
  if (!c || c.busy || c.over) return;
  const card = c.hand[index];
  if (!card) return;
  if (card.def.cost > c.energy) { toast('Not enough energy for ' + card.def.name + '.'); beep(180, 0.12, 'square', 0.04); return; }
  if (card.def.target === 'enemy') {
    c.selected = c.selected === index ? -1 : index;
    if (c.selected >= 0) G.log = 'Choose a target for ' + card.def.name + '.';
    soundPlay('card'); showCombat();
  } else {
    playCard(index, -1);
  }
}
function clickEnemy(index) {
  const c = G.combat;
  if (!c || c.busy || c.selected < 0) return;
  playCard(c.selected, index);
}
function dealDamageToEnemy(enemy, raw, anchorIndex) {
  let amount = raw + G.combat.hero.str;
  if (G.combat.hero.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  enemy.hp -= (amount - blocked);
  const el = document.querySelector(`[data-enemy="${anchorIndex}"]`);
  if (el) { el.classList.add('hit'); floatNumber(el, '-' + amount, 'hurt'); }
  soundPlay('hit');
  return amount;
}
function damageHero(raw, ignoreBlock) {
  const c = G.combat;
  let amount = raw;
  if (c && !ignoreBlock) {
    const blocked = Math.min(c.hero.block, amount);
    c.hero.block -= blocked; amount -= blocked;
    if (blocked > 0) floatNumber($('#hero-zone'), '🛡 ' + blocked, 'blocknum');
  }
  G.hp -= amount;
  if (amount > 0) {
    const hero = $('#hero-zone');
    if (hero) { hero.classList.add('hit'); floatNumber(hero, '-' + amount, 'hurt'); }
    soundPlay('hit');
  }
  refreshTopbar();
  return amount;
}
function playCard(index, targetIndex) {
  const c = G.combat;
  const card = c.hand[index];
  if (!card || card.def.cost > c.energy) return;
  const d = card.def, f = d.fx;
  c.energy -= d.cost;
  c.hand.splice(index, 1);
  c.selected = -1;
  G.cardsPlayed += 1;
  soundPlay(d.type === 'attack' ? 'hit' : 'card');
  const targets = d.target === 'all' ? c.enemies.map((e, i) => i)
    : d.target === 'enemy' ? [targetIndex] : [];
  if (f.loseHp) damageHero(f.loseHp, true);
  for (const ti of targets) {
    const enemy = c.enemies[ti];
    if (!enemy) continue;
    if (f.dmg) for (let h = 0; h < (f.hits || 1); h++) dealDamageToEnemy(enemy, f.dmg, ti);
    if (f.weak) enemy.weak += f.weak;
    if (f.vuln) enemy.vuln += f.vuln;
    if (f.burn) enemy.burn += f.burn;
  }
  if (f.burnAll) for (const enemy of c.enemies) enemy.burn += f.burnAll;
  if (f.block) { c.hero.block += f.block; floatNumber($('#hero-zone'), '🛡 +' + f.block, 'blocknum'); soundPlay('block'); }
  if (f.str) c.hero.str += f.str;
  if (f.thorns) c.hero.thorns += f.thorns;
  if (f.energy) c.energy += f.energy;
  if (f.heal) { G.hp = Math.min(G.maxHp, G.hp + f.heal); floatNumber($('#hero-zone'), '+' + f.heal + ' ♥', 'good'); }
  if (f.gold) { G.gold += f.gold; soundPlay('gold'); }
  if (f.draw) drawCards(f.draw);
  if (d.type === 'power' || f.exhaustSelf) c.exhaust.push(card); else c.discard.push(card);
  G.log = 'Played ' + d.name + '.';
  sweepDeadEnemies();
  if (G.hp <= 0) return showEnd(false);
  if (!c.over) setTimeout(() => { if (G.screen === 'combat' && !c.over) showCombat(); }, 260);
  refreshTopbar();
}
function sweepDeadEnemies() {
  const c = G.combat;
  const before = c.enemies.length;
  c.enemies = c.enemies.filter((e) => e.hp > 0);
  G.kills += before - c.enemies.length;
  if (!c.enemies.length && !c.over) {
    c.over = true;
    setTimeout(winCombat, 650);
  }
}
function endTurn() {
  const c = G.combat;
  if (!c || c.busy || c.over) return;
  c.busy = true; c.selected = -1;
  c.discard.push(...c.hand); c.hand = [];
  G.log = 'The deep strikes back…';
  showCombat('ENEMY TURN');
  let delay = 620;
  for (const enemy of c.enemies) {
    setTimeout(() => enemyAct(enemy), delay);
    delay += 720;
  }
  setTimeout(() => {
    if (G.hp <= 0) return showEnd(false);
    if (c.over) return;
    for (const enemy of c.enemies) {
      enemy.weak = Math.max(0, enemy.weak - 1);
      enemy.vuln = Math.max(0, enemy.vuln - 1);
    }
    c.hero.weak = Math.max(0, c.hero.weak - 1);
    c.hero.vuln = Math.max(0, c.hero.vuln - 1);
    beginPlayerTurn(false);
  }, delay + 260);
}
function enemyAct(enemy) {
  const c = G.combat;
  if (!c || enemy.hp <= 0 || G.hp <= 0) return;
  if (enemy.burn > 0) {
    enemy.hp -= enemy.burn;
    const idx = c.enemies.indexOf(enemy);
    const el = document.querySelector(`[data-enemy="${idx}"]`);
    if (el) floatNumber(el, '🔥 -' + enemy.burn, 'hurt');
    enemy.burn = Math.max(0, enemy.burn - 1);
    if (enemy.hp <= 0) { G.log = enemy.name + ' burns away!'; sweepDeadEnemies(); showCombat(); return; }
  }
  const intent = enemyIntent(enemy);
  enemy.step += 1;
  enemy.block = 0;
  const idx = c.enemies.indexOf(enemy);
  const el = document.querySelector(`[data-enemy="${idx}"]`);
  if (intent.kind === 'attack') {
    if (el) el.classList.add('lunge');
    let amount = intent.amount;
    if (c.hero.vuln > 0) amount = Math.floor(amount * 1.5);
    const dealt = damageHero(amount, false);
    if (c.hero.thorns > 0 && dealt >= 0) enemy.hp -= c.hero.thorns;
    G.log = enemy.name + ' hits for ' + amount + '.';
  } else if (intent.kind === 'block') {
    enemy.block += intent.amount;
    G.log = enemy.name + ' armours up (+' + intent.amount + ' Block).';
    soundPlay('block');
  } else if (intent.kind === 'buff') {
    enemy.str += intent.amount;
    G.log = enemy.name + ' grows stronger (+' + intent.amount + ' Strength).';
  } else {
    c.hero.weak += intent.amount;
    c.discard.push(makeCard('oil', false));
    G.log = enemy.name + ' curses you: Weak ' + intent.amount + ' and a soggy Lamp Oil in your discard.';
  }
  sweepDeadEnemies();
  if (G.hp > 0 && !c.over) setTimeout(() => { if (G.screen === 'combat') showCombat(); }, 380);
  refreshTopbar();
}
function winCombat() {
  const c = G.combat;
  soundPlay('win');
  let gold = c.boss ? randInt(70, 95) : c.elite ? randInt(38, 55) : randInt(16, 28);
  if (hasRelic('gold-compass')) gold = Math.round(gold * 1.25);
  G.gold += gold;
  if (hasRelic('kelp-charm')) G.hp = Math.min(G.maxHp, G.hp + 6);
  let relicWon = null;
  if ((c.elite || c.boss) && unownedRelics().length) {
    relicWon = pick(unownedRelics());
    gainRelic(relicWon.id);
  }
  const wasBoss = c.boss;
  G.combat = null;
  if (wasBoss && G.act === 3) return showEnd(true);
  G.pending = { gold, relicWon, wasBoss, choices: rollCardChoices(3) };
  showReward();
}

/* ================= reward / shop / rest / event / end ================= */
function showReward() {
  G.screen = 'reward'; refreshTopbar();
  const p = G.pending;
  const loot = [`<span class="loot-chip">● +${p.gold} gold</span>`];
  if (p.relicWon) loot.push(`<span class="loot-chip">${p.relicWon.icon} Relic: ${esc(p.relicWon.name)} — ${esc(p.relicWon.text)}</span>`);
  $('#screen').innerHTML = `<div class="panel-wrap">
    <div class="screen-title">VICTORY — CHOOSE A CARD</div>
    <p class="screen-sub">The lantern burns brighter. Draft one card into your deck of ${G.deck.length}, or skip.</p>
    <div class="loot-line">${loot.join('')}</div>
    <div class="reward-cards">${p.choices.map((card, i) =>
      cardHtml(card, { attrs: `data-reward="${i}"` })).join('')}</div>
    <button class="ghost-btn" id="skip-reward">Skip — keep the deck lean</button></div>`;
  document.querySelectorAll('[data-reward]').forEach((el) => {
    el.onclick = () => {
      const card = p.choices[Number(el.dataset.reward)];
      G.deck.push(card);
      toast(card.def.name + ' added to your deck (' + G.deck.length + ' cards).');
      soundPlay('gold'); finishReward();
    };
  });
  $('#skip-reward').onclick = finishReward;
}
function finishReward() {
  const wasBoss = G.pending && G.pending.wasBoss;
  G.pending = null;
  if (wasBoss && G.act < 3) {
    G.act += 1; G.nodeId = null; G.visited = [];
    G.map = generateMap(G.act);
    G.hp = Math.min(G.maxHp, G.hp + 18);
    toast(actName(G.act) + ' — you rest in the stairwell (+18 HP).');
  }
  afterNode();
}
function cardPrice(card) {
  return card.def.rarity === 'rare' ? 150 : card.def.rarity === 'uncommon' ? 95 : 55;
}
function showShop() {
  G.screen = 'shop'; refreshTopbar();
  if (!G.pending || G.pending.kind !== 'shop') {
    G.pending = { kind: 'shop', cards: rollCardChoices(3),
      relic: unownedRelics().length ? pick(unownedRelics()) : null,
      relicPrice: 160, healPrice: 55, removePrice: 75, sold: {} };
  }
  const p = G.pending;
  const cardOffers = p.cards.map((card, i) => `<div class="shop-item ${p.sold['c' + i] ? 'sold' : ''}">
    ${cardHtml(card, { attrs: `data-buy-card="${i}"` })}
    <div class="price">● ${cardPrice(card)} gold</div></div>`).join('');
  const relicOffer = p.relic ? `<div class="shop-offer ${p.sold.relic ? 'sold' : ''}">
      <div class="offer-icon">${p.relic.icon}</div><h3>${esc(p.relic.name)}</h3>
      <p>${esc(p.relic.text)}</p>
      <button class="big-btn" data-buy="relic">Buy ● ${p.relicPrice}</button></div>` : '';
  $('#screen').innerHTML = `<div class="panel-wrap">
    <div class="screen-title">🛒 THE DROWNED MARKET</div>
    <p class="screen-sub">A hermit crab merchant polishes salvage. You carry <b>${G.gold} gold</b> · HP ${Math.max(0, G.hp)}/${G.maxHp}.</p>
    <div class="shop-grid">${cardOffers}<div class="shop-side">${relicOffer}
      <div class="shop-offer ${p.sold.heal ? 'sold' : ''}"><div class="offer-icon">🍲</div>
        <h3>Hot Brine Soup</h3><p>Heal 22 HP right now.</p>
        <button class="big-btn" data-buy="heal">Buy ● ${p.healPrice}</button></div>
      <div class="shop-offer ${p.sold.remove ? 'sold' : ''}"><div class="offer-icon">✂️</div>
        <h3>Card Removal</h3><p>The crab eats your weakest card (deck ${G.deck.length}).</p>
        <button class="big-btn" data-buy="remove">Buy ● ${p.removePrice}</button></div>
    </div></div>
    <button class="ghost-btn" id="leave-shop">Leave the market →</button></div>`;
  document.querySelectorAll('[data-buy-card]').forEach((el) => {
    el.onclick = () => {
      const i = Number(el.dataset.buyCard), card = p.cards[i], price = cardPrice(card);
      if (G.gold < price) return toast('Not enough gold (' + G.gold + '/' + price + ').');
      G.gold -= price; p.sold['c' + i] = true; G.deck.push(card);
      toast(card.def.name + ' bought! Deck: ' + G.deck.length + ' cards.');
      soundPlay('gold'); showShop();
    };
  });
  document.querySelectorAll('[data-buy]').forEach((el) => {
    el.onclick = () => {
      const what = el.dataset.buy;
      const price = what === 'relic' ? p.relicPrice : what === 'heal' ? p.healPrice : p.removePrice;
      if (G.gold < price) return toast('Not enough gold (' + G.gold + '/' + price + ').');
      G.gold -= price; p.sold[what] = true;
      if (what === 'relic') { gainRelic(p.relic.id); toast('Relic gained: ' + p.relic.name + '!'); }
      if (what === 'heal') { G.hp = Math.min(G.maxHp, G.hp + 22); toast('Warm soup. +22 HP.'); }
      if (what === 'remove' && G.deck.length > 5) {
        const idx = G.deck.findIndex((card) => !card.upgraded && card.def.rarity === 'common');
        const removed = G.deck.splice(idx >= 0 ? idx : 0, 1)[0];
        toast(removed.def.name + ' eaten. Deck: ' + G.deck.length + ' cards.');
      }
      soundPlay('gold'); showShop();
    };
  });
  $('#leave-shop').onclick = () => { G.pending = null; afterNode(); };
}
function showRest() {
  G.screen = 'rest'; refreshTopbar();
  const heal = Math.round(G.maxHp * 0.3);
  $('#screen').innerHTML = `<div class="panel-wrap">
    <div class="screen-title">🔥 LANTERN REST</div>
    <p class="screen-sub">A dry alcove, a steady flame. HP ${Math.max(0, G.hp)}/${G.maxHp} · deck of ${G.deck.length}.</p>
    <div class="choice-row">
      <button class="choice-card" id="rest-heal"><div class="choice-icon">🛌</div>
        <h3>Rest</h3><p>Heal <b>${heal} HP</b> (30% of max) beside the lantern.</p></button>
      <button class="choice-card" id="rest-upgrade"><div class="choice-icon">🔨</div>
        <h3>Forge a Card</h3><p>Upgrade one card forever: more damage, block and burn.</p></button>
    </div></div>`;
  $('#rest-heal').onclick = () => {
    G.hp = Math.min(G.maxHp, G.hp + heal);
    toast('Rested. +' + heal + ' HP.'); soundPlay('win'); afterNode();
  };
  $('#rest-upgrade').onclick = showUpgrade;
}
function showUpgrade() {
  G.screen = 'upgrade'; refreshTopbar();
  const options = G.deck.map((card, i) => ({ card, i })).filter((o) => !o.card.upgraded).slice(0, 7);
  $('#screen').innerHTML = `<div class="panel-wrap">
    <div class="screen-title">🔨 FORGE WHICH CARD?</div>
    <p class="screen-sub">Upgraded cards hit harder for the rest of the run.</p>
    <div class="upgrade-list">${options.map((o) =>
      cardHtml(o.card, { attrs: `data-upgrade="${o.i}"` })).join('')}</div>
    <button class="ghost-btn" id="upgrade-back">← Back</button></div>`;
  document.querySelectorAll('[data-upgrade]').forEach((el) => {
    el.onclick = () => {
      const i = Number(el.dataset.upgrade);
      G.deck[i] = makeCard(G.deck[i].id, true);
      toast(G.deck[i].def.name + ' forged!'); soundPlay('gold'); afterNode();
    };
  });
  $('#upgrade-back').onclick = showRest;
}
const EVENTS = [
  { title:'The Singing Wreck', icon:'🚢',
    text:'A sunken bell tolls by itself. Something glitters in the hold — and something breathes.',
    choices:[
      { label:'Dive for the glitter', run: () => { const g = randInt(45, 80); G.gold += g; return 'You surface with +' + g + ' gold!'; } },
      { label:'Ring the bell back', run: () => { const r = unownedRelics(); if (r.length) { const won = pick(r); gainRelic(won.id); return 'A relic drifts up: ' + won.name + '!'; } G.hp = Math.min(G.maxHp, G.hp + 12); return 'Warm light. +12 HP.'; } },
      { label:'Sail on, quietly', run: () => 'The bell fades behind you.' } ] },
  { title:'Shrine of Tides', icon:'⛩️',
    text:'An altar of shells. The tide offers power — for a price in blood or gold.',
    choices:[
      { label:'Offer 8 HP: upgrade a card', run: () => { G.hp -= 8; const i = G.deck.findIndex((c) => !c.upgraded); if (i >= 0) G.deck[i] = makeCard(G.deck[i].id, true); return 'The shells sing. A card is forged.'; } },
      { label:'Offer 50 gold: heal fully', run: () => { if (G.gold >= 50) { G.gold -= 50; G.hp = G.maxHp; return 'The tide mends every wound.'; } return 'You cannot pay. The shrine sleeps.'; } },
      { label:'Leave an offering of thanks', run: () => { G.hp = Math.min(G.maxHp, G.hp + 8); return '+8 HP. The tide approves.'; } } ] },
  { title:'A Friendly Octopus', icon:'🐙',
    text:'Eight arms, one card trick. "Pick a card, keeper — any card. No, really, take it."',
    choices:[
      { label:'Take the card', run: () => { const card = rollCardChoices(1)[0]; G.deck.push(card); return card.def.name + ' joins your deck!'; } },
      { label:'Trade stories instead', run: () => { G.gold += 35; return 'It pays 35 gold for the tale of the surface.'; } },
      { label:'Ask about the Leviathan', run: () => { G.hp = Math.min(G.maxHp, G.hp + 10); return '"Aim for the light it stole." +10 HP of resolve.'; } } ] },
];
function showEvent() {
  G.screen = 'event'; refreshTopbar();
  const event = pick(EVENTS);
  $('#screen').innerHTML = `<div class="panel-wrap">
    <div class="screen-title">${event.icon} ${esc(event.title).toUpperCase()}</div>
    <p class="screen-sub" style="max-width:880px">${esc(event.text)}</p>
    <div class="choice-row">${event.choices.map((choice, i) =>
      `<button class="choice-card" data-event="${i}" style="min-height:210px">
        <div class="choice-icon">${['✦','✧','➤'][i]}</div><h3 style="font-size:25px">${esc(choice.label)}</h3></button>`).join('')}
    </div></div>`;
  document.querySelectorAll('[data-event]').forEach((el) => {
    el.onclick = () => {
      const message = event.choices[Number(el.dataset.event)].run();
      toast(message); soundPlay('gold');
      if (G.hp <= 0) return showEnd(false);
      setTimeout(afterNode, 500);
    };
  });
}
function showEnd(won) {
  G.screen = 'end'; G.combat = null; refreshTopbar();
  soundPlay(won ? 'win' : 'lose');
  $('#screen').innerHTML = `<div class="end-wrap">
    ${lanternMark(120)}
    <div class="end-title ${won ? 'win' : 'lose'}">${won ? '☀ DAWN RESTORED' : '🌑 THE LIGHT GOES OUT'}</div>
    <p class="game-tag">${won
      ? 'The Leviathan opens its jaws and the stolen dawn pours out. The lighthouse burns again — keeper, you did it.'
      : 'The abyss keeps another lantern… this time. Shuffle the deck and dive again.'}</p>
    <div class="end-stats"><span>Act reached <b>${G.act}</b></span><span>Floors <b>${G.floor}</b></span>
      <span>Kills <b>${G.kills}</b></span><span>Cards played <b>${G.cardsPlayed}</b></span>
      <span>Deck <b>${G.deck.length}</b></span><span>Relics <b>${G.relics.length}</b></span>
      <span>Gold <b>${G.gold}</b></span></div>
    <div class="title-row"><button class="big-btn" id="again-btn">↻ Dive Again (same seed)</button>
      <button class="ghost-btn" id="new-seed-btn">New seed</button></div></div>`;
  $('#again-btn').onclick = () => { const s = G.seed, snd = G.sound; newRun(s); G.sound = snd; G.map = generateMap(1); showMap(); };
  $('#new-seed-btn').onclick = () => { const snd = G.sound; newRun('dive-' + Math.floor(Math.random() * 99999)); G.sound = snd; showTitle(); };
}

/* ================= screenshot scenes (deterministic) ================= */
function richRunState() {
  newRun('lantern-abyss-cover');
  G.act = 2; G.floor = 9; G.hp = 54; G.maxHp = 72; G.gold = 187;
  G.deck = ['flare','flare','tide','tide','anchor','oil','harpoon','wave','beacon','dawn',
    'double','reef','maelstrom','pressure','current','net','gaze','spark']
    .map((id, i) => makeCard(id, i === 6));
  G.relics = ['brass-key','ember-core','tide-pearl','storm-bell'];
  G.map = generateMap(2);
  G.visited = ['0-1','1-1','2-2','3-1','4-2'];
  G.nodeId = '5-1';
  return G;
}
function shotCombat() {
  richRunState();
  const enemies = [spawnEnemy('angler', 2, false), spawnEnemy('jelly', 2, false), spawnEnemy('crab', 2, true)];
  enemies[0].hp = 26; enemies[0].burn = 4; enemies[0].step = 1;
  enemies[1].hp = 19; enemies[1].weak = 2; enemies[1].step = 1;
  enemies[2].hp = 41; enemies[2].vuln = 2; enemies[2].step = 1;
  G.combat = { enemies, elite: true, boss: false, turn: 3, energy: 2, maxEnergy: 3,
    drawPile: G.deck.slice(0, 8), discard: G.deck.slice(8, 14), exhaust: G.deck.slice(14, 15),
    hand: [makeCard('harpoon', true), makeCard('wave', false), makeCard('tide', false),
           makeCard('beacon', false), makeCard('flare', false)],
    hero: { block: 14, str: 2, burn: 0, weak: 0, vuln: 0, thorns: 3 },
    selected: 0, busy: false, over: false };
  G.log = 'Elite fight — choose a target for Harpoon Toss+. ⚔ intents incoming!';
  showCombat();
}
function shotMap() {
  richRunState();
  showMap();
}
function shotReward() {
  richRunState();
  G.pending = { gold: 64, relicWon: RELIC_BY_ID['kelp-charm'], wasBoss: false,
    choices: [makeCard('leviathan', false), makeCard('dawn', false), makeCard('maelstrom', false)] };
  showReward();
}
function shotBoss() {
  richRunState();
  G.act = 3; G.floor = 21; G.hp = 61; G.gold = 243;
  G.relics = ['brass-key','ember-core','tide-pearl','storm-bell','kelp-charm','thorn-coral'];
  const boss = spawnEnemy('leviathan', 3, false);
  boss.hp = 132; boss.burn = 6; boss.vuln = 2; boss.step = 2;
  G.combat = { enemies: [boss], elite: false, boss: true, turn: 4, energy: 3, maxEnergy: 3,
    drawPile: G.deck.slice(0, 9), discard: G.deck.slice(9, 15), exhaust: G.deck.slice(15, 16),
    hand: [makeCard('leviathan', false), makeCard('dawn', false), makeCard('double', false),
           makeCard('shell', false), makeCard('oil', false)],
    hero: { block: 9, str: 3, burn: 0, weak: 0, vuln: 0, thorns: 3 },
    selected: -1, busy: false, over: false };
  G.log = 'THE LEVIATHAN — it swallowed the dawn. Take it back!';
  showCombat();
}

/* ================= input & boot ================= */
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  $('#stage').style.transform = 'scale(' + scale + ')';
}
function seedPlankton() {
  const box = $('#plankton');
  let html = '';
  const local = makeRng('plankton');
  for (let i = 0; i < 46; i++) {
    const size = 2 + Math.floor(local() * 4);
    html += `<i style="left:${Math.floor(local() * 1260)}px;top:${Math.floor(local() * 740)}px;
      width:${size}px;height:${size}px;opacity:${0.35 + local() * 0.6};
      animation-delay:${(local() * 6).toFixed(1)}s"></i>`;
  }
  box.innerHTML = html;
}
document.addEventListener('keydown', (event) => {
  if (!$('#help-modal').classList.contains('hidden')) {
    if (event.key === 'Escape') $('#help-modal').classList.add('hidden');
    return;
  }
  if (G.screen !== 'combat' || !G.combat) return;
  if (event.key >= '1' && event.key <= '9') clickCard(Number(event.key) - 1);
  else if (event.key === 'e' || event.key === 'E' || event.key === ' ') { event.preventDefault(); endTurn(); }
  else if (event.key === 'Escape' && G.combat.selected >= 0) { G.combat.selected = -1; showCombat(); }
});
function boot() {
  seedPlankton();
  fitStage();
  window.addEventListener('resize', fitStage);
  $('#help-btn').onclick = () => $('#help-modal').classList.remove('hidden');
  $('#help-close').onclick = () => $('#help-modal').classList.add('hidden');
  $('#sound-btn').onclick = () => {
    G.sound = !G.sound;
    $('#sound-btn').textContent = G.sound ? '♪' : '✕';
    toast(G.sound ? 'Sound on.' : 'Sound off.');
  };
  const hash = window.location.hash || '';
  const shot = (hash.match(/shot=([a-z]+)/) || [])[1];
  if (shot === 'combat') shotCombat();
  else if (shot === 'map') shotMap();
  else if (shot === 'reward') shotReward();
  else if (shot === 'boss') shotBoss();
  else if (shot === 'shop') { richRunState(); G.pending = null; showShop(); }
  else { newRun('lantern'); showTitle(); }
  window.__lanternAbyss = { get state() { return G; }, clickCard, endTurn, showMap };
}
document.addEventListener('DOMContentLoaded', boot);

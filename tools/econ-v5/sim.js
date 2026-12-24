/* ==========================================================================
 * tools/econ-v5/sim.js — a small model of the Stackpot economy (GDD-v5.md; the same code as tools/econ-v3
 * with one addition: a helper kitten arrives with each of the first five house parts).
 * Not the game: no picture, the yard is a few named places with walking times,
 * fruit on the ground is a count per kind. See tools/econ-v2/sim.js for the
 * story of the model; config.js lists what v3 changes.
 *
 *   run(cfg, seed, botOptions) -> result     one game, start to finished house
 * ========================================================================== */
'use strict';

const { DT } = require('./config.js');
const NK = 10;                       // kinds of fruit: 5 rarities, then their golden versions

function rng32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

const PLACE = {
  SPOT: [2.5, 0], DROP: [1.6, 0.9], STAND: [0, 6.5], TRAY: [2.6, 6.0], MID: [0.5, 4],
  P_TREE: [-4, 0.5], P_PLAYER: [-4, 3], P_STAND: [-4, 6], HOUSE: [6.5, 3]
};
function dist(S, a, b) { const P = S.cfg.places || PLACE, A = P[a], B = P[b]; return Math.hypot(A[0] - B[0], A[1] - B[1]); }

const BOT_DEFAULTS = {
  strategy: 'cheapest',   // 'cheapest' | 'priciest' | 'random' | 'houseFirst'
  careless: false, idleShare: 1 / 3, idleMin: 2, idleMax: 5,
  answerCalls: true, fetchGiant: true, helpAt: 0.5,
  never: {},              // ids it never buys
  start: null, frozen: false, prefer: null,
  kittens: 'random',      // which of the two applicants: 'random' | 'carriers' | 'specialists' | [ids in order of liking]
  specials: 'random'      // which special pad of a group: 'random' | [ids in order of liking]
};

/** The applicants of this game: five pairs out of the ten kittens; bed 1 always gets two carriers. */
function drawApplicants(cfg, rnd) {
  const ids = Object.keys(cfg.cats), isC = id => /carry|throw|follow/.test(cfg.cats[id].job);
  if (cfg.fixedDraw) return cfg.fixedDraw.map(p => p.slice());
  const carriers = shuffle(ids.filter(isC), rnd), first = carriers.slice(0, 2);
  const rest = shuffle(ids.filter(id => first.indexOf(id) < 0), rnd), pairs = [first];
  for (let i = 0; i + 1 < rest.length; i += 2) pairs.push([rest[i], rest[i + 1]]);
  return pairs;
}

function createState(cfg, seed, botOpts) {
  const bot = Object.assign({}, BOT_DEFAULTS, botOpts || {});
  const drawRnd = rng32(seed * 104729 + 7);
  const S = {
    cfg, bot, rnd: rng32(seed), botRnd: rng32(seed * 7919 + 13), n: 0, t: 0,
    V: cfg.value.concat(cfg.value.map(v => v * cfg.gold)),
    lv: { basket: 0, boots: 0, reels: 0, newFruits: 0, bush: 0, clover: 0, hauler: 0, lever: 0, cashier: 0, backpacks: 0, sign: 0, stand: 0, counter: 0,
          magnet: 0, pairs: 0, carts: 0, hands: 0, treats: 0, bell: 0, pip: 0, honey: 0, sprout: 0 },
    housePart: 0, done: false, firstCoins: false, lastInput: 0,
    tree: { phase: 'idle', end: 0, landing: null, tip: false, lock: -1, callSince: -1, spins: 0, jackpots: 0,
            pot: new Array(NK).fill(0), potN: 0, potTipIn: -1, newPair: -1, paused: false, by: '' },
    near: new Array(NK).fill(0), far: new Array(NK).fill(0), nearN: 0, gN: 0,
    giant: 0, giantNear: false,
    p: { loc: 'MID', act: 'none', busy: 0, dest: '', stack: [], giant: 0, delivering: false, helping: false, target: null },
    cats: [], hired: [], applicants: drawApplicants(cfg, drawRnd),
    specialGroups: cfg.specials.map(g => g.slice()), specialsTaken: [],
    stock: [], counters: [], special: null, nextSpecial: 0, cashierAt: 0,
    tray: 0, balance: 0,
    items: cfg.items.map(r => ({ id: r[0], group: r[1], up: r[2], level: r[3], price: r[4], at: r[5], needs: r[6] || null, paid: 0, done: false })),
    houseItem: null,
    m: { firstSale: -1, firstUpgrade: -1, firstJackpot: -1, parts: [], kittens: [], buys: [], bought: {},
         perMin: [], earned: 0, bySource: { sales: 0, giant: 0, special: 0 }, made: { std: 0, pair: 0, sticky: 0, jackpot: 0, pot: 0, giant: 0 },
         spinsBy: { player: 0, cat: 0 }, jackpotsByRarity: [0, 0, 0, 0, 0], calls: 0, callsAnswered: 0, callWait: 0,
         paused: 0, standFull: 0, standEmpty: 0, carried: { player: 0, cat: 0 }, sold: 0, finish: -1, maxGap: 0,
         fruitMade: 0, spent: 0, limit: { grow: 0, carry: 0, sell: 0 }, limitMin: [], waiting: 0, hired: [], took: [] }
  };
  if (cfg.shuffleSpecials && !cfg.fixedDraw) {
    const all = shuffle([].concat.apply([], cfg.specials), drawRnd);
    S.specialGroups = cfg.specials.map((g, i) => all.slice(i * 3, i * 3 + 3));
  }
  S.byId = {}; S.items.forEach(it => { S.byId[it.id] = it; });
  for (let i = 0; i < 2; i++) S.counters.push({ queue: 0, next: 0, serveEnd: -1, took: 0, pay: 0 });
  S.counters[0].queue = 1;
  S.counters[0].next = arrival(S);
  S.nextSpecial = cfg.special.firstAfter + S.rnd() * cfg.special.every[0];
  S.houseItem = { id: 'house1', up: 'house', price: cfg.house[0], paid: 0, at: 'HOUSE', done: false };
  if (bot.careless) S.botPlayUntil = playStretch(S);
  return S;
}

// ------------------------------------------------------------------ helpers
function arrival(S) { const c = S.cfg; return S.t + c.customerEvery[S.lv.stand] * (S.lv.sign ? c.signFactor : 1) * (1 - c.jitter + 2 * c.jitter * S.rnd()); }
function speed(S) { return S.cfg.walk[S.lv.boots] / 2.5; }
function walkTime(S, a, b) { return dist(S, a, b) / 2.8 * speed(S); }
function bp(S) { return S.lv.backpacks ? S.cfg.backpack : 1; }
function kt(S) { return S.lv.treats ? S.cfg.treats : 1; }
function stackCap(S) { const b = S.cfg.stackCap[S.lv.basket]; return b + (S.lv.pip ? Math.round(b * S.cfg.cats.pip.share * (S.lv.backpacks ? S.cfg.backpackPip : 1)) : 0); }
function awake(S) { return !S.cfg.sleepy.on || S.t - S.lastInput < S.cfg.sleepy.after; }
function freeRooms(S) { return Math.min(S.housePart, S.cfg.beds) - S.hired.length; }
function pickTick(S) { return S.cfg.pickTick * (S.lv.hands ? S.cfg.hands : 1) * (S.lv.pip ? S.cfg.cats.pip.hands : 1); }
function unloadT(S) { return S.cfg.unload * (S.lv.hands ? S.cfg.hands : 1) * (S.lv.pip ? S.cfg.cats.pip.hands : 1); }
function roam(S) { return S.cfg.roam * (S.lv.magnet ? S.cfg.magnet.roam : 1); }

function rollRarity(S) {
  const w = S.cfg.weight, top = S.lv.newFruits;
  let sum = 0, i; for (i = 0; i <= top; i++) sum += w[i];
  let r = S.rnd() * sum; for (i = 0; i < top; i++) { r -= w[i]; if (r < 0) return i; }
  return top;
}

function takeGround(S, nearOnly) {
  const pool = nearOnly ? S.nearN : S.gN;
  if (pool <= 0) return -1;
  let r = Math.floor(S.rnd() * pool), i;
  for (i = 0; i < NK; i++) { if (r < S.near[i]) { S.near[i]--; S.nearN--; S.gN--; return i; } r -= S.near[i]; }
  for (i = 0; i < NK; i++) { if (r < S.far[i]) { S.far[i]--; S.gN--; return i; } r -= S.far[i]; }
  return -1;
}
/** The most valuable fruit on the ground (Mochi). */
function takeBest(S) {
  if (S.gN <= 0) return -1;
  let best = -1;
  for (let i = 0; i < NK; i++) if (S.near[i] + S.far[i] > 0 && (best < 0 || S.V[i] > S.V[best])) best = i;
  if (S.far[best] > 0) S.far[best]--; else { S.near[best]--; S.nearN--; }
  S.gN--; return best;
}

function earn(S, coins, source) {
  S.tray += coins; S.m.earned += coins; S.m.bySource[source] += coins;
  const mi = Math.floor(S.t / 60); S.m.perMin[mi] = (S.m.perMin[mi] || 0) + coins;
}

// --------------------------------------------------------------------- tree
function pull(S, by) {
  const c = S.cfg, T = S.tree, q = c.q[S.lv.bush], cl = S.lv.clover, V = S.V;
  T.spins++; S.m.spinsBy[by]++;
  const land = new Array(NK).fill(0);
  let outcome, rar, teased = false, source;
  if (T.lock >= 0) {
    rar = T.lock; T.lock = -1; teased = true; source = 'sticky';
    outcome = S.rnd() < c.sticky.hit[cl] ? 'jackpot' : 'pair';
  } else {
    source = '';
    const r = S.rnd();
    if (c.firstSpinPair && T.spins === 1) outcome = 'pair';
    else if (T.newPair >= 0) outcome = 'pair';
    else if (T.spins >= c.pityJackpotSpin && T.jackpots === 0) outcome = 'jackpot';
    else { const pj = c.pJackpot[cl] + (S.lv.bell ? c.bellMore : 0); outcome = r < pj ? 'jackpot' : (r < pj + c.pPair[cl] ? 'pair' : 'std'); }
    rar = T.newPair >= 0 ? T.newPair : rollRarity(S); T.newPair = -1;
    if (outcome === 'pair') {
      teased = S.rnd() < 1 / 3;
      if (c.sticky.on && S.rnd() < c.sticky.lock[cl]) T.lock = rar;
    } else if (outcome === 'jackpot') teased = true;
  }
  const add = (kind, n, src) => { land[kind] += n; S.m.made[src] += n * V[kind]; };
  if (outcome === 'std') {
    for (let k = 0; k < 3; k++) add(k === 0 ? rar : rollRarity(S), q, 'std');
  } else if (outcome === 'pair') {
    const n = c.fruit.pair - 1;
    add(rar + (S.lv.pairs ? 5 : 0), n * q, source || 'pair'); add(rollRarity(S), q, source || 'pair');
  } else {
    T.jackpots++; S.m.jackpotsByRarity[rar]++;
    if (S.m.firstJackpot < 0) S.m.firstJackpot = S.t;
    add(rar + (c.goldenJackpot ? 5 : 0), c.fruit.jackpot * q, source || 'jackpot');
    if (c.giant.on) { const g = c.giant.worth * q * c.value[rar]; S.giant += g; S.giantNear = by === 'cat'; S.m.made.giant += g; }
  }
  if (S.lv.sprout && outcome !== 'jackpot') {              // Sprout: one fruit (x q) of the spin grows golden
    for (let i = 4; i >= 0; i--) if (land[i] >= q) { land[i] -= q; land[i + 5] += q; S.m.made.std += q * (V[i + 5] - V[i]); break; }
  }
  T.tip = false;
  if (c.pot.on) {
    if (outcome === 'jackpot') T.tip = true;
    else {
      for (let k = 0; k < c.pot.perSpin * q; k++) { const x = rollRarity(S); T.pot[x]++; T.potN++; S.m.made.pot += V[x]; S.m.fruitMade++; }
      if (T.potTipIn < 0 && T.potN >= c.pot.full * q) T.potTipIn = 1 + Math.floor(S.rnd() * c.pot.tipAfter);
      else if (T.potTipIn > 0 && --T.potTipIn === 0) T.tip = true;
    }
  }
  for (let i = 0; i < NK; i++) S.m.fruitMade += land[i];
  let time = c.spinTime[S.lv.reels];
  if (c.drama.on && teased) time += c.drama.extra;
  T.phase = 'spin'; T.end = S.t + time; T.landing = land; T.by = by; T.callSince = -1;
}

function land(S) {
  const T = S.tree, share = S.lv.magnet ? S.cfg.magnet.nearShare : S.cfg.nearSpotShare;
  if (T.tip) { for (let i = 0; i < NK; i++) { T.landing[i] += T.pot[i]; T.pot[i] = 0; } T.potN = 0; T.potTipIn = -1; T.tip = false; }
  for (let i = 0; i < NK; i++) for (let k = T.landing[i]; k > 0; k--) {
    if (S.rnd() < share) { S.near[i]++; S.nearN++; } else S.far[i]++;
    S.gN++;
  }
  T.phase = 'idle'; T.landing = null;
}

function stepTree(S) {
  const c = S.cfg, T = S.tree;
  if (T.phase === 'spin') { if (S.t >= T.end) land(S); else return; }
  T.paused = S.gN > c.groundCap[S.lv.bush];
  if (T.paused) { S.m.paused += DT; return; }
  if (S.p.loc === 'SPOT') { if (T.callSince >= 0) { S.m.callsAnswered++; S.m.callWait += S.t - T.callSince; } pull(S, 'player'); return; }
  if (!S.lv.lever || !awake(S)) return;
  if (T.lock >= 0 && c.call.on) {
    if (T.callSince < 0) { T.callSince = S.t; S.m.calls++; }
    if (S.t - T.callSince < c.call.wait) return;
    S.m.callWait += c.call.wait;
  }
  pull(S, 'cat');
}

// -------------------------------------------------------------------- stand
function stepStand(S) {
  const c = S.cfg, n = c.counters[S.lv.counter], basket = Math.round(c.basket[S.lv.stand] * (S.lv.carts ? c.carts : 1)), V = S.V;
  const tip = v => S.lv.honey ? v + Math.max(1, Math.round(v * c.cats.honey.tip)) : v;
  const sp = S.special;
  if (sp) {
    if (S.stock.length > 0 && sp.left > 0) { const x = S.stock.shift(); sp.left--; sp.sum += V[x]; S.m.sold++; if (sp.until < 0 && !c.special.staysUntilFull) sp.until = S.t + 1.5; }
    if (sp.left === 0 || (sp.until >= 0 && S.t >= sp.until)) {
      earn(S, tip(sp.sum), 'sales'); earn(S, sp.sum * (c.special.pay - 1), 'special');
      S.special = null; S.nextSpecial = S.t + c.special.every[0] + S.rnd() * (c.special.every[1] - c.special.every[0]);
    }
  } else if (c.special.on && S.t >= S.nextSpecial && S.hired.length > 0) S.special = { left: c.special.baskets * basket, sum: 0, until: -1 };
  let queued = 0; for (let i = 0; i < n; i++) queued += S.counters[i].queue;
  for (let i = 0; i < n; i++) {
    const k = S.counters[i];
    if (S.t >= k.next) {
      // customers follow the stand: one waits at an empty stand; more come only for fruit nobody has claimed yet
      const wanted = !c.follow || queued === 0 || S.stock.length > queued * basket;
      if (wanted && k.queue < c.queueMax) { k.queue++; queued++; k.next = arrival(S); }
      else if (!wanted) k.next = S.t + 0.3;
      else k.next = arrival(S);
    }
    if (k.serveEnd >= 0) {
      if (k.took < basket && S.stock.length > 0 && S.t >= k.nextFruit) { k.pay += V[S.stock.shift()]; k.took++; S.m.sold++; k.nextFruit = S.t + c.serveTick; }
      if (S.t >= k.serveEnd && (k.took >= basket || S.stock.length === 0)) {
        if (k.took > 0) { earn(S, tip(k.pay), 'sales'); k.queue--; if (S.m.firstSale < 0) S.m.firstSale = S.t; }
        k.serveEnd = -1;
      }
    } else if (k.queue > 0 && S.stock.length > 0) { k.serveEnd = S.t + c.serveBase + c.serveTick * Math.min(basket, S.stock.length); k.took = 0; k.pay = 0; k.nextFruit = S.t + c.serveBase; }
  }
  const cap = c.storage[S.lv.stand];
  if (S.stock.length >= cap) S.m.standFull += DT;
  else if (S.stock.length === 0) { S.m.standEmpty += DT; if (queued > 0) S.m.waiting += DT; }
  // which stage holds income back right now? (the backlog shows it, GDD 2.15)
  const lim = S.stock.length >= 0.6 * cap ? 'sell' : S.gN >= 4 * c.q[S.lv.bush] ? 'carry' : 'grow';
  S.limNow = lim;
  S.m.limit[lim] += DT;
  const b3 = Math.floor(S.t / 180); (S.m.limitMin[b3] || (S.m.limitMin[b3] = { grow: 0, carry: 0, sell: 0 }))[lim] += DT;
  if (S.lv.cashier && awake(S) && S.t >= S.cashierAt) { S.cashierAt = S.t + c.cashierEvery * kt(S); collect(S); }
}

function collect(S) { if (S.tray > 0) { S.balance += S.tray; S.tray = 0; S.firstCoins = true; } }

// ------------------------------------------------------------------ kittens that carry
function stepHauler(S, h) {
  h.busy -= DT; if (h.busy > 0) return;
  const c = S.cfg.carrier, cap = S.cfg.storage[S.lv.stand];
  if (h.job === 'throw') {                              // Pounce: one fruit per beat straight into the boxes
    for (let k = 0; k < (S.lv.backpacks ? S.cfg.backpackThrow : 1); k++) if (S.gN > 0 && S.stock.length < cap) { S.stock.push(takeGround(S, false)); S.m.carried.cat++; }
    h.busy += h.every * kt(S); return;
  }
  const hc = h.cap * bp(S);
  if (h.act === 'pick') { if (h.stack.length < hc) { const x = h.picky ? takeBest(S) : takeGround(S, false); if (x >= 0) h.stack.push(x); } }
  else if (h.act === 'toStand') h.loc = 'STAND';
  else if (h.act === 'toDrop') h.loc = 'DROP';
  else if (h.act === 'unload') { if (S.stock.length < cap) { S.stock.push(h.stack.pop()); S.m.carried.cat++; } }
  const trip = h.walk * c.tripShare * kt(S);
  if (h.loc === 'DROP') {
    if (h.stack.length < hc && S.gN > 0) { h.act = 'pick'; h.busy += (c.pick + c.seek / (1 + S.gN / S.cfg.roamK)) * kt(S); h.idle = 0; }
    else if (h.stack.length > 0 && (h.stack.length >= hc || h.idle >= 1)) { h.act = 'toStand'; h.busy += trip; h.loc = ''; }
    else { h.act = 'nap'; h.busy = 0.2; h.idle += 0.2; }
  } else if (h.stack.length > 0) { h.act = 'unload'; h.busy += S.stock.length < cap ? c.unload * kt(S) : 0.2; }
  else { h.act = 'toDrop'; h.busy += trip; h.loc = ''; h.idle = 0; }
}

// ------------------------------------------------------------------ buying
function openItems(S) {
  const out = [];
  if (!S.firstCoins) return out;
  const rooms = freeRooms(S);
  for (const it of S.items) {
    if (it.done || S.bot.never[it.id]) continue;
    if (it.group > S.housePart) continue;
    if (it.needs && !S.byId[it.needs].done) continue;
    if (it.up === 'bed' && (rooms <= 0 || it.level > S.hired.length + 1)) continue;
    out.push(it);
  }
  // optional rule (cfg.houseNeeds): the next house part opens only when this many pads of the newest group are bought
  let ok = true;
  if (S.cfg.houseNeeds) { const g = S.items.filter(it => it.group === S.housePart && !S.bot.never[it.id]); ok = g.filter(it => it.done).length >= Math.min(S.cfg.houseNeeds, g.length); }
  if (ok && S.houseItem && !S.houseItem.done) out.push(S.houseItem);
  return out;
}

function pickTarget(S) {
  const open = openItems(S), bot = S.bot;
  if (!open.length || bot.frozen) return null;
  if (bot.prefer) for (const id of bot.prefer) for (const it of open) if (it.id === id) return it;
  if (bot.strategy === 'houseFirst') { for (const it of open) if (it.up === 'house') return it; }
  if (bot.strategy === 'random') {
    if (S.p.target && !S.p.target.done && open.indexOf(S.p.target) >= 0) return S.p.target;
    return open[Math.floor(S.botRnd() * open.length)];
  }
  if (bot.strategy === 'smart') {
    const helps = { sell: /^(stand|counter)/, carry: /^(basket|bed)/, grow: /^(reels|bush)/ }[S.limNow || 'carry'];
    const can = open.filter(it => it.price - it.paid <= S.balance + S.tray);
    const hit = can.filter(it => helps.test(it.id) || /^fruits/.test(it.id));
    if (hit.length) return hit.sort((a, b) => a.price - b.price)[0];
  }
  let best = open[0];
  for (const it of open) {
    const a = it.price - it.paid, b = best.price - best.paid;
    if (bot.strategy === 'priciest' ? (a <= S.balance + S.tray && (a > b || b > S.balance + S.tray)) : a < b) best = it;
  }
  return best;
}

/** Which of several ids the bot takes: by its list of likings, else by chance. */
function choose(S, options, liking) {
  if (Array.isArray(liking)) for (const id of liking) if (options.indexOf(id) >= 0) return id;
  return options[Math.floor(S.botRnd() * options.length)];
}

function hire(S, id) {
  const k = S.cfg.cats[id];
  S.hired.push(id); S.m.hired.push(id); S.m.kittens.push(S.t);
  if (k.job === 'carry') { S.cats.push({ job: 'carry', loc: 'DROP', act: 'intro', busy: 3, stack: [], idle: 0, cap: k.cap, walk: k.walk, picky: !!k.picky }); S.lv.hauler++; }
  else if (k.job === 'throw') { S.cats.push({ job: 'throw', busy: 3, every: k.every, stack: [] }); S.lv.hauler++; }
  else if (k.job === 'follow') S.lv.pip = 1;
  else if (k.job === 'lever') S.lv.lever = 1;
  else if (k.job === 'cashier') { S.lv.cashier = 1; S.cashierAt = S.t + 3; }
  else if (k.job === 'lucky') S.lv.clover = 1;
  else S.lv[k.job] = 1;                                  // honey, sprout
}

function buy(S, it) {
  const c = S.cfg, m = S.m;
  S.balance -= it.price - it.paid; m.spent += it.price - it.paid; it.paid = it.price; it.done = true;
  m.buys.push(S.t); m.bought[it.id] = S.t;
  if (it.up === 'house') {
    S.housePart++; m.parts.push(S.t);
    if (c.helpers && c.helpers[S.housePart - 1]) hire(S, c.helpers[S.housePart - 1]);   // v5: a helper kitten arrives with the part
    if (S.housePart >= c.house.length) { S.done = true; m.finish = S.t; }
    else S.houseItem = { id: 'house' + (S.housePart + 1), up: 'house', price: c.house[S.housePart], paid: 0, at: 'HOUSE', done: false };
    return;
  }
  if (m.firstUpgrade < 0) m.firstUpgrade = S.t;
  if (it.up === 'bed') {
    const pair = S.applicants[it.level - 1], isC = id => /carry|throw|follow/.test(c.cats[id].job);
    let like = S.bot.kittens;
    if (like === 'carriers') like = pair.filter(isC); else if (like === 'specialists') like = pair.filter(id => !isC(id));
    hire(S, choose(S, pair, like));
    return;
  }
  if (it.up === 'special') {
    const left = S.specialGroups[it.level].filter(id => S.specialsTaken.indexOf(id) < 0 && !S.bot.never[id]);
    const id = choose(S, left, S.bot.specials);
    S.specialsTaken.push(id); m.took.push(id); S.lv[id] = 1;
    return;
  }
  S.lv[it.up] = it.level;
  if (it.up === 'cashier') S.cashierAt = S.t + 3;
  if (it.up === 'lever' || it.up === 'cashier' || it.up === 'clover') m.kittens.push(S.t);
  if (it.up === 'newFruits' && c.newFruitsPair) S.tree.newPair = it.level;
}

// ------------------------------------------------------------------- player
function act(S, name, time) { S.p.act = name; S.p.busy += time; }
function go(S, to) { const p = S.p; p.dest = to; act(S, 'go', walkTime(S, p.loc, to)); p.from = p.loc; p.loc = ''; }
function pickTime(S) { return pickTick(S) + roam(S) * speed(S) / (1 + S.gN / S.cfg.roamK); }
function playStretch(S) { const b = S.bot, mean = (b.idleMin + b.idleMax) / 2 * (1 - b.idleShare) / b.idleShare; return S.t + mean * (0.55 + 0.9 * S.botRnd()); }

function finishAct(S) {
  const p = S.p, c = S.cfg;
  switch (p.act) {
    case 'go': p.loc = p.dest; break;
    case 'pick': case 'pickNear':
      if (p.stack.length < stackCap(S)) { const x = takeGround(S, p.act === 'pickNear'); if (x >= 0) p.stack.push(x); }
      break;
    case 'pickGiant': p.giant += S.giant; S.giant = 0; break;
    case 'sellGiant': earn(S, p.giant, 'giant'); p.giant = 0; break;
    case 'unload': if (p.stack.length && S.stock.length < c.storage[S.lv.stand]) { S.stock.push(p.stack.pop()); S.m.carried.player++; } break;
    case 'collect': collect(S); break;
    case 'pay': if (p.target && !p.target.done && S.balance >= p.target.price - p.target.paid) buy(S, p.target); break;
  }
  p.act = 'none';
}

/** What the bot does next. One call starts exactly one timed action. */
function decide(S) {
  const p = S.p, c = S.cfg, bot = S.bot, T = S.tree, cap = stackCap(S);
  if (bot.careless && S.t >= S.botPlayUntil) {
    const idle = bot.idleMin + S.botRnd() * (bot.idleMax - bot.idleMin);
    act(S, 'idle', idle); S.botPlayUntil = playStretch(S) + idle; return;
  }
  S.lastInput = S.t;
  if (p.loc === '') { p.loc = p.from; }                              // (never happens: actions always finish)

  // 0. in the middle of unloading: empty the stack first
  if (p.delivering && p.loc === 'STAND' && p.stack.length > 0 && S.stock.length < c.storage[S.lv.stand]) return act(S, 'unload', unloadT(S));

  // 1. pay for the chosen pad or house part; fetch the tray when its coins make that possible
  const tgt = p.target = pickTarget(S);
  if (tgt) {
    const rest = tgt.price - tgt.paid;
    if (S.balance >= rest) {
      if (p.loc !== tgt.at) return go(S, tgt.at);
      return act(S, 'pay', c.padDwell + Math.min(c.pour.max, c.pour.base + c.pour.perSqrt * Math.sqrt(rest) + (c.pour.perCoin || 0) * rest));
    }
    if (!(S.lv.cashier && awake(S)) && soon(S) > 0 && S.balance + soon(S) >= rest) return toTray(S);
  }
  if (!S.firstCoins && soon(S) > 0) return toTray(S);
  // the tray is beside the stand: after a delivery, take what lies there on the way back
  if ((p.loc === 'STAND' || p.loc === 'TRAY') && S.tray > 0 && p.stack.length === 0 && !(S.lv.cashier && awake(S))) {
    if (p.loc !== 'TRAY') return go(S, 'TRAY');
    return act(S, 'collect', Math.min(c.collect.max, c.collect.base + c.collect.perCoin * S.tray));
  }

  // 2. deliver: a full stack, or a Giant Fruit
  if (p.stack.length === 0 && !p.giant) p.delivering = false;
  else if (p.stack.length >= cap) p.delivering = true;
  if (p.delivering) {
    // a sensible player pulls the lever once more before leaving, so that the spin runs during the trip
    if ((p.loc === 'DROP' || p.loc === 'SPOT') && T.phase === 'idle' && !T.paused && !(S.lv.lever && awake(S))) return p.loc === 'SPOT' ? act(S, 'wait', DT) : go(S, 'SPOT');
    if (p.loc !== 'STAND') return go(S, 'STAND');
    if (p.giant) return act(S, 'sellGiant', 0.3);
    if (S.stock.length >= c.storage[S.lv.stand]) return act(S, 'wait', 0.2);
    return act(S, 'unload', unloadT(S));
  }
  if (S.giant > 0 && bot.fetchGiant) {
    if (!S.giantNear && p.loc !== 'DROP') return go(S, 'DROP');
    return act(S, 'pickGiant', 0.3);
  }
  if (p.giant && (S.gN === 0 || p.stack.length >= cap / 2)) { p.delivering = true; return go(S, 'STAND'); }

  const free = cap - p.stack.length;
  if (S.lv.lever && awake(S)) {
    // 3a. the Lever Cat pulls. Answer its call; otherwise stand on the spot (full-speed spins) or help carry.
    if (T.callSince >= 0 && bot.answerCalls) return p.loc === 'SPOT' ? act(S, 'wait', DT) : go(S, 'SPOT');
    const team = S.lv.hauler > 0;
    if (!team) p.helping = S.gN > 0;
    else if (S.gN === 0) p.helping = false;
    else if (T.paused || S.gN >= cap * bot.helpAt) p.helping = true;
    if (p.helping && free > 0) return pickOrGo(S);
    if (p.stack.length > 0 && (T.paused || (!team && p.stack.length >= cap / 2))) { p.delivering = true; return go(S, 'STAND'); }
  } else {
    // 3b. no Lever Cat: pull, then pick up what fell, and be back in time for the next pull
    if (T.phase === 'idle' && !T.paused) return p.loc === 'SPOT' ? act(S, 'wait', DT) : go(S, 'SPOT');
    if (free > 0 && S.gN > 0) {
      if (p.loc === 'SPOT' && S.nearN > 0) return act(S, 'pickNear', pickTime(S));
      const left = T.end - S.t, hop = walkTime(S, 'SPOT', 'DROP');
      if (T.paused || S.gN >= free) return pickOrGo(S);              // enough to fill the stack: no hurry
      if (p.loc === 'DROP') return left > hop + pickTime(S) + 0.2 ? act(S, 'pick', pickTime(S)) : go(S, 'SPOT');
      if (p.loc === 'SPOT') return left > 2 * hop + pickTime(S) + 0.2 ? go(S, 'DROP') : act(S, 'wait', DT);
    }
    if (p.stack.length > 0 && T.paused) { p.delivering = true; return go(S, 'STAND'); }
  }
  return p.loc === 'SPOT' ? act(S, 'wait', DT) : go(S, 'SPOT');
}
/** Coins on the tray plus what the customers at the counters are about to pay. */
function soon(S) { let v = S.tray; for (const k of S.counters) if (k.serveEnd >= 0) v += k.pay; return v; }
function toTray(S) {
  const k = S.cfg.collect;
  if (S.p.loc !== 'TRAY') return go(S, 'TRAY');
  if (soon(S) > S.tray) return act(S, 'wait', 2 * DT);               // a sale is being rung up: wait for its coins
  return act(S, 'collect', Math.min(k.max, k.base + k.perCoin * S.tray));
}
function pickOrGo(S) {
  if (S.p.loc === 'DROP') return act(S, 'pick', pickTime(S));
  if (S.p.loc === 'SPOT' && S.nearN > 0) return act(S, 'pickNear', pickTime(S));
  return go(S, 'DROP');
}

function stepPlayer(S) {
  const p = S.p;
  p.busy -= DT;
  let guard = 0;
  while (p.busy <= 0 && !S.done && guard++ < 8) { finishAct(S); if (!S.done) decide(S); }
}

// --------------------------------------------------------------------- game
function step(S) {
  stepTree(S);
  stepPlayer(S);
  for (let i = 0; i < S.cats.length; i++) stepHauler(S, S.cats[i]);
  stepStand(S);
  S.n++; S.t = S.n * DT;
}

function run(cfg, seed, botOpts, maxMinutes) {
  const S = createState(cfg, seed, botOpts), end = (maxMinutes || 60) * 60;
  if (S.bot.start) {
    S.firstCoins = true;
    for (const id of S.bot.start) { const it = /^house/.test(id) ? S.houseItem : S.byId[id]; S.balance += it.price - it.paid; buy(S, it); }
    S.m.firstUpgrade = -1; S.m.buys.length = 0; S.m.kittens.length = 0; S.m.parts.length = 0; S.m.earned0 = S.m.spent;
  }
  while (!S.done && S.t < end) step(S);
  const m = S.m;
  for (let i = 1; i < m.buys.length; i++) m.maxGap = Math.max(m.maxGap, m.buys[i] - m.buys[i - 1]);
  if (m.buys.length) m.maxGap = Math.max(m.maxGap, m.buys[0] - 0);
  m.minutes = S.t / 60; m.spins = S.tree.spins; m.jackpots = S.tree.jackpots; m.leftover = S.balance + S.tray;
  for (let i = 0; i < m.perMin.length; i++) if (!m.perMin[i]) m.perMin[i] = 0;
  return m;
}

function check(S) {
  const bad = [], T = S.tree, m = S.m;
  let fruit = S.gN + S.stock.length + S.p.stack.length + T.potN + m.sold;
  for (const h of S.cats) fruit += h.stack.length;
  if (T.landing) for (let i = 0; i < NK; i++) fruit += T.landing[i];
  if (fruit !== m.fruitMade) bad.push('fruit: made ' + m.fruitMade + ', found ' + fruit);
  if (S.balance < 0) bad.push('balance below zero');
  return bad;
}

module.exports = { run, createState, step, check, PLACE, BOT_DEFAULTS };

/* ==========================================================================
 * tools/econ-v2/sim.js — a small model of the Stackpot v2 economy.
 *
 * It is NOT the game. It has no picture and no real positions: the yard is
 * eight named places with walking times between them, fruit on the ground is
 * a count per rarity, and every character does one timed action after another
 * (walk, pick one fruit, unload one fruit, pay, ...). That is enough to answer
 * "when is the house finished, and what holds income back?" in milliseconds.
 *
 *   run(cfg, seed, botOptions) -> result     one game, start to finished house
 *
 * What is modelled: the slot machine (outcome table, scripted first spins,
 * sticky reels, the pot, the Giant Fruit, the longer dramatic spin), spin
 * length in beats, the ground limit, the player (stack, walking, pick-up and
 * unload rhythm), the stand (storage, baskets, counters, queues), coins on
 * the tray, payments, house parts with rooms and pad groups, haulers, the
 * Lever Cat (lazy pull, calling the player), the Cashier Cat, sleepy cats,
 * the special customer, and a bot that buys the cheapest thing it can pay.
 * ========================================================================== */
'use strict';

const { DT } = require('./config.js');

/** Small seeded random generator (mulberry32). Same seed, same game. */
function rng32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The yard as places (x, y in world units; the player walks 2.8 units a second at the start,
// so spin spot -> stand is 2.5 s as in GDD 2.2). DROP is the near edge of the fruit on the ground.
// Pads stand beside the thing they change: tree, player and stand pads on the left, the house pad and
// the cat pads on the right (the sketch in GDD 2.2). A config may bring its own places (cfg.places).
const PLACE = {
  SPOT: [2.5, 0], DROP: [1.6, 0.9], STAND: [0, 6.5], TRAY: [2.6, 6.0], MID: [0.5, 4],
  P_TREE: [-4, 0.5], P_PLAYER: [-4, 3], P_STAND: [-4, 6], HOUSE: [6.5, 3]
};
function dist(S, a, b) { const P = S.cfg.places || PLACE, A = P[a], B = P[b]; return Math.hypot(A[0] - B[0], A[1] - B[1]); }

const BOT_DEFAULTS = {
  strategy: 'cheapest',   // 'cheapest' | 'priciest' | 'random' | 'houseFirst' (see pickTarget)
  careless: false,        // stands still idleShare of the time, in short stretches
  idleShare: 1 / 3, idleMin: 2, idleMax: 5,
  answerCalls: true,      // walks to the spin spot when the Lever Cat calls
  fetchGiant: true,       // picks up Giant Fruit
  helpAt: 0.5,            // with Lever Cat + haulers: goes carrying when this share of its stack lies around
  never: {},              // pad ids it never buys (to measure what one pad is worth)
  start: null,            // ids handed over free at the start, e.g. ['basket1', 'house1'] (to measure a fixed yard)
  frozen: false,          // buys nothing
  prefer: null            // pad id order to buy first when open, e.g. ['hauler2', 'lever']
};

function createState(cfg, seed, botOpts) {
  const bot = Object.assign({}, BOT_DEFAULTS, botOpts || {});
  const S = {
    cfg, bot, rnd: rng32(seed), botRnd: rng32(seed * 7919 + 13), n: 0, t: 0,
    // levels of everything a pad can raise
    lv: { basket: 0, boots: 0, reels: 0, newFruits: 0, bush: 0, clover: 0, hauler: 0, lever: 0, cashier: 0, backpacks: 0, sign: 0, stand: 0, counter: 0, golden: 0 },
    housePart: 0, done: false, firstCoins: false, lastInput: 0,
    tree: { phase: 'idle', end: 0, landing: null, tip: false, lock: -1, callSince: -1, spins: 0, jackpots: 0,
            pot: [0, 0, 0, 0, 0], potN: 0, potTipIn: -1, newPair: -1, paused: false, by: '' },
    near: [0, 0, 0, 0, 0], far: [0, 0, 0, 0, 0], nearN: 0, gN: 0,     // fruit on the ground, by rarity
    giant: 0, giantNear: false,                                       // a Giant Fruit waiting (its coin value)
    p: { loc: 'MID', act: 'none', busy: 0, dest: '', stack: [], giant: 0, delivering: false, helping: false, target: null },
    cats: [],                                                         // haulers
    stock: [], counters: [], special: null, nextSpecial: 0, cashierAt: 0,
    tray: 0, balance: 0,
    items: cfg.pads.map(p => Object.assign({ paid: 0, done: false }, p)),
    houseItem: null,
    m: { firstSale: -1, firstUpgrade: -1, firstJackpot: -1, parts: [], kittens: [], buys: [], bought: {},
         perMin: [], earned: 0, bySource: { sales: 0, giant: 0, special: 0 }, made: { std: 0, pair: 0, sticky: 0, jackpot: 0, pot: 0, giant: 0 },
         spinsBy: { player: 0, cat: 0 }, jackpotsByRarity: [0, 0, 0, 0, 0], calls: 0, callsAnswered: 0, callWait: 0,
         paused: 0, standFull: 0, standEmpty: 0, carried: { player: 0, cat: 0 }, sold: 0, finish: -1, maxGap: 0,
         fruitMade: 0, spent: 0 }
  };
  S.byId = {}; S.items.forEach(it => { S.byId[it.id] = it; });
  for (let i = 0; i < 2; i++) S.counters.push({ queue: 0, next: 0, serveEnd: -1, took: 0, pay: 0 });
  S.counters[0].queue = 1;                                            // one customer already waits (2.13)
  S.counters[0].next = arrival(S);
  S.nextSpecial = cfg.special.firstAfter + S.rnd() * cfg.special.every[0];
  if (cfg.house.length) S.houseItem = { id: 'house1', up: 'house', price: cfg.house[0], paid: 0, at: 'HOUSE', done: false };
  if (bot.careless) S.botPlayUntil = playStretch(S);
  return S;
}

// ------------------------------------------------------------------ helpers
function arrival(S) { const c = S.cfg; return S.t + c.customerEvery[S.lv.sign] * (1 - c.jitter + 2 * c.jitter * S.rnd()); }
function speed(S) { return S.cfg.walk[S.lv.boots] / 2.5; }                          // 1 at the start, 0.8 with boots (the places assume 2.5 s)
function walkTime(S, a, b) { return dist(S, a, b) / 2.8 * speed(S); }
function stackCap(S) { return S.cfg.stackCap[S.lv.basket]; }
function awake(S) { return !S.cfg.sleepy.on || S.t - S.lastInput < S.cfg.sleepy.after; }
function freeRooms(S) { return Math.min(S.housePart, S.cfg.rooms) - (S.lv.hauler + S.lv.lever + S.lv.cashier); }

/** A rarity by weight among the unlocked ones (2.3, 2.4). */
function rollRarity(S) {
  const w = S.cfg.weight, top = S.lv.newFruits;
  let sum = 0, i; for (i = 0; i <= top; i++) sum += w[i];
  let r = S.rnd() * sum; for (i = 0; i < top; i++) { r -= w[i]; if (r < 0) return i; }
  return top;
}

function takeGround(S, nearOnly) {
  // one fruit off the ground, any of them equally likely (nearest-first has no rarity bias)
  const pool = nearOnly ? S.nearN : S.gN;
  if (pool <= 0) return -1;
  let r = Math.floor(S.rnd() * pool), i;
  for (i = 0; i < 5; i++) { if (r < S.near[i]) { S.near[i]--; S.nearN--; S.gN--; return i; } r -= S.near[i]; }
  for (i = 0; i < 5; i++) { if (r < S.far[i]) { S.far[i]--; S.gN--; return i; } r -= S.far[i]; }
  return -1;
}

function earn(S, coins, source) {
  S.tray += coins; S.m.earned += coins; S.m.bySource[source] += coins;
  const mi = Math.floor(S.t / 60); S.m.perMin[mi] = (S.m.perMin[mi] || 0) + coins;
}

// --------------------------------------------------------------------- tree
function pull(S, by) {
  const c = S.cfg, T = S.tree, q = c.q[S.lv.bush], cl = S.lv.clover, V = c.value;
  T.spins++; S.m.spinsBy[by]++;
  const land = [0, 0, 0, 0, 0];
  let outcome, rar, teased = false, source;
  if (T.lock >= 0) {                                   // sticky: only the third reel spins
    rar = T.lock; T.lock = -1; teased = true; source = 'sticky';
    outcome = S.rnd() < c.sticky.hit[cl] ? 'jackpot' : 'pair';
  } else {
    source = '';
    const r = S.rnd();
    if (c.firstSpinPair && T.spins === 1) outcome = 'pair';
    else if (T.newPair >= 0) outcome = 'pair';
    else if (T.spins >= c.pityJackpotSpin && T.jackpots === 0) outcome = 'jackpot';
    else outcome = r < c.pJackpot[cl] ? 'jackpot' : (r < c.pJackpot[cl] + c.pPair[cl] ? 'pair' : 'std');
    rar = T.newPair >= 0 ? T.newPair : rollRarity(S); T.newPair = -1;
    if (outcome === 'pair') {
      teased = S.rnd() < 1 / 3;                        // the odd fruit sits on reel 3
      if (c.sticky.on && S.rnd() < c.sticky.lock[cl]) T.lock = rar;
    } else if (outcome === 'jackpot') teased = true;
  }
  if (outcome === 'std') {
    for (let k = 0; k < 3; k++) { const x = k === 0 ? rar : rollRarity(S); land[x] += q; S.m.made.std += q * V[x]; }
  } else if (outcome === 'pair') {
    const other = rollRarity(S), n = c.fruit.pair - 1;
    land[rar] += n * q; land[other] += q;
    S.m.made[source || 'pair'] += (n * V[rar] + V[other]) * q;
  } else {
    T.jackpots++; S.m.jackpotsByRarity[rar]++;
    if (S.m.firstJackpot < 0) S.m.firstJackpot = S.t;
    land[rar] += c.fruit.jackpot * q;
    S.m.made[source || 'jackpot'] += c.fruit.jackpot * q * V[rar];
    if (c.giant.on) { const g = c.giant.worth * q * V[rar]; S.giant += g; S.giantNear = by === 'cat'; S.m.made.giant += g; }
  }
  // the pot: one bonus fruit (x q) per spin that is no jackpot; a jackpot tips it; a full pot tips by itself
  T.tip = false;
  if (c.pot.on) {
    if (outcome === 'jackpot') T.tip = true;
    else {
      for (let k = 0; k < c.pot.perSpin * q; k++) { const x = rollRarity(S); T.pot[x]++; T.potN++; S.m.made.pot += V[x]; S.m.fruitMade++; }
      if (T.potTipIn < 0 && T.potN >= c.pot.full * q) T.potTipIn = 1 + Math.floor(S.rnd() * c.pot.tipAfter);
      else if (T.potTipIn > 0 && --T.potTipIn === 0) T.tip = true;
    }
  }
  for (let i = 0; i < 5; i++) S.m.fruitMade += land[i];
  let time = c.spinTime[S.lv.reels] * (by === 'cat' ? c.catStretch : 1);
  if (c.drama.on && by === 'player' && teased) time += c.drama.extra;
  T.phase = 'spin'; T.end = S.t + time; T.landing = land; T.by = by; T.callSince = -1;
}

function land(S) {
  const T = S.tree, share = S.cfg.nearSpotShare;
  if (T.tip) { for (let i = 0; i < 5; i++) { T.landing[i] += T.pot[i]; T.pot[i] = 0; } T.potN = 0; T.potTipIn = -1; T.tip = false; }
  for (let i = 0; i < 5; i++) for (let k = T.landing[i]; k > 0; k--) {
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
  if (T.lock >= 0 && c.call.on) {                      // the Lever Cat saves the locked spin for the player
    if (T.callSince < 0) { T.callSince = S.t; S.m.calls++; }
    if (S.t - T.callSince < c.call.wait) return;
    S.m.callWait += c.call.wait;
  }
  pull(S, 'cat');
}

// -------------------------------------------------------------------- stand
function stepStand(S) {
  const c = S.cfg, n = c.counters[S.lv.counter], basket = c.basket[S.lv.stand], V = c.value;
  // the special customer has its own place: it takes fruit before the queue does
  const sp = S.special;
  if (sp) {
    if (S.stock.length > 0 && sp.left > 0) { const x = S.stock.shift(); sp.left--; sp.sum += V[x]; S.m.sold++; if (sp.until < 0 && !c.special.staysUntilFull) sp.until = S.t + 1.5; }
    if (sp.left === 0 || (sp.until >= 0 && S.t >= sp.until)) {
      earn(S, sp.sum, 'sales'); earn(S, sp.sum * (c.special.pay - 1), 'special');
      S.special = null; S.nextSpecial = S.t + c.special.every[0] + S.rnd() * (c.special.every[1] - c.special.every[0]);
    }
  } else if (c.special.on && S.t >= S.nextSpecial) S.special = { left: c.special.baskets * basket, sum: 0, until: -1 };
  for (let i = 0; i < n; i++) {
    const k = S.counters[i];
    if (S.t >= k.next) { if (k.queue < c.queueMax) k.queue++; k.next = arrival(S); }
    if (k.serveEnd >= 0) {
      if (k.took < basket && S.stock.length > 0) { k.pay += V[S.stock.shift()]; k.took++; S.m.sold++; }
      if (S.t >= k.serveEnd) {
        if (k.took > 0) { earn(S, k.pay, 'sales'); k.queue--; if (S.m.firstSale < 0) S.m.firstSale = S.t; }
        k.serveEnd = -1;
      }
    } else if (k.queue > 0 && S.stock.length > 0) { k.serveEnd = S.t + c.serviceTime; k.took = 0; k.pay = 0; }
  }
  if (S.stock.length >= c.storage[S.lv.stand]) S.m.standFull += DT;
  else if (S.stock.length === 0) S.m.standEmpty += DT;
  if (S.lv.cashier && awake(S) && S.t >= S.cashierAt) { S.cashierAt = S.t + c.cashierEvery; collect(S); }
}

function collect(S) { if (S.tray > 0) { S.balance += S.tray; S.tray = 0; S.firstCoins = true; } }

// ------------------------------------------------------------------ haulers
function stepHauler(S, h) {
  h.busy -= DT; if (h.busy > 0) return;
  const c = S.cfg.hauler, cap = c.cap[S.lv.backpacks];
  if (h.act === 'pick') { if (h.stack.length < cap) { const x = takeGround(S, false); if (x >= 0) h.stack.push(x); } }
  else if (h.act === 'toStand') h.loc = 'STAND';
  else if (h.act === 'toDrop') h.loc = 'DROP';
  else if (h.act === 'unload') { if (S.stock.length < S.cfg.storage[S.lv.stand]) { S.stock.push(h.stack.pop()); S.m.carried.cat++; } }
  const trip = c.walk[S.lv.backpacks] * c.tripShare;       // drop area -> stand is shorter than spot -> stand
  if (h.loc === 'DROP') {
    // (sleepy haulers still clear the ground and carry the last fruit to the stand, 2.11)
    if (h.stack.length < cap && S.gN > 0) { h.act = 'pick'; h.busy += c.pick + c.seek / (1 + S.gN / S.cfg.roamK); h.idle = 0; }
    else if (h.stack.length > 0 && (h.stack.length >= cap || h.idle >= 1)) { h.act = 'toStand'; h.busy += trip; h.loc = ''; }
    else { h.act = 'nap'; h.busy = 0.2; h.idle += 0.2; }
  } else if (h.stack.length > 0) { h.act = 'unload'; h.busy += S.stock.length < S.cfg.storage[S.lv.stand] ? c.unload : 0.2; }
  else { h.act = 'toDrop'; h.busy += trip; h.loc = ''; h.idle = 0; }
}

// ------------------------------------------------------------------ buying
/** Everything the player may pay into right now. */
function openItems(S) {
  const c = S.cfg, out = [];
  if (!S.firstCoins) return out;
  if (c.mode === 'list') {
    for (let i = 0; i < S.items.length && out.length < c.openAtOnce; i++) if (!S.items[i].done) out.push(S.items[i]);
    return out;
  }
  const rooms = freeRooms(S);
  for (const it of S.items) {
    if (it.done || S.bot.never[it.id]) continue;
    if (c.groupAt[it.group] > S.housePart) continue;
    if (it.needs && !S.byId[it.needs].done) continue;
    if (it.cat && rooms <= 0) continue;
    out.push(it);
  }
  if (S.houseItem && !S.houseItem.done) out.push(S.houseItem);
  return out;
}

/** The bot's choice. GDD 5.5: the cheapest thing; other strategies exist to look for traps. */
function pickTarget(S) {
  const open = openItems(S), bot = S.bot;
  if (!open.length || bot.frozen) return null;
  if (bot.prefer) for (const id of bot.prefer) for (const it of open) if (it.id === id) return it;
  if (bot.strategy === 'houseFirst') { for (const it of open) if (it.up === 'house') return it; }
  if (bot.strategy === 'random') {
    if (S.p.target && !S.p.target.done && open.indexOf(S.p.target) >= 0) return S.p.target;   // it keeps its pick
    return open[Math.floor(S.botRnd() * open.length)];
  }
  let best = open[0];
  for (const it of open) {
    const a = it.price - it.paid, b = best.price - best.paid;
    if (bot.strategy === 'priciest' ? (a <= S.balance + S.tray && (a > b || b > S.balance + S.tray)) : a < b) best = it;
  }
  return best;
}

function buy(S, it) {
  const c = S.cfg, m = S.m;
  S.balance -= it.price - it.paid; m.spent += it.price - it.paid; it.paid = it.price; it.done = true;
  m.buys.push(S.t); m.bought[it.id] = S.t;
  if (it.up === 'house') {
    S.housePart++; m.parts.push(S.t);
    if (S.housePart >= c.house.length) { S.done = true; m.finish = S.t; }
    else S.houseItem = { id: 'house' + (S.housePart + 1), up: 'house', price: c.house[S.housePart], paid: 0, at: 'HOUSE', done: false };
    return;
  }
  if (m.firstUpgrade < 0) m.firstUpgrade = S.t;
  S.lv[it.up] = it.level;
  if (it.up === 'golden') { S.done = true; m.finish = S.t; }
  if (it.up === 'newFruits' && c.newFruitsPair) S.tree.newPair = it.level;
  if (it.up === 'hauler') S.cats.push({ loc: 'DROP', act: 'intro', busy: 3, stack: [], idle: 0 });
  if (it.up === 'cashier') S.cashierAt = S.t + 3;
  if (it.cat || it.up === 'lever' || it.up === 'cashier' || it.up === 'hauler') m.kittens.push(S.t);
}

// ------------------------------------------------------------------- player
function act(S, name, time) { S.p.act = name; S.p.busy += time; }
function go(S, to) { const p = S.p; p.dest = to; act(S, 'go', walkTime(S, p.loc, to)); p.from = p.loc; p.loc = ''; }
function pickTime(S) { return S.cfg.pickTick + S.cfg.roam * speed(S) / (1 + S.gN / S.cfg.roamK); }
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
  if (p.delivering && p.loc === 'STAND' && p.stack.length > 0 && S.stock.length < c.storage[S.lv.stand]) return act(S, 'unload', c.unload);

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
    return act(S, 'unload', c.unload);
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

/** Plays one game. Returns the measurements (times in seconds, -1 = never). */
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

/** Nothing lost or doubled: every fruit and every coin of the model is somewhere. Returns a list of problems. */
function check(S) {
  const bad = [], T = S.tree, m = S.m;
  // fruit: on the tree (about to land), in the pot, on the ground, on a head, in the stand, or sold
  let fruit = S.gN + S.stock.length + S.p.stack.length + T.potN + m.sold;
  for (const h of S.cats) fruit += h.stack.length;
  if (T.landing) for (let i = 0; i < 5; i++) fruit += T.landing[i];
  if (fruit !== m.fruitMade) bad.push('fruit: made ' + m.fruitMade + ', found ' + fruit);
  // coins: on the tray, in the balance, or spent (a customer's coins count once they are paid)
  const coins = S.balance + S.tray + m.spent - (m.earned0 || 0);
  if (coins !== m.earned) bad.push('coins: earned ' + m.earned + ', found ' + coins);
  if (S.balance < 0) bad.push('balance below zero');
  return bad;
}

module.exports = { run, createState, step, check, PLACE, BOT_DEFAULTS };

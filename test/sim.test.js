#!/usr/bin/env node
/* ==========================================================================
 * test/sim.test.js — the headless test of GDD §17.
 *
 *   node test/sim.test.js                 full run (10 seeds x 20 game minutes)
 *   node test/sim.test.js --seeds=3       fewer seeds (quick look while tuning)
 *   node test/sim.test.js --minutes=14    shorter games
 *   node test/sim.test.js --verbose       print every purchase time per seed
 *   node test/sim.test.js --only=rules    only part 5 (the direct rule checks); --only=play: only part 4
 *   node test/sim.test.js --only=play --part=focused   one third of part 4: focused | careless | determinism
 *                                         (run the three and --only=rules side by side: all done in ~12 s)
 *   node test/sim.test.js --family=pads   only the rule families whose name contains this text
 *   node test/sim.test.js --html=index.sim.html   the built page to compare with the sources
 *                                         (default index.html; --html=none skips that check)
 *
 * Owner: sim agent (skeleton by the architect).
 * The architect wrote parts 1-3 (config, layout, state shape, event catalogue,
 * fixture) and the complete harness of part 4 (bot playthroughs, pacing
 * windows, conservation, sanity, determinism). Part 4 is skipped with the
 * message "rules not implemented" while FTS.Sim.STUB or FTS.Bot.STUB is true.
 *
 * It runs the SAME source text that build.js puts into index.html
 * (test/load.js). Exit code 0 = pass, 1 = fail.
 * ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const load = require('./load.js');
const BUILD = require('../build.js');

// The sim may not use Math.random (determinism). Node has one, so make it throw for the whole test.
Math.random = function () { throw new Error('Math.random was called: sim-side code must draw from state.rng (bot: bot.rng)'); };

const args = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) args[m[1]] = m[2] === undefined ? true : m[2];
}

let failures = 0, passes = 0;
function ok(cond, message) {
  if (cond) { passes++; return true; }
  failures++;
  console.log('  FAIL  ' + message);
  return false;
}
function section(title) { console.log('\n== ' + title); }
function clock(sec) { if (sec == null) return '  -  '; sec = Math.round(sec); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function median(list) {
  const a = list.filter(v => v != null).sort((x, y) => x - y);
  if (!a.length) return null;
  if (a.length < list.length / 2) return null;            // most seeds never got there
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

// sprites.js is loaded for its MANIFEST only (boxes and anchors the layout must agree with);
// it touches no browser API at load time.
const FTS = load({ extra: ['demo.js', 'sprites.js'] });
const C = FTS.CONFIG, U = FTS.util;
const SPRITE = name => FTS.Sprites.manifest(name);

/** Source text without comments (string- and regex-literal aware enough for our sources). */
function stripComments(src) {
  let out = '', i = 0, n = src.length, prev = '';
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; out += ' '; continue; }
    if (c === '"' || c === '\'' || c === '`') {
      let j = i + 1;
      while (j < n && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      out += src.slice(i, j + 1); i = j + 1; prev = c; continue;
    }
    if (c === '/' && /[=(,;:!&|?{}\[\n+\-*%<>~^]|^$/.test(prev)) {          // a regex literal
      let j = i + 1, cls = false;
      while (j < n && (cls || src[j] !== '/') && src[j] !== '\n') { if (src[j] === '\\') j++; else if (src[j] === '[') cls = true; else if (src[j] === ']') cls = false; j++; }
      out += src.slice(i, j + 1); i = j + 1; prev = '/'; continue;
    }
    out += c; if (!/\s/.test(c)) prev = c; i++;
  }
  return out;
}

/**
 * The beat schedule of CONTRACT B.4, written out once more, independently of sim.js.
 * cycle: eff.cycle (s); stretch: 1 or spin.catStretch; tease: reels 0 and 1 match.
 */
function referenceSchedule(L, cycle, stretch, tease) {
  const P = C.spin, S = U.steps, k = cycle / P.baseCycle * stretch, r = {};
  r.leverEndStep = L + S(P.leverDown * k);
  r.stop0 = L + S(P.reelStops[0] * k);
  r.stop1 = Math.max(r.stop0 + S(P.minReelGap), L + S(P.reelStops[1] * k));
  r.stop2 = Math.max(r.stop1 + S(P.minReelGap), L + S(P.reelStops[2] * k));
  if (tease) r.stop2 += S(Math.max(P.teaseMin, P.teaseExtra * k));
  r.highlightStep = r.stop2;
  r.endStep = L + S(cycle * stretch);
  r.growStep = r.highlightStep + S(P.highlight * k);
  r.detachStep = Math.max(L + S(P.detachAt * k), r.growStep + S(P.minGrow));
  r.detachMax = Math.min(r.detachStep + S(P.detachSpread * k), r.endStep - 1);
  return r;
}

// ===========================================================================
// 1. CONFIG against the GDD
// ===========================================================================
section('1. config');
(function () {
  ok(C.fruits.length === 16, '16 fruits');
  ok(C.fruitsByRarity.map(a => a.length).join(',') === '5,3,3,3,2', 'fruit per rarity is 5,3,3,3,2');
  ok(C.rarities.map(r => r.value).join(',') === '1,3,8,20,50', 'coin values 1,3,8,20,50');
  ok(C.rarities.map(r => r.weight).join(',') === '60,25,12,6,3', 'rarity weights 60,25,12,6,3');
  ok(C.fruits.filter(f => f.unlock.by === 'start').map(f => f.id).join(',') === 'apple,pear,orange', 'apple, pear, orange from the start');
  ok(C.fruits[C.fruitIndex.plum].unlock.n === 8 && C.fruits[C.fruitIndex.lemon].unlock.n === 20, 'plum at spin 8, lemon at spin 20');
  ok(C.pads.length === 14, '14 pads');
  ok(C.purchases.length === 25, '25 purchases');
  const base = C.purchases.reduce((s, p) => s + p.baseCost, 0);
  ok(base === C.totalCost && base === 6138, 'purchase costs add up to 6,138 (got ' + base + ')');
  let nonDecreasing = true, levelsOk = true;
  const seen = {};
  C.purchases.forEach((p, i) => {
    if (i && p.baseCost < C.purchases[i - 1].baseCost) nonDecreasing = false;
    seen[p.pad] = (seen[p.pad] || 0) + 1;
    if (p.level !== seen[p.pad]) levelsOk = false;
    if (C.padIndex[p.pad] == null) levelsOk = false;
  });
  ok(nonDecreasing, 'costs never decrease along the order');
  ok(levelsOk, 'each pad sells its levels in order');
  ok(C.pads.every(p => seen[p.id] === p.levels), 'every pad level appears exactly once in the purchase list');
  ok(C.purchases[24].pad === 'goldenTree', 'Golden Tree is the last purchase');
  // tables indexed by level have the right length
  const lv = id => C.pads[C.padIndex[id]].levels + 1;
  ok(C.player.stackCap.length === lv('biggerBasket') && C.player.stackCap.join() === '6,12,24', 'stack 6/12/24');
  ok(C.player.speed.length === lv('speedyBoots'), 'player speed per Speedy Boots level');
  ok(C.spin.cycle.length === lv('oiledReels') && C.spin.cycle.join() === '3,2.4,1.9,1.5', 'spin cycle 3.0/2.4/1.9/1.5');
  ok(C.slot.q.length === lv('bushierTree') && C.spin.groundCap.join() === '40,70,100' && C.layout.drop.length === lv('bushierTree'), 'q, ground cap and drop area per Bushier Tree level');
  ok(C.slot.oddsJackpot.join() === '0.05,0.12' && C.slot.oddsPair.join() === '0.3,0.4', 'odds 5/30 and 12/40');
  ok(C.cats.hauler.stackCap.join() === '4,10', 'hauler stack 4/10');
  ok(C.stand.storage.join() === '15,40,100' && C.stand.basket.join() === '4,7,10', 'storage 15/40/100, basket 4/7/10');
  ok(C.stand.customerInterval.join() === '2.8,1.8', 'customer interval 2.8/1.8');
  ok(C.layout.stand.sizes.length === lv('biggerStand'), 'a stand size per Bigger Stand level');
  C.layout.stand.sizes.forEach((s, i) => ok(s.crates.length * s.crateCap >= C.stand.storage[i], 'stand size ' + i + ' has crate room for its storage'));
  // derived speeds
  C.player.walkTime.forEach((t, i) => ok(Math.abs(C.player.speed[i] - C.layout.walkRef / t) < 1e-9, 'player speed[' + i + '] = walkRef / walkTime'));
  C.cats.hauler.walkTime.forEach((t, i) => ok(Math.abs(C.cats.hauler.speed[i] - C.layout.walkRef / t) < 1e-9, 'hauler speed[' + i + '] = walkRef / walkTime'));
  ok(C.cats.lever.stretch === C.spin.catStretch, 'cats.lever.stretch equals spin.catStretch');
  ok(C.perf.maxCoinObjects === C.coins.maxObjects && C.perf.maxVoices === C.audio.maxVoices, 'duplicated caps agree');
  // the beats fit the cycle at every level, with and without a tease
  C.spin.cycle.forEach(cycle => {
    const k = cycle / C.spin.baseCycle;
    ok((C.spin.reelStops[1] - C.spin.reelStops[0]) * k >= C.spin.minReelGap - 1e-9, 'reel stops at least 0.1 s apart at cycle ' + cycle);
    const lastStopTease = C.spin.reelStops[2] * k + Math.max(C.spin.teaseMin, C.spin.teaseExtra * k);
    ok(lastStopTease + C.spin.highlight * k + C.spin.minGrow < cycle, 'a teased spin still fits a ' + cycle + ' s cycle');
  });
  // start sales capacity about 1.4 fruit/s (§9)
  const cap = C.stand.counters[0] * C.stand.basket[0] / C.stand.customerInterval[0];
  ok(cap > 1.3 && cap < 1.5, 'starting sales capacity is about 1.4 fruit/s (got ' + cap.toFixed(2) + ')');
  // the beat schedule of CONTRACT B.4 leaves room for every fruit to grow and detach INSIDE the cycle,
  // at every Oiled Reels level, for a player pull and a cat pull, with and without a tease
  C.spin.cycle.forEach(cycle => [1, C.spin.catStretch].forEach(stretch => [false, true].forEach(tease => {
    const r = referenceSchedule(100, cycle, stretch, tease), tag = ' (cycle ' + cycle + ', stretch ' + stretch + (tease ? ', tease' : '') + ')';
    ok(r.leverEndStep < r.stop0 && r.stop0 < r.stop1 && r.stop1 < r.stop2, 'lever, then reels 0, 1, 2 in order' + tag);
    ok(r.growStep > r.highlightStep && r.growStep + U.steps(C.spin.minGrow) <= r.detachStep, 'fruit grows for at least minGrow' + tag);
    ok(r.detachStep <= r.endStep - 1, 'the first fruit detaches before the cycle ends: detach ' + (r.detachStep - 100) + ', end ' + (r.endStep - 100) + tag);
    ok(r.detachMax >= r.detachStep && r.detachMax <= r.endStep - 1, 'the detach window ends inside the cycle' + tag);
    ok(r.detachStep - U.steps(C.spin.minGrow) >= r.growStep, 'a fruit that detaches first can still start growing at growStep' + tag);
  })));
  // the whole mega Jackpot (wait for a running cat spin, its own cycle, its waves, the fall) fits the finale show
  const fastest = C.spin.cycle[C.spin.cycle.length - 1];
  const megaTime = fastest * C.spin.catStretch + fastest + C.finale.megaWaves * C.finale.megaWaveGap + C.spin.jackpotFall;
  ok(megaTime < C.finale.show, 'the mega Jackpot has landed before the end card (' + megaTime.toFixed(2) + ' s of ' + C.finale.show + ' s)');

  // ---- the sim-side sources: forbidden APIs, and index.html is built from them ----
  const forbidden = /\b(Math\s*\.\s*random|Date|performance|setTimeout|setInterval|setImmediate|requestAnimationFrame|window|document|navigator|localStorage|globalThis|process|require)\b/;
  const inexact = /\bMath\s*\.\s*(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|exp|expm1|log|log2|log10|log1p|pow|hypot|cbrt)\b|\*\*/;
  const htmlArg = args.html === undefined || args.html === true ? 'index.html' : String(args.html);
  let html = null;
  if (htmlArg !== 'none') {
    try { html = fs.readFileSync(path.resolve(BUILD.ROOT, htmlArg), 'utf8'); }
    catch (e) { ok(false, htmlArg + ' not found: run node build.js (or pass --html=none)'); }
  }
  BUILD.SIM_FILES.forEach(file => {
    const source = fs.readFileSync(path.join(BUILD.SRC, file), 'utf8'), code = stripComments(source);
    const m1 = forbidden.exec(code), m2 = inexact.exec(code);
    ok(!m1, 'src/' + file + ' uses no browser-only or non-deterministic API' + (m1 ? ' (found "' + m1[0] + '" at line ' + code.slice(0, m1.index).split('\n').length + ' of the comment-stripped text)' : ''));
    ok(!m2, 'src/' + file + ' uses only exactly-rounded arithmetic: + - * / sqrt floor ceil round abs min max imul' + (m2 ? ' (found "' + m2[0] + '")' : ''));
    if (html != null) ok(html.includes(BUILD.normalize(source)), htmlArg + ' is stale: it does not contain the current src/' + file + '. Run node build.js' + (htmlArg === 'index.html' ? '' : ' --out=' + htmlArg));
  });
  ok(!forbidden.test(stripComments('var a = 1; // Date\n/* window */ var s = "x//y"; var r = /\\/\\*/;')) && forbidden.test(stripComments('var t = Date.now();')), 'the forbidden-API scan ignores comments and finds code');
})();

// ===========================================================================
// 2. layout against the GDD
// ===========================================================================
section('2. layout');
(function () {
  const L = C.layout, S = L.stand, T = L.tree, R = C.padRules.radius;
  const ref = U.dist(L.spinSpot.x, L.spinSpot.y, S.deliveryPoint.x, S.deliveryPoint.y);
  console.log('  spin spot -> delivery point: ' + ref.toFixed(2) + ' u  (' + (ref / C.player.speed[0]).toFixed(2) + ' s at start speed)');
  ok(ref >= 6.5 && ref <= 7.5, 'spin spot to delivery point is about 7 u');
  // unloading starts as soon as the player is INSIDE the zone, so the walk that matters is to its nearest point
  const nearX = U.clamp(L.spinSpot.x, S.delivery.x0, S.delivery.x1), nearY = U.clamp(L.spinSpot.y, S.delivery.y0, S.delivery.y1);
  const near = U.dist(L.spinSpot.x, L.spinSpot.y, nearX, nearY);
  console.log('  spin spot -> nearest point of the delivery zone: ' + near.toFixed(2) + ' u  (' + (near / C.player.speed[0]).toFixed(2) + ' s at start speed; the GDD walk is 2.5 s)');
  ok(near >= 5.8 && near <= 7.5, 'the nearest point of the delivery zone is at least 5.8 u from the spin spot (got ' + near.toFixed(2) + ')');
  ok(U.inRect(S.deliveryPoint.x, S.deliveryPoint.y, S.delivery), 'delivery point is inside the delivery zone');
  ok(S.deliverySlots.length >= C.cats.maxHaulers, 'a delivery slot for every hauler');
  S.deliverySlots.forEach((s, i) => {
    ok(U.inRect(s.x, s.y, S.delivery) && s.x >= L.walk.x0 && s.x <= L.walk.x1 && s.y <= L.walk.y1, 'delivery slot ' + i + ' is inside the delivery zone and walkable');
    ok(S.sizes.every(sz => s.y + C.cats.hauler.radius <= sz.solid.y + 1e-9 || s.x < sz.solid.x - C.cats.hauler.radius || s.x > sz.solid.x + sz.solid.w + C.cats.hauler.radius), 'delivery slot ' + i + ' is not inside a stand solid');
    for (let j = i + 1; j < S.deliverySlots.length; j++) ok(U.dist(s.x, s.y, S.deliverySlots[j].x, S.deliverySlots[j].y) >= 0.5, 'delivery slots ' + i + ' and ' + j + ' are apart');
  });
  const dm = SPRITE('delivery_mark');
  ok(dm && Math.abs(dm.w - (S.delivery.x1 - S.delivery.x0)) < 1e-9 && Math.abs(dm.h - (S.delivery.y1 - S.delivery.y0)) < 1e-9, 'the delivery_mark sprite covers exactly the delivery zone');
  ok(U.inRect(S.matPoint.x, S.matPoint.y, S.mat), 'mat point is inside the coin mat');
  const inWalk = p => p.x >= L.walk.x0 && p.x <= L.walk.x1 && p.y >= L.walk.y0 && p.y <= L.walk.y1;
  ok(inWalk(L.playerStart) && inWalk(L.spinSpot) && inWalk(S.deliveryPoint) && inWalk(S.matPoint), 'start, spin spot, delivery and mat are walkable');
  // the spin spot is beside the trunk: a stack above it never covers the reels
  ok(L.spinSpot.x - 0.6 > T.reelWindow.x + T.reelWindow.w, 'spin spot (and a swaying stack) is clear of the reel window');
  ok(L.spinSpot.x - L.spinSpot.r >= T.solid.x + T.solid.w, 'spin spot does not overlap the trunk');
  // segment helpers
  function distToSeg(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return U.dist(p.x, p.y, a.x + dx * t, a.y + dy * t);
  }
  const treeFront = { x: T.x, y: T.y + 0.4 };
  C.pads.forEach((pad, i) => {
    ok(inWalk(pad), 'pad ' + pad.id + ' is walkable');
    L.drop.forEach((d, lvl) => {
      const nx = Math.max(d.x0, Math.min(pad.x, d.x1)), ny = Math.max(d.y0, Math.min(pad.y, d.y1));
      ok(U.dist(pad.x, pad.y, nx, ny) >= R - 1e-9, 'pad ' + pad.id + ' is outside drop area level ' + lvl);
    });
    ok(distToSeg(pad, L.spinSpot, S.deliveryPoint) > R + 0.8, 'pad ' + pad.id + ' is off the spin-spot-to-stand path');
    ok(distToSeg(pad, treeFront, S.deliveryPoint) > R + 0.8, 'pad ' + pad.id + ' is off the tree-to-stand path');
    ok(distToSeg(pad, L.spinSpot, S.matPoint) > R + 0.5, 'pad ' + pad.id + ' is off the spin-spot-to-mat path');
    ok(U.dist(pad.x, pad.y, L.spinSpot.x, L.spinSpot.y) > R + L.spinSpot.r, 'pad ' + pad.id + ' does not touch the spin spot');
    ok(!U.inRect(pad.x, pad.y, { x0: S.delivery.x0 - R, y0: S.delivery.y0 - R, x1: S.delivery.x1 + R, y1: S.delivery.y1 + R }), 'pad ' + pad.id + ' does not touch the delivery zone');
    ok(!U.inRect(pad.x, pad.y, { x0: S.mat.x0 - R, y0: S.mat.y0 - R, x1: S.mat.x1 + R, y1: S.mat.y1 + R }), 'pad ' + pad.id + ' does not touch the coin mat');
    for (let j = i + 1; j < C.pads.length; j++) {
      ok(U.dist(pad.x, pad.y, C.pads[j].x, C.pads[j].y) >= 2 * R + 0.25, 'pads ' + pad.id + ' and ' + C.pads[j].id + ' do not overlap');
    }
    S.sizes.forEach(sz => {
      const so = sz.solid, nx = Math.max(so.x, Math.min(pad.x, so.x + so.w)), ny = Math.max(so.y, Math.min(pad.y, so.y + so.h));
      ok(U.dist(pad.x, pad.y, nx, ny) >= R, 'pad ' + pad.id + ' does not touch the stand');
    });
  });
  // drop areas: in front of the tree, clear of the trunk, growing
  L.drop.forEach((d, lvl) => {
    ok(d.y0 >= T.solid.y + T.solid.h + 0.3, 'drop area ' + lvl + ' starts south of the trunk');
    ok(d.y1 < S.delivery.y0 - 0.5, 'drop area ' + lvl + ' ends north of the delivery zone');
    if (lvl) ok((d.x1 - d.x0) * (d.y1 - d.y0) > (L.drop[lvl - 1].x1 - L.drop[lvl - 1].x0) * (L.drop[lvl - 1].y1 - L.drop[lvl - 1].y0), 'drop area ' + lvl + ' is larger than the one before');
  });
  // "a little fruit lands within reach" of the spin spot: 3 %..25 % of the starting drop area
  let within = 0, n = 0;
  const d0 = L.drop[0];
  for (let x = d0.x0; x <= d0.x1; x += 0.05) for (let y = d0.y0; y <= d0.y1; y += 0.05) {
    n++; if (U.dist(x, y, L.spinSpot.x, L.spinSpot.y) <= C.player.pickupRadius) within++;
  }
  console.log('  share of the starting drop area within reach of the spin spot: ' + (within / n * 100).toFixed(1) + ' %');
  ok(within / n > 0.03 && within / n < 0.25, 'a little fruit, not most, lands within reach of the spin spot');
  // stand, counters, queues
  S.sizes.forEach((sz, i) => {
    ok(Math.abs(sz.solid.x + sz.solid.w / 2 - S.x) < 1e-9 && Math.abs(sz.solid.w - sz.w) < 1e-9, 'stand size ' + i + ' solid is centred on the stand');
    ok(sz.solid.y >= S.delivery.y1 - 1e-9, 'stand size ' + i + ' solid is south of the delivery zone');
    S.counters.forEach((ct, k) => ok(ct.x > sz.solid.x && ct.x < sz.solid.x + sz.solid.w, 'counter ' + k + ' is on the front of stand size ' + i));
  });
  S.counters.forEach((ct, k) => {
    ok(ct.slots.length === C.stand.queueMax, 'counter ' + k + ' has ' + C.stand.queueMax + ' queue slots');
    ok(ct.slots.every(s => s.y >= C.world.yardH && s.y <= C.world.h), 'queue ' + k + ' is on the road');
    ok(ct.spawn.x < -1 || ct.spawn.x > C.world.w + 1, 'customers of counter ' + k + ' appear outside the yard');
  });
  // cats
  L.cats.napSlots.forEach((s, i) => {
    ok(inWalk(s), 'nap slot ' + i + ' is walkable');
    ok(L.drop.every(d => !U.inRect(s.x, s.y, d)), 'nap slot ' + i + ' is outside the drop area');
  });
  ok(L.cats.napSlots.length >= C.cats.maxHaulers, 'a nap slot for every hauler');
  // Lever Cat: on its stool beside the lever, never over the knob, never where fruit lands
  const post = L.cats.leverPost, lv = T.lever, seat = C.look.attach.stool.seat, pull = SPRITE('cat_pull'), sit = SPRITE('cat_sit');
  ok(inWalk(post) && post.x >= T.solid.x + T.solid.w + C.cats.hauler.radius, 'the Lever Cat post is walkable and east of the trunk solid');
  ok(L.drop.every(d => !U.inRect(post.x, post.y, d)), 'the Lever Cat post is outside every drop area');
  ok(U.dist(post.x, post.y, L.spinSpot.x, L.spinSpot.y) >= L.spinSpot.r + 0.4, 'the Lever Cat does not sit on the spin spot');
  const knob = a => ({ x: lv.pivot.x + Math.sin(a) * lv.length, y: lv.pivot.y - Math.cos(a) * lv.length });
  [pull, sit].forEach(m => {
    // the box of the seated cat in draw coordinates (feet at the seat height)
    const fy = post.y - seat, box = { x0: post.x - m.ax * m.w, x1: post.x + (1 - m.ax) * m.w, y0: fy - m.ay * m.h, y1: fy + (1 - m.ay) * m.h };
    [lv.angleUp, lv.angleDown, lv.angleDroop].forEach(a => ok(!U.inRect(knob(a).x, knob(a).y, box), 'the seated cat (' + m.name + ') never covers the lever knob at angle ' + a));
    ok(box.x0 >= T.reelWindow.x + T.reelWindow.w - 1e-9, 'the seated cat (' + m.name + ') never covers the reel window');
  });
  const paw = C.look.attach.leverCat.paw, pawPt = { x: post.x + paw.x, y: post.y - seat - paw.z };
  ok(paw.z <= pull.ay * pull.h + 1e-9 && Math.abs(paw.x) <= pull.w / 2 + 1e-9, 'the paw attach point is inside the cat_pull box');
  ok(paw.x > 0 && knob(lv.angleDown).x > pawPt.x, 'the pulled lever knob is on the paw side of the cat (east): no flip needed');
  ok(U.dist(pawPt.x, pawPt.y, knob(lv.angleDown).x, knob(lv.angleDown).y) <= 0.75, 'the paw is close to the pulled lever knob (' + U.dist(pawPt.x, pawPt.y, knob(lv.angleDown).x, knob(lv.angleDown).y).toFixed(2) + ' u)');
  const lm = SPRITE('lever');
  ok(Math.abs(lm.ay * lm.h - (lv.length + 0.2)) < 0.002 && lm.h >= lv.length + 0.4 - 1e-9, 'the lever sprite puts its knob centre exactly lever.length above the anchor');
  // machine lights
  ok(T.lightPos.length === T.lights, 'layout.tree.lightPos has one point per light (' + T.lightPos.length + ' / ' + T.lights + ')');
  ok(T.lightPos.every(q => Math.abs(q.x - T.machine.x) <= T.machine.w / 2 && Math.abs(q.y - T.machine.y) <= T.machine.h / 2), 'every light is on the machine frame');
  ok(T.lightPos.every(q => !(q.x > T.reelWindow.x && q.x < T.reelWindow.x + T.reelWindow.w && q.y > T.reelWindow.y && q.y < T.reelWindow.y + T.reelWindow.h)), 'no light is inside the reel window');
  ok(T.lightPos.every(q => U.dist(q.x, q.y, T.clover.x, T.clover.y) >= 0.3), 'the clover does not cover a light');
  ok(S.sizes.every(sz => L.cats.till.x > sz.solid.x + sz.solid.w) && !U.inRect(L.cats.till.x, L.cats.till.y - 0.3, S.mat), 'the till stands east of every stand size and off the coin mat');
  // pad face: icon above, price below, both inside the plate
  const pf = C.look.pad;
  ok(pf.iconDy < 0 && pf.priceDy > 0 && pf.priceDy < R && pf.dwellR < R && pf.ringR > R, 'pad face: icon above the centre, price below it inside the plate, dwell ring inside, balance ring outside');
  // everything inside the world
  ok(C.pads.every(p => p.x - R >= 0 && p.x + R <= C.world.w && p.y + R <= C.world.yardH), 'pads are inside the yard');
  ok(C.camera.fitW === C.world.w && C.camera.fitH === C.world.h, 'the camera fits the world rectangle');
})();

// ===========================================================================
// 3. state shape, event catalogue, fixture, determinism of create()
// ===========================================================================
section('3. state shape and events');
(function () {
  const s = FTS.Sim.create({ seed: 7 });
  const top = ['version', 'seed', 'rng', 'step', 'nextId', 'events', 'levels', 'bought', 'boughtCount', 'eff', 'player', 'tree',
    'spin', 'fruits', 'fruitsAlive', 'stand', 'counters', 'customers', 'customersAlive', 'coins', 'coinsAlive', 'matValue',
    'balance', 'pads', 'cats', 'unlocked', 'seen', 'flags', 'guide', 'finale', 'tally', 'stats'];
  top.forEach(k => ok(k in s, 'state.' + k + ' exists'));
  ok(Object.keys(s).every(k => top.includes(k)), 'state has no undocumented top-level field (' + Object.keys(s).filter(k => !top.includes(k)).join(',') + ')');
  ok(JSON.stringify(JSON.parse(JSON.stringify(s))) === JSON.stringify(s), 'a fresh state is plain data (JSON round trip)');
  ok(s.pads.length === 14 && s.bought.length === 25 && s.levels.length === 14 && s.unlocked.length === 16, 'array sizes');
  ok(s.customersAlive === C.stand.startWaiting && s.counters[0].queue.length === C.stand.startWaiting, 'one customer already waits');
  ok(s.player.x === C.layout.playerStart.x && s.player.faceY === -1, 'the player starts between tree and stand, facing the tree');
  ok(s.player.unloadN === 0, 'player.unloadN exists');
  const E = FTS.Events.SPEC;
  ['fruitGrow', 'fruitDetach', 'fruitLand'].forEach(n => ok(E[n].includes('pulledBy'), n + ' carries pulledBy'));
  ['spinStart', 'leverPull', 'reelStop', 'teaseStart', 'teaseEnd', 'spinResult'].forEach(n => ok(E[n].includes('by'), n + ' carries by'));
  ok(E.fruitUnload.includes('k') && E.coinMerge.includes('x') && E.coinMerge.includes('y') && E.sale.includes('coinCount') && !E.sale.includes('coins'), 'fruitUnload.k, coinMerge.x/y, sale.coinCount');
  const sv = FTS.Sim.toSave(s);
  ['v', 'balance', 'bought', 'unlocked', 'seen', 'stock', 'step', 'coinsEarned', 'sold', 'spins', 'jackpots'].forEach(k => ok(k in sv, 'toSave().' + k + ' exists'));
  ok(Array.isArray(sv.sold) && sv.sold.length === 16 && sv.sold !== s.tally.sold, 'toSave().sold is a copy of the per-type sold counts');
  // check() notices the things the contract promises
  const broken = (mutate) => { const t = FTS.Demo.fill(FTS.Sim.create({ seed: 3 })); mutate(t); return FTS.Sim.check(t).length > 0; };
  ok(broken(t => { t.fruits.find(f => f.alive && f.state === 'ground' && !f.claimedBy).claimedBy = 1; }), 'check() notices a fruit claimed by a cat that does not target it');
  ok(broken(t => { t.customersAlive++; }), 'check() notices a wrong customersAlive');
  ok(broken(t => { t.counters[0].queue.push(999999); }), 'check() notices a queue entry that is not a customer');
  ok(broken(t => { t.tally.coinsSpent += 5; t.tally.coinsGranted += 5; }), 'check() notices coinsSpent that is not the sum of the purchase prices');
  ok(broken(t => { t.spin.active = false; t.tree.ready = true; t.spin.nextGrow = 0; }), 'check() notices a spin that ended with fruit never grown');
  ok(broken(t => { t.finale.megaPending = true; }), 'check() notices finale flags without a started finale');
  ok(FTS.Sim.check(s).length === 0, 'check() is clean on a fresh state: ' + FTS.Sim.check(s)[0]);
  ok(JSON.stringify(FTS.Sim.create({ seed: 7 })) === JSON.stringify(s), 'create() is deterministic');
  ok(JSON.stringify(FTS.Sim.create({ seed: 8 })) !== JSON.stringify(s), 'a different seed gives a different state');
  // eff at the start and with everything bought
  const e0 = s.eff;
  ok(e0.stackCap === 6 && e0.cycle === 3.0 && e0.q === 1 && e0.groundCap === 40 && e0.storageCap === 15 && e0.basket === 4 && e0.counters === 1 && e0.rarities === 1, 'eff at the start');
  const eMax = FTS.Sim.computeEff(C.pads.map(p => p.levels));
  ok(eMax.stackCap === 24 && eMax.cycle === 1.5 && eMax.q === 3 && eMax.groundCap === 100 && eMax.storageCap === 100 && eMax.basket === 10 &&
     eMax.counters === 2 && eMax.rarities === 5 && eMax.haulers === 4 && eMax.haulerCap === 10 && eMax.treeStage === 3 && eMax.playerSpeed === 3.5, 'eff with everything bought');
  // stats() shape
  const st = FTS.Sim.stats(s);
  ['seconds', 'milestones', 'purchases', 'longestPurchaseGap', 'coinsEarned', 'fruitSold', 'coinsPerMinute', 'peaks', 'escalation'].forEach(k => ok(k in st, 'stats().' + k + ' exists'));
  ok(Object.keys(st.milestones).join() === FTS.Events.ENUMS.milestones.join(), 'stats().milestones has every milestone name');
  // the fixture obeys the contract
  const d = FTS.Demo.fill(FTS.Sim.create({ seed: 3 }));
  const bad = FTS.Sim.check(d);
  ok(bad.length === 0, 'the demo fixture passes check(): ' + bad[0]);
  ok(JSON.stringify(JSON.parse(JSON.stringify(d))) === JSON.stringify(d), 'the demo fixture is plain data');
  FTS.Events.NAMES.forEach(name => {
    const ev = FTS.Demo.event(name, d);
    ok(ev && FTS.Events.validate(ev) === null, 'sample event ' + name + ' is valid' + (ev ? ': ' + FTS.Events.validate(ev) : ''));
  });
  // stepping an idle game is deterministic and keeps the rules
  const a = FTS.Sim.create({ seed: 11 }), b = FTS.Sim.create({ seed: 11 });
  let problems = [];
  for (let i = 0; i < 600; i++) {
    const inp = { x: Math.cos(i / 40), y: Math.sin(i / 55) };
    const ea = FTS.Sim.step(a, inp); FTS.Sim.step(b, inp);
    for (const ev of ea) { const v = FTS.Events.validate(ev); if (v) problems.push(v); }
    const c = FTS.Sim.check(a); if (c.length) problems.push('step ' + a.step + ': ' + c[0]);
    if (problems.length > 3) break;
  }
  ok(problems.length === 0, '600 steps of wandering: events valid and check() clean: ' + problems[0]);
  ok(JSON.stringify(a) === JSON.stringify(b), 'the same seed and input give the same state after 600 steps');
  ok(a.step === 600, 'step counter advances by one per step');
  // two games stepped ALTERNATELY in one namespace equal the same games stepped alone:
  // no state may live in module-level variables of sim.js (the browser restarts inside one namespace)
  const wander = i => ({ x: Math.cos(i / 40), y: Math.sin(i / 55) });
  const solo = seed => { const F = load(); const t = F.Sim.create({ seed }); for (let i = 0; i < 600; i++) F.Sim.step(t, wander(i)); return JSON.stringify(t); };
  const G = load(), g1 = G.Sim.create({ seed: 21 }), g2 = G.Sim.create({ seed: 22 });
  for (let i = 0; i < 600; i++) { G.Sim.step(g1, wander(i)); G.Sim.step(g2, wander(i)); }
  ok(JSON.stringify(g1) === solo(21) && JSON.stringify(g2) === solo(22), 'two games interleaved in one namespace equal the same games alone (no module-level state in sim.js)');
})();

// ===========================================================================
// 4. bot playthroughs: pacing, conservation, sanity, determinism (GDD §17)
// ===========================================================================
// (parts 4 and 5 are started at the very end of this file, after everything they use is defined)

/**
 * One bot game. F: the namespace to play in (default: a fresh one, so nothing can leak between
 * runs; pass a USED one to prove that nothing leaks). The bot gets the game's own seed, exactly
 * as the browser does with ?seed=N&bot=1 (or bot=careless): a failing seed replays there.
 */
function play(seed, minutes, careless, checkEvery, F) {
  F = F || load();
  const CF = F.CONFIG, UF = F.util;
  const state = F.Sim.create({ seed });
  const bot = F.Bot.create({ seed, careless });
  const steps = Math.round(minutes * 60 * CF.sim.hz);
  const v = { x: 0, y: 0 };
  const problems = [];
  const note = m => { if (problems.length < 5) problems.push('step ' + state.step + ': ' + m); };
  const audit = new Auditor(F, state, note);
  let spinsActive = 0, harvest = 0, grown = 0, megaStartStep = -1;
  let leftSpotStep = -1, wasOnSpot = false;
  const trips = [];                      // steps from leaving the spin spot to the player's first unload of that trip (before Speedy Boots)
  for (let i = 0; i < steps; i++) {
    const events = F.Sim.step(state, F.Bot.move(bot, state, v));
    for (let e = 0; e < events.length; e++) {
      const ev = events[e];
      const bad = F.Events.validate(ev);
      if (bad) note(bad);
      if (ev.t === 'spinStart') {
        spinsActive++;
        if (spinsActive > 1) note('a spin started while another was running');
        const sp = state.spin;
        harvest += sp.total;
        if (sp.drops.length !== sp.total) note('spin ' + sp.n + ': ' + sp.drops.length + ' drops for a total of ' + sp.total);
        if (ev.mega) megaStartStep = state.step;
        // the schedule in the state equals CONTRACT B.4, and every drop grows and detaches inside the cycle
        const eff = state.eff, r = referenceSchedule(sp.leverStep, eff.cycle, sp.stretch, sp.tease);
        if (sp.leverEndStep !== r.leverEndStep || sp.stopStep[0] !== r.stop0 || sp.stopStep[1] !== r.stop1 || sp.stopStep[2] !== r.stop2 ||
            sp.highlightStep !== r.highlightStep || sp.endStep !== r.endStep || sp.growStep !== r.growStep || sp.detachStep !== r.detachStep) {
          note('spin ' + sp.n + ': the schedule differs from CONTRACT B.4');
        }
        const waves = sp.mega ? CF.finale.megaWaves : CF.spin.jackpotWaves, gap = UF.steps(sp.mega ? CF.finale.megaWaveGap : CF.spin.jackpotWaveGap);
        for (let d = 0; d < sp.drops.length; d++) {
          const dr = sp.drops[d], jack = sp.outcome === 'jackpot';
          if (dr.growStep < r.growStep || dr.growStep > r.endStep - 1) note('spin ' + sp.n + ' drop ' + d + ' grows at ' + dr.growStep + ', outside ' + r.growStep + '..' + (r.endStep - 1));
          if (dr.growStep + UF.steps(CF.spin.minGrow) > dr.detachStep) note('spin ' + sp.n + ' drop ' + d + ' grows for less than minGrow');
          if (!jack && (dr.detachStep < r.detachStep || dr.detachStep > r.detachMax)) note('spin ' + sp.n + ' drop ' + d + ' detaches at ' + dr.detachStep + ', outside ' + r.detachStep + '..' + r.detachMax);
          if (jack && (dr.wave < 0 || dr.wave >= waves || dr.detachStep < r.detachStep + gap * dr.wave)) note('spin ' + sp.n + ' drop ' + d + ' is in wave ' + dr.wave + ' but detaches at ' + dr.detachStep);
          if (dr.landStep !== dr.detachStep + UF.steps(jack ? CF.spin.jackpotFall : CF.spin.fall)) note('spin ' + sp.n + ' drop ' + d + ' has the wrong fall time');
        }
      }
      if (ev.t === 'spinEnd') spinsActive--;
      if (ev.t === 'fruitGrow') grown++;
      if (ev.t === 'fruitUnload' && ev.who === 0 && ev.k === 0 && leftSpotStep >= 0) { if (!state.eff.boots) trips.push(state.step - leftSpotStep); leftSpotStep = -1; }
    }
    audit.step(events);
    if (wasOnSpot && !state.player.onSpot) leftSpotStep = state.step;
    wasOnSpot = state.player.onSpot;
    if (i % checkEvery === 0 || i === steps - 1) {
      const bad = F.Sim.check(state);
      if (bad.length) note(bad[0]);
    }
    if (problems.length >= 5) break;
  }
  // every fruit of every started harvest became a fruit object (or is still scheduled in the running spin)
  const pending = state.spin.drops.length - state.spin.nextGrow;
  if (grown + pending !== harvest) note('harvests promised ' + harvest + ' fruit but ' + grown + ' grew (' + pending + ' still scheduled)');
  if (grown !== state.tally.fruitProduced) note('tally.fruitProduced ' + state.tally.fruitProduced + ' != fruitGrow events ' + grown);
  // the mega Jackpot starts at once after Golden Tree, whatever the ground cap says
  if (state.finale.started) {
    const limit = UF.steps(CF.spin.cycle[0] * CF.spin.catStretch) + 2;
    if (megaStartStep < 0) { if (state.step > state.finale.startStep + limit) note('the mega Jackpot never started (finale at step ' + state.finale.startStep + ')'); }
    else if (megaStartStep - state.finale.startStep > limit) note('the mega Jackpot started ' + (megaStartStep - state.finale.startStep) + ' steps after the finale (limit ' + limit + ')');
    if (megaStartStep >= 0 && state.step > megaStartStep + limit && !state.finale.megaDone) note('finale.megaDone is not set after the mega Jackpot');
  }
  return { state, stats: F.Sim.stats(state), problems, json: JSON.stringify(state), trips };
}

function runPlaythroughs() {
  const seeds = Number(args.seeds) || C.sim.testSeeds;
  const minutes = Number(args.minutes) || C.sim.testMinutes;
  const part = p => args.part === undefined || args.part === p;
  if (part('focused')) playFocused(seeds, minutes);
  if (part('careless')) playCareless(seeds, minutes);
  if (part('determinism')) playDeterminism(minutes);
}

function playFocused(seeds, minutes) {
  const names = FTS.Events.ENUMS.milestones;
  const runs = [];
  const t0 = Date.now();
  console.log('  ' + seeds + ' seeds x ' + minutes + ' game minutes, check() after every step\n');
  console.log('  seed   ' + names.map(n => n.slice(0, 9).padStart(9)).join(' ') + '   gap   bought');
  for (let i = 0; i < seeds; i++) {
    const seed = 1000 + i * 37;
    const r = play(seed, minutes, false, 1);
    runs.push(r);
    console.log('  ' + String(seed).padEnd(6) + ' ' + names.map(n => clock(r.stats.milestones[n]).padStart(9)).join(' ') +
      '  ' + String(Math.round(r.stats.longestPurchaseGap)).padStart(4) + 's  ' + r.stats.purchasesBought + '/25');
    if (args.verbose) console.log('         purchases: ' + r.stats.purchases.map(clock).join(' '));
    ok(r.problems.length === 0, 'seed ' + seed + ' conservation / sanity: ' + r.problems[0]);
  }
  const med = {};
  names.forEach(n => { med[n] = median(runs.map(r => r.stats.milestones[n])); });
  const gap = median(runs.map(r => r.stats.longestPurchaseGap));
  console.log('  median ' + names.map(n => clock(med[n]).padStart(9)).join(' ') + '  ' + String(Math.round(gap)).padStart(4) + 's');
  console.log('  (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s of real time)\n');

  // ---- the walk the pacing rests on (GDD §9: 2.5 s from the tree to the stand at the start) ----
  // GDD §17 tuning step 2: if this is far from 2.5 s, fix the GEOMETRY first, then costFactor
  const allTrips = [].concat(...runs.map(r => r.trips)).sort((a, b) => a - b);
  if (allTrips.length) {
    const tm = allTrips[Math.floor(allTrips.length / 2)] / C.sim.hz;
    console.log('  walk from leaving the spin spot to the first unload: median ' + tm.toFixed(2) + ' s over ' + allTrips.length + ' trips before Speedy Boots (GDD: 2.5 s; this one includes picking fruit up on the way)\n');
  }

  // ---- pacing windows (each a median over the seeds) ----
  const within = (v, lo, hi) => v != null && v >= lo && v <= hi;
  ok(within(med.firstSale, 0, 30), 'first sale by 0:30 (median ' + clock(med.firstSale) + ')');
  ok(within(med.firstUpgrade, 0, 60), 'first upgrade by 1:00 (median ' + clock(med.firstUpgrade) + ')');
  ok(within(med.firstHauler, 90, 180), 'first Hauler Cat 1:30-3:00 (median ' + clock(med.firstHauler) + ')');
  ok(within(med.leverCat, 210, 360), 'Lever Cat 3:30-6:00 (median ' + clock(med.leverCat) + ')');
  ok(within(med.goldenTree, 600, 810), 'Golden Tree 10:00-13:30 (median ' + clock(med.goldenTree) + ')');
  ok(gap != null && gap <= 75, 'longest gap between two purchases at most 75 s (median ' + Math.round(gap) + ' s)');

  // ---- escalation (acceptance test 6, reported here as information) ----
  const esc = runs.map(r => r.stats.escalation).filter(Boolean);
  if (esc.length) {
    const m = k => median(esc.map(e => e[k]));
    console.log('  escalation, last minute before the finale / first minute (medians): coins x' + (m('coins') || 0).toFixed(1) +
      ' (need 20), fruit sold x' + (m('sold') || 0).toFixed(1) + ' (need 5), objects in motion x' + (m('moving') || 0).toFixed(1) + ' (need 2.5)');
  }
}

function playCareless(seeds, minutes) {
  const careless = [];
  for (let i = 0; i < seeds; i++) careless.push(play(2000 + i * 41, minutes, true, 30));
  const cMed = median(careless.map(r => r.stats.milestones.goldenTree));
  console.log('  careless bot: Golden Tree median ' + clock(cMed) + '  (' + careless.map(r => clock(r.stats.milestones.goldenTree)).join(' ') + ')');
  careless.forEach((r, i) => ok(r.problems.length === 0, 'careless seed ' + (2000 + i * 41) + ' conservation / sanity: ' + r.problems[0]));
  ok(cMed != null && cMed <= 1080, 'careless bot reaches the Golden Tree by 18:00 (median ' + clock(cMed) + ')');
}

function playDeterminism(minutes) {
  const dm = Math.min(minutes, 6);
  const d1 = play(4242, dm, false, 600), d2 = play(4242, dm, false, 600);
  ok(d1.json === d2.json, 'the same seed gives the same final state');
  const d3 = play(4243, dm, false, 600);
  ok(d1.json !== d3.json, 'a different seed gives a different game');
  // the browser plays many games inside ONE namespace (restart, __game.reset, demo, stress):
  // a game played in a namespace that already played another one must equal a game in a fresh one
  const used = load();
  play(99, 2, false, 600, used);
  const again = play(4242, dm, false, 600, used);
  ok(again.json === d1.json, 'a game in a used namespace equals the same game in a fresh one (no module-level state in sim.js / bot.js)');
  const c1 = play(4242, dm, true, 600), c2 = play(4242, dm, true, 600, used);
  ok(c1.json === c2.json, 'the careless bot is deterministic too, also in a used namespace');
  // two games with bots stepped alternately in one namespace equal the same games alone
  const twin = load(), ta = twin.Sim.create({ seed: 31 }), tb = twin.Sim.create({ seed: 32 });
  const ba = twin.Bot.create({ seed: 31 }), bb = twin.Bot.create({ seed: 32 }), va = { x: 0, y: 0 }, vb = { x: 0, y: 0 };
  const n2 = Math.round(Math.min(minutes, 3) * 60 * C.sim.hz);
  for (let i = 0; i < n2; i++) { twin.Sim.step(ta, twin.Bot.move(ba, ta, va)); twin.Sim.step(tb, twin.Bot.move(bb, tb, vb)); }
  ok(JSON.stringify(ta) === play(31, Math.min(minutes, 3), false, 600).json && JSON.stringify(tb) === play(32, Math.min(minutes, 3), false, 600).json,
    'two bot games interleaved in one namespace equal the same games alone');
}

// ===========================================================================
// The auditor: an independent second opinion on one running game.
// It watches nothing but the event stream (plus the state after each step) and
// keeps its own mirror of the world: every fruit, every stack, the stand, the
// coin mat, the balance, the customers, the pads, the cats. It reports every
// event that does not fire at the moment, in the order or with the numbers that
// CONTRACT B.3 / B.4 / C promise, and every count that changed without its event.
// Used by every game of parts 4 and 5.
// ===========================================================================
function Auditor(F, state, note) {
  this.F = F; this.s = state; this.note = note;
  this.adopt();
}

/** (Re)builds the mirror from the state as it is now: new game, loaded game, after Sim.grant / Sim.stress. */
Auditor.prototype.adopt = function () {
  const s = this.s, C = this.F.CONFIG, S = this.F.util.steps;
  this.eff = s.eff;                                      // eff as it was BEFORE the step that is being audited
  this.fruit = new Map();
  for (const f of s.fruits) if (f.alive) this.fruit.set(f.id, { stage: f.state, type: f.type, detachStep: f.detachStep, landStep: f.landStep, x: f.x, y: f.y });
  this.cust = new Map();
  this.serving = [-1, -1];
  for (const c of s.customers) {
    if (!c.alive) continue;
    const serveEnd = s.counters[c.counter].serveEndStep;
    this.cust.set(c.id, { stage: c.state, counter: c.counter, n: c.basket.length, value: c.value,
                          serveStep: c.state === 'serve' ? serveEnd - S(C.stand.serviceTime) : -1 });
    if (c.state === 'serve') this.serving[c.counter] = c.id;
  }
  this.coins = new Map();
  this.matSum = 0;
  for (const c of s.coins) if (c.alive) { this.coins.set(c.id, c.value); this.matSum += c.value; }
  this.balance = s.balance;
  this.stock = s.stand.stock.slice(); this.seq = s.stand.seq;
  this.stacks = [s.player.stack.slice()];
  this.unloadN = [s.player.unloadN];
  this.lastPick = [s.player.lastPickStep]; this.lastUnload = [-99999];
  this.streak = s.player.streak;
  this.catState = [];
  for (const c of s.cats) { this.stacks[c.id] = c.stack.slice(); this.unloadN[c.id] = c.unloadN; this.catState[c.id] = c.state; this.lastPick[c.id] = -99999; this.lastUnload[c.id] = -99999; }
  this.cats = s.cats.length;
  this.wasState = [];                                    // each cat's state at the end of the previous step
  const sp = s.spin;
  this.spin = !sp.active ? null : { n: sp.n, by: sp.by, stop: sp.stopStep.slice(), tease: sp.tease, hi: sp.highlightStep, end: sp.endStep, grow: sp.growStep,
    leverEnd: sp.leverEndStep, symbols: sp.symbols.slice(), outcome: sp.outcome, total: sp.total, mega: sp.mega, grown: sp.nextGrow,
    stops: sp.stopStep.filter(t => t <= s.step).length, result: s.step >= sp.highlightStep };
  this.lastJackpot = s.tree.lastJackpotStep;
  this.seen = s.seen.slice(); this.unlocked = s.unlocked.slice();
  this.ms = {};
  for (const k in s.stats.milestones) if (s.stats.milestones[k] >= 0) this.ms[k] = true;
  this.guide = { kind: s.guide.kind, pad: s.guide.pad, on: s.guide.on };
  this.pads = s.pads.map(p => ({ everOpen: p.openedStep >= 0, open: p.state === 'open', dwellStart: p.dwell > 0 ? s.step - p.dwell + 1 : -1,
    doneStep: p.state === 'paying' ? p.doneStep : -1, paying: p.state === 'paying' ? p.purchase : -1, level: p.level }));
  this.count = s.boughtCount;
  this.paused = s.tree.paused;
  this.finaleStep = s.finale.started ? s.finale.startStep : -1;
  this.card = s.finale.card;
  this.pendV = 0; this.pendN = 0;                        // coin events waiting for their sale
  this.skipSolids = false;
  this.spawns = [[], []];                                // steps of customerSpawn per counter (the interval checks read it)
  this.emptyServices = 0;
};

Auditor.prototype.stackOf = function (who) { return this.stacks[who] || (this.stacks[who] = []); };

Auditor.prototype.step = function (events) {
  const s = this.s, F = this.F, C = F.CONFIG, U = F.util, S = U.steps, step = s.step, eff = this.eff;
  const bad = m => this.note('audit: ' + m);
  const kindOf = v => v >= C.coins.sackAt ? 2 : (v >= C.coins.stackAt ? 1 : 0);
  let bigStandNow = false;
  for (let e = 0; e < events.length; e++) {
    // neighbours in the step; a 'milestone' may sit between two events that otherwise follow each other directly
    const ev = events[e];
    let a = e - 1, b = e + 1;
    while (a >= 0 && events[a].t === 'milestone' && ev.t !== 'milestone') a--;
    while (b < events.length && events[b].t === 'milestone' && ev.t !== 'milestone') b++;
    const prev = a >= 0 ? events[a] : null, next = b < events.length ? events[b] : null;
    let sp = this.spin, f, c, st, P, cat, who, sum;
    switch (ev.t) {
      // ---- spin and tree -------------------------------------------------------------------
      case 'spinStart': {
        if (sp) bad('spinStart ' + ev.n + ' while spin ' + sp.n + ' is running');
        const q = s.spin;
        if (q.n !== ev.n || q.leverStep !== step || !q.active) bad('spinStart ' + ev.n + ' does not match state.spin');
        if (ev.cycleSteps !== q.endStep - q.leverStep || ev.tease !== q.tease || ev.mega !== q.mega || ev.by !== q.by) bad('spinStart payload differs from state.spin');
        if (ev.stretch !== (ev.by === 'cat' ? C.spin.catStretch : 1)) bad('spin ' + ev.n + ' by ' + ev.by + ' has stretch ' + ev.stretch);
        if (ev.by === 'player' && !s.player.onSpot) bad('spin ' + ev.n + ' was pulled by the player who is not on the spot');
        if (ev.by === 'cat' && s.player.onSpot) bad('spin ' + ev.n + ': the cat pulled although the player stands on the spot');
        if (ev.by === 'finale' !== ev.mega) bad('spin ' + ev.n + ': by finale and mega disagree');
        if (!ev.mega && s.tree.out + s.tree.growing > eff.groundCap) bad('spin ' + ev.n + ' started with ' + (s.tree.out + s.tree.growing) + ' fruit out, above the ground cap ' + eff.groundCap);
        if (this.paused) bad('spin ' + ev.n + ' started while the tree is paused (no treeResume)');
        if (!next || next.t !== 'leverPull') bad('spinStart is not followed by leverPull');
        this.spin = { n: ev.n, by: ev.by, stop: q.stopStep.slice(), tease: q.tease, hi: q.highlightStep, end: q.endStep, grow: q.growStep, leverEnd: q.leverEndStep,
          symbols: q.symbols.slice(), outcome: q.outcome, total: q.total, mega: q.mega, grown: 0, stops: 0, result: false };
        break;
      }
      case 'leverPull':
        if (!prev || prev.t !== 'spinStart') bad('leverPull without spinStart right before it');
        else if (ev.by !== prev.by || ev.downSteps !== sp.leverEnd - step) bad('leverPull payload is wrong');
        break;
      case 'reelStop':
        if (!sp) { bad('reelStop without a spin'); break; }
        if (step !== sp.stop[ev.reel]) bad('reel ' + ev.reel + ' stops at step ' + step + ', scheduled ' + sp.stop[ev.reel]);
        if (ev.reel !== sp.stops++) bad('reels stop out of order');
        if (ev.type !== sp.symbols[ev.reel] || ev.rarity !== C.fruits[ev.type].rarity) bad('reelStop shows the wrong fruit');
        if (ev.last !== (ev.reel === 2) || ev.teased !== (ev.reel === 2 && sp.tease) || ev.by !== sp.by) bad('reelStop flags are wrong');
        if (ev.reel === 1 && sp.tease && !(next && next.t === 'teaseStart')) bad('a teased spin has no teaseStart after reel 1');
        if (ev.reel === 2 && sp.tease && !(prev && prev.t === 'teaseEnd')) bad('a teased spin has no teaseEnd before reel 2');
        if (ev.reel === 2 && !(next && next.t === 'spinResult')) bad('reel 2 is not followed by spinResult');
        break;
      case 'teaseStart':
        if (!sp || !sp.tease || step !== sp.stop[1] || !prev || prev.t !== 'reelStop' || prev.reel !== 1) bad('teaseStart at the wrong moment');
        else if (ev.steps !== sp.stop[2] - sp.stop[1] || ev.by !== sp.by) bad('teaseStart payload is wrong');
        break;
      case 'teaseEnd':
        if (!sp || !sp.tease || step !== sp.stop[2] || !next || next.t !== 'reelStop' || next.reel !== 2) bad('teaseEnd at the wrong moment');
        else if (ev.hit !== (sp.outcome === 'jackpot')) bad('teaseEnd.hit is wrong');
        break;
      case 'spinResult':
        if (!sp) { bad('spinResult without a spin'); break; }
        if (step !== sp.hi) bad('spinResult at step ' + step + ', scheduled ' + sp.hi);
        if (ev.n !== sp.n || ev.outcome !== sp.outcome || ev.total !== sp.total || ev.by !== sp.by || ev.mega !== sp.mega ||
            ev.symbols.join() !== sp.symbols.join()) bad('spinResult differs from what was rolled at the lever pull');
        if (ev.symbols === s.spin.symbols || ev.mult === s.spin.mult || ev.match === s.spin.match) bad('spinResult carries the state arrays, not copies');
        if ((sp.outcome === 'jackpot') !== !!(next && next.t === 'jackpot')) bad('jackpot event and outcome disagree');
        sp.result = true;
        break;
      case 'jackpot':
        if (!sp || !prev || prev.t !== 'spinResult') { bad('jackpot without spinResult right before it'); break; }
        if (ev.count !== sp.total || ev.type !== sp.symbols[0] || ev.mega !== sp.mega || ev.n !== sp.n) bad('jackpot payload is wrong');
        if (ev.short !== (!sp.mega && step - this.lastJackpot < S(C.spin.jackpotShortGap))) bad('jackpot.short is wrong');
        this.lastJackpot = step;
        break;
      case 'fruitGrow':
        if (this.fruit.has(ev.id) || this.coins.has(ev.id) || this.cust.has(ev.id)) bad('fruitGrow reuses the id ' + ev.id);
        if (!sp) bad('a fruit grows without a spin');
        else {
          if (step < sp.grow || step > sp.end - 1) bad('fruit grows at step ' + step + ', outside ' + sp.grow + '..' + (sp.end - 1));
          if (ev.i !== sp.grown++ || ev.n !== sp.total || ev.pulledBy !== sp.by || ev.type !== sp.symbols[ev.reel]) bad('fruitGrow payload is wrong');
        }
        if (!this.unlocked[ev.type]) bad('a locked fruit grows: ' + C.fruits[ev.type].id);
        if (ev.detachStep < step + S(C.spin.minGrow)) bad('a fruit grows for less than minGrow');
        this.fruit.set(ev.id, { stage: 'grow', type: ev.type, detachStep: ev.detachStep, landStep: -1, x: 0, y: 0 });
        if (!this.seen[ev.type]) {
          this.seen[ev.type] = true;
          if (!next || next.t !== 'discovery' || next.type !== ev.type) bad('no discovery after the first ' + C.fruits[ev.type].id);
        } else if (next && next.t === 'discovery') bad('a second discovery of ' + C.fruits[ev.type].id);
        break;
      case 'discovery':
        if (!prev || prev.t !== 'fruitGrow' || prev.type !== ev.type || ev.rarity !== C.fruits[ev.type].rarity) bad('discovery without its fruitGrow');
        break;
      case 'fruitDetach':
        f = this.fruit.get(ev.id);
        if (!f || f.stage !== 'grow') { bad('fruitDetach of a fruit that is not growing'); break; }
        if (step !== f.detachStep) bad('a fruit detaches at step ' + step + ', promised ' + f.detachStep);
        if (ev.landStep <= step || ev.type !== f.type) bad('fruitDetach payload is wrong');
        f.stage = 'fall'; f.landStep = ev.landStep; f.x = ev.x; f.y = ev.y;
        break;
      case 'fruitLand':
        f = this.fruit.get(ev.id);
        if (!f || f.stage !== 'fall') { bad('fruitLand of a fruit that is not falling'); break; }
        if (step !== f.landStep) bad('a fruit lands at step ' + step + ', promised ' + f.landStep);
        if (ev.x !== f.x || ev.y !== f.y) bad('a fruit lands somewhere else than announced');
        f.stage = 'ground';
        break;
      case 'spinEnd':
        if (!sp || ev.n !== sp.n) { bad('spinEnd without its spin'); break; }
        if (step !== sp.end) bad('spin ' + sp.n + ' ends at step ' + step + ', scheduled ' + sp.end);
        if (sp.grown !== sp.total) bad('spin ' + sp.n + ' ends with ' + sp.grown + ' of ' + sp.total + ' fruit grown');
        if (!sp.result || sp.stops !== 3) bad('spin ' + sp.n + ' ends without all its beats');
        this.spin = null;
        break;
      case 'treePause':
        if (this.paused) bad('treePause twice');
        if (!(ev.out > ev.cap) || ev.cap !== eff.groundCap) bad('treePause with ' + ev.out + ' fruit out and cap ' + ev.cap);
        this.paused = true;
        break;
      case 'treeResume':
        if (!this.paused) bad('treeResume without treePause');
        this.paused = false;
        break;

      // ---- collecting and carrying ------------------------------------------------------------
      case 'fruitCollect':
        f = this.fruit.get(ev.id); who = ev.who; st = this.stackOf(who);
        if (!f) bad('fruitCollect of the unknown fruit ' + ev.id);
        else {
          if (f.stage !== 'ground') bad('a fruit is collected before it landed (' + f.stage + ')');
          if (f.type !== ev.type || f.x !== ev.x || f.y !== ev.y) bad('fruitCollect payload differs from the fruit');
          this.fruit.delete(ev.id);
        }
        if (ev.index !== st.length) bad('fruitCollect.index ' + ev.index + ' but the stack holds ' + st.length);
        st.push(ev.type);
        if (who === 0) {
          if (U.dist(s.player.x, s.player.y, ev.x, ev.y) > C.player.pickupRadius + 1e-9) bad('the player picked a fruit up from ' + U.dist(s.player.x, s.player.y, ev.x, ev.y).toFixed(3) + ' u');
          if (step - this.lastPick[0] < S(C.player.pickupInterval)) bad('the player picked two fruit up ' + (step - this.lastPick[0]) + ' steps apart');
          this.streak = step - this.lastPick[0] > S(C.player.streakReset) ? 1 : this.streak + 1;
          if (ev.streak !== this.streak) bad('fruitCollect.streak is ' + ev.streak + ', expected ' + this.streak);
          if (st.length > eff.stackCap) bad('the player carries ' + st.length + ' > ' + eff.stackCap);
          if (st.length === s.eff.stackCap && !(next && next.t === 'stackFull' && next.who === 0)) bad('no stackFull when the player\'s stack filled up');
        } else {
          cat = s.cats[who - 1];
          if (!cat || cat.role !== 'hauler') { bad('fruitCollect by ' + who + ', who is no hauler'); break; }
          if (U.dist(cat.x, cat.y, ev.x, ev.y) > C.cats.hauler.reach + 1e-9) bad('a hauler picked a fruit up from beyond its reach');
          if (step - this.lastPick[who] < S(C.cats.hauler.pickupInterval)) bad('a hauler picked two fruit up ' + (step - this.lastPick[who]) + ' steps apart');
          if (ev.streak !== 1) bad('a cat pickup has streak ' + ev.streak);
          if (st.length > eff.haulerCap) bad('hauler ' + who + ' carries ' + st.length + ' > ' + eff.haulerCap);
          if (st.length === s.eff.haulerCap && !(next && next.t === 'stackFull' && next.who === who)) bad('no stackFull when a hauler\'s stack filled up');
        }
        this.lastPick[who] = step;
        break;
      case 'stackFull':
        if (!prev || prev.t !== 'fruitCollect' || prev.who !== ev.who || ev.cap !== this.stackOf(ev.who).length) bad('stackFull at the wrong moment');
        break;
      case 'fruitUnload':
        who = ev.who; st = this.stackOf(who);
        if (st.length === 0) { bad('fruitUnload from an empty stack'); break; }
        if (st.pop() !== ev.type) bad('an unload did not take the TOP of the stack (last in, first out)');
        if (ev.index !== st.length) bad('fruitUnload.index is wrong');
        this.stock.push(ev.type);
        if (ev.stock !== this.stock.length || ev.seq !== this.seq + this.stock.length - 1) bad('fruitUnload stock / seq are wrong');
        if (this.stock.length > eff.storageCap) bad('the stand holds ' + this.stock.length + ' > ' + eff.storageCap);
        if (ev.k !== (this.unloadN[who] || 0)) bad('fruitUnload.k is ' + ev.k + ', expected ' + (this.unloadN[who] || 0));
        this.unloadN[who] = ev.k + 1;
        if (who === 0) {
          if (!s.player.inDelivery) bad('the player unloaded outside the delivery zone');
          if (step - this.lastUnload[0] < S(C.player.unloadInterval)) bad('the player unloaded two fruit ' + (step - this.lastUnload[0]) + ' steps apart');
        } else {
          cat = s.cats[who - 1];
          const slot = C.layout.stand.deliverySlots[cat.n];
          if (!U.inRect(cat.x, cat.y, C.layout.stand.delivery) || U.dist(cat.x, cat.y, slot.x, slot.y) > C.cats.hauler.reach + 1e-9) bad('a hauler unloaded away from its slot');
          if (step - this.lastUnload[who] < S(C.cats.hauler.unloadInterval)) bad('a hauler unloaded two fruit ' + (step - this.lastUnload[who]) + ' steps apart');
        }
        this.lastUnload[who] = step;
        if (st.length === 0 && !(next && next.t === 'unloadDone' && next.who === who)) bad('no unloadDone after the unload that emptied a stack');
        break;
      case 'unloadDone':
        if (!prev || prev.t !== 'fruitUnload' || prev.who !== ev.who || this.stackOf(ev.who).length !== 0) bad('unloadDone at the wrong moment');
        if (ev.n !== this.unloadN[ev.who]) bad('unloadDone.n is ' + ev.n + ', expected ' + this.unloadN[ev.who]);
        this.unloadN[ev.who] = 0;
        break;
      case 'standFull':
        if (this.stock.length < eff.storageCap) bad('standFull with ' + this.stock.length + ' of ' + eff.storageCap + ' in stock');
        if (this.stackOf(ev.who).length === 0) bad('standFull for a carrier without fruit');
        break;

      // ---- customers and sales ------------------------------------------------------------------
      case 'customerSpawn': {
        if (this.cust.has(ev.id) || this.fruit.has(ev.id) || this.coins.has(ev.id)) bad('customerSpawn reuses the id ' + ev.id);
        let waiting = 0;
        this.cust.forEach(o => { if (o.counter === ev.counter && o.stage !== 'leave') waiting++; });
        if (waiting >= C.stand.queueMax) bad('a customer arrives at the full queue ' + ev.counter);
        if (ev.counter >= eff.counters && !s.counters[ev.counter].open) bad('a customer arrives at a closed counter');
        const lay = C.layout.stand.counters[ev.counter];
        if (ev.x !== lay.spawn.x || ev.y !== lay.spawn.y || !(ev.look >= 0 && ev.look < C.stand.customerLooks)) bad('customerSpawn payload is wrong');
        this.cust.set(ev.id, { stage: 'walkIn', counter: ev.counter, n: 0, value: 0, serveStep: -1 });
        this.spawns[ev.counter].push(step);
        break;
      }
      case 'customerArrive':
        c = this.cust.get(ev.id);
        if (!c || c.stage !== 'walkIn' || c.counter !== ev.counter || !(ev.slot >= 0 && ev.slot < C.stand.queueMax)) bad('customerArrive at the wrong moment');
        else c.stage = 'queue';
        break;
      case 'serveStart':
        c = this.cust.get(ev.id);
        if (!c) { bad('serveStart of an unknown customer'); break; }
        if (c.stage === 'serve' && c.n === 0 && step >= c.serveStep + S(C.stand.serviceTime)) { this.emptyServices++; this.serving[c.counter] = -1; }   // a service that ended without fruit: first in line again
        else if (c.stage !== 'queue') bad('serveStart of a customer in stage ' + c.stage);
        if (this.serving[ev.counter] !== -1) bad('counter ' + ev.counter + ' serves two customers at once');
        if (!(ev.n >= 1 && ev.n <= eff.basket && ev.n <= this.stock.length)) bad('serveStart.n is ' + ev.n + ' (basket ' + eff.basket + ', stock ' + this.stock.length + ')');
        c.stage = 'serve'; c.serveStep = step; this.serving[ev.counter] = ev.id;
        break;
      case 'fruitSold':
        c = this.cust.get(ev.id);
        if (!c || c.stage !== 'serve') { bad('fruitSold to a customer who is not being served'); this.stock.shift(); this.seq++; break; }
        if (this.stock.length === 0) { bad('fruitSold from an empty stand'); break; }
        if (this.stock.shift() !== ev.type) bad('the stand did not sell its OLDEST fruit');
        if (ev.seq !== this.seq++) bad('fruitSold.seq is wrong');
        if (ev.value !== C.fruits[ev.type].value || ev.k !== c.n || ev.stock !== this.stock.length || ev.counter !== c.counter) bad('fruitSold payload is wrong');
        c.n++; c.value += ev.value;
        if (c.n > eff.basket) bad('a basket holds ' + c.n + ' > ' + eff.basket);
        if (c.serveStep >= 0 && step >= c.serveStep + S(C.stand.serviceTime)) bad('a fruit is sold after the service time');
        break;
      case 'sale':
        c = this.cust.get(ev.id);
        if (!c || c.stage !== 'serve') { bad('sale to a customer who is not being served'); break; }
        if (ev.value !== c.value || ev.n !== c.n || c.n < 1) bad('sale of ' + ev.n + ' fruit for ' + ev.value + ', the basket holds ' + c.n + ' worth ' + c.value);
        if (c.serveStep >= 0 && step !== c.serveStep + S(C.stand.serviceTime)) bad('a service took ' + (step - c.serveStep) + ' steps');
        if (this.pendV !== ev.value) bad('a sale of ' + ev.value + ' put coins worth ' + this.pendV + ' on the mat');
        if (this.pendN !== ev.coinCount || ev.coinCount < C.coins.minPerSale || ev.coinCount > C.coins.maxPerSale || ev.coinCount > ev.value) bad('a sale of ' + ev.value + ' made ' + this.pendN + ' coin objects (coinCount ' + ev.coinCount + ')');
        this.pendV = 0; this.pendN = 0;
        c.stage = 'paid'; this.serving[c.counter] = -1;
        if (!next || next.t !== 'customerLeave' || next.id !== ev.id) bad('sale is not followed by customerLeave');
        break;
      case 'customerLeave':
        c = this.cust.get(ev.id);
        if (!c || c.stage !== 'paid' || !prev || prev.t !== 'sale') bad('customerLeave without a sale');
        if (c) c.stage = 'leave';
        break;
      case 'customerGone':
        c = this.cust.get(ev.id);
        if (!c || c.stage !== 'leave') bad('customerGone of a customer who has not left');
        this.cust.delete(ev.id);
        break;

      // ---- coins ---------------------------------------------------------------------------------
      case 'coinSpawn': {
        if (this.coins.has(ev.id) || this.fruit.has(ev.id) || this.cust.has(ev.id)) bad('coinSpawn reuses the id ' + ev.id);
        if (this.coins.size >= C.coins.maxObjects) bad('coin object number ' + (this.coins.size + 1));
        const m = C.layout.stand.mat, edge = 0.2 - 1e-9;
        if (!(ev.value >= 1) || Math.floor(ev.value) !== ev.value || ev.kind !== kindOf(ev.value)) bad('coinSpawn value / kind are wrong');
        if (ev.x < m.x0 + edge || ev.x > m.x1 - edge || ev.y < m.y0 + edge || ev.y > m.y1 - edge) bad('a coin lies outside the mat (or on its edge)');
        this.coins.set(ev.id, ev.value); this.matSum += ev.value; this.pendV += ev.value; this.pendN++;
        break;
      }
      case 'coinMerge':
        if (!this.coins.has(ev.id)) { bad('coinMerge into an unknown coin object'); break; }
        if (this.coins.size < C.coins.maxObjects) bad('coinMerge although only ' + this.coins.size + ' coin objects lie on the mat');
        if (ev.value !== this.coins.get(ev.id) + ev.add || !(ev.add >= 1) || ev.kind !== kindOf(ev.value)) bad('coinMerge payload is wrong');
        this.coins.set(ev.id, ev.value); this.matSum += ev.add; this.pendV += ev.add; this.pendN++;
        break;
      case 'coinsCollect':
        sum = 0;
        for (const co of ev.coins) { sum += co.value; if (this.coins.get(co.id) !== co.value || co.kind !== kindOf(co.value)) bad('coinsCollect lists a coin that is not on the mat like that'); }
        if (ev.coins.length !== this.coins.size || sum !== ev.amount || ev.amount !== this.matSum || !(ev.amount > 0)) bad('coinsCollect of ' + ev.amount + ' but the mat held ' + this.matSum);
        this.balance += ev.amount;
        if (ev.balance !== this.balance) bad('coinsCollect.balance is ' + ev.balance + ', expected ' + this.balance);
        this.coins.clear(); this.matSum = 0;
        if (ev.who === 0) { if (!s.player.onMat) bad('the player collected coins without standing on the mat'); }
        else if (!s.cats[ev.who - 1] || s.cats[ev.who - 1].role !== 'cashier') bad('coins collected by ' + ev.who + ', who is not the Cashier Cat');
        break;

      // ---- pads, upgrades, cats ---------------------------------------------------------------------
      case 'padOpen':
        P = this.pads[ev.pad];
        if (ev.first !== !P.everOpen) bad('padOpen.first is wrong for pad ' + ev.pad);
        if (C.purchases[ev.purchase].padIndex !== ev.pad || ev.cost !== C.purchases[ev.purchase].cost || ev.level !== C.purchases[ev.purchase].level || ev.level !== P.level + 1) bad('padOpen payload is wrong');
        P.everOpen = true; P.open = true;
        break;
      case 'padSink':
        P = this.pads[ev.pad];
        if (ev.done !== (P.level === C.pads[ev.pad].levels)) bad('padSink.done is wrong for pad ' + ev.pad);
        P.open = false;
        break;
      case 'padDwellStart':
        P = this.pads[ev.pad];
        if (P.dwellStart >= 0 || !P.open || s.player.onPad !== ev.pad || this.balance < s.pads[ev.pad].cost) bad('padDwellStart at the wrong moment');
        P.dwellStart = step;
        break;
      case 'padDwellCancel':
        P = this.pads[ev.pad];
        if (P.dwellStart < 0) bad('padDwellCancel without a dwell');
        P.dwellStart = -1;
        break;
      case 'padPay':
        P = this.pads[ev.pad];
        if (P.dwellStart < 0 || step - P.dwellStart !== S(C.padRules.dwell) - 1) bad('padPay after a dwell of ' + (P.dwellStart < 0 ? 'nothing' : step - P.dwellStart + 1) + ' steps');
        if (ev.cost !== C.purchases[ev.purchase].cost || C.purchases[ev.purchase].padIndex !== ev.pad || ev.streamSteps !== S(C.padRules.payStream)) bad('padPay payload is wrong');
        this.balance -= ev.cost;
        if (this.balance < 0 || ev.balance !== this.balance) bad('padPay leaves a balance of ' + ev.balance + ', expected ' + this.balance);
        P.dwellStart = -1; P.doneStep = step + ev.streamSteps; P.paying = ev.purchase; P.open = false;
        break;
      case 'purchase':
        P = this.pads[ev.pad];
        if (P.doneStep !== step || P.paying !== ev.purchase) bad('purchase ' + ev.purchase + ' applies at step ' + step + ', paid for step ' + P.doneStep);
        if (ev.count !== ++this.count || ev.level !== ++P.level || ev.cost !== C.purchases[ev.purchase].cost) bad('purchase payload is wrong');
        P.doneStep = -1; P.paying = -1;
        if (!next || next.t !== 'upgrade' || next.pad !== ev.pad || next.level !== ev.level) bad('purchase is not followed by its upgrade');
        if (C.pads[ev.pad].id === 'biggerStand') bigStandNow = true;
        break;
      case 'upgrade':
        if (!prev || prev.t !== 'purchase') bad('upgrade without purchase right before it');
        if (Object.keys(ev.changes).length === 0) bad('upgrade of pad ' + ev.pad + ' changes nothing');
        for (const k in ev.changes) if (ev.changes[k][1] !== s.eff[k] || ev.changes[k][0] !== eff[k]) bad('upgrade.changes.' + k + ' is wrong');
        break;
      case 'catHired':
        if (ev.cat !== ++this.cats || !s.cats[ev.cat - 1] || s.cats[ev.cat - 1].role !== ev.role) bad('catHired payload is wrong');
        if (ev.x !== C.layout.catHouse.door.x || ev.y !== C.layout.catHouse.door.y) bad('a cat does not appear at the cat-house door');
        this.catState[ev.cat] = 'intro'; this.stacks[ev.cat] = []; this.unloadN[ev.cat] = 0; this.lastPick[ev.cat] = -99999; this.lastUnload[ev.cat] = -99999;
        break;
      case 'catState': {
        if (this.catState[ev.cat] !== ev.prev) bad('catState of cat ' + ev.cat + ': prev ' + ev.prev + ', but it was ' + this.catState[ev.cat]);
        const en = F.Events.ENUMS, list = ev.role === 'hauler' ? en.haulerState : (ev.role === 'lever' ? en.leverState : en.cashierState);
        if (list.indexOf(ev.state) < 0 || ev.state === ev.prev) bad('cat ' + ev.cat + ' (' + ev.role + ') enters the state ' + ev.state);
        this.catState[ev.cat] = ev.state;
        break;
      }
      case 'fruitUnlock':
        if (this.unlocked[ev.type]) bad(C.fruits[ev.type].id + ' is unlocked twice');
        if (ev.rarity !== C.fruits[ev.type].rarity || C.fruits[ev.type].unlock.by !== ev.reason) bad('fruitUnlock payload is wrong');
        this.unlocked[ev.type] = true;
        break;

      // ---- meta ----------------------------------------------------------------------------------------
      case 'milestone':
        if (this.ms[ev.name]) bad('milestone ' + ev.name + ' fires twice');
        if (ev.step !== step || s.stats.milestones[ev.name] !== step) bad('milestone ' + ev.name + ' carries the wrong step');
        this.ms[ev.name] = true;
        break;
      case 'guide':
        if (ev.kind === this.guide.kind && ev.pad === this.guide.pad && ev.on === this.guide.on) bad('a guide event without a change');
        if (ev.kind !== s.guide.kind || ev.pad !== s.guide.pad || ev.on !== s.guide.on || ev.x !== s.guide.x || ev.y !== s.guide.y) bad('the guide event differs from state.guide');
        this.guide.kind = ev.kind; this.guide.pad = ev.pad; this.guide.on = ev.on;
        break;
      case 'finaleStart':
        if (this.finaleStep >= 0) bad('finaleStart twice');
        if (!events.some(x => x.t === 'purchase' && x.purchase === C.purchases.length - 1)) bad('finaleStart without the Golden Tree purchase');
        this.finaleStep = step;
        break;
      case 'finaleCard':
        if (this.card || this.finaleStep < 0 || step !== this.finaleStep + S(C.finale.show)) bad('finaleCard at step ' + step + ', the finale started at ' + this.finaleStep);
        this.card = true;
        break;
    }
  }

  // ---- after the step: nothing changed without its event --------------------------------------------
  if (this.pendN !== 0) { bad('coin objects appeared without a sale'); this.pendN = 0; this.pendV = 0; }
  if (this.balance !== s.balance) { bad('the balance is ' + s.balance + ' but coinsCollect / padPay events add up to ' + this.balance); this.balance = s.balance; }
  if (this.matSum !== s.matValue || this.coins.size !== s.coinsAlive) { bad('the mat holds ' + s.matValue + ' in ' + s.coinsAlive + ' objects, the coin events add up to ' + this.matSum + ' in ' + this.coins.size); }
  if (this.stock.length !== s.stand.stock.length || this.seq !== s.stand.seq) bad('the stand holds ' + s.stand.stock.length + ' (seq ' + s.stand.seq + '), the events say ' + this.stock.length + ' (seq ' + this.seq + ')');
  if (this.stacks[0].length !== s.player.stack.length) bad('the player carries ' + s.player.stack.length + ', the events say ' + this.stacks[0].length);
  if (this.fruit.size !== s.fruitsAlive) bad(s.fruitsAlive + ' fruit objects, the events say ' + this.fruit.size);
  if (this.cust.size !== s.customersAlive) bad(s.customersAlive + ' customers, the events say ' + this.cust.size);
  if (!!this.spin !== s.spin.active) bad('spin.active is ' + s.spin.active + ', the events say ' + !!this.spin);
  if (this.paused !== s.tree.paused) bad('tree.paused is ' + s.tree.paused + ', the events say ' + this.paused);
  if (this.guide.kind !== s.guide.kind || this.guide.pad !== s.guide.pad || this.guide.on !== s.guide.on) { bad('the guide changed to ' + s.guide.kind + ' without an event'); this.guide.kind = s.guide.kind; this.guide.pad = s.guide.pad; this.guide.on = s.guide.on; }
  if (this.count !== s.boughtCount) { bad('boughtCount is ' + s.boughtCount + ', the purchase events say ' + this.count); this.count = s.boughtCount; }
  if (!s.player.inDelivery) this.unloadN[0] = 0;
  if (this.unloadN[0] !== s.player.unloadN) bad('player.unloadN is ' + s.player.unloadN + ', expected ' + this.unloadN[0]);

  // ---- bodies: speed limits, solids, bounds ----------------------------------------------------------
  const p = s.player, W = C.layout.walk, eps = 1e-9, skip = this.skipSolids || bigStandNow;
  const clear = (o, r, so) => { const cx = U.clamp(o.x, so.x, so.x + so.w), cy = U.clamp(o.y, so.y, so.y + so.h); return U.dist(o.x, o.y, cx, cy) >= r - 1e-6; };
  if (!skip) {
    if (U.dist(p.px, p.py, p.x, p.y) > eff.playerSpeed * C.sim.dt + eps) bad('the player moved ' + U.dist(p.px, p.py, p.x, p.y).toFixed(4) + ' u in one step');
    if (!clear(p, C.player.radius, C.layout.tree.solid)) bad('the player is inside the trunk');
    if (!clear(p, C.player.radius, s.eff.standSolid)) bad('the player is inside the stand');
  }
  for (const cat of s.cats) {
    if (this.stacks[cat.id].length !== cat.stack.length) bad('cat ' + cat.id + ' carries ' + cat.stack.length + ', the events say ' + this.stacks[cat.id].length);
    if (this.catState[cat.id] !== cat.state) { bad('cat ' + cat.id + ' is in the state ' + cat.state + ' without a catState event (was ' + this.catState[cat.id] + ')'); this.catState[cat.id] = cat.state; }
    if (cat.state !== 'unload' && cat.state !== 'wait') this.unloadN[cat.id] = 0;
    if (this.unloadN[cat.id] !== cat.unloadN) bad('cat ' + cat.id + '.unloadN is ' + cat.unloadN + ', expected ' + this.unloadN[cat.id]);
    const moved = U.dist(cat.px, cat.py, cat.x, cat.y);
    if (cat.state === 'intro') { if (moved > C.cats.introSpeed * C.sim.dt + eps) bad('cat ' + cat.id + ' walks out too fast'); continue; }
    if (cat.role !== 'hauler') { if (moved > C.cats.introSpeed * C.sim.dt + eps) bad('cat ' + cat.id + ' (' + cat.role + ') moved at its post'); continue; }
    if (skip) continue;
    if (moved > Math.max(eff.haulerSpeed, C.cats.introSpeed) * C.sim.dt + eps) bad('hauler ' + cat.id + ' moved ' + moved.toFixed(4) + ' u in one step');
    if (cat.x < W.x0 - eps || cat.x > W.x1 + eps || cat.y < W.y0 - eps || cat.y > W.y1 + eps) bad('hauler ' + cat.id + ' is outside the walkable area');
    if (!clear(cat, C.cats.hauler.radius, C.layout.tree.solid) || !clear(cat, C.cats.hauler.radius, s.eff.standSolid)) bad('hauler ' + cat.id + ' is inside a solid');
    // (a cat that was already napping / waiting when this step began stands still)
    if ((cat.state === 'wait' || cat.state === 'nap' || cat.state === 'unload') && (this.wasState[cat.id] === 'wait' || this.wasState[cat.id] === 'nap' || this.wasState[cat.id] === 'unload') && moved > eps) bad('hauler ' + cat.id + ' moves while it should ' + cat.state);
  }
  for (const cat of s.cats) this.wasState[cat.id] = cat.state;
  for (const cu of s.customers) {
    if (cu.alive && U.dist(cu.px, cu.py, cu.x, cu.y) > C.stand.customerSpeed * C.sim.dt + eps) bad('customer ' + cu.id + ' moved too fast');
    if (cu.alive && cu.y < C.world.yardH) bad('customer ' + cu.id + ' is in the yard');
  }
  this.skipSolids = bigStandNow;          // the stand grew at the end of this step: bodies are pushed out in the next one
  this.eff = s.eff;
};

/**
 * A game with the auditor attached, in its own fresh namespace.
 *   o.seed, o.save            passed to Sim.create
 *   o.tweak(C)                changes the CONFIG of this namespace before the game is created
 *   o.keep                    false: do not keep the event log (long runs)
 * W.step(input) runs one step: validates every event, audits it, runs Sim.check.
 */
function world(o) {
  o = o || {};
  const F = load();
  if (o.tweak) { o.tweak(F.CONFIG); F.CONFIG.applyCostFactor(); }
  const s = F.Sim.create({ seed: o.seed == null ? 1 : o.seed, save: o.save });
  const W = { F, C: F.CONFIG, U: F.util, S: F.util.steps, s, problems: [], log: [], keep: o.keep !== false, checkEvery: 1, zero: { x: 0, y: 0 } };
  W.note = m => { if (W.problems.length < 6) W.problems.push('step ' + s.step + ': ' + m); };
  W.aud = new Auditor(F, s, W.note);
  W.check = () => { const c = F.Sim.check(s); if (c.length) W.note(c[0]); return c.length === 0; };
  W.check();
  W.step = input => {
    const evs = F.Sim.step(s, input || W.zero);
    for (let i = 0; i < evs.length; i++) {
      const bad = F.Events.validate(evs[i]);
      if (bad) W.note(bad);
      if (W.keep) W.log.push({ step: s.step, ev: evs[i] });
    }
    W.aud.step(evs);
    if (W.checkEvery === 1 || s.step % W.checkEvery === 0) W.check();
    return evs;
  };
  /** n steps. input: a vector, null, or a function (i, W) -> vector. each(evs, W) may return true to stop. */
  W.run = (n, input, each) => {
    for (let i = 0; i < n; i++) {
      const evs = W.step(typeof input === 'function' ? input(i, W) : input);
      if (each && each(evs, W) === true) return i + 1;
      if (W.problems.length >= 6) return i + 1;
    }
    return n;
  };
  /** Steps until one of the events of a step has the type t (and passes pred). Returns that event or null. */
  W.untilEvent = (t, max, input, pred) => {
    for (let i = 0; i < max; i++) {
      const evs = W.step(typeof input === 'function' ? input(i, W) : input);
      for (const ev of evs) if (ev.t === t && (!pred || pred(ev))) return ev;
      if (W.problems.length >= 6) return null;
    }
    return null;
  };
  W.until = (pred, max, input) => {
    for (let i = 0; i < max; i++) { W.step(typeof input === 'function' ? input(i, W) : input); if (pred(W)) return true; if (W.problems.length >= 6) return false; }
    return false;
  };
  /** Puts the player somewhere (a test's teleport: the zone flags follow in the next step). */
  W.put = (x, y) => { const p = s.player; p.x = p.px = x; p.y = p.py = y; p.vx = p.vy = 0; };
  W.putOn = name => {
    const L = W.C.layout;
    if (name === 'spot') W.put(L.spinSpot.x, L.spinSpot.y);
    else if (name === 'delivery') W.put(L.stand.deliveryPoint.x, L.stand.deliveryPoint.y);
    else if (name === 'mat') W.put(L.stand.matPoint.x, L.stand.matPoint.y);
    else if (name === 'away') W.put(0.6, 11.3);                      // a corner where nothing happens
    else { const pad = s.pads[W.C.padIndex[name]]; W.put(pad.x, pad.y); }
  };
  /** Moves a fruit that lies on the ground (test set-up). */
  W.moveFruit = (f, x, y) => { f.x = x; f.y = y; const m = W.aud.fruit.get(f.id); if (m) { m.x = x; m.y = y; } };
  W.ground = () => s.fruits.filter(f => f.alive && f.state === 'ground');
  W.events = t => W.log.filter(r => r.ev.t === t);
  W.count = t => { let n = 0; for (const r of W.log) if (r.ev.t === t) n++; return n; };
  W.grant = n => { F.Sim.grant(s, n); W.aud.balance = s.balance; };
  W.done = name => ok(W.problems.length === 0, name + ': ' + W.problems[0]);
  return W;
}

/** A save object: purchases given as { padId: level } and / or first: n (the first n purchases of the list). */
function mkSave(o) {
  o = o || {};
  const lv = o.levels || {}, bought = C.purchases.map((p, i) => i < (o.first || 0) || (lv[p.pad] || 0) >= p.level);
  return { v: 1, balance: o.balance || 0, bought, unlocked: [], seen: [], stock: o.stock || [], step: o.step || 0,
           coinsEarned: o.coinsEarned || 0, sold: [], spins: o.spins == null ? 40 : o.spins, jackpots: o.jackpots == null ? 1 : o.jackpots, pairs: 0 };
}

/** The open set of GDD §10 "Order", written out independently of sim.js. bought: [25] bool. */
function expectedOpen(bought, firstCoins) {
  const open = [], n = bought.filter(Boolean).length, last = C.purchases.length - 1;
  if (!firstCoins) return open;
  if (n === 0) return [0];
  for (let i = 0; i < C.purchases.length && open.length < C.padRules.openAtOnce; i++) {
    if (bought[i]) continue;
    const pu = C.purchases[i];
    if (pu.level > 1 && !bought[C.purchases.findIndex(q => q.pad === pu.pad && q.level === pu.level - 1)]) continue;
    if (i === last && n < last) continue;
    open.push(i);
  }
  return open;
}

// ===========================================================================
// 5. the rules, one family at a time
// ===========================================================================
const FAMILIES = [];
function family(name, fn) { FAMILIES.push({ name, fn }); }

function runRules() {
  section('5. the rules, one family at a time');
  const filter = typeof args.family === 'string' ? args.family : '';
  for (const f of FAMILIES) {
    if (filter && f.name.indexOf(filter) < 0) continue;
    const before = failures, t0 = Date.now();
    try { f.fn(); }
    catch (e) { ok(false, f.name + ' threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : e)); }
    console.log('  ' + (failures === before ? 'ok  ' : 'FAIL') + '  ' + f.name + '  (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  }
}

// A parked player that takes every fruit the moment it lands, so that thousands of spins can run
// without the ground cap getting in the way (test-only numbers, set in the game's own namespace).
function hoover(K) { K.player.stackCap = [1e9, 1e9, 1e9]; K.player.pickupRadius = 100; K.player.pickupInterval = 0.001; }
function sigma4(p, n) { return 4 * Math.sqrt(p * (1 - p) / n); }           // tolerance: four standard deviations
function pct(x) { return (x * 100).toFixed(1) + ' %'; }

family('slot outcomes: odds before and after Lucky Clover, rarity weights, payout 3q / 5q / 12q', function () {
  /** n spins by a parked player; returns what was rolled at every lever pull. */
  function spins(levels, n, seed) {
    const W = world({ seed, tweak: hoover, save: mkSave({ levels }), keep: false });
    W.checkEvery = 499;
    W.putOn('spot');
    const out = [];
    W.run(n * W.s.eff.cycleSteps + 2, null, evs => {
      for (const ev of evs) if (ev.t === 'spinStart') {
        const sp = W.s.spin, per = {};
        for (const d of sp.drops) per[d.reel + ':' + d.type] = (per[d.reel + ':' + d.type] || 0) + 1;
        out.push({ outcome: sp.outcome, sym: sp.symbols.slice(), mult: sp.mult.slice(), match: sp.match.slice(), scripted: sp.scripted, total: sp.total, tease: sp.tease, per });
      }
    });
    W.done('thousands of spins with ' + JSON.stringify(levels));
    return { out, eff: W.s.eff, unlocked: W.s.unlocked };
  }
  function examine(tag, levels, n, seed) {
    const r = spins(levels, n, seed), out = r.out, q = r.eff.q, N = out.length;
    ok(N >= n, tag + ': ' + N + ' spins ran');
    // --- every single result has the promised shape and pays the promised fruit
    let shape = 0, pay = 0, locked = 0, tease = 0, script = 0;
    const cnt = { standard: 0, pair: 0, jackpot: 0 }, byRarity = [0, 0, 0, 0, 0], byFruit = C.fruits.map(() => 0), oddReel = [0, 0, 0];
    let picks = 0, teased = 0;
    for (const o of out) {
      const [a, b, c] = o.sym, eq = (a === b ? 1 : 0) + (b === c ? 1 : 0) + (a === c ? 1 : 0);
      const want = o.outcome === 'standard' ? 0 : (o.outcome === 'pair' ? 1 : 3);
      let good = eq === want;
      for (let i = 0; i < 3; i++) {
        const twins = o.sym.filter(t => t === o.sym[i]).length, m = twins === 1 ? C.slot.multSingle : (twins === 2 ? C.slot.multPair : C.slot.multTriple);
        if (o.mult[i] !== m || o.match[i] !== (twins > 1)) good = false;
        if (o.per[i + ':' + o.sym[i]] !== q * m) pay++;
        if (!r.unlocked[o.sym[i]] || C.fruits[o.sym[i]].rarity >= r.eff.rarities) locked++;
      }
      if (Object.keys(o.per).length !== 3) pay++;
      const total = o.outcome === 'standard' ? 3 * q : (o.outcome === 'pair' ? 5 * q : 12 * q);
      if (o.total !== total) pay++;
      if (!good) shape++;
      if (o.tease !== (a === b)) tease++;
      if (o.scripted !== '') { script++; continue; }
      cnt[o.outcome]++;
      if (o.outcome !== 'standard') {                     // the matched fruit is one free roll by rarity weight
        const m = a === b ? a : c;
        byRarity[C.fruits[m].rarity]++; byFruit[m]++; picks++;
      }
      if (o.outcome === 'pair') { oddReel[a === b ? 2 : (a === c ? 1 : 0)]++; if (a === b) teased++; }
    }
    ok(shape === 0, tag + ': standard = 3 different, pair = 2 equal + 1 other, jackpot = 3 equal, with mult 1 / 2 / 4 (' + shape + ' wrong)');
    ok(pay === 0, tag + ': every reel pays q x mult fruit of its own symbol; totals 3q / 5q / 12q with q = ' + q + ' (' + pay + ' wrong)');
    ok(locked === 0, tag + ': only unlocked fruit of unlocked rarities are rolled (' + locked + ' wrong)');
    ok(tease === 0, tag + ': tease exactly when reels 1 and 2 match');
    ok(script === 0, tag + ': no scripted spin after spin 40 without a New Fruits purchase');
    // --- the shares
    const M = cnt.standard + cnt.pair + cnt.jackpot, pJ = r.eff.oddsJackpot, pP = r.eff.oddsPair, pS = 1 - pJ - pP;
    const line = 'jackpot ' + pct(cnt.jackpot / M) + ' (' + pct(pJ) + ' +- ' + pct(sigma4(pJ, M)) + '), pair ' + pct(cnt.pair / M) + ' (' + pct(pP) + ' +- ' + pct(sigma4(pP, M)) +
      '), standard ' + pct(cnt.standard / M) + ' (' + pct(pS) + ' +- ' + pct(sigma4(pS, M)) + ')';
    console.log('      ' + tag + ', ' + M + ' spins: ' + line);
    ok(Math.abs(cnt.jackpot / M - pJ) <= sigma4(pJ, M) && Math.abs(cnt.pair / M - pP) <= sigma4(pP, M) && Math.abs(cnt.standard / M - pS) <= sigma4(pS, M), tag + ': outcome shares match the odds: ' + line);
    let wsum = 0;
    for (let i = 0; i < r.eff.rarities; i++) wsum += C.rarities[i].weight;
    const rar = [];
    let rarOk = true, uniOk = true;
    for (let i = 0; i < 5; i++) {
      const p = i < r.eff.rarities ? C.rarities[i].weight / wsum : 0, got = byRarity[i] / picks;
      rar.push(C.rarities[i].id + ' ' + pct(got) + ' (' + pct(p) + ')');
      if (Math.abs(got - p) > sigma4(p, picks) + 1e-12) rarOk = false;
      if (byRarity[i] < 200) continue;
      const list = C.fruitsByRarity[i].filter(t => r.unlocked[t]);
      for (const t of list) if (Math.abs(byFruit[t] / byRarity[i] - 1 / list.length) > sigma4(1 / list.length, byRarity[i])) uniOk = false;
    }
    console.log('      ' + tag + ', ' + picks + ' matched fruit by rarity: ' + rar.join(', ') + '  (tolerance 4 sigma)');
    ok(rarOk, tag + ': rarity shares follow the weights among the unlocked rarities: ' + rar.join(', '));
    ok(uniOk, tag + ': inside a rarity every unlocked fruit is equally likely');
    const third = sigma4(1 / 3, cnt.pair);
    ok(oddReel.every(v => Math.abs(v / cnt.pair - 1 / 3) <= third), tag + ': the odd fruit of a Pair sits on a random reel (' + oddReel.map(v => pct(v / cnt.pair)).join(', ') + ')');
    ok(Math.abs(teased / cnt.pair - 1 / 3) <= third, tag + ': a third of the Pairs tease (' + pct(teased / cnt.pair) + ')');
  }
  examine('all fruit, q 3', { oiledReels: 3, newFruits: 4, bushierTree: 2 }, 6000, 101);
  examine('all fruit, q 3, Lucky Clover', { oiledReels: 3, newFruits: 4, bushierTree: 2, luckyClover: 1 }, 6000, 102);
  examine('three rarities, q 2', { oiledReels: 3, newFruits: 2, bushierTree: 1 }, 2000, 103);
  examine('commons only, q 1', { oiledReels: 3 }, 1500, 104);
});

family('scripted moments: spin 1 a Pair, a Jackpot by spin 12, Plum at spin 8 and Lemon at spin 20, the New Fruits Pair', function () {
  // ---- spin 1 is a Pair, on every seed
  let pairs = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const W = world({ seed, keep: false });
    W.putOn('spot'); W.step();
    const sp = W.s.spin, eq = (sp.symbols[0] === sp.symbols[1] ? 1 : 0) + (sp.symbols[1] === sp.symbols[2] ? 1 : 0) + (sp.symbols[0] === sp.symbols[2] ? 1 : 0);
    if (sp.active && sp.n === 1 && sp.leverStep === 1 && sp.outcome === 'pair' && sp.scripted === 'firstPair' && eq === 1 && sp.total === 5) pairs++;
  }
  ok(pairs === 60, 'spin 1 starts in the very step the player stands on the spot and is a Pair (5 fruit) on 60 of 60 seeds (got ' + pairs + ')');

  // ---- a Jackpot by spin 12 at the latest; the pity Jackpot only when none came before
  let pity = 0, early = 0, wrong = 0, late = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const W = world({ seed, tweak: hoover, keep: false });
    W.checkEvery = 20;
    W.putOn('spot');
    let before = 0, script12 = null, out12 = null;
    W.run(12 * W.s.eff.cycleSteps, null, evs => {
      for (const ev of evs) {
        if (ev.t === 'spinStart' && ev.n === 12) { script12 = W.s.spin.scripted; out12 = W.s.spin.outcome; }
        if (ev.t === 'jackpot' && ev.n < 12) before++;
      }
    });
    if (W.problems.length) wrong++;
    if (before === 0) { pity++; if (script12 !== 'pityJackpot' || out12 !== 'jackpot') wrong++; }
    else { early++; if (script12 === 'pityJackpot') wrong++; }
    if (!W.s.flags.jackpotSeen || W.s.stats.milestones.firstJackpot < 0 || W.s.stats.milestones.firstJackpot > 12 * W.s.eff.cycleSteps) late++;
  }
  ok(wrong === 0 && late === 0, 'a Jackpot has shown by spin 12 on 80 of 80 seeds; spin 12 is the pity Jackpot exactly when none came before (' + wrong + ' wrong, ' + late + ' late)');
  ok(pity >= 20 && early >= 10, 'both cases occurred: ' + pity + ' seeds needed the pity Jackpot, ' + early + ' had one earlier');

  // ---- Plum joins at spin 8, Lemon at spin 20, before that spin is rolled
  (function () {
    const W = world({ seed: 7, tweak: hoover });
    W.putOn('spot');
    W.run(21 * W.s.eff.cycleSteps);
    const un = W.events('fruitUnlock'), st = W.events('spinStart'), plum = C.fruitIndex.plum, lemon = C.fruitIndex.lemon;
    const at = n => st.find(r => r.ev.n === n).step;
    ok(un.length === 2 && un[0].ev.type === plum && un[0].step === at(8) && un[1].ev.type === lemon && un[1].step === at(20) && un.every(r => r.ev.reason === 'spin'),
      'Plum unlocks in the step of lever pull 8 and Lemon in that of pull 20 (' + un.map(r => C.fruits[r.ev.type].id + '@' + r.step).join(', ') + ')');
    const order = W.log.filter(r => r.step === at(8)).map(r => r.ev.t);
    ok(order.indexOf('fruitUnlock') >= 0 && order.indexOf('fruitUnlock') < order.indexOf('spinStart'), 'the unlock comes before the spin is rolled');
    const grown = W.events('fruitGrow');
    ok(!grown.some(r => (r.ev.type === plum && r.step < at(8)) || (r.ev.type === lemon && r.step < at(20))), 'no Plum before spin 8, no Lemon before spin 20');
    W.done('20 spins from a new game');
  })();

  // ---- the first spin after each New Fruits purchase is a Pair of the new rarity
  const matched = sp => sp.symbols[sp.match.indexOf(true)];
  for (let L = 1; L <= 4; L++) {
    const k = C.purchases.findIndex(p => p.pad === 'newFruits' && p.level === L);
    const W = world({ seed: 50 + L, save: mkSave({ first: k, balance: 5000 }) });
    W.putOn('newFruits');
    const pu = W.untilEvent('purchase', 300), applied = W.s.step;
    ok(pu && pu.purchase === k && W.s.flags.pairRarity === L, 'New Fruits ' + L + ' applies and arms the showcase Pair');
    const unl = W.log.filter(r => r.step === applied && r.ev.t === 'fruitUnlock');
    ok(unl.length === C.fruitsByRarity[L].length && unl.every(r => r.ev.rarity === L && r.ev.reason === 'newFruits'), 'New Fruits ' + L + ' unlocks the ' + C.fruitsByRarity[L].length + ' fruit of rarity ' + L);
    const names = W.log.filter(r => r.step === applied).map(r => r.ev.t);
    ok(names.indexOf('purchase') < names.indexOf('upgrade') && names.indexOf('upgrade') < names.indexOf('fruitUnlock'), 'purchase, upgrade, then fruitUnlock, in one step');
    W.putOn('spot');
    const first = W.untilEvent('spinStart', 600);
    const sp = W.s.spin;
    ok(first && sp.scripted === 'newFruits' && sp.outcome === 'pair' && C.fruits[matched(sp)].rarity === L && W.s.flags.pairRarity === -1,
      'the first lever pull after New Fruits ' + L + ' is a Pair of a rarity-' + L + ' fruit (got ' + sp.outcome + ' / ' + sp.scripted + ' of ' + C.fruits[matched(sp)].id + ')');
    const second = W.untilEvent('spinStart', 600);
    ok(second && W.s.spin.scripted === '', 'the spin after it is rolled by the odds again');
    W.done('New Fruits ' + L + ' showcase');
  }
  // ---- ... and it is not lost when another script takes the next spin
  [['firstPair', 0, 1], ['pityJackpot', 11, 12]].forEach(([script, spinsDone, n]) => {
    const W = world({ seed: 77, save: mkSave({ first: 2, balance: 1000, spins: spinsDone, jackpots: 0 }) });
    W.putOn('newFruits');
    W.untilEvent('purchase', 300);
    W.putOn('spot');
    W.untilEvent('spinStart', 600);
    const s1 = W.s.spin.scripted, n1 = W.s.spin.n, kept = W.s.flags.pairRarity;
    W.untilEvent('spinStart', 600);
    const sp = W.s.spin;
    ok(n1 === n && s1 === script && kept === 1 && sp.scripted === 'newFruits' && sp.outcome === 'pair' && C.fruits[matched(sp)].rarity === 1,
      'spin ' + n + ' is taken by ' + script + ', the New Fruits Pair follows on the next spin (' + s1 + ', then ' + sp.scripted + ')');
    W.done('New Fruits before spin ' + n);
  });
});

family('spin cycle: every Oiled Reels level, the Lever Cat stretch, who pulls is decided at the lever pull', function () {
  const noCap = K => { K.spin.groundCap = [1e9, 1e9, 1e9]; };
  for (let lv = 0; lv <= 3; lv++) {
    const cyc = U.steps(C.spin.cycle[lv]), cat = U.steps(C.spin.cycle[lv] * C.spin.catStretch);
    // the player on the spot: back-to-back spins exactly one cycle apart
    let W = world({ seed: 10 + lv, tweak: hoover, save: mkSave({ levels: { oiledReels: lv } }) });
    W.putOn('spot'); W.run(cyc * 6 + 3);
    let st = W.events('spinStart'), en = W.events('spinEnd');
    ok(st.length === 7 && st[0].step === 1 && st.every((r, i) => r.ev.by === 'player' && r.ev.stretch === 1 && r.ev.cycleSteps === cyc && (i === 0 || r.step - st[i - 1].step === cyc)),
      'Oiled Reels ' + lv + ': player spins are ' + cyc + ' steps (' + C.spin.cycle[lv] + ' s) long and follow each other without a gap (' + st.map(r => r.step).join(' ') + ')');
    ok(en.length === 6 && en.every((r, i) => r.step === st[i].step + cyc && r.step === st[i + 1].step), 'Oiled Reels ' + lv + ': spinEnd and the next spinStart share one step');
    W.done('Oiled Reels ' + lv + ', player pulls');
    // the Lever Cat alone: everything x1.5
    W = world({ seed: 20 + lv, tweak: noCap, save: mkSave({ levels: { oiledReels: lv, leverCat: 1 } }) });
    W.putOn('away'); W.run(cat * 5 + 3);
    st = W.events('spinStart');
    ok(st.length === 6 && st[0].step === 1 && st.every((r, i) => r.ev.by === 'cat' && r.ev.stretch === C.spin.catStretch && r.ev.cycleSteps === cat && (i === 0 || r.step - st[i - 1].step === cat)),
      'Oiled Reels ' + lv + ': Lever Cat spins are ' + cat + ' steps (x' + C.spin.catStretch + ') long, back to back (' + st.map(r => r.step).join(' ') + ')');
    const pulls = W.events('catState').filter(r => r.ev.state === 'pull'), sits = W.events('catState').filter(r => r.ev.state === 'sit');
    ok(pulls.length === st.length && pulls.every((r, i) => r.step === st[i].step) && sits.every((r, i) => r.step === st[i].step + U.steps(C.spin.leverDown * C.spin.cycle[lv] / C.spin.baseCycle * C.spin.catStretch)),
      'Oiled Reels ' + lv + ': the Lever Cat shows "pull" from its lever pull until the lever is back up');
    W.done('Oiled Reels ' + lv + ', Lever Cat pulls');
  }
  // ---- stretch is fixed at the lever pull: stepping on or off the spot changes nothing until the next pull
  (function () {
    const W = world({ seed: 5, tweak: K => { hoover(K); }, save: mkSave({ levels: { leverCat: 1 } }) });
    const cyc = U.steps(C.spin.cycle[0]), cat = U.steps(C.spin.cycle[0] * C.spin.catStretch);
    W.putOn('away'); W.run(100);                                   // the cat pulled at step 1
    W.putOn('spot'); W.run(cat - 100 + 150);                       // the player arrives in the middle of the cat's spin
    W.putOn('away'); W.run(cyc + cat);                             // ... and leaves in the middle of its own
    const st = W.events('spinStart'), en = W.events('spinEnd');
    ok(st.length >= 3 && st[0].ev.by === 'cat' && en[0].step === 1 + cat, 'a cat spin keeps its x1.5 length when the player steps on the spot halfway (ended at step ' + en[0].step + ')');
    ok(st[1].ev.by === 'player' && st[1].step === 1 + cat && st[1].ev.cycleSteps === cyc, 'the player on the spot wins the next pull, in the very step the cat spin ends, at full speed');
    ok(en[1].step === st[1].step + cyc && st[2].ev.by === 'cat' && st[2].step === en[1].step && st[2].ev.cycleSteps === cat, 'leaving the spot does not cancel or slow the running spin; the cat takes the pull after it');
    ok(W.events('catState').filter(r => r.ev.state === 'pull').length === st.filter(r => r.ev.by === 'cat').length, 'the Lever Cat stays seated ("sit") through the player\'s spin');
    W.done('player and Lever Cat taking turns');
  })();
});

family('ground cap: the tree pauses above it and resumes at it, at every Bushier Tree level', function () {
  for (let lv = 0; lv <= 2; lv++) {
    const cap = C.spin.groundCap[lv], q = C.slot.q[lv];
    const W = world({ seed: 30 + lv, tweak: K => { K.player.stackCap = [900, 900, 900]; }, save: mkSave({ levels: { bushierTree: lv, oiledReels: 3 } }), keep: false });
    W.putOn('spot');
    let maxOut = 0, spinsPaused = 0, pausedAt = -1;
    const pause = W.untilEvent('treePause', 60 * 60);
    ok(pause && pause.cap === cap && pause.out > cap && pause.out <= cap + 12 * q && W.s.tree.paused && W.s.tree.ready, 'Bushier Tree ' + lv + ': the tree pauses with more than ' + cap + ' fruit out (' + (pause ? pause.out : '-') + ')');
    pausedAt = W.s.step;
    W.run(20 * 60, null, evs => { maxOut = Math.max(maxOut, W.s.tree.out + W.s.tree.growing); for (const ev of evs) if (ev.t === 'spinStart' || ev.t === 'treePause' || ev.t === 'treeResume') spinsPaused++; });
    ok(spinsPaused === 0 && W.s.tree.paused, 'Bushier Tree ' + lv + ': no spin, no second pause event while the fruit lies there (20 s)');
    ok(maxOut <= cap + 12 * q, 'Bushier Tree ' + lv + ': never more than the cap plus one harvest out (' + maxOut + ' <= ' + (cap + 12 * q) + ')');
    // somebody carries fruit away: the tree resumes in the step the count is back AT the cap
    W.C.player.pickupRadius = 100;
    let before = W.s.tree.out + W.s.tree.growing, resumed = null, same = false, atResume = -1;
    W.run(40 * 60, null, evs => {
      for (const ev of evs) if (ev.t === 'treeResume') { resumed = ev; atResume = before; same = evs.some(x => x.t === 'spinStart' && x.by === 'player'); }
      before = W.s.tree.out + W.s.tree.growing;
      return !!resumed;
    });
    ok(resumed && atResume === cap && same, 'Bushier Tree ' + lv + ': the tree resumes in the first step that begins with ' + cap + ' fruit out, and the waiting player pulls in that same step (began with ' + atResume + ')');
    W.done('ground cap at Bushier Tree ' + lv);
  }
});

/** Input that lets the bot play (used to reach the first coins). */
function firstCoins(W) { const bot = W.F.Bot.create({ seed: 1 }), v = { x: 0, y: 0 }; return () => { W.F.Bot.move(bot, W.s, v); return v; }; }
const steady = (list, d) => list.length > 1 && list.slice(1).every((x, i) => x - list[i] === d);

family('carrying: stack caps, pick-up radius and cadence, last in first out', function () {
  for (let lv = 0; lv <= 2; lv++) {
    const cap = C.player.stackCap[lv];
    const W = world({ seed: 40 + lv, save: mkSave({ levels: { biggerBasket: lv, bushierTree: 2, oiledReels: 3 } }) });
    W.putOn('spot');
    W.until(() => W.ground().length >= cap + 8, 60 * 120);
    W.ground().forEach(f => W.moveFruit(f, 7, 6));
    W.put(7, 6); W.log.length = 0;
    W.run(W.S(C.player.pickupInterval) * (cap + 4));
    const picks = W.events('fruitCollect').filter(r => r.ev.who === 0).map(r => r.step);
    ok(W.s.player.stack.length === cap, 'Bigger Basket ' + lv + ': the stack stops at ' + cap + ' (' + W.s.player.stack.length + ')');
    ok(steady(picks, W.S(C.player.pickupInterval)), 'Bigger Basket ' + lv + ': one fruit every ' + C.player.pickupInterval + ' s');
    ok(W.count('stackFull') === 1, 'Bigger Basket ' + lv + ': stackFull fires once');
    if (lv === 0) {
      const was = W.s.player.stack.slice();
      W.log.length = 0; W.putOn('delivery'); W.run(W.S(C.player.unloadInterval) * 8);
      const un = W.events('fruitUnload').filter(r => r.ev.who === 0);
      ok(un.length === was.length && un.every((r, i) => r.ev.type === was[was.length - 1 - i]), 'unloading takes the top fruit first');
      ok(steady(un.map(r => r.step), W.S(C.player.unloadInterval)), 'one fruit unloaded every ' + C.player.unloadInterval + ' s');
    }
    W.done('carrying at Bigger Basket ' + lv);
  }
  const W = world({ seed: 44 }), R = C.player.pickupRadius;
  W.putOn('spot'); W.untilEvent('fruitLand', 600); W.putOn('away'); W.run(120);
  const f = W.ground()[0];
  W.ground().forEach(g => { if (g !== f) W.moveFruit(g, 9.5, 5); });
  W.moveFruit(f, 4.5, 7); W.put(4.5 + R + 0.02, 7); W.run(30);
  ok(f.alive && W.s.player.stack.length === 0, 'a fruit just outside ' + R + ' u stays on the ground');
  W.put(4.5 + R - 0.02, 7); W.run(2);
  ok(W.s.player.stack.length === 1, 'a fruit just inside ' + R + ' u is picked up');
  W.done('pick-up radius');
});

family('stand and customers: storage, baskets, service time, arrivals, queues', function () {
  for (let lv = 0; lv <= 2; lv++) {
    const cap = C.stand.storage[lv];
    const W = world({ seed: 50 + lv, save: mkSave({ levels: { biggerStand: lv }, stock: Array(cap).fill(0) }) });
    W.putOn('away');
    const sale = W.untilEvent('sale', 60 * 20);
    ok(sale && sale.n === C.stand.basket[lv] && sale.value === sale.n * C.fruits[0].value, 'Bigger Stand ' + lv + ': a customer takes ' + C.stand.basket[lv] + ' fruit and pays their value');
    W.done('stand ' + lv);
  }
  // a full stand keeps the rest on the player's head
  const W = world({ seed: 53, tweak: K => { K.stand.customerInterval = [9999, 9999]; K.stand.startWaiting = 0; K.player.stackCap = [60, 60, 60]; } });
  W.putOn('spot'); W.until(() => W.ground().length >= 20, 60 * 60);
  W.C.player.pickupRadius = 100; W.until(() => W.s.player.stack.length >= 20, 60 * 20); W.C.player.pickupRadius = 0.001;
  const had = W.s.player.stack.length;
  W.putOn('delivery'); W.run(60 * 5);
  ok(W.s.stand.stock.length <= C.stand.storage[0] && W.s.player.stack.length + W.s.stand.stock.length + W.s.tally.fruitSold === had, 'a full stand: nothing above ' + C.stand.storage[0] + ', nothing lost');
  ok(W.s.player.blocked, 'the player is marked as blocked at a full stand');
  W.done('full stand');
  // arrivals: interval +-20 % per counter, queue at most 4
  for (const sg of [0, 1]) for (const two of [0, 1]) {
    const A = world({ seed: 54 + sg * 2 + two, tweak: K => { K.stand.storage = [1e6, 1e6, 1e6]; K.stand.basket = [1, 1, 1]; }, save: mkSave({ levels: { signboard: sg, secondCounter: two }, stock: Array(3000).fill(0) }) });
    A.putOn('away'); A.checkEvery = 30;
    A.run(60 * 200);
    const iv = C.stand.customerInterval[sg], j = C.stand.intervalJitter;
    for (let c = 0; c <= two; c++) {
      const at = A.events('customerSpawn').filter(r => r.ev.counter === c).map(r => r.step / 60), gaps = at.slice(1).map((t, i) => t - at[i]);
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      ok(gaps.length > 40 && gaps.every(g => g >= iv * (1 - j) - 0.02 && g <= iv * (1 + j) + 0.02) && Math.abs(mean - iv) < iv * 0.05, 'Signboard ' + sg + ', counter ' + c + ': a customer every ' + iv + ' s +-20 % (mean ' + mean.toFixed(2) + ')');
    }
    ok(two === 1 || A.events('customerSpawn').every(r => r.ev.counter === 0), 'the second counter stays closed until it is bought');
    A.done('arrivals');
  }
  const Q = world({ seed: 59 }); Q.putOn('away'); let top = 0;
  Q.run(60 * 60, null, () => { top = Math.max(top, Q.s.counters[0].queue.length); });
  ok(top === C.stand.queueMax && Q.count('customerLeave') === 0, 'an empty stand: the queue fills to ' + C.stand.queueMax + ' and nobody leaves');
  Q.done('queue');
});

family('coins: at most 60 objects, value kept when merging, balance only on collection, Cashier sweep', function () {
  const rich = C.fruits.findIndex(f => f.rarity === 4);
  const W = world({ seed: 60, tweak: K => { K.stand.storage = [1e6, 1e6, 1e6]; }, save: mkSave({ levels: { signboard: 1, secondCounter: 1, newFruits: 4 }, stock: Array(900).fill(rich) }) });
  W.putOn('away'); W.run(60 * 60);
  ok(W.count('coinMerge') > 0 && W.s.coinsAlive === C.coins.maxObjects, 'the mat fills to ' + C.coins.maxObjects + ' objects and then merges');
  ok(W.s.balance === 0 && W.s.matValue === W.s.tally.coinsEarned, 'uncollected coins keep their full value and never reach the balance');
  const v = W.s.matValue; W.putOn('mat'); W.run(2);
  ok(W.s.balance >= v && W.s.coinsAlive === 0, 'stepping on the mat collects all of it at once');
  W.done('coins');
  const K = world({ seed: 61, tweak: c => { c.stand.storage = [1e6, 1e6, 1e6]; }, save: mkSave({ levels: { cashierCat: 1 }, stock: Array(900).fill(0) }) });
  K.putOn('away'); K.run(60 * 60);
  const at = K.events('coinsCollect').map(r => r.step), gaps = at.slice(1).map((t, i) => t - at[i]);
  ok(gaps.length > 5 && Math.min(...gaps) >= K.S(C.cats.cashier.interval), 'the Cashier Cat sweeps no more often than every ' + C.cats.cashier.interval + ' s');
  ok(Math.max(...gaps) <= K.S(C.cats.cashier.interval) * 2 + 5, 'the Cashier Cat does not skip sweeps while sales go on');
  K.done('cashier');
});

family('pads: opening order for all 25 purchases, dwell, cancel, payment, walking off', function () {
  const W = world({ seed: 70 });
  ok(W.s.pads.every(p => p.state === 'hidden'), 'no pad before the first coins');
  W.until(() => W.s.flags.firstCoins, 60 * 60, firstCoins(W)); W.grant(20000); W.putOn('away'); W.run(2);
  let orderOk = true, coins = W.s.balance;
  for (let n = 0; n < 25; n++) {
    const want = expectedOpen(W.s.bought, true), got = W.s.pads.filter(p => p.state === 'open').map(p => p.purchase).sort((a, b) => a - b);
    if (want.join() !== got.join()) { orderOk = false; ok(false, 'after ' + n + ' purchases the open set is ' + got + ', expected ' + want); break; }
    const pu = want[want.length - 1], id = C.purchases[pu].pad;         // buy the LAST one on offer: the hardest order
    coins = W.s.balance;
    W.putOn(id); W.run(W.S(C.padRules.dwell) + 1);
    const paid = coins - W.s.balance;
    W.putOn('away');                                                      // walks off at once: the upgrade still comes
    const ev = W.untilEvent('purchase', W.S(C.padRules.payStream) + 3);
    if (!ev || ev.purchase !== pu || paid < C.purchases[pu].cost) { orderOk = false; ok(false, 'purchase ' + (pu + 1) + ' failed (paid ' + paid + ')'); break; }
    W.run(3);
  }
  ok(orderOk && W.s.boughtCount === 25, 'all 25 purchases open in the GDD order and apply after the player walks off');
  W.done('pads');
  const D = world({ seed: 71, save: mkSave({ balance: 14, coinsEarned: 14 }) });
  D.putOn('away'); D.run(2);
  D.putOn('biggerBasket'); D.run(120);
  ok(D.s.boughtCount === 0 && D.s.balance === 14 && D.count('padDwellStart') === 0, 'one coin short: nothing is taken');
  D.grant(1); D.run(2);
  ok(D.count('padDwellStart') === 1, 'the pad starts by itself when the balance becomes enough');
  D.run(10); D.putOn('away'); D.run(60);
  ok(D.count('padDwellCancel') === 1 && D.s.balance === 15 && D.s.boughtCount === 0, 'leaving during the dwell cancels and costs nothing');
  D.grant(1000); D.putOn('biggerBasket'); D.run(60 * 6);
  ok(D.s.boughtCount === 1, 'standing on does not buy twice');
  D.done('dwell');
});

family('cats: exclusive claims, caps, waiting at a full stand, naps, freed claims', function () {
  for (const bp of [0, 1]) {
    const cap = C.cats.hauler.stackCap[bp];
    const W = world({ seed: 80 + bp, save: mkSave({ levels: { haulerCat: 4, catBackpacks: bp, leverCat: 1, bushierTree: 1, signboard: 1 } }) });
    W.putOn('away'); let top = 0, dup = 0;
    W.run(60 * 120, null, () => {
      const t = W.s.cats.filter(c => c.target >= 0).map(c => c.target);
      if (new Set(t).size !== t.length) dup++;
      for (const c of W.s.cats) top = Math.max(top, c.stack.length);
    });
    ok(dup === 0, 'two cats never claim one fruit (Backpacks ' + bp + ')');
    ok(top <= cap && top >= Math.min(cap, 4), 'hauler stacks reach at most ' + cap + ' (' + top + ')');
    ok(W.s.tally.fruitSold > 20, 'the cats alone harvest, carry and sell (' + W.s.tally.fruitSold + ' sold in 2 min)');
    W.done('haulers');
  }
  const F = world({ seed: 83, tweak: K => { K.stand.customerInterval = [9999, 9999]; K.stand.startWaiting = 0; }, save: mkSave({ levels: { haulerCat: 3, leverCat: 1 }, stock: Array(15).fill(0) }) });
  F.putOn('away'); F.run(60 * 60);
  const st = F.s.cats.filter(c => c.role === 'hauler').map(c => c.state);
  ok(st.every(x => x === 'wait') && F.s.stand.stock.length === 15, 'haulers wait with their fruit at a full stand (' + st + ')');
  F.done('full stand');
  const N = world({ seed: 84, save: mkSave({ levels: { haulerCat: 2 } }) }); N.putOn('away'); N.run(60 * 20);
  ok(N.s.cats.every(c => c.state === 'nap'), 'haulers nap when there is nothing to do');
  N.done('nap');
  const P = world({ seed: 85, save: mkSave({ levels: { haulerCat: 1 } }) });
  P.putOn('spot'); P.until(() => P.s.cats[0].target >= 0, 60 * 60);
  const id = P.s.cats[0].target, f = P.s.fruits.find(x => x.alive && x.id === id);
  ok(!!f, 'a hauler claims a fruit');
  if (f) { P.put(f.x, f.y); P.run(30); ok(P.s.cats[0].target !== id, 'a fruit the player takes frees the claim'); }
  P.done('freed claim');
});

family('guide: the first trip, and the first pad as soon as it is affordable', function () {
  for (const seed of [1037, 5, 6]) {
    const W = world({ seed }), bot = W.F.Bot.create({ seed }), v = { x: 0, y: 0 }, kinds = [];
    W.run(60 * 60, () => { W.F.Bot.move(bot, W.s, v); return v; }, () => { const g = W.s.guide, k = g.on ? g.kind : 'off'; if (kinds[kinds.length - 1] !== k) kinds.push(k); return W.s.flags.firstPurchase; });
    const at = k => kinds.indexOf(k);
    ok(at('spin') === 0 && at('delivery') > 0 && at('mat') > at('delivery') && at('pad') > at('mat'), 'seed ' + seed + ': spin -> (drop) -> delivery -> mat -> pad (' + kinds.join(' ') + ')');
    W.done('guide');
  }
  const G = world({ seed: 90, save: mkSave({ balance: 15, coinsEarned: 15 }) });
  G.putOn('away'); G.run(3);
  ok(G.s.guide.on && G.s.guide.kind === 'pad' && G.s.guide.pad === C.padIndex.biggerBasket, 'the arrow points at the first pad');
  const H = world({ seed: 91, save: mkSave({ first: 3 }) }); H.putOn('away'); H.run(60 * 10);
  ok(H.s.guide.on, 'the arrow returns after ' + C.guide.idleReturn + ' s without progress');
  const J = world({ seed: 92, save: mkSave({ first: 4 }) }); J.putOn('away'); J.run(60 * 20);
  ok(!J.s.guide.on, 'the arrow never returns once a cat is hired');
});

family('finale: Golden Tree, mega Jackpot, end card, the game goes on', function () {
  const W = world({ seed: 100, save: mkSave({ first: 24, balance: 1200, stock: [0, 1, 2] }) });
  W.putOn('goldenTree'); W.run(W.S(C.padRules.dwell) + 2); W.putOn('away');
  ok(W.untilEvent('finaleStart', 120), 'the Golden Tree starts the finale');
  const jp = W.untilEvent('jackpot', 60 * 12, null, () => W.s.spin.mega);
  ok(jp && W.s.spin.total === 12 * W.s.eff.q * C.finale.megaMult, 'the mega Jackpot drops ' + 12 * W.s.eff.q * C.finale.megaMult + ' fruit (' + W.s.spin.total + ')');
  ok(W.untilEvent('finaleCard', 60 * 12), 'the end card is called for');
  const spins = W.s.tally.spins, sold = W.s.tally.fruitSold;
  W.run(60 * 60);
  ok(W.s.tally.spins > spins + 10 && W.s.tally.fruitSold > sold && W.count('finaleCard') === 1 && W.count('finaleStart') === 1, 'the game runs on after the finale');
  W.done('finale');
});

family('save round trip: at many moments of a game', function () {
  const W = world({ seed: 110, keep: false }), bot = W.F.Bot.create({ seed: 110 }), v = { x: 0, y: 0 };
  W.checkEvery = 60; let n = 0, bad = '';
  for (let k = 0; k < 14 * 6 && !bad; k++) {
    W.run(600 + (k * 37) % 60, () => { W.F.Bot.move(bot, W.s, v); return v; });
    const a = W.s, sv = JSON.parse(JSON.stringify(W.F.Sim.toSave(a))), b = W.F.Sim.create({ seed: 7, save: sv }), c = W.F.Sim.check(b);
    const paying = a.pads.filter(p => p.state === 'paying').reduce((t, p) => t + p.cost, 0);
    n++;
    if (c.length) bad = c[0];
    else if (b.boughtCount !== a.boughtCount || b.balance !== a.balance + a.matValue + paying || b.step !== a.step) bad = 'purchases, balance or time differ at step ' + a.step;
    else if (b.unlocked.join() !== a.unlocked.join() || b.stand.stock.join() !== a.stand.stock.join()) bad = 'fruit knowledge or stock differ at step ' + a.step;
    else if (b.eff.stackCap !== a.eff.stackCap || b.cats.length !== a.cats.length) bad = 'effects or cats differ at step ' + a.step;
    else for (let i = 0; i < 120 && !bad; i++) { W.F.Sim.step(b, W.zero); if (i % 30 === 29) { const d = W.F.Sim.check(b); if (d.length) bad = d[0]; } }
  }
  ok(!bad, n + ' saves load, keep everything and play on: ' + bad);
  ok(W.s.finale.started, 'the saves cover the whole game including the finale');
  W.done('save');
  for (const junk of [{}, { v: 1 }, { v: 1, bought: 'x', balance: -5, stock: [99, 'a'] }, { v: 1, balance: NaN, bought: [], stock: null }]) {
    let res = '';
    try { const s = FTS.Sim.create({ seed: 1, save: junk }); const c = FTS.Sim.check(s); if (c.length) res = c[0]; } catch (e) { res = 'threw ' + e.message; }
    ok(!res, 'a broken save gives a sound game: ' + JSON.stringify(junk) + ' ' + res);
  }
});

family('stress fill: every cap full and consistent', function () {
  const s = FTS.Sim.create({ seed: 120 }); FTS.Sim.stress(s);
  ok(FTS.Sim.check(s).length === 0, 'check() after stress: ' + FTS.Sim.check(s)[0]);
  ok(s.coinsAlive === C.coins.maxObjects && s.player.stack.length === s.eff.stackCap && s.stand.stock.length === s.eff.storageCap && s.cats.length === 6 && s.tree.out >= s.eff.groundCap, 'coins, stack, stand, cats and ground are full');
  let bad = ''; const t0 = process.hrtime.bigint();
  for (let i = 0; i < 6000 && !bad; i++) { FTS.Sim.step(s, { x: 0, y: 0 }); if (i % 100 === 0) bad = FTS.Sim.check(s)[0] || ''; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 6;
  console.log('      late game: ' + ms.toFixed(2) + ' ms per 1000 steps');
  ok(!bad && ms < 200, 'the full game runs on cleanly and fast (' + ms.toFixed(1) + ' ms per 1000 steps) ' + bad);
});

family('robustness: no input, random walk, parked players', function () {
  const full = mkSave({ first: 24, balance: 600 }), mid = mkSave({ first: 12, balance: 300 });
  const run = (name, o, input, minutes, prep) => {
    const W = world(Object.assign({ keep: false }, o)); W.checkEvery = 5;
    if (prep) prep(W);
    W.run(60 * 60 * minutes, input);
    W.done(name);
  };
  run('20 min without input, new game', { seed: 130 }, null, 20);
  run('10 min without input, late game', { seed: 131, save: full }, null, 10);
  for (let k = 0; k < 4; k++) {
    const rng = FTS.RNG.create(900 + k), v = { x: 0, y: 0 };
    const walk = i => { if (i % 23 === 0) { v.x = FTS.RNG.range(rng, -1, 1); v.y = FTS.RNG.range(rng, -1, 1); } return v; };
    run('random walk ' + k, { seed: 140 + k, save: [null, mid, full, mid][k] }, walk, k === 0 ? 20 : 7);
  }
  // fast zigzag over the edges of every zone
  const L = C.layout, spots = [L.spinSpot, L.stand.deliveryPoint, L.stand.matPoint, { x: 6.4, y: 4.5 }, { x: 11.1, y: 6.9 }, { x: 2.6, y: 5 }, { x: 6, y: 11 }];
  let ti = 0;
  run('zigzag between zone edges', { seed: 150, save: mid }, (i, W) => {
    const t = spots[ti % spots.length], p = W.s.player, dx = t.x - p.x, dy = t.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
    if (d < 0.7 || i % 240 === 0) ti++;
    return { x: dx / d * (i % 7 < 5 ? 1 : -1), y: dy / d * (i % 11 < 8 ? 1 : -1) };
  }, 10);
  for (const at of ['spot', 'delivery', 'mat', 'newFruits']) run('parked on ' + at, { seed: 160, save: at === 'newFruits' ? mkSave({ first: 2, balance: 2000 }) : mid }, null, 5, W => W.putOn(at));
});

//__FAMILIES__

function finish() {
  console.log('\n' + passes + ' checks passed, ' + failures + ' failed' +
    (FTS.Sim.STUB || FTS.Bot.STUB ? '  (rules not implemented: playthrough tests skipped)' : ''));
  process.exit(failures ? 1 : 0);
}

// ===========================================================================
// run parts 4 and 5
// ===========================================================================
section('4. bot playthroughs');
if (FTS.Sim.STUB || FTS.Bot.STUB) {
  console.log('  RULES NOT IMPLEMENTED: ' + [FTS.Sim.STUB ? 'FTS.Sim' : '', FTS.Bot.STUB ? 'FTS.Bot' : ''].filter(Boolean).join(' and ') +
    ' still a stub. Pacing, conservation-under-play, careless-bot, determinism and the rule checks are skipped.');
  finish();
} else {
  const T0 = Date.now();
  if (args.only === undefined || args.only === 'play') runPlaythroughs();
  else console.log('  skipped (--only=' + args.only + ')');
  if (args.only === undefined || args.only === 'rules') runRules();
  console.log('\n  total run time of parts 4 and 5: ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s');
  finish();
}

#!/usr/bin/env node
/* ==========================================================================
 * test/sim.test.js — the headless test of GDD §17.
 *
 *   node test/sim.test.js                 full run (10 seeds x 20 game minutes)
 *   node test/sim.test.js --seeds=3       fewer seeds (quick look while tuning)
 *   node test/sim.test.js --minutes=14    shorter games
 *   node test/sim.test.js --verbose       print every purchase time per seed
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
section('4. bot playthroughs');
if (FTS.Sim.STUB || FTS.Bot.STUB) {
  console.log('  RULES NOT IMPLEMENTED: ' + [FTS.Sim.STUB ? 'FTS.Sim' : '', FTS.Bot.STUB ? 'FTS.Bot' : ''].filter(Boolean).join(' and ') +
    ' still a stub. Pacing, conservation-under-play, careless-bot and determinism runs are skipped.');
  finish();
} else {
  runPlaythroughs();
  finish();
}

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

  // ---- careless bot ----
  const careless = [];
  for (let i = 0; i < seeds; i++) careless.push(play(2000 + i * 41, minutes, true, 30));
  const cMed = median(careless.map(r => r.stats.milestones.goldenTree));
  console.log('  careless bot: Golden Tree median ' + clock(cMed) + '  (' + careless.map(r => clock(r.stats.milestones.goldenTree)).join(' ') + ')');
  careless.forEach((r, i) => ok(r.problems.length === 0, 'careless seed ' + (2000 + i * 41) + ' conservation / sanity: ' + r.problems[0]));
  ok(cMed != null && cMed <= 1080, 'careless bot reaches the Golden Tree by 18:00 (median ' + clock(cMed) + ')');

  // ---- determinism ----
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

function finish() {
  console.log('\n' + passes + ' checks passed, ' + failures + ' failed' +
    (FTS.Sim.STUB || FTS.Bot.STUB ? '  (rules not implemented: playthrough tests skipped)' : ''));
  process.exit(failures ? 1 : 0);
}

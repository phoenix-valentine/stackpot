/* ==========================================================================
 * src/bot.js  —  FTS.Bot: the test player of GDD §16.
 * Owner: sim agent.   Sim-side file (runs in the browser AND under Node).
 *
 * The bot plays with the same input a person has: one movement vector per
 * step. It READS the state and never changes it; everything it remembers is
 * in its own bot object (plain data), so many bots can play many games inside
 * one module instance.
 *
 * What it heads for, the first that applies (GDD §16, CONTRACT D.4):
 *   0  a pad that is taking its payment: it stays on it until the upgrade lands;
 *      a stack that is being unloaded right now is emptied first
 *   1  the cheapest open pad, when the balance covers it
 *   2  the coin mat, when the coins there would make that pad affordable, or
 *      no pad has opened yet
 *   3  the delivery zone, when the stack is full (and until it is empty)
 *   4  the spin spot, when the tree is ready for a pull
 *   5  the nearest ground fruit nobody has claimed
 *   6  nothing left to pick up: with fruit on its head and none about to land
 *      it delivers the partial stack; otherwise it waits on the spin spot
 *
 * The careless bot (GDD §14, §17) stands still 35 % of the time, in stretches
 * of a few seconds drawn from bot.rng, and otherwise plays exactly the same.
 * The focused bot never draws a random number.
 *
 * API
 *   FTS.Bot.create(opts) -> bot           opts: { careless: bool, seed: number }
 *   FTS.Bot.move(bot, state, out) -> out  writes out.x, out.y (length 0..1)
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, RNG = FTS.RNG;

  // The bot's own numbers (no GDD numbers; kept with the config, CONTRACT A.6).
  var TUNE = C.botTune = {
    idleShare: 0.35,       // careless: share of the time it stands still (GDD §14)
    idleMin: 2.0,          // s, careless: an idle stretch lasts idleMin..idleMax
    idleMax: 5.0,
    arrive: 0.08,          // u: this close to a point is "there"
    slow: 0.3,             // u: it eases off inside this distance (an analog stick does the same)
    spotInside: 0.3,       // u from the spin spot centre: comfortably inside the ring
    padInside: 0.25,       // u from a pad centre: comfortably on the plate
    stepOff: 0.2,          // u beyond the plate edge it walks to buy the next level of the same pad
    reachMargin: 0.35,     // u inside the pickup radius: fruit this close hops on without more walking
    zoneInside: 0.15,      // u inside a zone's edge before it counts on being in the zone
    helpAt: 0.5,           // with the Lever Cat at work: it goes carrying when this share of its stack cap lies unclaimed
    backMargin: 0.2        // s of slack when it times its way back to the spot for the next pull
  };

  // SCRATCH — completely rewritten before each use, carries nothing from call to call.
  var way = { x: 0, y: 0 };

  var Bot = {
    STUB: false,

    create: function (opts) {
      opts = opts || {};
      var bot = {
        careless: !!opts.careless,
        rng: RNG.create(opts.seed != null ? opts.seed : 1),
        target: { kind: 'none', x: 0, y: 0, pad: -1 },   // what it is heading for (shown by ?debug=1)
        idleUntil: 0,          // careless: it stands still until this step ...
        playUntil: 0,          // ... then plays until this one
        delivering: false,     // on its way to the stand, until the stack is empty
        helping: false         // with the Lever Cat at work: carrying a pile instead of pulling
      };
      if (bot.careless) bot.playUntil = U.steps(playStretch(bot));
      return bot;
    },

    /** Movement vector for this step. Never changes the state. */
    move: function (bot, state, out) {
      out = out || { x: 0, y: 0 };
      out.x = 0; out.y = 0;
      var t = bot.target;
      if (bot.careless) {
        if (state.step >= bot.playUntil) {               // a play stretch is over: idle, then play again
          bot.idleUntil = state.step + U.steps(RNG.range(bot.rng, TUNE.idleMin, TUNE.idleMax));
          bot.playUntil = bot.idleUntil + U.steps(playStretch(bot));
        }
        if (state.step < bot.idleUntil) { t.kind = 'idle'; t.x = state.player.x; t.y = state.player.y; t.pad = -1; return out; }
      }
      decide(bot, state);
      steer(bot, state, out);
      return out;
    }
  };

  /** Length of a play stretch (s) so that idle stretches make up idleShare of the time on average. */
  function playStretch(bot) {
    var mean = (TUNE.idleMin + TUNE.idleMax) / 2 * (1 - TUNE.idleShare) / TUNE.idleShare;
    return RNG.range(bot.rng, mean * 0.55, mean * 1.45);
  }

  function aim(bot, kind, x, y, pad) {
    var t = bot.target;
    t.kind = kind; t.x = x; t.y = y; t.pad = pad;
  }

  /** Chooses bot.target. Kinds: pad, stepOff, mat, delivery, spin, fruit, wait. */
  function decide(bot, state) {
    var p = state.player, eff = state.eff, pads = state.pads, L = C.layout, Ls = L.stand, i, pad;
    var R = C.padRules.radius;

    // 0a. a pad that is taking its payment: stay until the upgrade lands
    for (i = 0; i < pads.length; i++) {
      pad = pads[i];
      if (pad.state === 'paying' && U.dist2(p.x, p.y, pad.x, pad.y) <= R * R) { aim(bot, 'pad', pad.x, pad.y, i); return; }
    }
    if (p.stack.length === 0) bot.delivering = false;
    else if (p.stack.length >= eff.stackCap) bot.delivering = true;

    // 0b. in the middle of unloading: empty the stack first (a second or two)
    if (p.inDelivery && p.stack.length > 0 && !p.blocked) { aim(bot, 'delivery', p.x, p.y, -1); return; }

    // 1. the cheapest open pad, when the balance covers it (costs never decrease along the order)
    var cheapest = -1;
    for (i = 0; i < pads.length; i++) {
      if (pads[i].state === 'open' && (cheapest < 0 || pads[i].purchase < pads[cheapest].purchase)) cheapest = i;
    }
    if (cheapest >= 0 && state.balance >= pads[cheapest].cost) {
      pad = pads[cheapest];
      aim(bot, pad.needStepOff ? 'stepOff' : 'pad', pad.x, pad.y, cheapest);
      return;
    }

    // 2. the coin mat: when its coins would make that pad affordable, or before any pad exists.
    //    Once the Cashier Cat sits at the till it brings the coins within 3 s: no trip needed.
    if (state.matValue > 0) {
      var worth = !state.flags.firstCoins ||
                  (cheapest >= 0 && state.balance + state.matValue >= pads[cheapest].cost && !cashierAtWork(state));
      if (worth) { aim(bot, 'mat', Ls.matPoint.x, Ls.matPoint.y, -1); return; }
    }

    // 3. the delivery zone, with a full stack (and until the stack is empty)
    if (bot.delivering) { aim(bot, 'delivery', Ls.deliveryPoint.x, Ls.deliveryPoint.y, -1); return; }

    // 4. the spin spot, when the tree is ready for a pull
    var tree = state.tree, sp = state.spin, spot = L.spinSpot;
    if (tree.ready && !tree.paused && !state.finale.megaPending) { aim(bot, 'spin', spot.x, spot.y, -1); return; }

    // 5. ground fruit that no cat has claimed
    var fruits = state.fruits, free = eff.stackCap - p.stack.length, hz = C.sim.hz, f, d2, d;
    var reach = C.player.pickupRadius - TUNE.reachMargin, reach2 = reach * reach;
    var ground = 0, loose = 0, inReach = 0, best = null, bd = 1e18;
    for (i = 0; i < fruits.length; i++) {
      f = fruits[i];
      if (!f.alive || f.state !== 'ground') continue;
      ground++;
      if (f.claimedBy === 0) loose++;
      d2 = U.dist2(p.x, p.y, f.x, f.y);
      if (d2 <= reach2) { inReach++; continue; }         // it hops on by itself (claimed or not)
      if (f.claimedBy === 0 && d2 < bd) { bd = d2; best = f; }
    }
    // With the Lever Cat at work and haulers hired the tree and the carrying run by themselves. The bot's
    // own pull is then worth +50 % harvest, so it stays on the spot and goes carrying only when a pile
    // has built up that the haulers are not keeping up with (and until that pile is gone).
    var pullMode = eff.haulers > 0 && leverCatAtWork(state);
    if (!pullMode || loose === 0) bot.helping = false;
    else if (tree.paused || loose >= eff.stackCap * TUNE.helpAt) bot.helping = true;
    // Without the Lever Cat the next pull is the bot's own business: while the fruit lying around would
    // not fill its stack anyway, it is back on the spot when the running spin ends.
    var tight = !pullMode && sp.active && loose < free;
    var budget = tight ? ((sp.endStep - state.step) / hz - TUNE.backMargin) * eff.playerSpeed : 0;   // u it may still walk
    if (free > 0) {
      if (inReach >= free || inReach >= 2 || (inReach > 0 && !best)) {
        // fruit within reach hops on, one every pickupInterval: stand for it (if the lever can wait)
        if (!tight || U.dist(p.x, p.y, spot.x, spot.y) + C.player.pickupInterval * eff.playerSpeed <= budget) { aim(bot, 'wait', p.x, p.y, -1); return; }
      } else if (best && (!pullMode || bot.helping)) {
        if (tight) {
          // the nearest fruit it can fetch and still be back in time
          best = null; bd = 1e18;
          for (i = 0; i < fruits.length; i++) {
            f = fruits[i];
            if (!f.alive || f.state !== 'ground' || f.claimedBy !== 0) continue;
            d2 = U.dist2(p.x, p.y, f.x, f.y);
            if (d2 <= reach2 || d2 >= bd) continue;
            d = Math.sqrt(d2) - reach;                   // it is picked up from `reach` away
            if (d + U.dist(f.x, f.y, spot.x, spot.y) <= budget) { bd = d2; best = f; }
          }
        }
        if (best) { aim(bot, 'fruit', best.x, best.y, -1); return; }
      }
    }

    // 6. nothing to pick up. With fruit on its head and a tree that cannot be pulled (paused by the
    //    ground cap) nothing else is useful: deliver the partial stack. Otherwise: the spin spot.
    if (p.stack.length > 0 && tree.paused) {
      bot.delivering = true;
      aim(bot, 'delivery', Ls.deliveryPoint.x, Ls.deliveryPoint.y, -1);
      return;
    }
    aim(bot, 'spin', spot.x, spot.y, -1);
  }

  function leverCatAtWork(state) {
    if (!state.eff.leverCat) return false;
    for (var i = 0; i < state.cats.length; i++) {
      if (state.cats[i].role === 'lever') return state.cats[i].state !== 'intro';
    }
    return false;
  }

  function cashierAtWork(state) {
    if (!state.eff.cashierCat) return false;
    for (var i = 0; i < state.cats.length; i++) {
      if (state.cats[i].role === 'cashier') return state.cats[i].state !== 'intro';
    }
    return false;
  }

  /** Turns bot.target into a movement vector (round the trunk and the stand, easing off on arrival). */
  function steer(bot, state, out) {
    var p = state.player, t = bot.target, L = C.layout, tol = TUNE.arrive, d;
    switch (t.kind) {
      case 'wait': return;
      case 'delivery':
        if (t.x === p.x && t.y === p.y) return;                       // unloading: stand
        // the zone itself is the goal: once well inside, stand and unload
        var z = L.stand.delivery, e = TUNE.zoneInside;
        if (p.x >= z.x0 + e && p.x <= z.x1 - e && p.y >= z.y0 + e && p.y <= z.y1 - e) return;
        break;
      case 'mat':
        var m = L.stand.mat;
        if (p.x >= m.x0 + TUNE.zoneInside && p.x <= m.x1 - TUNE.zoneInside &&
            p.y >= m.y0 + TUNE.zoneInside && p.y <= m.y1 - TUNE.zoneInside) return;
        break;
      case 'spin': tol = TUNE.spotInside; break;
      case 'pad': tol = TUNE.padInside; break;
      case 'stepOff':
        // leave the plate (toward the middle of the yard), so that the next level can be bought
        d = U.dist(p.x, p.y, t.x, t.y);
        if (d > C.padRules.radius + TUNE.stepOff) return;
        var cx = (L.walk.x0 + L.walk.x1) / 2 - t.x, cy = (L.walk.y0 + L.walk.y1) / 2 - t.y, cl = Math.sqrt(cx * cx + cy * cy);
        if (cl > 0) { out.x = cx / cl; out.y = cy / cl; }
        return;
      case 'fruit': tol = 0; break;                                   // it is picked up on the way
    }
    FTS.Sim.route(p.x, p.y, t.x, t.y, C.player.radius, state.eff.standSolid, way);
    var last = way.x === t.x && way.y === t.y;
    var dx = way.x - p.x, dy = way.y - p.y;
    d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6 || (last && d <= tol)) return;
    var k = last && tol > 0 && d < TUNE.slow ? d / TUNE.slow : 1;      // ease off on arrival
    if (k < 0.2) k = 0.2;
    out.x = dx / d * k; out.y = dy / d * k;
  }

  FTS.Bot = Bot;

})(FTS);

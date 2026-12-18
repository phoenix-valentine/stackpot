/* ==========================================================================
 * src/demo.js  —  FTS.Demo: a made-up busy scene and one sample of every event.
 * Owner: architect.   Pure data code (runs in the browser and under Node).
 *
 * WHY: render, fx, hud and audio are built in parallel with the simulation.
 * Until the real rules exist they need something to look at and listen to.
 *   index.html?demo=1        boots into Demo.fill(state) with the sim FROZEN
 *   __game.demo()            the same, from the console
 *   __game.emit('jackpot')   pushes Demo.event('jackpot', state) through
 *                            Audio / View / Fx / Hud .onEvents
 *   __game.emit('fruitCollect', { who: 1 })   with overrides
 * The scene is written ONLY with fields of the documented state shape
 * (CONTRACT B) and passes FTS.Sim.check() — the headless test asserts that, so
 * this file doubles as an executable example of the contract.
 * It is not part of the game rules. Harmless in the shipped file.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, RNG = FTS.RNG;

  var Demo = {
    BOUGHT: 17,       // purchases 1..17 are bought in the demo scene (through Cat Backpacks)

    /** Overwrite a fresh state with a busy mid-game scene at 7:00. Returns the state. */
    fill: function (state) {
      var r = RNG.create(777), L = C.layout, T = state.tally, i, t;
      var hz = C.sim.hz;
      state.step = 7 * 60 * hz;

      // ---- purchases -------------------------------------------------------------
      for (i = 0; i < Demo.BOUGHT; i++) {
        var pu = C.purchases[i];
        state.bought[i] = true;
        state.levels[pu.padIndex] = pu.level;
        T.coinsSpent += pu.cost;
        state.stats.purchaseStep[i] = Math.round((i + 1) * state.step / (Demo.BOUGHT + 1));
      }
      state.boughtCount = Demo.BOUGHT;
      state.stats.lastPurchaseStep = state.stats.purchaseStep[Demo.BOUGHT - 1];
      state.stats.longestGapSteps = 40 * hz;
      state.eff = FTS.Sim.computeEff(state.levels);
      var eff = state.eff;

      // ---- unlocked fruit ----------------------------------------------------------
      var pool = [];
      for (t = 0; t < C.fruits.length; t++) {
        var un = C.fruits[t].unlock;
        state.unlocked[t] = un.by === 'start' || un.by === 'spin' || (un.by === 'newFruits' && un.level <= state.levels[C.padIndex.newFruits]);
        state.seen[t] = state.unlocked[t] && C.fruits[t].id !== 'sugarApple';   // one fruit still undiscovered
        if (state.unlocked[t]) pool.push(t);
      }
      function anyFruit() {
        var rar = RNG.weighted(r, [60, 25, 12, 6].slice(0, eff.rarities));
        return RNG.pick(r, C.fruitsByRarity[rar]);
      }

      // ---- pads: the 3 lowest unbought purchases are open --------------------------
      var open = {}, n = 0;
      for (i = 0; i < C.purchases.length && n < C.padRules.openAtOnce; i++) {
        if (state.bought[i]) continue;
        var q = C.purchases[i];
        if (state.levels[q.padIndex] !== q.level - 1) continue;      // previous level not bought yet
        if (q.pad === 'goldenTree') continue;
        if (open[q.padIndex] != null) continue;
        open[q.padIndex] = i; n++;
      }
      for (i = 0; i < state.pads.length; i++) {
        var pad = state.pads[i];
        pad.level = state.levels[i];
        if (open[i] != null) {
          pad.state = 'open'; pad.purchase = open[i]; pad.cost = C.purchases[open[i]].cost;
          pad.openedStep = state.step - 2 * hz;
        } else if (pad.level >= pad.maxLevel) { pad.state = 'done'; pad.openedStep = 100; }
        else if (pad.level > 0) { pad.state = 'sunk'; pad.openedStep = 100; }
        else pad.state = 'hidden';
      }

      // ---- coins -------------------------------------------------------------------
      state.balance = 315;
      var values = [1, 3, 3, 8, 8, 12, 20, 20, 40, 60, 120, 3, 1, 9];
      for (i = 0; i < values.length; i++) {
        state.coins.push({
          id: state.nextId++, alive: true, value: values[i],
          kind: values[i] >= C.coins.sackAt ? 2 : (values[i] >= C.coins.stackAt ? 1 : 0),
          x: RNG.range(r, L.stand.mat.x0 + 0.2, L.stand.mat.x1 - 0.2),
          y: RNG.range(r, L.stand.mat.y0 + 0.2, L.stand.mat.y1 - 0.2),
          bornStep: state.step - i * 20
        });
        state.matValue += values[i];
      }
      state.coinsAlive = values.length;

      // ---- the player with a stack ---------------------------------------------------
      var p = state.player;
      p.x = p.px = 7.7; p.y = p.py = 7.6; p.faceX = -0.6; p.faceY = 0.8; p.moving = true; p.vx = -1.7; p.vy = 2.2;
      for (i = 0; i < 9; i++) { t = anyFruit(); p.stack.push(t); T.produced[t]++; T.fruitProduced++; }
      p.streak = 3; p.lastPickStep = state.step - 5;

      // ---- the spin in progress: a Pair, fruit growing --------------------------------
      var sp = state.spin, a = pool[0], b = pool[pool.length - 1];
      state.tree.ready = false;
      sp.active = true; sp.n = 96; sp.by = 'cat'; sp.stretch = C.spin.catStretch;
      sp.cycleSteps = U.steps(eff.cycle * sp.stretch);
      sp.leverStep = state.step - Math.round(sp.cycleSteps * 0.72);
      sp.leverEndStep = sp.leverStep + U.steps(C.spin.leverDown * eff.cycle / C.spin.baseCycle * sp.stretch);
      var k = eff.cycle / C.spin.baseCycle * sp.stretch;
      sp.stopStep = [sp.leverStep + U.steps(C.spin.reelStops[0] * k), sp.leverStep + U.steps(C.spin.reelStops[1] * k), sp.leverStep + U.steps(C.spin.reelStops[2] * k)];
      sp.tease = false;
      sp.highlightStep = sp.stopStep[2];
      sp.growStep = sp.highlightStep + U.steps(C.spin.highlight * k);
      sp.detachStep = sp.leverStep + U.steps(C.spin.detachAt * k);
      sp.endStep = sp.leverStep + sp.cycleSteps;
      sp.lastLandStep = sp.detachStep + U.steps(C.spin.fall);      // corrected below from the drops
      sp.outcome = 'pair'; sp.symbols = [a, b, a]; sp.mult = [2, 1, 2]; sp.match = [true, false, true];
      sp.scripted = ''; sp.mega = false;
      sp.total = eff.q * 5;
      var fz = L.tree.fruitZone[eff.treeStage];
      function branch() {
        var ang = RNG.range(r, 0, Math.PI * 2), rad = Math.sqrt(RNG.next(r));
        return { x: fz.cx + Math.cos(ang) * rad * fz.rx, y: fz.cy + Math.sin(ang) * rad * fz.ry };
      }
      function landing() {
        return { x: RNG.range(r, eff.drop.x0, eff.drop.x1), y: RNG.range(r, eff.drop.y0, eff.drop.y1) };
      }
      function addFruit(type, st, extra) {
        var br = branch(), ld = landing();
        var f = {
          id: state.nextId++, alive: true, type: type, state: st, reel: 0, spin: sp.n, i: 0, wave: 0,
          n: sp.total, pulledBy: 'cat',
          bx: br.x, by: br.y, x: ld.x, y: ld.y,
          growStep: state.step - 200, detachStep: state.step - 100, landStep: state.step - 70, claimedBy: 0
        };
        for (var key in extra) f[key] = extra[key];
        state.fruits.push(f); state.fruitsAlive++;
        T.produced[type]++; T.fruitProduced++;
        if (st === 'grow') state.tree.growing++; else state.tree.out++;
        return f;
      }
      sp.drops = [];
      var spreadSteps = U.steps(C.spin.detachSpread * k);
      for (i = 0; i < sp.total; i++) {
        var reel = i % 5 < 2 ? 0 : (i % 5 < 4 ? 2 : 1), type = sp.symbols[reel];
        // grow one per step (all exist by now); detach staggered inside the window of CONTRACT B.4
        var gs = sp.growStep + i, ds = Math.min(sp.detachStep + Math.floor(i * spreadSteps / sp.total), sp.endStep - 1);
        var f = addFruit(type, 'grow', { reel: reel, i: i, growStep: gs, detachStep: ds, landStep: ds + U.steps(C.spin.fall) });
        sp.drops.push({ type: type, reel: reel, bx: f.bx, by: f.by, x: f.x, y: f.y, growStep: gs, detachStep: ds, landStep: f.landStep, wave: 0, id: f.id });
      }
      sp.nextGrow = sp.total;
      for (i = 0; i < sp.drops.length; i++) if (sp.drops[i].landStep > sp.lastLandStep) sp.lastLandStep = sp.drops[i].landStep;

      // ---- fruit in the air and on the ground ------------------------------------------
      for (i = 0; i < 4; i++) addFruit(anyFruit(), 'fall', { spin: sp.n - 1, i: i, detachStep: state.step - 12, landStep: state.step + 18 });
      var ground = [];
      for (i = 0; i < 38; i++) ground.push(addFruit(anyFruit(), 'ground', { spin: sp.n - 1 - (i % 6), i: i }));

      // ---- the stand -------------------------------------------------------------------
      for (i = 0; i < 27; i++) { t = anyFruit(); state.stand.stock.push(t); T.produced[t]++; T.fruitProduced++; }
      state.stand.seq = 143;

      // ---- cats ------------------------------------------------------------------------
      function cat(role, coat, num, x, y, st, extra) {
        var c = {
          id: state.cats.length + 1, role: role, coat: coat, n: num,
          x: x, y: y, px: x, py: y, faceX: 1, faceY: 1,
          state: st, stateStep: state.step - 90, hiredStep: 1000 * (state.cats.length + 1),
          stack: [], target: -1, tx: x, ty: y, wp: 0, cd: 0, unloadN: 0
        };
        for (var key in extra) c[key] = extra[key];
        state.cats.push(c);
        return c;
      }
      function carry(c, count) { for (var j = 0; j < count; j++) { var ft = anyFruit(); c.stack.push(ft); T.produced[ft]++; T.fruitProduced++; } }
      var h1 = cat('hauler', C.cats.haulerCoats[0], 0, ground[3].x + 0.6, ground[3].y - 0.3, 'seek', { target: ground[3].id, tx: ground[3].x, ty: ground[3].y, faceX: -1 });
      ground[3].claimedBy = h1.id; carry(h1, 3);
      cat('lever', C.cats.leverCoat, 0, L.cats.leverPost.x, L.cats.leverPost.y, 'sit', { faceX: 1 });   // faces the lever (east)
      var h2 = cat('hauler', C.cats.haulerCoats[1], 1, 6.4, 8.9, 'deliver', { tx: L.stand.deliverySlots[1].x, ty: L.stand.deliverySlots[1].y, faceX: -1 });
      carry(h2, eff.haulerCap);
      cat('hauler', C.cats.haulerCoats[2], 2, L.cats.napSlots[2].x, L.cats.napSlots[2].y, 'nap', {});
      cat('cashier', C.cats.cashierCoat, 0, L.cats.cashierPost.x, L.cats.cashierPost.y, 'sit', { cd: 70, faceY: -1 });

      // ---- customers ----------------------------------------------------------------------
      var ct = L.stand.counters[0];
      state.customers.length = 0; state.customersAlive = 0; state.counters[0].queue.length = 0;
      function customer(st, slot, x, y, basket, extra) {
        var c = {
          id: state.nextId++, alive: true, look: RNG.int(r, C.stand.customerLooks), counter: 0, state: st, slot: slot,
          x: x, y: y, px: x, py: y, faceX: 1, basket: basket, value: 0, wp: 0, want: 0, took: basket.length, nextTakeStep: -1
        };
        for (var j = 0; j < basket.length; j++) { c.value += C.fruits[basket[j]].value; T.produced[basket[j]]++; T.fruitProduced++; T.sold[basket[j]]++; T.fruitSold++; }
        for (var key in extra) c[key] = extra[key];
        state.customers.push(c); state.customersAlive++;
        if (st !== 'leave') state.counters[0].queue.push(c.id);
        return c;
      }
      var serving = customer('serve', 0, ct.slots[0].x, ct.slots[0].y, [anyFruit(), anyFruit(), anyFruit()], { want: eff.basket, nextTakeStep: state.step + 6 });
      state.counters[0].servingId = serving.id; state.counters[0].serveEndStep = state.step + 30;
      customer('queue', 1, ct.slots[1].x, ct.slots[1].y, [], {});
      customer('queue', 2, ct.slots[2].x, ct.slots[2].y, [], {});
      customer('walkIn', 3, 0.4, ct.spawn.y, [], {});
      var full = []; for (i = 0; i < eff.basket; i++) full.push(anyFruit());
      customer('leave', -1, 1.6, ct.exit.y, full, { faceX: -1, wp: 1 });
      state.counters[0].nextArrivalStep = state.step + 55;

      // ---- tallies so that check() holds ---------------------------------------------------
      // some earlier sales
      for (t = 0; t < C.fruits.length; t++) if (state.unlocked[t]) { var s0 = 12 + RNG.int(r, 40); T.produced[t] += s0; T.sold[t] += s0; T.fruitProduced += s0; T.fruitSold += s0; }
      T.spins = sp.n; T.pairs = 29; T.jackpots = 6; T.standards = sp.n - 35;
      T.coinsEarned = state.balance + state.matValue + T.coinsSpent;      // nothing granted
      T.coinsCollected = state.balance + T.coinsSpent;
      T.pickups = 400; T.unloads = 380; T.customersServed = 120;

      // ---- flags, guide, statistics -----------------------------------------------------------
      state.flags.firstCoins = state.flags.firstPurchase = state.flags.firstCat = state.flags.jackpotSeen = true;
      state.guide.on = false; state.guide.kind = 'none'; state.guide.lastProgressStep = state.step - 20;
      var ms = state.stats.milestones;
      ms.firstSpin = 150; ms.firstSale = 13 * hz; ms.firstUpgrade = 34 * hz; ms.firstJackpot = 36 * hz; ms.uncommon = 80 * hz;
      ms.firstHauler = 112 * hz; ms.leverCat = 245 * hz; ms.rare = 330 * hz; ms.haulers3Cashier = 395 * hz; ms.epic = 410 * hz;
      for (i = 0; i < Math.floor(state.step / hz); i++) {
        state.stats.secCoins.push(Math.round(i / 30)); state.stats.secSold.push(i % 3 ? 1 : 0); state.stats.secMoving.push(4 + Math.round(i / 20));
      }
      state.stats.peaks = { out: 61, coinObjects: 22, customers: 6, moving: 44, stock: 40, carried: 21 };
      return state;
    },

    /**
     * One well-formed sample of an event (valid against FTS.Events.SPEC).
     * fields: optional overrides. Returns null for an unknown name.
     */
    event: function (name, state, fields) {
      var L = C.layout, sp = state.spin, st = state.step, ev = null;
      var f0 = firstAlive(state.fruits), c0 = firstAlive(state.coins), cu = firstAlive(state.customers);
      var type = sp.symbols[0] >= 0 ? sp.symbols[0] : 0, rar = C.fruits[type].rarity;
      var who = 0, d = state.eff.drop, pad = firstOpenPad(state);
      switch (name) {
        case 'spinStart':      ev = { n: sp.n + 1, by: 'player', stretch: 1, cycleSteps: state.eff.cycleSteps, tease: false, mega: false }; break;
        case 'leverPull':      ev = { by: 'player', downSteps: U.steps(C.spin.leverDown) }; break;
        case 'reelStop':       ev = { reel: 0, type: type, rarity: rar, teased: false, last: false, by: 'player' }; break;
        case 'teaseStart':     ev = { steps: U.steps(C.spin.teaseExtra + C.spin.reelStops[2] - C.spin.reelStops[1]), by: 'player' }; break;
        case 'teaseEnd':       ev = { hit: false, by: 'player' }; break;
        case 'spinResult':     ev = { n: sp.n, outcome: 'pair', symbols: [type, type, 1], mult: [2, 2, 1], match: [true, true, false], total: 5 * state.eff.q, by: 'player', mega: false }; break;
        case 'jackpot':        ev = { n: sp.n, type: type, rarity: rar, count: 12 * state.eff.q, short: false, mega: false }; break;
        case 'fruitGrow':      ev = { id: f0 ? f0.id : 1, type: f0 ? f0.type : 0, reel: 0, bx: f0 ? f0.bx : 6.4, by: f0 ? f0.by : 1.4, i: 0, n: 5, detachStep: st + 30, pulledBy: 'player' }; break;
        case 'discovery':      ev = { type: type, rarity: rar }; break;
        case 'fruitDetach':    ev = { id: f0 ? f0.id : 1, type: f0 ? f0.type : 0, bx: f0 ? f0.bx : 6.4, by: f0 ? f0.by : 1.4, x: f0 ? f0.x : 6.5, y: f0 ? f0.y : 6, landStep: st + U.steps(C.spin.fall), wave: 0, fountain: false, pulledBy: 'player' }; break;
        case 'fruitLand':      ev = { id: f0 ? f0.id : 1, type: f0 ? f0.type : 0, x: f0 ? f0.x : 6.5, y: f0 ? f0.y : 6, i: 0, n: 5, pulledBy: 'player' }; break;
        case 'spinEnd':        ev = { n: sp.n }; break;
        case 'treePause':      ev = { out: state.eff.groundCap + 1, cap: state.eff.groundCap }; break;
        case 'treeResume':     ev = {}; break;
        case 'fruitCollect':   ev = { id: f0 ? f0.id : 1, type: f0 ? f0.type : 0, x: (d.x0 + d.x1) / 2, y: (d.y0 + d.y1) / 2, who: who, index: state.player.stack.length, streak: 1 }; break;
        case 'stackFull':      ev = { who: who, cap: state.eff.stackCap }; break;
        case 'fruitUnload':    ev = { type: type, who: who, index: Math.max(0, state.player.stack.length - 1), stock: state.stand.stock.length, seq: state.stand.seq + state.stand.stock.length - 1, k: 0 }; break;
        case 'unloadDone':     ev = { who: who, n: 6 }; break;
        case 'standFull':      ev = { who: who }; break;
        case 'customerSpawn':  ev = { id: 9001, counter: 0, look: 2, x: L.stand.counters[0].spawn.x, y: L.stand.counters[0].spawn.y }; break;
        case 'customerArrive': ev = { id: cu ? cu.id : 9001, counter: 0, slot: 1 }; break;
        case 'serveStart':     ev = { id: cu ? cu.id : 9001, counter: 0, n: state.eff.basket }; break;
        case 'fruitSold':      ev = { type: type, value: C.fruits[type].value, id: cu ? cu.id : 9001, counter: 0, k: 0, seq: state.stand.seq, stock: Math.max(0, state.stand.stock.length - 1) }; break;
        case 'sale':           ev = { id: cu ? cu.id : 9001, counter: 0, value: 24, n: 4, coinCount: 3 }; break;
        case 'customerLeave':  ev = { id: cu ? cu.id : 9001, counter: 0 }; break;
        case 'customerGone':   ev = { id: cu ? cu.id : 9001 }; break;
        case 'coinSpawn':      ev = { id: 9002, value: 8, kind: 0, x: L.stand.matPoint.x, y: L.stand.matPoint.y, counter: 0 }; break;
        case 'coinMerge':      ev = { id: c0 ? c0.id : 9002, add: 8, value: (c0 ? c0.value : 0) + 8, kind: 1, counter: 0, x: c0 ? c0.x : L.stand.matPoint.x, y: c0 ? c0.y : L.stand.matPoint.y }; break;
        case 'coinsCollect':
          ev = { who: who, amount: state.matValue, balance: state.balance + state.matValue, coins: [] };
          for (var i = 0; i < state.coins.length; i++) { var co = state.coins[i]; if (co.alive) ev.coins.push({ id: co.id, x: co.x, y: co.y, value: co.value, kind: co.kind }); }
          break;
        case 'padOpen':        ev = { pad: pad, purchase: state.pads[pad].purchase >= 0 ? state.pads[pad].purchase : 0, level: state.pads[pad].level + 1, cost: state.pads[pad].cost || 15, first: true }; break;
        case 'padSink':        ev = { pad: pad, done: false }; break;
        case 'padDwellStart':  ev = { pad: pad }; break;
        case 'padDwellCancel': ev = { pad: pad }; break;
        case 'padPay':         ev = { pad: pad, purchase: Math.max(0, state.pads[pad].purchase), cost: state.pads[pad].cost || 15, balance: state.balance, streamSteps: U.steps(C.padRules.payStream) }; break;
        case 'purchase':       ev = { purchase: Math.max(0, state.pads[pad].purchase), pad: pad, level: state.pads[pad].level + 1, cost: state.pads[pad].cost || 15, count: state.boughtCount + 1 }; break;
        case 'upgrade':        ev = { pad: C.padIndex.biggerBasket, level: 1, changes: { stackCap: [6, 12] } }; break;
        case 'catHired':       ev = { cat: state.cats.length ? state.cats[0].id : 1, role: 'hauler', coat: 0, x: L.catHouse.door.x, y: L.catHouse.door.y }; break;
        case 'catState':       ev = { cat: state.cats.length ? state.cats[0].id : 1, role: 'hauler', state: 'nap', prev: 'toNap' }; break;
        case 'fruitUnlock':    ev = { type: C.fruitIndex.peach, rarity: 1, reason: 'newFruits' }; break;
        case 'milestone':      ev = { name: 'firstSale', step: st }; break;
        case 'guide':          ev = { kind: 'spin', pad: -1, x: L.spinSpot.x, y: L.spinSpot.y, on: true }; break;
        case 'finaleStart':    ev = {}; break;
        case 'finaleCard':     ev = {}; break;
        default: return null;
      }
      ev.t = name;
      if (fields) for (var key in fields) ev[key] = fields[key];
      return ev;
    }
  };

  function firstAlive(pool) { for (var i = 0; i < pool.length; i++) if (pool[i].alive) return pool[i]; return null; }
  function firstOpenPad(state) { for (var i = 0; i < state.pads.length; i++) if (state.pads[i].state === 'open') return i; return 0; }

  FTS.Demo = Demo;

})(FTS);

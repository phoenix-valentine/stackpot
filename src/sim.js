/* ==========================================================================
 * src/sim.js  —  FTS.Sim: the simulation (all rules, all state, plain data).
 * Owner: sim agent.   Sim-side file (runs in the browser AND under Node).
 *
 * The complete, deterministic rules of the game (GDD Part B §5-12, §14;
 * docs/CONTRACT.md B state, B.4 rule summary, C events).
 *
 * Public API (CONTRACT D.3)
 *   Sim.create({ seed, save }) -> state     new game, or a game rebuilt from toSave()
 *   Sim.step(state, input)     -> events    exactly one step of 1/60 s
 *   Sim.computeEff(levels)     -> eff       every value that depends on purchases
 *   Sim.check(state)           -> string[]  conservation and sanity problems (empty = fine)
 *   Sim.stats(state)           -> object    milestone times, rates, peaks (H.3)
 *   Sim.grant(state, coins)    -> balance   debug
 *   Sim.stress(state)          -> state     every cap full (performance test)
 *   Sim.toSave(state)          -> object    progress only
 *   Sim.route(px, py, tx, ty, r, standSolid, out) -> out
 *                                           where to steer now to reach (tx, ty) around the two
 *                                           solids (used by the haulers and by the bot)
 *
 * Order inside one step (CONTRACT B.4; 1 and 2 before 3 is normative):
 *   1 player movement, solids, zone flags
 *   2 beats that are due: reel stops, result, fruit growing, detaching, landing, spin end
 *   3 the spin start rule (finale > ground cap > player > Lever Cat)
 *   4 the player: pickup, unload, coin mat, pad dwell and payment
 *   5 cats            6 customers and sales
 *   7 upgrades that are due, the open set of pads, the finale card
 *   8 guide target    9 statistics
 *
 * Hard rules (GDD §16, CONTRACT A.2)
 *   - No DOM, canvas, audio, timers, clock or Math.random in this file.
 *   - Inputs: the movement vector and state.rng. Nothing else.
 *   - All timing counts steps (FTS.util.steps(seconds)).
 *   - Counts change at the step of the event; every event of FTS.Events.SPEC
 *     fires at the moment the catalogue says.
 *   - NO mutable module-level state: everything a game remembers lives in
 *     `state`. The few `var`s below marked SCRATCH are completely rewritten at
 *     the start of every step (or before each use) and carry nothing over.
 *   - Arithmetic: only + - * /, Math.sqrt, floor, ceil, round, abs, min, max,
 *     imul (bit-identical in every engine).
 *   - No allocation in the per-step paths except the event objects themselves
 *     (the contract wants those fresh) and pool growth.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, RNG = FTS.RNG;
  var S = U.steps;                      // seconds -> steps (at least 1)
  var FAR = 1e6;                        // "no way round on this side" (see solidBox)

  var Sim = {
    /** false: the rules are implemented. */
    STUB: false,
    SAVE_VERSION: 1
  };

  // --------------------------------------------------------------------------
  // The sim's own small choices (CONTRACT J "open points for the sim agent"):
  // staggers and tolerances that are no GDD numbers. Kept in one place and
  // attached to the config (A.6) so that they can be read and tuned there.
  // --------------------------------------------------------------------------
  var TUNE = C.simTune = {
    growStagger: 4,        // steps between two fruit popping onto the branches in a small harvest
                           //   (shrinks to 0 for big harvests: "stagger shrinks for big harvests")
    waveBurst: 6,          // steps over which the fruit of one Jackpot wave leave the tree
    takeSpread: 0.7,       // share of the service time over which a basket is filled
    takeGapMax: 12,        // steps: at most this between two fruit hopping into a basket
    coinEdge: 0.2,         // u kept free along the coin mat's edges
    routeMargin: 0.08,     // u: a walker passes a solid's corner this far outside the touching distance
    moveEps: 0.05,         // u/s: slower than this is "standing"
    // Guide marker, two refinements of GDD §12 that keep the arrow from jumping during the first trip
    // (docs/notes/sim.md "Decisions"; set either to false for the literal rule):
    guideHoldUnload: true, // it stays on the delivery zone while the player is unloading there
    guideMatOnService: true, // it moves to the coin mat when a customer is being served (coins pop within a second)
    maxSaveHours: 100      // a save that claims more play time than this is cut to it (the per-second
                           //   statistics are arrays with one entry per second of game time)
  };

  // SCRATCH — rewritten at the start of every step by runBeats(), never read before that.
  var nGround = 0;         // fruit in state 'ground'
  var nFree = 0;           // ... of those, claimed by no cat
  var padsDirty = false;   // the open set of pads must be recomputed in this step
  // SCRATCH — rewritten before each use.
  var box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  var way = { x: 0, y: 0 };

  // --------------------------------------------------------------------------
  // computeEff(levels) -> eff
  // Every "effective value" that depends on purchases, derived from CONFIG in
  // one place. levels = array of 14 pad levels (by pad index). The sim stores
  // the result in state.eff and recomputes it after every purchase. Everybody
  // else READS state.eff instead of repeating these formulas.
  // --------------------------------------------------------------------------
  Sim.computeEff = function (levels) {
    var P = C.padIndex;
    var lvBasket = levels[P.biggerBasket], lvBoots = levels[P.speedyBoots],
        lvReels = levels[P.oiledReels], lvFruits = levels[P.newFruits],
        lvBushy = levels[P.bushierTree], lvClover = levels[P.luckyClover],
        lvLever = levels[P.leverCat], lvGold = levels[P.goldenTree],
        lvHaul = levels[P.haulerCat], lvPack = levels[P.catBackpacks],
        lvSign = levels[P.signboard], lvStand = levels[P.biggerStand],
        lvCash = levels[P.cashierCat], lvCounter = levels[P.secondCounter];
    var cycle = C.spin.cycle[lvReels];
    var interval = C.stand.customerInterval[lvSign];
    return {
      // player
      stackCap: C.player.stackCap[lvBasket],            // fruit
      basketLevel: lvBasket,                            // 0..2 (basket sprite size)
      playerSpeed: C.player.speed[lvBoots],             // u/s
      boots: lvBoots > 0,
      // tree and slot machine
      cycle: cycle,                                     // s, a spin pulled by the player
      cycleSteps: U.steps(cycle),                       // steps
      reelsLevel: lvReels,                              // 0..3 (machine shine)
      q: C.slot.q[lvBushy],                             // fruit per symbol before the match multiplier
      groundCap: C.spin.groundCap[lvBushy],             // fruit
      drop: C.layout.drop[lvBushy],                     // {x0,y0,x1,y1} landing rectangle
      treeStage: lvGold > 0 ? 3 : lvBushy,              // 0..2 by Bushier Tree, 3 = golden
      golden: lvGold > 0,
      oddsJackpot: C.slot.oddsJackpot[lvClover],
      oddsPair: C.slot.oddsPair[lvClover],
      clover: lvClover > 0,
      rarities: lvFruits + 1,                           // unlocked rarities: 1..5 (indices 0..rarities-1)
      // cats
      haulers: lvHaul,                                  // 0..4 hired haulers
      haulerCap: C.cats.hauler.stackCap[lvPack],        // fruit
      haulerSpeed: C.cats.hauler.speed[lvPack],         // u/s
      backpacks: lvPack > 0,
      leverCat: lvLever > 0,
      cashierCat: lvCash > 0,
      // stand
      storageCap: C.stand.storage[lvStand],             // fruit
      basket: C.stand.basket[lvStand],                  // fruit per customer
      standSize: lvStand,                               // 0..2 (index into layout.stand.sizes)
      standSolid: C.layout.stand.sizes[lvStand].solid,  // {x,y,w,h}
      customerInterval: interval,                       // s
      customerIntervalSteps: U.steps(interval),         // steps (before the +-20 % jitter)
      signboard: lvSign > 0,
      counters: C.stand.counters[lvCounter]             // 1 or 2 open counters
    };
  };

  // ==========================================================================
  // create(opts) -> state
  //   opts.seed : number (default CONFIG.sim.defaultSeed)
  //   opts.save : object from toSave() (optional; rebuilds the world from it)
  // The returned object is the COMPLETE state: plain data only (numbers,
  // strings, booleans, arrays, plain objects). JSON.stringify(state) is a
  // valid deep copy and is what the determinism test compares.
  // ==========================================================================
  Sim.create = function (opts) {
    opts = opts || {};
    var seed = (opts.seed != null ? Number(opts.seed) : C.sim.defaultSeed) >>> 0;
    var L = C.layout, i;

    var levels = [];
    for (i = 0; i < C.pads.length; i++) levels.push(0);

    var state = {
      version: Sim.SAVE_VERSION,
      seed: seed,
      rng: RNG.create(seed),        // { s: uint32 } — ONLY sim.js draws from it
      step: 0,                      // steps since the game began (int); time = step / 60 s
      nextId: 1,                    // next unique object id (fruits, coins, customers share it)
      events: [],                   // events of the LAST step (cleared at the start of every step)

      // ---- purchases ----------------------------------------------------------
      levels: levels,               // [14] bought levels by pad index
      bought: [],                   // [25] bool by purchase index
      boughtCount: 0,               // 0..25
      eff: null,                    // derived values, see computeEff()

      // ---- the player ---------------------------------------------------------
      player: {
        x: L.playerStart.x, y: L.playerStart.y,     // u, ground position (centre of the feet)
        px: L.playerStart.x, py: L.playerStart.y,   // position at the previous step (render interpolates px->x)
        vx: 0, vy: 0,               // u/s, current velocity
        faceX: L.playerStart.faceX, // last non-zero movement direction (unit vector);
        faceY: L.playerStart.faceY, //   starts facing the tree (0, -1)
        moving: false,              // true while the speed is above a small threshold
        stack: [],                  // carried fruit types, index 0 = bottom, last = top
        pickCd: 0,                  // steps until the next pickup is allowed
        unloadCd: 0,                // steps until the next unload is allowed
        unloadN: 0,                 // fruit unloaded in this visit to the delivery zone (k of fruitUnload,
                                    //   n of unloadDone); 0 again after unloadDone and on leaving the zone
        streak: 0,                  // pickups in the current streak (pitch ladder); 0 after streakReset
        lastPickStep: -9999,        // step of the last pickup
        onSpot: false,              // standing on the spin spot
        onSpotSince: -1,            // step at which the player stepped on the spot (-1 when off)
        inDelivery: false,          // inside the delivery zone
        onMat: false,               // inside the coin mat
        onPad: -1,                  // pad index the player stands on, or -1
        blocked: false              // in the delivery zone with fruit while the stand is full
      },

      // ---- the tree and the current spin --------------------------------------
      tree: {
        ready: true,                // no spin cycle in progress
        paused: false,              // ready, but the ground cap blocks the next spin (lever droops)
        out: 0,                     // fruit that left the tree and are not collected: states fall + ground
        growing: 0,                 // fruit on the branches (state grow)
        lastJackpotStep: -99999,    // step of the last Jackpot result
        lastSpinEndStep: 0          // step at which the tree last became ready
      },
      spin: {                       // overwritten at every lever pull. Every drop has become a fruit object by
                                    // endStep - 1, so nothing of a harvest is lost when the next pull overwrites it
        active: false,              // a cycle is running (from the lever pull to endStep)
        n: 0,                       // 1-based number of this spin (0 = none yet)
        by: 'player',               // 'player' | 'cat' | 'finale'
        stretch: 1,                 // 1, or CONFIG.spin.catStretch when the cat pulled alone
        cycleSteps: 0,              // endStep - leverStep
        leverStep: -1,              // the lever pull (spin start)
        leverEndStep: -1,           // lever is back up
        stopStep: [-1, -1, -1],     // step at which reel 0, 1, 2 stops
        tease: false,               // reels 0 and 1 show the same fruit: reel 2 spins longer
        highlightStep: -1,          // = stopStep[2]; result is shown, matched symbols pulse
        growStep: -1,               // first fruit starts to grow
        detachStep: -1,             // first fruit detaches
        lastLandStep: -1,           // last fruit of this harvest lands
        endStep: -1,                // tree ready again (may be before lastLandStep)
        outcome: 'standard',        // 'standard' | 'pair' | 'jackpot'  (rolled at the lever pull)
        symbols: [-1, -1, -1],      // fruit type shown on reel 0, 1, 2
        mult: [0, 0, 0],            // match multiplier of each reel's symbol: 1, 2 or 4
        match: [false, false, false], // reel is part of a pair / triple
        scripted: '',               // '' | 'firstPair' | 'pityJackpot' | 'newFruits' | 'finale'
        mega: false,                // the finale mega Jackpot
        total: 0,                   // fruit this spin produces in total
        // one entry per fruit of the harvest, fixed at the lever pull, in grow order:
        // { type, reel, bx, by, x, y, growStep, detachStep, landStep, wave, id }
        //   (bx,by) branch position (draw);  (x,y) landing position (ground);
        //   id = -1 until the fruit object exists (from its growStep)
        drops: [],
        nextGrow: 0                 // index of the next drop that has not started to grow
      },

      // ---- fruit objects (POOL) ------------------------------------------------
      // Fruit that is on the tree, in the air or on the ground. A collected fruit
      // leaves this pool and becomes a type number in a stack.
      // { id, alive, type, state:'grow'|'fall'|'ground', reel, spin, i, wave,
      //   n,                 size of its harvest (fruitLand needs it after state.spin was overwritten)
      //   pulledBy,          'player' | 'cat' | 'finale': who pulled its spin (copied to the fruit events)
      //   bx, by,            branch position (draw coords)
      //   x, y,              landing = resting ground position
      //   growStep, detachStep, landStep,
      //   claimedBy }        cat id that claimed it, or 0
      fruits: [],
      fruitsAlive: 0,

      // ---- the stand -----------------------------------------------------------
      stand: {
        stock: [],                  // fruit types in the boxes, OLDEST FIRST (index 0 is sold next)
        seq: 0                      // fruit ever removed from the front; stock[i] has sequence number seq + i
      },
      // two counters; counters[1] is closed until Second Counter is bought
      // { index, open, queue:[customer ids, front first, walking-in included],
      //   nextArrivalStep (an arrival fires when step >= this and the queue has room),
      //   servingId (-1 none), serveEndStep }
      counters: [
        { index: 0, open: true,  queue: [], nextArrivalStep: 0, servingId: -1, serveEndStep: -1 },
        { index: 1, open: false, queue: [], nextArrivalStep: 0, servingId: -1, serveEndStep: -1 }
      ],
      // ---- customers (POOL) ----------------------------------------------------
      // { id, alive, look (0..5), counter, state:'walkIn'|'queue'|'serve'|'leave',
      //   slot (queue position 0..3; -1 when leaving), x, y, px, py, faceX (-1|1),
      //   basket:[fruit types bought], value (coins owed/paid), wp (leave waypoint index),
      //   want (fruit planned for this service), took (fruit taken so far), nextTakeStep }
      customers: [],
      customersAlive: 0,

      // ---- coins ---------------------------------------------------------------
      // coin objects on the mat (POOL): { id, alive, value, kind (0 coin,1 stack,2 sack), x, y, bornStep }
      coins: [],
      coinsAlive: 0,
      matValue: 0,                  // sum of the values of all coin objects on the mat
      balance: 0,                   // coins the player can spend

      // ---- pads ----------------------------------------------------------------
      // [14] by pad index:
      // { index, id, x, y,
      //   state: 'hidden' never opened yet | 'open' can be bought | 'paying' price taken, upgrade pending
      //          | 'sunk' bought, next level not open yet | 'done' every level bought,
      //   level (levels bought), maxLevel,
      //   purchase (purchase index on offer, -1 when none), cost (price on offer, 0 when none),
      //   dwell (steps the player has stood on it while affordable), needStepOff (must leave before buying again),
      //   openedStep (step it last opened, -1 never), payStep (step the price was taken, -1), doneStep (upgrade applies) }
      pads: [],

      // ---- cats ----------------------------------------------------------------
      // in hire order; id = index + 1 (ids 1..6). Not a pool: cats are never removed.
      // { id, role:'hauler'|'lever'|'cashier', coat (index into CONFIG.cats.coats), n (hauler number 0..3),
      //   x, y, px, py, faceX (-1|1), faceY (-1|1: -1 = away from the camera),
      //   state, stateStep (step the state began), hiredStep,
      //   stack:[fruit types] (haulers), target (claimed fruit id or -1),
      //   tx, ty (current walk target), wp (intro waypoint index), cd (steps to the next pick/unload/sweep),
      //   unloadN (fruit unloaded in this visit to the stand; same meaning as player.unloadN) }
      cats: [],

      // ---- fruit knowledge -----------------------------------------------------
      unlocked: [],                 // [16] bool: fruit type can be rolled
      seen: [],                     // [16] bool: fruit type has been harvested at least once (discovery done)

      // ---- scripted moments ------------------------------------------------------
      flags: {
        firstCoins: false,          // coins were collected at least once (pad 1 pops up)
        firstPurchase: false,       // the first upgrade is bought (guide marker rules change)
        firstCat: false,            // a cat is hired (guide marker never returns)
        jackpotSeen: false,         // a Jackpot happened (cancels the pity Jackpot of spin 12)
        pairRarity: -1              // >= 0: the next spin is a Pair of a fruit of this rarity (after New Fruits)
      },

      // ---- guide marker (computed by the sim so that it is testable) -------------
      guide: {
        on: true,                   // marker visible
        kind: 'spin',               // 'spin' | 'drop' | 'delivery' | 'mat' | 'pad' | 'none'
        pad: -1,                    // pad index when kind is 'pad'
        x: L.spinSpot.x, y: L.spinSpot.y,   // ground point the arrow stands over
        lastProgressStep: 0         // last pickup, delivery, coin collection or purchase by the player
      },

      // ---- finale ----------------------------------------------------------------
      finale: {
        started: false,             // Golden Tree bought
        startStep: -1,
        megaPending: false,         // the mega Jackpot has not been spun yet
        megaDone: false,
        card: false,                // the end card is showing / was shown (finaleCard fired)
        cardStep: -1
      },

      // ---- conservation counters (never decrease) --------------------------------
      tally: {
        spins: 0, standards: 0, pairs: 0, jackpots: 0,   // outcomes are counted when the result shows (spinResult)
        produced: [],               // [16] fruit created per type (at fruitGrow)
        sold: [],                   // [16] fruit sold per type (at fruitSold)
        fruitProduced: 0, fruitSold: 0,
        coinsEarned: 0,             // sum of all sales
        coinsGranted: 0,            // debug grants and stress fill
        coinsCollected: 0,          // moved from the mat to the balance
        coinsSpent: 0,              // paid at pads
        pickups: 0, unloads: 0, customersServed: 0
      },

      // ---- statistics for stats() and the tests ----------------------------------
      stats: {
        milestones: {},             // name -> step (or -1); names in FTS.Events.ENUMS.milestones
        purchaseStep: [],           // [25] step each purchase completed (or -1)
        longestGapSteps: 0,         // longest time between two consecutive purchases
        lastPurchaseStep: -1,
        // per-second buckets, index = floor(step / 60)
        secCoins: [],               // coins earned in that second
        secSold: [],                // fruit sold in that second
        secMoving: [],              // peak "objects in motion" in that second:
                                    //   fruit in the air or in a stack + characters (player, cats, customers)
        peaks: { out: 0, coinObjects: 0, customers: 0, moving: 0, stock: 0, carried: 0 }
      }
    };

    for (i = 0; i < C.purchases.length; i++) { state.bought.push(false); state.stats.purchaseStep.push(-1); }
    for (i = 0; i < C.fruits.length; i++) {
      state.unlocked.push(C.fruits[i].unlock.by === 'start');
      state.seen.push(false);
      state.tally.produced.push(0);
      state.tally.sold.push(0);
    }
    for (i = 0; i < FTS.Events.ENUMS.milestones.length; i++) state.stats.milestones[FTS.Events.ENUMS.milestones[i]] = -1;
    for (i = 0; i < C.pads.length; i++) {
      state.pads.push({
        index: i, id: C.pads[i].id, x: C.pads[i].x, y: C.pads[i].y,
        state: 'hidden', level: 0, maxLevel: C.pads[i].levels,
        purchase: -1, cost: 0, dwell: 0, needStepOff: false,
        openedStep: -1, payStep: -1, doneStep: -1
      });
    }
    state.eff = Sim.computeEff(state.levels);

    var save = cleanSave(opts.save);
    if (save) applySave(state, save);

    // One customer is already waiting at the empty stand (§9, §12).
    var c0 = L.stand.counters[0];
    for (i = 0; i < C.stand.startWaiting && i < C.stand.queueMax; i++) {
      var cust = newCustomer(state, 0, i);
      cust.state = 'queue';
      cust.x = cust.px = c0.slots[i].x; cust.y = cust.py = c0.slots[i].y;
    }
    state.counters[0].nextArrivalStep = state.step + S(RNG.jitter(state.rng, state.eff.customerInterval, C.stand.intervalJitter));
    if (state.counters[1].open) state.counters[1].nextArrivalStep = state.step;
    state.events.length = 0;          // building a game announces nothing
    return state;
  };

  // --------------------------------------------------------------------------
  // Saving (CONTRACT B.4 "Saving"; GDD §16 Should)
  // --------------------------------------------------------------------------
  /**
   * toSave(state) -> { v, balance (mat value and the price of a pad that is being paid added), bought:[25], unlocked:[16], seen:[16],
   *                    stock:[types], step, coinsEarned, sold:[16], spins, jackpots, pairs }
   * Progress only: no objects, no positions. `pairs` is an addition (so that the outcome
   * counters still add up after a load); a save without it loads as well.
   */
  Sim.toSave = function (state) {
    // A pad that has taken its price but not yet delivered the upgrade (0.8 s) is saved as "not bought":
    // its price goes back into the saved balance, so a save at that moment loses nothing.
    var paying = 0, i;
    for (i = 0; i < state.pads.length; i++) if (state.pads[i].state === 'paying') paying += state.pads[i].cost;
    return {
      v: Sim.SAVE_VERSION,
      balance: state.balance + state.matValue + paying,
      bought: state.bought.slice(),
      unlocked: state.unlocked.slice(),
      seen: state.seen.slice(),
      stock: state.stand.stock.slice(),
      step: state.step,
      coinsEarned: state.tally.coinsEarned,
      sold: state.tally.sold.slice(),
      spins: state.tally.spins,
      jackpots: state.tally.jackpots,
      pairs: state.tally.pairs
    };
  };

  function count(v) { v = Math.floor(Number(v)); return v > 0 && v < 1e15 ? v : 0; }   // a sane non-negative integer

  /** A save as create() can trust it, or null (wrong version, wrong shape: a new game starts instead). */
  function cleanSave(save) {
    if (!save || typeof save !== 'object' || save.v !== Sim.SAVE_VERSION) return null;
    if (!Array.isArray(save.bought) || save.bought.length !== C.purchases.length) return null;
    var nF = C.fruits.length, i, t;
    var out = { balance: count(save.balance), bought: [], unlocked: [], seen: [], stock: [],
                step: Math.min(count(save.step), TUNE.maxSaveHours * 3600 * C.sim.hz),
                coinsEarned: count(save.coinsEarned), sold: [], spins: count(save.spins), jackpots: count(save.jackpots), pairs: count(save.pairs) };
    // purchases: a level counts only when the level before it is bought; Golden Tree only after the other 24
    var lv = [], n = 0;
    for (i = 0; i < C.pads.length; i++) lv.push(0);
    for (i = 0; i < C.purchases.length; i++) {
      var p = C.purchases[i], yes = !!save.bought[i] && lv[p.padIndex] === p.level - 1;
      if (yes && p.pad === 'goldenTree' && n !== C.purchases.length - 1) yes = false;
      out.bought.push(yes);
      if (yes) { lv[p.padIndex] = p.level; n++; }
    }
    for (t = 0; t < nF; t++) {
      var un = C.fruits[t].unlock;
      out.unlocked.push(un.by === 'start' ? true
        : un.by === 'newFruits' ? un.level <= lv[C.padIndex.newFruits]
        : (!!(save.unlocked && save.unlocked[t]) || out.spins >= un.n));
      out.seen.push(!!(save.seen && save.seen[t]));
      out.sold.push(count(save.sold && save.sold[t]));
    }
    var cap = C.stand.storage[lv[C.padIndex.biggerStand]];
    if (Array.isArray(save.stock)) {
      for (i = 0; i < save.stock.length && out.stock.length < cap; i++) {
        t = save.stock[i];
        if (typeof t === 'number' && t >= 0 && t < nF && Math.floor(t) === t) out.stock.push(t);
      }
    }
    if (out.jackpots + out.pairs > out.spins) out.pairs = Math.max(0, out.spins - out.jackpots);
    if (out.jackpots > out.spins) out.jackpots = out.spins;
    return out;
  }

  /** Rebuilds the world from a cleaned save: purchases, cats at their posts, pads, tallies (no events). */
  function applySave(state, save) {
    var L = C.layout, T = state.tally, St = state.stats, ms = St.milestones, i, t, P = C.padIndex;
    state.step = save.step;
    state.balance = save.balance;
    for (i = 0; i < C.purchases.length; i++) {
      if (!save.bought[i]) continue;
      var pu = C.purchases[i];
      state.bought[i] = true;
      state.boughtCount++;
      state.levels[pu.padIndex] = pu.level;
      state.pads[pu.padIndex].level = pu.level;
      T.coinsSpent += pu.cost;
      St.purchaseStep[i] = 0;
      // cats come back in the order of the purchase list, already at their posts
      if (pu.pad === 'haulerCat') settleCat(state, addCat(state, 'hauler'));
      else if (pu.pad === 'leverCat') settleCat(state, addCat(state, 'lever'));
      else if (pu.pad === 'cashierCat') settleCat(state, addCat(state, 'cashier'));
    }
    state.eff = Sim.computeEff(state.levels);
    var eff = state.eff;
    for (t = 0; t < C.fruits.length; t++) {
      state.unlocked[t] = save.unlocked[t];
      state.seen[t] = save.seen[t];
      T.sold[t] = save.sold[t];
      T.fruitSold += save.sold[t];
      T.produced[t] = save.sold[t];
    }
    for (i = 0; i < save.stock.length; i++) { state.stand.stock.push(save.stock[i]); T.produced[save.stock[i]]++; }
    for (t = 0; t < C.fruits.length; t++) T.fruitProduced += T.produced[t];
    T.spins = save.spins; T.jackpots = save.jackpots; T.pairs = save.pairs;
    T.standards = save.spins - save.jackpots - save.pairs;
    state.spin.n = save.spins;
    T.coinsEarned = save.coinsEarned;
    T.coinsCollected = state.balance + T.coinsSpent;
    T.coinsGranted = state.balance + T.coinsSpent - T.coinsEarned;       // the balancing item, normally 0
    if (T.coinsGranted < 0) { T.coinsEarned += T.coinsGranted; T.coinsGranted = 0; }   // a save that claims more earnings than it holds
    // flags and milestones the save implies
    var F = state.flags;
    F.firstPurchase = state.boughtCount > 0;
    F.firstCoins = F.firstPurchase || state.balance > 0;
    F.firstCat = state.cats.length > 0;
    F.jackpotSeen = save.jackpots > 0;
    F.pairRarity = -1;
    if (save.spins > 0) ms.firstSpin = 0;
    if (T.fruitSold > 0) ms.firstSale = 0;
    if (save.jackpots > 0) ms.firstJackpot = 0;
    if (state.bought[0]) ms.firstUpgrade = 0;
    var nf = state.levels[P.newFruits];
    if (nf >= 1) ms.uncommon = 0;
    if (nf >= 2) ms.rare = 0;
    if (nf >= 3) ms.epic = 0;
    if (nf >= 4) ms.legendary = 0;
    if (eff.haulers >= 1) ms.firstHauler = 0;
    if (eff.leverCat) ms.leverCat = 0;
    if (eff.haulers >= 3 && eff.cashierCat) ms.haulers3Cashier = 0;
    if (eff.golden) {
      ms.goldenTree = 0;
      // a finished game comes back finished: no second mega Jackpot, no second end card
      state.finale.started = true; state.finale.startStep = 0;
      state.finale.megaPending = false; state.finale.megaDone = true;
      state.finale.card = true; state.finale.cardStep = 0;
    }
    St.lastPurchaseStep = state.boughtCount > 0 ? state.step : -1;
    var secs = Math.floor(state.step / C.sim.hz);
    for (i = 0; i <= secs; i++) { St.secCoins.push(0); St.secSold.push(0); St.secMoving.push(0); }
    state.counters[1].open = eff.counters > 1;
    state.guide.lastProgressStep = state.step;
    // pads: one that has sold a level has been up before; refreshPads() then decides open / sunk / done
    for (i = 0; i < state.pads.length; i++) {
      if (state.pads[i].level > 0) { state.pads[i].state = 'applied'; state.pads[i].openedStep = 0; }
    }
    refreshPads(state);
    for (i = 0; i < state.pads.length; i++) state.pads[i].needStepOff = false;
    guideTarget(state);
    if (L.playerStart.faceY) state.player.faceY = L.playerStart.faceY;
  }

  // ==========================================================================
  // step(state, input) -> events
  //   input: { x, y } movement vector, length 0..1 (y down). Longer vectors are
  //          normalised by the sim.
  //   Advances the game by exactly one step (1/60 s) and returns state.events
  //   (the same array object every step; it is cleared at the start of step()).
  // ==========================================================================
  Sim.step = function (state, input) {
    var ev = state.events;
    ev.length = 0;
    state.step++;
    padsDirty = false;
    var St = state.stats, sec = Math.floor(state.step / C.sim.hz);
    while (St.secCoins.length <= sec) { St.secCoins.push(0); St.secSold.push(0); St.secMoving.push(0); }

    movePlayer(state, input);       // 1
    runBeats(state);                // 2
    spinStartRule(state);           // 3
    playerActs(state);              // 4
    runCats(state);                 // 5
    runCustomers(state);            // 6
    runPurchases(state);            // 7
    updateGuide(state);             // 8
    updateStats(state, sec);        // 9
    return ev;
  };

  function milestone(state, name) {
    var ms = state.stats.milestones;
    if (ms[name] >= 0) return;
    ms[name] = state.step;
    state.events.push({ t: 'milestone', name: name, step: state.step });
  }

  // ==========================================================================
  // Geometry: the two solids (trunk, stand), push-out, and the way round them
  // ==========================================================================
  /**
   * The solid `s` grown by `r` (where a circle of radius r touches it), into the scratch `box`.
   * A side with no room between the solid and the walk bounds is pushed out to infinity:
   * nobody can pass north of the trunk or south of the stand, so nobody is ever pushed there.
   */
  function solidBox(s, r) {
    var W = C.layout.walk;
    box.x0 = s.x - r; box.x1 = s.x + s.w + r; box.y0 = s.y - r; box.y1 = s.y + s.h + r;
    if (box.x0 < W.x0) box.x0 = -FAR;
    if (box.x1 > W.x1) box.x1 = FAR;
    if (box.y0 < W.y0) box.y0 = -FAR;
    if (box.y1 > W.y1) box.y1 = FAR;
    return box;
  }

  /** Circle (o.x, o.y, r) against the solid s: push out along the shortest way. Returns true when it moved. */
  function pushOut(o, r, s) {
    var b = solidBox(s, r);
    if (o.x <= b.x0 || o.x >= b.x1 || o.y <= b.y0 || o.y >= b.y1) return false;     // not even near
    // the solid itself, with its blocked sides at infinity
    var x0 = b.x0 === -FAR ? -FAR : s.x, x1 = b.x1 === FAR ? FAR : s.x + s.w;
    var y0 = b.y0 === -FAR ? -FAR : s.y, y1 = b.y1 === FAR ? FAR : s.y + s.h;
    var cx = o.x < x0 ? x0 : (o.x > x1 ? x1 : o.x), cy = o.y < y0 ? y0 : (o.y > y1 ? y1 : o.y);
    var dx = o.x - cx, dy = o.y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return false;                                                   // round corner: clear
    if (d2 > 1e-12) {
      var d = Math.sqrt(d2);
      o.x = cx + dx / d * r; o.y = cy + dy / d * r;
      return true;
    }
    // the centre is inside the solid (it grew over somebody): leave through the nearest open face
    var l = o.x - x0, rr = x1 - o.x, t = o.y - y0, bt = y1 - o.y, m = Math.min(l, rr, t, bt);
    if (m === l) o.x = x0 - r; else if (m === rr) o.x = x1 + r; else if (m === t) o.y = y0 - r; else o.y = y1 + r;
    return true;
  }

  /** Does the segment a -> b pass through the open inside of the scratch `box`? (Liang-Barsky) */
  function segHits(ax, ay, bx, by) {
    var t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay, p, q, t, k;
    for (k = 0; k < 4; k++) {
      if (k === 0) { p = -dx; q = ax - box.x0; }
      else if (k === 1) { p = dx; q = box.x1 - ax; }
      else if (k === 2) { p = -dy; q = ay - box.y0; }
      else { p = dy; q = box.y1 - ay; }
      if (p === 0) { if (q <= 0) return false; }
      else {
        t = q / p;
        if (p < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
      }
    }
    return t0 < t1 - 1e-9;
  }

  /**
   * If the straight way from (px, py) to out is blocked by solid s (for a circle of radius r),
   * replace out by the first corner to walk to. Only the side with room is used (south of the
   * trunk, north of the stand).
   */
  function around(out, px, py, s, r) {
    var b = solidBox(s, r), tx = out.x, ty = out.y, m = TUNE.routeMargin;
    if (b.x0 === -FAR || b.x1 === FAR || (b.y0 === -FAR && b.y1 === FAR)) return;      // no way round at all: go straight
    // a walker that touches the solid is "inside" the grown box by a hair: start from its nearest open face
    if (px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1) {
      var l = px - b.x0, rr = b.x1 - px, t = py - b.y0, bt = b.y1 - py, mn = Math.min(l, rr, t, bt);
      if (mn === l) px = b.x0; else if (mn === rr) px = b.x1; else if (mn === t) py = b.y0; else py = b.y1;
    }
    if (!segHits(px, py, tx, ty)) return;
    var cy = b.y1 !== FAR ? b.y1 + m : b.y0 - m;        // the free side
    var ax = b.x0 - m, bx = b.x1 + m;                   // its two corners A (west) and B (east)
    var sa = !segHits(px, py, ax, cy), sb = !segHits(px, py, bx, cy);
    var at = !segHits(ax, cy, tx, ty), btq = !segHits(bx, cy, tx, ty);
    var dA = U.dist(px, py, ax, cy), dB = U.dist(px, py, bx, cy), ab = bx - ax;
    var best = FAR, pick = 0, c;
    if (sa && at) { c = dA + U.dist(ax, cy, tx, ty); if (c < best) { best = c; pick = 1; } }
    if (sb && btq) { c = dB + U.dist(bx, cy, tx, ty); if (c < best) { best = c; pick = 2; } }
    if (sa && btq) { c = dA + ab + U.dist(bx, cy, tx, ty); if (c < best) { best = c; pick = 1; } }
    if (sb && at) { c = dB + ab + U.dist(ax, cy, tx, ty); if (c < best) { best = c; pick = 2; } }
    if (pick === 1) { out.x = ax; out.y = cy; }
    else if (pick === 2) { out.x = bx; out.y = cy; }
  }

  /**
   * Where to steer NOW to get from (px, py) to (tx, ty) with a body of radius r: the target itself,
   * or the corner of a solid that is in the way. Pure; writes and returns `out`.
   */
  Sim.route = function (px, py, tx, ty, r, standSolid, out) {
    out.x = tx; out.y = ty;
    around(out, px, py, C.layout.tree.solid, r);
    around(out, px, py, standSolid, r);
    return out;
  };

  /** One step toward (tx, ty) at `speed`; sets the facing. Returns true when it is there. */
  function walk(o, tx, ty, speed) {
    var dx = tx - o.x, dy = ty - o.y, d = Math.sqrt(dx * dx + dy * dy), len = speed * C.sim.dt;
    if (dx > 0.001) o.faceX = 1; else if (dx < -0.001) o.faceX = -1;
    if (o.faceY !== undefined) { if (dy < -0.001) o.faceY = -1; else if (dy > 0.001) o.faceY = 1; }
    if (d <= len) { o.x = tx; o.y = ty; return true; }
    o.x += dx / d * len; o.y += dy / d * len;
    return false;
  }

  // ==========================================================================
  // 1. The player: movement, solids, zone flags
  // ==========================================================================
  function movePlayer(state, input) {
    var p = state.player, eff = state.eff, dt = C.sim.dt, L = C.layout, W = L.walk;
    var ix = input ? +input.x || 0 : 0, iy = input ? +input.y || 0 : 0;
    var len = Math.sqrt(ix * ix + iy * iy);
    if (!(len < 1e9)) { ix = 0; iy = 0; len = 0; }                 // Infinity in, nothing out
    if (len > 1) { ix /= len; iy /= len; len = 1; }
    var speed = eff.playerSpeed, tvx = ix * speed, tvy = iy * speed;
    // full speed within accelTime, a stop (or a turn against the current motion) within stopTime
    var dvx = tvx - p.vx, dvy = tvy - p.vy, dv = Math.sqrt(dvx * dvx + dvy * dvy);
    var braking = len < 0.001 || p.vx * tvx + p.vy * tvy < 0;
    var rate = speed / (braking ? C.player.stopTime : C.player.accelTime) * dt;
    if (dv <= rate) { p.vx = tvx; p.vy = tvy; }
    else { p.vx += dvx / dv * rate; p.vy += dvy / dv * rate; }
    p.px = p.x; p.py = p.y;
    var nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    p.x = nx; p.y = ny;
    pushOut(p, C.player.radius, L.tree.solid);
    pushOut(p, C.player.radius, eff.standSolid);
    if (p.x < W.x0) p.x = W.x0; else if (p.x > W.x1) p.x = W.x1;
    if (p.y < W.y0) p.y = W.y0; else if (p.y > W.y1) p.y = W.y1;
    if (p.x !== nx || p.y !== ny) {                                // something was in the way: slide, no ghost speed
      p.vx = (p.x - p.px) / dt; p.vy = (p.y - p.py) / dt;
    }
    p.moving = p.vx * p.vx + p.vy * p.vy > TUNE.moveEps * TUNE.moveEps;
    if (len > 0.01) { p.faceX = ix / len; p.faceY = iy / len; }

    // zone flags
    var sp = L.spinSpot, on = U.dist2(p.x, p.y, sp.x, sp.y) <= sp.r * sp.r;
    if (on && !p.onSpot) p.onSpotSince = state.step;
    else if (!on) p.onSpotSince = -1;
    p.onSpot = on;
    var was = p.inDelivery;
    p.inDelivery = U.inRect(p.x, p.y, L.stand.delivery);
    if (was && !p.inDelivery) p.unloadN = 0;                       // the visit is over
    p.onMat = U.inRect(p.x, p.y, L.stand.mat);
    p.onPad = -1;
    var R2 = C.padRules.radius * C.padRules.radius;
    for (var i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      if (pad.state !== 'open' && pad.state !== 'paying' && !pad.needStepOff) continue;
      var d2 = U.dist2(p.x, p.y, pad.x, pad.y);
      if (d2 <= R2) { if (pad.state === 'open' || pad.state === 'paying') p.onPad = i; }
      else if (pad.needStepOff) pad.needStepOff = false;           // stepped off: the next level may be bought
    }
  }

  // ==========================================================================
  // 2. Beats: the running spin, and every fruit object's own beats
  // ==========================================================================
  function runBeats(state) {
    var sp = state.spin, step = state.step, ev = state.events, tree = state.tree, i;
    if (sp.active) {
      for (i = 0; i < 3; i++) {
        if (step !== sp.stopStep[i]) continue;
        if (i === 2 && sp.tease) ev.push({ t: 'teaseEnd', hit: sp.outcome === 'jackpot', by: sp.by });
        ev.push({ t: 'reelStop', reel: i, type: sp.symbols[i], rarity: C.fruits[sp.symbols[i]].rarity,
                  teased: i === 2 && sp.tease, last: i === 2, by: sp.by });
        if (i === 1 && sp.tease) ev.push({ t: 'teaseStart', steps: sp.stopStep[2] - sp.stopStep[1], by: sp.by });
      }
      if (step === sp.highlightStep) showResult(state);
      while (sp.nextGrow < sp.drops.length && sp.drops[sp.nextGrow].growStep <= step) growFruit(state, sp.drops[sp.nextGrow], sp.nextGrow++);
    }
    // every fruit object runs its own detach and landing (its spin may be over), and the ground is counted
    var fruits = state.fruits, f;
    nGround = 0; nFree = 0;
    for (i = 0; i < fruits.length; i++) {
      f = fruits[i];
      if (!f.alive) continue;
      if (f.state === 'grow') {
        if (step >= f.detachStep) {
          f.state = 'fall';
          tree.growing--; tree.out++;
          ev.push({ t: 'fruitDetach', id: f.id, type: f.type, bx: f.bx, by: f.by, x: f.x, y: f.y,
                    landStep: f.landStep, wave: f.wave, fountain: f.fountain, pulledBy: f.pulledBy });
        }
      } else if (f.state === 'fall') {
        if (step >= f.landStep) {
          f.state = 'ground';
          nGround++; nFree++;
          ev.push({ t: 'fruitLand', id: f.id, type: f.type, x: f.x, y: f.y, i: f.i, n: f.n, pulledBy: f.pulledBy });
        }
      } else {
        nGround++;
        if (f.claimedBy === 0) nFree++;
      }
    }
    if (sp.active && step >= sp.endStep) {
      sp.active = false;
      tree.ready = true;
      tree.lastSpinEndStep = step;
      ev.push({ t: 'spinEnd', n: sp.n });
    }
  }

  function showResult(state) {
    var sp = state.spin, ev = state.events, T = state.tally, tree = state.tree, step = state.step;
    ev.push({ t: 'spinResult', n: sp.n, outcome: sp.outcome, symbols: sp.symbols.slice(), mult: sp.mult.slice(),
              match: sp.match.slice(), total: sp.total, by: sp.by, mega: sp.mega });
    if (sp.outcome === 'jackpot') {
      T.jackpots++;
      var short = !sp.mega && step - tree.lastJackpotStep < S(C.spin.jackpotShortGap);
      tree.lastJackpotStep = step;
      state.flags.jackpotSeen = true;
      ev.push({ t: 'jackpot', n: sp.n, type: sp.symbols[0], rarity: C.fruits[sp.symbols[0]].rarity,
                count: sp.total, short: short, mega: sp.mega });
      milestone(state, 'firstJackpot');
      if (sp.mega) state.finale.megaDone = true;
    } else if (sp.outcome === 'pair') T.pairs++;
    else T.standards++;
  }

  function freeSlot(pool) {
    for (var i = 0; i < pool.length; i++) if (!pool[i].alive) return pool[i];
    return null;
  }

  /** A fruit object appears on its branch (drop.growStep): from here on it is self-contained. */
  function growFruit(state, drop, index) {
    var sp = state.spin, f = freeSlot(state.fruits), T = state.tally;
    if (!f) {
      f = { id: 0, alive: false, type: 0, state: 'grow', reel: 0, spin: 0, i: 0, wave: 0, n: 0, pulledBy: 'player', fountain: false,
            bx: 0, by: 0, x: 0, y: 0, growStep: 0, detachStep: 0, landStep: 0, claimedBy: 0 };
      state.fruits.push(f);
    }
    f.id = state.nextId++; f.alive = true;
    f.type = drop.type; f.state = 'grow'; f.reel = drop.reel; f.spin = sp.n; f.i = index; f.wave = drop.wave;
    f.n = sp.total; f.pulledBy = sp.by; f.fountain = sp.outcome === 'jackpot';
    f.bx = drop.bx; f.by = drop.by; f.x = drop.x; f.y = drop.y;
    f.growStep = drop.growStep; f.detachStep = drop.detachStep; f.landStep = drop.landStep;
    f.claimedBy = 0;
    drop.id = f.id;
    state.fruitsAlive++;
    state.tree.growing++;
    T.produced[f.type]++; T.fruitProduced++;
    state.events.push({ t: 'fruitGrow', id: f.id, type: f.type, reel: f.reel, bx: f.bx, by: f.by, i: index, n: f.n,
                        detachStep: f.detachStep, pulledBy: f.pulledBy });
    if (!state.seen[f.type]) {
      state.seen[f.type] = true;
      state.events.push({ t: 'discovery', type: f.type, rarity: C.fruits[f.type].rarity });
    }
  }

  // ==========================================================================
  // 3. The spin start rule and the lever pull
  // ==========================================================================
  function leverCatOf(state) {
    for (var i = 0; i < state.cats.length; i++) if (state.cats[i].role === 'lever') return state.cats[i];
    return null;
  }

  function spinStartRule(state) {
    var tree = state.tree, eff = state.eff, ev = state.events;
    if (!tree.ready) return;
    // 1 the finale: the mega Jackpot needs nobody and ignores the ground cap
    if (state.finale.megaPending) {
      if (tree.paused) { tree.paused = false; ev.push({ t: 'treeResume' }); }
      state.finale.megaPending = false;
      startSpin(state, 'finale');
      return;
    }
    // 2 the ground cap (fruit still on the branches counts)
    var lying = tree.out + tree.growing;
    if (lying > eff.groundCap) {
      if (!tree.paused) { tree.paused = true; ev.push({ t: 'treePause', out: lying, cap: eff.groundCap }); }
      return;
    }
    if (tree.paused) { tree.paused = false; ev.push({ t: 'treeResume' }); }
    // 3 the player on the spot wins the pull
    if (state.player.onSpot) { startSpin(state, 'player'); return; }
    // 4 the Lever Cat, when it sits ready
    if (!eff.leverCat) return;
    var cat = leverCatOf(state);
    if (!cat || cat.state !== 'sit') return;
    var delay = C.cats.lever.pullDelay > 0 ? S(C.cats.lever.pullDelay) : 0;
    if (state.step - tree.lastSpinEndStep >= delay) startSpin(state, 'cat');
  }

  /** A random unlocked fruit of rarity r (−1 when that rarity has none). */
  function fruitOfRarity(state, r) {
    var list = C.fruitsByRarity[r], n = 0, i;
    for (i = 0; i < list.length; i++) if (state.unlocked[list[i]]) n++;
    if (n === 0) return -1;
    var k = RNG.int(state.rng, n);
    for (i = 0; i < list.length; i++) if (state.unlocked[list[i]] && k-- === 0) return list[i];
    return -1;
  }

  /** Rarity by weight among the unlocked rarities, then a random unlocked fruit of it (GDD §6). */
  function rollFruit(state) {
    var n = state.eff.rarities, total = 0, i, f;
    for (i = 0; i < n; i++) total += C.rarities[i].weight;
    for (;;) {
      var x = RNG.next(state.rng) * total, r = n - 1;
      for (i = 0; i < n; i++) { x -= C.rarities[i].weight; if (x < 0) { r = i; break; } }
      f = fruitOfRarity(state, r);
      if (f >= 0) return f;                    // (an unlocked rarity always has fruit; the loop is a safety net)
    }
  }

  function rollOther(state, a, b) {
    for (;;) { var f = rollFruit(state); if (f !== a && f !== b) return f; }
  }

  /** The lever pull: rolls the result once and fixes the whole schedule and every drop of the harvest. */
  function startSpin(state, by) {
    var sp = state.spin, eff = state.eff, P = C.spin, SL = C.slot, rng = state.rng, ev = state.events;
    var L = state.step, n = sp.n + 1, i, t;

    // fruit that join the reels at this spin number, before the spin is rolled
    for (t = 0; t < C.fruits.length; t++) {
      var un = C.fruits[t].unlock;
      if (un.by === 'spin' && n >= un.n && !state.unlocked[t]) {
        state.unlocked[t] = true;
        ev.push({ t: 'fruitUnlock', type: t, rarity: C.fruits[t].rarity, reason: 'spin' });
      }
    }

    // ---- the result -----------------------------------------------------------------
    var mega = by === 'finale', scripted = '', outcome;
    if (mega) { scripted = 'finale'; outcome = 'jackpot'; }
    else if (n === 1 && SL.firstSpinIsPair) { scripted = 'firstPair'; outcome = 'pair'; }
    else if (n === SL.pityJackpotSpin && !state.flags.jackpotSeen) { scripted = 'pityJackpot'; outcome = 'jackpot'; }
    else if (state.flags.pairRarity >= 0 && SL.newFruitsPair) { scripted = 'newFruits'; outcome = 'pair'; }
    else {
      var u = RNG.next(rng);
      outcome = u < eff.oddsJackpot ? 'jackpot' : (u < eff.oddsJackpot + eff.oddsPair ? 'pair' : 'standard');
    }
    var a = -1, b, c;
    if (outcome === 'jackpot') {
      if (mega) a = fruitOfRarity(state, eff.rarities - 1);       // the most valuable unlocked fruit
      if (a < 0) a = rollFruit(state);
      for (i = 0; i < 3; i++) { sp.symbols[i] = a; sp.mult[i] = SL.multTriple; sp.match[i] = true; }
    } else if (outcome === 'pair') {
      if (scripted === 'newFruits') { a = fruitOfRarity(state, state.flags.pairRarity); state.flags.pairRarity = -1; }
      if (a < 0) a = rollFruit(state);
      b = rollOther(state, a, -1);
      var odd = RNG.int(rng, 3);                                  // the odd fruit sits on a random reel
      for (i = 0; i < 3; i++) {
        sp.symbols[i] = i === odd ? b : a;
        sp.mult[i] = i === odd ? SL.multSingle : SL.multPair;
        sp.match[i] = i !== odd;
      }
    } else {
      a = rollFruit(state); b = rollOther(state, a, -1); c = rollOther(state, a, b);
      sp.symbols[0] = a; sp.symbols[1] = b; sp.symbols[2] = c;
      for (i = 0; i < 3; i++) { sp.mult[i] = SL.multSingle; sp.match[i] = false; }
    }
    var tease = sp.symbols[0] === sp.symbols[1];

    // ---- the beat schedule (CONTRACT B.4, the same expressions as the test's reference) ----
    var stretch = by === 'cat' ? P.catStretch : 1;
    var k = eff.cycle / P.baseCycle * stretch;
    var leverEnd = L + S(P.leverDown * k);
    var stop0 = L + S(P.reelStops[0] * k);
    var stop1 = Math.max(stop0 + S(P.minReelGap), L + S(P.reelStops[1] * k));
    var stop2 = Math.max(stop1 + S(P.minReelGap), L + S(P.reelStops[2] * k));
    if (tease) stop2 += S(Math.max(P.teaseMin, P.teaseExtra * k));
    var end = L + S(eff.cycle * stretch);
    var grow = stop2 + S(P.highlight * k);
    var detach = Math.max(L + S(P.detachAt * k), grow + S(P.minGrow));

    sp.active = true; sp.n = n; sp.by = by; sp.stretch = stretch; sp.cycleSteps = end - L;
    sp.leverStep = L; sp.leverEndStep = leverEnd;
    sp.stopStep[0] = stop0; sp.stopStep[1] = stop1; sp.stopStep[2] = stop2;
    sp.tease = tease; sp.highlightStep = stop2; sp.growStep = grow; sp.detachStep = detach; sp.endStep = end;
    sp.outcome = outcome; sp.scripted = scripted; sp.mega = mega;

    // ---- the harvest: every fruit, its branch, its landing point and its own beats ----
    var per = eff.q * (mega ? C.finale.megaMult : 1);
    var left0 = per * sp.mult[0], left1 = per * sp.mult[1], left2 = per * sp.mult[2];
    var total = left0 + left1 + left2;
    var jack = outcome === 'jackpot';
    var waves = jack ? (mega ? C.finale.megaWaves : P.jackpotWaves) : 1;
    var gap = jack ? S(mega ? C.finale.megaWaveGap : P.jackpotWaveGap) : 0;
    var fallSteps = S(jack ? P.jackpotFall : P.fall), minGrow = S(P.minGrow);
    var spread = Math.min(detach + S(P.detachSpread * k), end - 1) - detach;       // normal harvest: detach window
    var burst = Math.min(TUNE.waveBurst, Math.max(0, gap - 1));                   // Jackpot: within one wave
    var stag = Math.min(TUNE.growStagger, Math.floor(S(P.grow * k) / total));     // 0 for big harvests
    var zone = C.layout.tree.fruitZone[eff.treeStage], area = eff.drop;
    var drops = [], lastLand = 0, reel = 0;
    for (i = 0; i < total; i++) {
      // reels take turns, so the fruit of the three symbols grow and fall mixed
      for (;;) {
        if (reel === 0 && left0 > 0) { left0--; break; }
        if (reel === 1 && left1 > 0) { left1--; break; }
        if (reel === 2 && left2 > 0) { left2--; break; }
        reel = (reel + 1) % 3;
      }
      var wave = 0, dStep;
      if (jack) {
        wave = Math.floor(i * waves / total);
        var first = Math.ceil(wave * total / waves), size = Math.ceil((wave + 1) * total / waves) - first;
        dStep = detach + gap * wave + Math.floor((i - first) * burst / size);
      } else {
        dStep = detach + (total > 1 ? Math.floor(i * spread / (total - 1)) : 0);
      }
      var gStep = Math.min(grow + i * stag, dStep - minGrow, end - 1);
      // a branch point inside the fruit zone ellipse (rejection sampling: no trigonometry in the sim)
      var ux, uy;
      do { ux = RNG.next(rng) * 2 - 1; uy = RNG.next(rng) * 2 - 1; } while (ux * ux + uy * uy > 1);
      var land = dStep + fallSteps;
      if (land > lastLand) lastLand = land;
      drops.push({
        type: sp.symbols[reel], reel: reel,
        bx: zone.cx + ux * zone.rx, by: zone.cy + uy * zone.ry,
        x: RNG.range(rng, area.x0, area.x1), y: RNG.range(rng, area.y0, area.y1),
        growStep: gStep, detachStep: dStep, landStep: land, wave: wave, id: -1
      });
      reel = (reel + 1) % 3;
    }
    sp.total = total; sp.drops = drops; sp.nextGrow = 0; sp.lastLandStep = lastLand;

    state.tree.ready = false;
    state.tally.spins++;
    ev.push({ t: 'spinStart', n: n, by: by, stretch: stretch, cycleSteps: sp.cycleSteps, tease: tease, mega: mega });
    ev.push({ t: 'leverPull', by: by, downSteps: leverEnd - L });
    if (by === 'cat') setCatState(state, leverCatOf(state), 'pull');
    milestone(state, 'firstSpin');
  }

  // ==========================================================================
  // 4. The player: pickup, unload, coin mat, pads
  // ==========================================================================
  /** Removes a fruit object from the ground into a carrier's stack. who: 0 the player, n a cat id. */
  function collect(state, f, stack, who, streak, cap) {
    if (f.claimedBy > 0) {
      state.cats[f.claimedBy - 1].target = -1;         // the cat whose fruit is gone claims another
      f.claimedBy = 0;
    } else nFree--;
    nGround--;
    f.alive = false;
    state.fruitsAlive--;
    state.tree.out--;
    stack.push(f.type);
    state.tally.pickups++;
    state.events.push({ t: 'fruitCollect', id: f.id, type: f.type, x: f.x, y: f.y, who: who, index: stack.length - 1, streak: streak });
    if (stack.length >= cap) state.events.push({ t: 'stackFull', who: who, cap: cap });
  }

  /** Moves the top fruit of a carrier's stack into the stand. c: the player object or a cat. */
  function unloadOne(state, c, who) {
    var stock = state.stand.stock, type = c.stack.pop();
    stock.push(type);
    state.tally.unloads++;
    state.events.push({ t: 'fruitUnload', type: type, who: who, index: c.stack.length, stock: stock.length,
                        seq: state.stand.seq + stock.length - 1, k: c.unloadN });
    c.unloadN++;
    if (c.stack.length === 0) {
      state.events.push({ t: 'unloadDone', who: who, n: c.unloadN });
      c.unloadN = 0;
    }
  }

  /** The whole mat joins the balance. who: 0 the player, or the Cashier Cat's id. */
  function collectMat(state, who) {
    var list = [], coins = state.coins, amount = state.matValue, i, co;
    for (i = 0; i < coins.length; i++) {
      co = coins[i];
      if (!co.alive) continue;
      list.push({ id: co.id, x: co.x, y: co.y, value: co.value, kind: co.kind });
      co.alive = false;
    }
    state.coinsAlive = 0;
    state.matValue = 0;
    state.balance += amount;
    state.tally.coinsCollected += amount;
    state.events.push({ t: 'coinsCollect', who: who, amount: amount, balance: state.balance, coins: list });
    if (!state.flags.firstCoins) { state.flags.firstCoins = true; padsDirty = true; }   // pad 1 pops up
  }

  function playerActs(state) {
    var p = state.player, eff = state.eff, step = state.step, ev = state.events, i;

    // ---- pickup: the nearest landed fruit within reach, one per pickupInterval ----
    if (p.pickCd > 0) p.pickCd--;
    if (p.streak > 0 && step - p.lastPickStep > S(C.player.streakReset)) p.streak = 0;
    if (p.pickCd === 0 && nGround > 0 && p.stack.length < eff.stackCap) {
      var fruits = state.fruits, best = null, bd = C.player.pickupRadius * C.player.pickupRadius, f, d2;
      for (i = 0; i < fruits.length; i++) {
        f = fruits[i];
        if (!f.alive || f.state !== 'ground') continue;
        d2 = U.dist2(p.x, p.y, f.x, f.y);
        if (d2 <= bd) { bd = d2; best = f; }
      }
      if (best) {
        p.streak++;
        p.lastPickStep = step;
        p.pickCd = S(C.player.pickupInterval);
        collect(state, best, p.stack, 0, p.streak, eff.stackCap);
        state.guide.lastProgressStep = step;
      }
    }

    // ---- unload: the top of the stack into the stand, one per unloadInterval, while there is room ----
    if (p.unloadCd > 0) p.unloadCd--;
    if (p.inDelivery && p.stack.length > 0) {
      if (state.stand.stock.length < eff.storageCap) {
        p.blocked = false;
        if (p.unloadCd === 0) {
          p.unloadCd = S(C.player.unloadInterval);
          unloadOne(state, p, 0);
          state.guide.lastProgressStep = step;
        }
      } else if (!p.blocked) {
        p.blocked = true;
        ev.push({ t: 'standFull', who: 0 });
      }
    } else p.blocked = false;

    // ---- the coin mat: the whole pile at once ----
    if (p.onMat && state.matValue > 0) {
      collectMat(state, 0);
      state.guide.lastProgressStep = step;
    }

    // ---- pads: dwell on an affordable open pad, then pay all at once ----
    var need = S(C.padRules.dwell);
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      if (pad.state !== 'open') continue;
      if (i === p.onPad && !pad.needStepOff && state.balance >= pad.cost) {
        if (pad.dwell === 0) ev.push({ t: 'padDwellStart', pad: i });
        pad.dwell++;
        if (pad.dwell >= need) {
          state.balance -= pad.cost;
          state.tally.coinsSpent += pad.cost;
          pad.state = 'paying';
          pad.dwell = 0;
          pad.payStep = step;
          pad.doneStep = step + S(C.padRules.payStream);
          ev.push({ t: 'padPay', pad: i, purchase: pad.purchase, cost: pad.cost, balance: state.balance, streamSteps: pad.doneStep - step });
          state.guide.lastProgressStep = step;
        }
      } else if (pad.dwell > 0) {
        pad.dwell = 0;
        ev.push({ t: 'padDwellCancel', pad: i });
      }
    }
  }

  // ==========================================================================
  // 5. Cats
  // ==========================================================================
  function setCatState(state, cat, name) {
    if (!cat || cat.state === name) return;
    var prev = cat.state;
    if ((prev === 'unload' || prev === 'wait') && name !== 'unload' && name !== 'wait') cat.unloadN = 0;   // the visit is over
    cat.state = name;
    cat.stateStep = state.step;
    state.events.push({ t: 'catState', cat: cat.id, role: cat.role, state: name, prev: prev });
  }

  /** A new cat at the cat-house door, state 'intro'. */
  function addCat(state, role) {
    var Lc = C.layout, door = Lc.catHouse.door, n = 0, i;
    if (role === 'hauler') for (i = 0; i < state.cats.length; i++) if (state.cats[i].role === 'hauler') n++;
    var coat = role === 'hauler' ? C.cats.haulerCoats[n % C.cats.haulerCoats.length] : (role === 'lever' ? C.cats.leverCoat : C.cats.cashierCoat);
    var cat = {
      id: state.cats.length + 1, role: role, coat: coat, n: n,
      x: door.x, y: door.y, px: door.x, py: door.y, faceX: 1, faceY: 1,
      state: 'intro', stateStep: state.step, hiredStep: state.step,
      stack: [], target: -1, tx: Lc.cats.introVia.x, ty: Lc.cats.introVia.y, wp: 0, cd: 0, unloadN: 0
    };
    state.cats.push(cat);
    return cat;
  }

  /** Puts a cat at its post without the walk (a loaded game, the stress fill). No events. */
  function settleCat(state, cat) {
    var Lc = C.layout.cats, at;
    if (cat.role === 'hauler') { at = Lc.napSlots[cat.n]; cat.state = 'nap'; }
    else if (cat.role === 'lever') { at = Lc.leverPost; cat.state = 'sit'; cat.faceX = 1; }
    else { at = Lc.cashierPost; cat.state = 'sit'; cat.cd = S(C.cats.cashier.interval); }
    cat.x = cat.px = cat.tx = at.x; cat.y = cat.py = cat.ty = at.y;
    cat.wp = 0; cat.stateStep = state.step; cat.hiredStep = Math.min(cat.hiredStep, state.step);
  }

  function hire(state, role) {
    var cat = addCat(state, role);
    state.flags.firstCat = true;
    state.events.push({ t: 'catHired', cat: cat.id, role: role, coat: cat.coat, x: cat.x, y: cat.y });
  }

  /** The cat claims the nearest landed fruit nobody has claimed. Returns true when it got one. */
  function claimNearest(state, cat) {
    var fruits = state.fruits, best = null, bd = FAR * FAR, f, d2, i;
    for (i = 0; i < fruits.length; i++) {
      f = fruits[i];
      if (!f.alive || f.state !== 'ground' || f.claimedBy !== 0) continue;
      d2 = U.dist2(cat.x, cat.y, f.x, f.y);
      if (d2 < bd) { bd = d2; best = f; }
    }
    if (!best) return false;
    best.claimedBy = cat.id;
    cat.target = best.id; cat.tx = best.x; cat.ty = best.y;
    nFree--;
    return true;
  }

  function fruitById(state, id) {
    var fruits = state.fruits;
    for (var i = 0; i < fruits.length; i++) if (fruits[i].alive && fruits[i].id === id) return fruits[i];
    return null;
  }

  /** A hauler's step toward (tx, ty) round the solids. Returns true when it stands exactly there. */
  function haulerWalk(state, cat, tx, ty) {
    var H = C.cats.hauler, W = C.layout.walk;
    Sim.route(cat.x, cat.y, tx, ty, H.radius, state.eff.standSolid, way);
    var there = walk(cat, way.x, way.y, state.eff.haulerSpeed) && way.x === tx && way.y === ty;
    pushOut(cat, H.radius, C.layout.tree.solid);
    pushOut(cat, H.radius, state.eff.standSolid);
    if (cat.x < W.x0) cat.x = W.x0; else if (cat.x > W.x1) cat.x = W.x1;
    if (cat.y < W.y0) cat.y = W.y0; else if (cat.y > W.y1) cat.y = W.y1;
    return there;
  }

  function runHauler(state, cat) {
    var eff = state.eff, H = C.cats.hauler, Lc = C.layout, ev = state.events, slot, f;
    if (cat.cd > 0) cat.cd--;
    switch (cat.state) {
      case 'intro':
        if (walk(cat, Lc.cats.introVia.x, Lc.cats.introVia.y, C.cats.introSpeed)) setCatState(state, cat, 'seek');
        break;

      case 'nap':
      case 'toNap':
        // wake only for a fruit this cat can actually have (no four cats jumping up for one apple)
        if (nFree > 0 && claimNearest(state, cat)) { setCatState(state, cat, 'seek'); break; }
        if (cat.state === 'toNap') {
          slot = Lc.cats.napSlots[cat.n];
          if (haulerWalk(state, cat, slot.x, slot.y)) setCatState(state, cat, 'nap');
        }
        break;

      case 'seek':
        if (cat.target < 0) {
          if (cat.stack.length >= eff.haulerCap) { setCatState(state, cat, 'deliver'); break; }
          if (!(nFree > 0 && claimNearest(state, cat))) {
            if (state.tree.out > nGround) break;                 // fruit is in the air: it lands in a moment, wait for it
            setCatState(state, cat, cat.stack.length > 0 ? 'deliver' : 'toNap');
            break;
          }
        }
        haulerWalk(state, cat, cat.tx, cat.ty);
        if (cat.cd === 0 && U.dist2(cat.x, cat.y, cat.tx, cat.ty) <= H.reach * H.reach) {
          f = fruitById(state, cat.target);
          cat.target = -1;
          if (f) {
            cat.cd = S(H.pickupInterval);
            collect(state, f, cat.stack, cat.id, 1, eff.haulerCap);
          }
        }
        break;

      case 'deliver':
        slot = Lc.stand.deliverySlots[cat.n];
        haulerWalk(state, cat, slot.x, slot.y);
        if (U.inRect(cat.x, cat.y, Lc.stand.delivery) && U.dist2(cat.x, cat.y, slot.x, slot.y) <= H.reach * H.reach) {
          cat.unloadN = 0;
          if (state.stand.stock.length >= eff.storageCap) { setCatState(state, cat, 'wait'); ev.push({ t: 'standFull', who: cat.id }); }
          else { setCatState(state, cat, 'unload'); if (cat.cd === 0) haulerUnload(state, cat); }
        }
        break;

      // 'unload' and 'wait': it has arrived (inside the zone, within reach of its own slot) and stands still
      case 'unload':
        if (state.stand.stock.length >= eff.storageCap) { setCatState(state, cat, 'wait'); ev.push({ t: 'standFull', who: cat.id }); }
        else if (cat.cd === 0) haulerUnload(state, cat);
        break;

      case 'wait':
        if (state.stand.stock.length < eff.storageCap) { setCatState(state, cat, 'unload'); if (cat.cd === 0) haulerUnload(state, cat); }
        break;
    }
  }

  function haulerUnload(state, cat) {
    cat.cd = S(C.cats.hauler.unloadInterval);
    unloadOne(state, cat, cat.id);
    if (cat.stack.length === 0) setCatState(state, cat, nFree > 0 || state.tree.out > nGround ? 'seek' : 'toNap');
  }

  function runCats(state) {
    var cats = state.cats, Lc = C.layout.cats, step = state.step, i, cat;
    for (i = 0; i < cats.length; i++) {
      cat = cats[i];
      cat.px = cat.x; cat.py = cat.y;
      if (cat.role === 'hauler') { runHauler(state, cat); continue; }
      if (cat.state === 'intro') {
        // the scripted walk out of the cat house: door -> introVia -> (leverVia | cashierVia) -> post
        var via = cat.wp === 0 ? Lc.introVia : (cat.wp === 1 ? (cat.role === 'lever' ? Lc.leverVia : Lc.cashierVia)
                                                              : (cat.role === 'lever' ? Lc.leverPost : Lc.cashierPost));
        if (walk(cat, via.x, via.y, C.cats.introSpeed)) {
          if (cat.wp < 2) cat.wp++;
          else {
            if (cat.role === 'lever') cat.faceX = 1;             // faces the lever (east)
            else cat.cd = S(C.cats.cashier.interval);
            setCatState(state, cat, 'sit');
          }
        }
      } else if (cat.role === 'lever') {
        // 'pull' only for a spin the cat started, from its lever pull until the lever is back up
        if (cat.state === 'pull' && (state.spin.by !== 'cat' || step >= state.spin.leverEndStep)) setCatState(state, cat, 'sit');
      } else {
        // the Cashier Cat: every interval it sweeps the mat into the balance, if the mat holds anything
        if (cat.state === 'sweep' && step - cat.stateStep >= S(C.cats.cashier.sweepTime)) setCatState(state, cat, 'sit');
        if (cat.cd > 0) cat.cd--;
        if (cat.cd === 0) {
          cat.cd = S(C.cats.cashier.interval);
          if (state.matValue > 0) {
            collectMat(state, cat.id);
            if (cat.state === 'sweep') cat.stateStep = step; else setCatState(state, cat, 'sweep');
          }
        }
      }
    }
  }

  // ==========================================================================
  // 6. Customers, sales, coins
  // ==========================================================================
  /** A new customer of counter c on queue slot `slot`, at the road end, walking in. */
  function newCustomer(state, c, slot) {
    var lay = C.layout.stand.counters[c], cu = freeSlot(state.customers);
    if (!cu) {
      cu = { id: 0, alive: false, look: 0, counter: 0, state: 'walkIn', slot: 0, x: 0, y: 0, px: 0, py: 0, faceX: 1,
             basket: [], value: 0, wp: 0, want: 0, took: 0, nextTakeStep: -1 };
      state.customers.push(cu);
    }
    cu.id = state.nextId++; cu.alive = true;
    // never the same look as the customer in front of it in the queue (same number of random draws either way)
    var q = state.counters[c].queue, before = -1, i;
    for (i = 0; q.length > 0 && i < state.customers.length; i++) if (state.customers[i].alive && state.customers[i].id === q[q.length - 1]) before = state.customers[i].look;
    cu.look = before < 0 ? RNG.int(state.rng, C.stand.customerLooks)
                         : (before + 1 + RNG.int(state.rng, C.stand.customerLooks - 1)) % C.stand.customerLooks;
    cu.counter = c; cu.state = 'walkIn'; cu.slot = slot;
    cu.x = cu.px = lay.spawn.x; cu.y = cu.py = lay.spawn.y;
    cu.faceX = lay.slots[0].x >= lay.spawn.x ? 1 : -1;
    cu.basket.length = 0; cu.value = 0; cu.wp = 0; cu.want = 0; cu.took = 0; cu.nextTakeStep = -1;
    state.customersAlive++;
    state.counters[c].queue.push(cu.id);
    return cu;
  }

  function customerById(state, id) {
    var list = state.customers;
    for (var i = 0; i < list.length; i++) if (list[i].alive && list[i].id === id) return list[i];
    return null;
  }

  function coinKind(value) { return value >= C.coins.sackAt ? 2 : (value >= C.coins.stackAt ? 1 : 0); }

  /** A sale of value V pops 1-5 coin objects onto the mat; at the object cap the income tops up existing ones. */
  function payOut(state, counter, V) {
    var K = C.coins, n = Math.min(V, K.maxPerSale), ev = state.events, rng = state.rng, mat = C.layout.stand.mat, e = TUNE.coinEdge;
    if (n < K.minPerSale) n = Math.min(V, K.minPerSale);
    var base = Math.floor(V / n), extra = V - base * n, j, i, co;
    for (j = 0; j < n; j++) {
      var v = base + (j < extra ? 1 : 0);
      if (state.coinsAlive < K.maxObjects) {
        co = freeSlot(state.coins);
        if (!co) { co = { id: 0, alive: false, value: 0, kind: 0, x: 0, y: 0, bornStep: 0 }; state.coins.push(co); }
        co.id = state.nextId++; co.alive = true; co.value = v; co.kind = coinKind(v);
        co.x = RNG.range(rng, mat.x0 + e, mat.x1 - e); co.y = RNG.range(rng, mat.y0 + e, mat.y1 - e);
        co.bornStep = state.step;
        state.coinsAlive++;
        ev.push({ t: 'coinSpawn', id: co.id, value: v, kind: co.kind, x: co.x, y: co.y, counter: counter });
      } else {
        // the mat is full of objects: a random one grows (coin -> stack -> sack)
        var pick = RNG.int(rng, state.coinsAlive);
        for (i = 0; i < state.coins.length; i++) { co = state.coins[i]; if (co.alive && pick-- === 0) break; }
        co.value += v; co.kind = coinKind(co.value);
        ev.push({ t: 'coinMerge', id: co.id, add: v, value: co.value, kind: co.kind, counter: counter, x: co.x, y: co.y });
      }
    }
    state.matValue += V;
    state.tally.coinsEarned += V;
    return n;
  }

  function runCustomers(state) {
    var Ls = C.layout.stand, step = state.step, eff = state.eff, ev = state.events, T = state.tally;
    var stock = state.stand.stock, speed = C.stand.customerSpeed, c, i, k, ctr, cu, lay, at;
    var sec = Math.floor(step / C.sim.hz);

    // arrivals: one per interval and counter, while its queue has room (a full queue holds the arrival back)
    for (c = 0; c < state.counters.length; c++) {
      ctr = state.counters[c];
      if (!ctr.open || step < ctr.nextArrivalStep || ctr.queue.length >= C.stand.queueMax) continue;
      cu = newCustomer(state, c, ctr.queue.length);
      ctr.nextArrivalStep = step + S(RNG.jitter(state.rng, eff.customerInterval, C.stand.intervalJitter));
      ev.push({ t: 'customerSpawn', id: cu.id, counter: c, look: cu.look, x: cu.x, y: cu.y });
    }

    for (i = 0; i < state.customers.length; i++) {
      cu = state.customers[i];
      if (!cu.alive) continue;
      cu.px = cu.x; cu.py = cu.y;
      lay = Ls.counters[cu.counter]; ctr = state.counters[cu.counter];

      if (cu.state === 'walkIn') {
        at = lay.slots[cu.slot];
        if (walk(cu, at.x, at.y, speed)) {
          cu.state = 'queue';
          ev.push({ t: 'customerArrive', id: cu.id, counter: cu.counter, slot: cu.slot });
        }
      } else if (cu.state === 'queue') {
        at = lay.slots[cu.slot];
        if (cu.x !== at.x || cu.y !== at.y) walk(cu, at.x, at.y, speed);            // shuffle forward
        else if (cu.slot === 0 && ctr.servingId === -1 && stock.length > 0) {
          // service starts: it lasts serviceTime whatever the basket
          cu.state = 'serve';
          cu.want = Math.min(eff.basket, stock.length);
          cu.took = 0;
          ctr.servingId = cu.id;
          ctr.serveEndStep = step + S(C.stand.serviceTime);
          cu.nextTakeStep = step + takeGap(cu.want);
          ev.push({ t: 'serveStart', id: cu.id, counter: cu.counter, n: cu.want });
        }
      } else if (cu.state === 'serve') {
        // fruit hop out of the boxes one by one, oldest first; what arrives meanwhile may top the basket up
        if (cu.took < eff.basket && stock.length > 0 && step >= cu.nextTakeStep && step < ctr.serveEndStep) {
          var type = stock.shift(), value = C.fruits[type].value, seq = state.stand.seq++;
          cu.basket.push(type); cu.value += value; cu.took++;
          cu.nextTakeStep = step + takeGap(cu.want);
          T.sold[type]++; T.fruitSold++;
          state.stats.secSold[sec]++;
          ev.push({ t: 'fruitSold', type: type, value: value, id: cu.id, counter: cu.counter, k: cu.took - 1, seq: seq, stock: stock.length });
        }
        if (step >= ctr.serveEndStep && cu.took === 0) {
          // Nobody leaves without fruit. The other counter took the stock before this customer's first
          // fruit hopped: it is simply first in line again and gets a whole service when fruit arrives.
          cu.state = 'queue'; cu.want = 0; cu.nextTakeStep = -1;
          ctr.servingId = -1; ctr.serveEndStep = -1;
        } else if (step >= ctr.serveEndStep) {
          var coinCount = payOut(state, cu.counter, cu.value);
          T.customersServed++;
          state.stats.secCoins[sec] += cu.value;
          ev.push({ t: 'sale', id: cu.id, counter: cu.counter, value: cu.value, n: cu.took, coinCount: coinCount });
          milestone(state, 'firstSale');
          cu.state = 'leave'; cu.slot = -1; cu.wp = 0;
          ctr.servingId = -1; ctr.serveEndStep = -1;
          ctr.queue.shift();
          for (k = 0; k < ctr.queue.length; k++) { var behind = customerById(state, ctr.queue[k]); if (behind) behind.slot = k; }
          ev.push({ t: 'customerLeave', id: cu.id, counter: cu.counter });
        }
      } else {
        // leaving: down to the lower lane, then off along the road
        at = cu.wp === 0 ? lay.exitVia : lay.exit;
        if (walk(cu, at.x, at.y, speed)) {
          if (cu.wp === 0) cu.wp = 1;
          else {
            cu.alive = false;
            state.customersAlive--;
            ev.push({ t: 'customerGone', id: cu.id });
          }
        }
      }
    }
  }

  /** Steps between two fruit hopping into a basket: `want` fruit spread over the first ~70 % of the service. */
  function takeGap(want) {
    var g = Math.floor(S(C.stand.serviceTime) * TUNE.takeSpread / Math.max(1, want));
    return g < 1 ? 1 : (g > TUNE.takeGapMax ? TUNE.takeGapMax : g);
  }

  // ==========================================================================
  // 7. Purchases: upgrades that are due, the open set of pads, the finale card
  // ==========================================================================
  function runPurchases(state) {
    var pads = state.pads, step = state.step, i;
    for (i = 0; i < pads.length; i++) if (pads[i].state === 'paying' && step >= pads[i].doneStep) applyPurchase(state, pads[i]);
    if (padsDirty) refreshPads(state);
    var fin = state.finale;
    if (fin.started && !fin.card && step >= fin.startStep + S(C.finale.show)) {
      fin.card = true; fin.cardStep = step;
      state.events.push({ t: 'finaleCard' });
    }
  }

  /** The upgrade lands, whether or not the player is still on the pad. */
  function applyPurchase(state, pad) {
    var ev = state.events, step = state.step, pi = pad.purchase, pu = C.purchases[pi], St = state.stats, k, t;
    state.bought[pi] = true;
    state.boughtCount++;
    state.levels[pad.index]++;
    pad.level = state.levels[pad.index];
    var old = state.eff, eff = Sim.computeEff(state.levels), changes = {};
    for (k in eff) if (old[k] !== eff[k] && typeof eff[k] !== 'object') changes[k] = [old[k], eff[k]];
    state.eff = eff;
    pad.state = 'applied';                         // transient: refreshPads() decides open / sunk / done below
    pad.payStep = -1; pad.doneStep = -1; pad.dwell = 0;
    pad.needStepOff = U.dist2(state.player.x, state.player.y, pad.x, pad.y) <= C.padRules.radius * C.padRules.radius;
    padsDirty = true;
    state.flags.firstPurchase = true;
    state.guide.lastProgressStep = step;
    St.purchaseStep[pi] = step;
    var gap = step - (St.lastPurchaseStep < 0 ? 0 : St.lastPurchaseStep);
    if (gap > St.longestGapSteps) St.longestGapSteps = gap;
    St.lastPurchaseStep = step;

    ev.push({ t: 'purchase', purchase: pi, pad: pad.index, level: pad.level, cost: pu.cost, count: state.boughtCount });
    ev.push({ t: 'upgrade', pad: pad.index, level: pad.level, changes: changes });

    // ---- consequences ----
    if (pi === 0) milestone(state, 'firstUpgrade');
    switch (pad.id) {
      case 'haulerCat':
        hire(state, 'hauler');
        milestone(state, 'firstHauler');
        break;
      case 'leverCat': hire(state, 'lever'); milestone(state, 'leverCat'); break;
      case 'cashierCat': hire(state, 'cashier'); break;
      case 'newFruits':
        for (t = 0; t < C.fruits.length; t++) {
          var un = C.fruits[t].unlock;
          if (un.by === 'newFruits' && un.level <= pad.level && !state.unlocked[t]) {
            state.unlocked[t] = true;
            ev.push({ t: 'fruitUnlock', type: t, rarity: C.fruits[t].rarity, reason: 'newFruits' });
          }
        }
        state.flags.pairRarity = pad.level;        // the next unscripted spin shows the new rarity off as a Pair
        milestone(state, pad.level === 1 ? 'uncommon' : (pad.level === 2 ? 'rare' : (pad.level === 3 ? 'epic' : 'legendary')));
        break;
      case 'secondCounter':
        state.counters[1].open = true;
        state.counters[1].nextArrivalStep = step;  // its first customer appears at once
        break;
      case 'goldenTree':
        state.finale.started = true; state.finale.startStep = step; state.finale.megaPending = true;
        ev.push({ t: 'finaleStart' });
        milestone(state, 'goldenTree');
        break;
    }
    if (eff.haulers >= 3 && eff.cashierCat) milestone(state, 'haulers3Cashier');
  }

  /**
   * The open set (GDD §10 "Order"): nothing before the first coins; only purchase 0 until the first
   * purchase; afterwards the openAtOnce lowest-numbered unbought purchases whose previous level is
   * bought, Golden Tree only when it is the last one left. A purchase that is being paid for still
   * counts as unbought, so nothing new opens before it lands.
   */
  function refreshPads(state) {
    var pads = state.pads, ev = state.events, step = state.step, i, n = 0, last = C.purchases.length - 1;
    var offers = [];                               // purchase on offer per pad (-1 none); purchases are rare
    for (i = 0; i < pads.length; i++) offers.push(-1);
    if (state.flags.firstCoins) {
      var max = state.flags.firstPurchase ? C.padRules.openAtOnce : 1;
      for (i = 0; i < C.purchases.length && n < max; i++) {
        if (state.bought[i]) continue;
        var pu = C.purchases[i];
        if (state.levels[pu.padIndex] !== pu.level - 1) continue;          // its previous level is not bought yet
        if (i === last && state.boughtCount < last) continue;              // Golden Tree: only after the other 24
        if (!state.flags.firstPurchase && i !== 0) break;
        offers[pu.padIndex] = i; n++;
      }
    }
    for (i = 0; i < pads.length; i++) {
      var pad = pads[i], offer = offers[i];
      if (pad.state === 'paying') continue;
      if (offer >= 0) {
        if (pad.state === 'open' && pad.purchase === offer) continue;
        var first = pad.openedStep < 0;
        pad.state = 'open'; pad.purchase = offer; pad.cost = C.purchases[offer].cost; pad.dwell = 0; pad.openedStep = step;
        ev.push({ t: 'padOpen', pad: i, purchase: offer, level: pad.level + 1, cost: pad.cost, first: first });
      } else if (pad.state === 'open' || pad.state === 'applied') {
        pad.purchase = -1; pad.cost = 0; pad.dwell = 0;
        if (pad.level >= pad.maxLevel) pad.state = 'done';
        else if (pad.level > 0) pad.state = 'sunk';
        else { pad.state = 'hidden'; continue; }
        ev.push({ t: 'padSink', pad: i, done: pad.state === 'done' });
      }
    }
  }

  // ==========================================================================
  // 8. Guide marker (GDD §12; computed here so that acceptance test 5 is testable)
  // ==========================================================================
  /** Sets guide.kind / pad / x / y to the first target that applies. */
  function guideTarget(state) {
    var g = state.guide, p = state.player, eff = state.eff, Ls = C.layout.stand, i;
    var ground = 0;
    for (i = 0; i < state.fruits.length; i++) if (state.fruits[i].alive && state.fruits[i].state === 'ground') { ground = 1; break; }
    g.pad = -1;
    if (p.stack.length > 0 && (p.stack.length >= eff.stackCap || !ground ||
                               (TUNE.guideHoldUnload && p.inDelivery && state.stand.stock.length < eff.storageCap))) {
      g.kind = 'delivery'; g.x = Ls.deliveryPoint.x; g.y = Ls.deliveryPoint.y; return;
    }
    // An affordable pad comes BEFORE the coin mat (GDD §12 lists them the other way round): customers keep
    // paying, so coins lie on the mat nearly all the time and the arrow would never show the first upgrade.
    var best = -1;
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      if (pad.state !== 'open' || state.balance < pad.cost) continue;
      if (best < 0 || pad.purchase < state.pads[best].purchase) best = i;     // costs never decrease along the order
    }
    if (best >= 0) { g.kind = 'pad'; g.pad = best; g.x = state.pads[best].x; g.y = state.pads[best].y; return; }
    if (state.matValue > 0 || (TUNE.guideMatOnService && (state.counters[0].servingId !== -1 || state.counters[1].servingId !== -1))) {
      g.kind = 'mat'; g.x = Ls.matPoint.x; g.y = Ls.matPoint.y; return;
    }
    if (ground) { g.kind = 'drop'; g.x = (eff.drop.x0 + eff.drop.x1) / 2; g.y = (eff.drop.y0 + eff.drop.y1) / 2; return; }
    g.kind = 'spin'; g.x = C.layout.spinSpot.x; g.y = C.layout.spinSpot.y;
  }

  function updateGuide(state) {
    var g = state.guide, F = state.flags, kind = g.kind, pad = g.pad, on = g.on;
    if (F.firstCat) {                              // once a cat is hired the marker never returns
      g.on = false; g.kind = 'none'; g.pad = -1;
    } else {
      guideTarget(state);
      g.on = !F.firstPurchase || state.step - g.lastProgressStep > S(C.guide.idleReturn);
    }
    if (g.kind !== kind || g.pad !== pad || g.on !== on) state.events.push({ t: 'guide', kind: g.kind, pad: g.pad, x: g.x, y: g.y, on: g.on });
  }

  // ==========================================================================
  // 9. Statistics
  // ==========================================================================
  function updateStats(state, sec) {
    var St = state.stats, pk = St.peaks, carried = state.player.stack.length, i;
    for (i = 0; i < state.cats.length; i++) carried += state.cats[i].stack.length;
    // objects in motion: fruit in the air or in a stack, plus every character (no particles)
    var moving = (state.tree.out - nGround) + carried + 1 + state.cats.length + state.customersAlive;
    if (moving > St.secMoving[sec]) St.secMoving[sec] = moving;
    if (moving > pk.moving) pk.moving = moving;
    if (state.tree.out > pk.out) pk.out = state.tree.out;
    if (state.coinsAlive > pk.coinObjects) pk.coinObjects = state.coinsAlive;
    if (state.customersAlive > pk.customers) pk.customers = state.customersAlive;
    if (state.stand.stock.length > pk.stock) pk.stock = state.stand.stock.length;
    if (carried > pk.carried) pk.carried = carried;
  }

  // ==========================================================================
  // check(state) -> array of problem strings (empty = all good)
  // Conservation and sanity rules of GDD §16/§17. Reads only the documented
  // shape, so it stays valid whatever step() does. Runs after every step in
  // the headless test and in ?debug=1.
  // ==========================================================================
  Sim.check = function (state) {
    var bad = [], i, t, n = C.fruits.length, T = state.tally;
    function num(v, name) {
      if (typeof v !== 'number' || v !== v || v === Infinity || v === -Infinity) bad.push(name + ' is not a finite number: ' + v);
      else if (v < 0) bad.push(name + ' is negative: ' + v);
    }
    function isType(v) { return typeof v === 'number' && v >= 0 && v < n && Math.floor(v) === v; }
    // --- fruit: produced = on tree + out (air/ground) + carried + in stand + sold, per type
    var here = [];
    for (t = 0; t < n; t++) here.push(0);
    var alive = 0, growing = 0, out = 0, ids = {};
    for (i = 0; i < state.fruits.length; i++) {
      var f = state.fruits[i];
      if (!f.alive) continue;
      alive++;
      if (!isType(f.type)) { bad.push('fruit ' + f.id + ' has the type ' + f.type); continue; }
      here[f.type]++;
      if (ids[f.id]) bad.push('two objects share the id ' + f.id);
      ids[f.id] = true;
      if (f.state === 'grow') growing++;
      else if (f.state === 'fall' || f.state === 'ground') out++;
      else bad.push('fruit ' + f.id + ' has unknown state ' + f.state);
      if (f.x !== f.x || f.y !== f.y) bad.push('fruit ' + f.id + ' has a NaN position');
      if (!(f.id < state.nextId)) bad.push('fruit ' + f.id + ' has an id that nextId ' + state.nextId + ' will hand out again');
    }
    var carried = 0;
    for (i = 0; i < state.player.stack.length; i++) {
      if (!isType(state.player.stack[i])) { bad.push('the player carries a ' + state.player.stack[i]); continue; }
      here[state.player.stack[i]]++; carried++;
    }
    var haulers = 0, levers = 0, cashiers = 0, haulerN = {};
    for (var c = 0; c < state.cats.length; c++) {
      var cat = state.cats[c];
      for (i = 0; i < cat.stack.length; i++) {
        if (!isType(cat.stack[i])) { bad.push('cat ' + cat.id + ' carries a ' + cat.stack[i]); continue; }
        here[cat.stack[i]]++; carried++;
      }
      if (cat.role === 'hauler' && cat.stack.length > state.eff.haulerCap) bad.push('cat ' + cat.id + ' carries more than its cap');
      if (cat.role !== 'hauler' && cat.stack.length > 0) bad.push('cat ' + cat.id + ' (' + cat.role + ') carries fruit');
      num(cat.unloadN, 'cat ' + cat.id + '.unloadN');
      num(cat.cd, 'cat ' + cat.id + '.cd');
      if (cat.x !== cat.x || cat.y !== cat.y) bad.push('cat ' + cat.id + ' has a NaN position');
      var roleStates = cat.role === 'hauler' ? FTS.Events.ENUMS.haulerState : (cat.role === 'lever' ? FTS.Events.ENUMS.leverState : FTS.Events.ENUMS.cashierState);
      if (!roleStates || roleStates.indexOf(cat.state) < 0) bad.push('cat ' + cat.id + ' (' + cat.role + ') is in the state ' + cat.state);
      if (cat.role === 'hauler') {
        haulers++;
        if (haulerN[cat.n]) bad.push('two haulers share the number ' + cat.n);
        haulerN[cat.n] = true;
        if (!(cat.n >= 0 && cat.n < C.cats.maxHaulers)) bad.push('hauler ' + cat.id + ' has the number ' + cat.n);
      } else if (cat.role === 'lever') levers++;
      else if (cat.role === 'cashier') cashiers++;
      else bad.push('cat ' + cat.id + ' has the role ' + cat.role);
    }
    if (haulers !== state.eff.haulers) bad.push(haulers + ' haulers exist but ' + state.eff.haulers + ' are bought');
    if (levers !== (state.eff.leverCat ? 1 : 0)) bad.push(levers + ' Lever Cats exist, bought: ' + state.eff.leverCat);
    if (cashiers !== (state.eff.cashierCat ? 1 : 0)) bad.push(cashiers + ' Cashier Cats exist, bought: ' + state.eff.cashierCat);
    for (i = 0; i < state.stand.stock.length; i++) {
      if (!isType(state.stand.stock[i])) { bad.push('the stand holds a ' + state.stand.stock[i]); continue; }
      here[state.stand.stock[i]]++;
    }
    // --- claims: one fruit can be claimed by one cat only, and both sides agree
    for (i = 0; i < state.fruits.length; i++) {
      f = state.fruits[i];
      if (!f.alive || !(f.claimedBy > 0)) continue;
      var owner = state.cats[f.claimedBy - 1];
      if (f.state !== 'ground') bad.push('fruit ' + f.id + ' is claimed but not on the ground (' + f.state + ')');
      if (!owner || owner.target !== f.id) bad.push('fruit ' + f.id + ' is claimed by cat ' + f.claimedBy + ' whose target is ' + (owner ? owner.target : 'nobody'));
    }
    for (c = 0; c < state.cats.length; c++) {
      cat = state.cats[c];
      if (cat.id !== c + 1) bad.push('cat at index ' + c + ' has id ' + cat.id);
      if (!(cat.target >= 0)) continue;
      var claimed = null;
      for (i = 0; i < state.fruits.length; i++) if (state.fruits[i].alive && state.fruits[i].id === cat.target) { claimed = state.fruits[i]; break; }
      if (cat.role !== 'hauler') bad.push('cat ' + cat.id + ' (' + cat.role + ') has a fruit target');
      else if (!claimed) bad.push('cat ' + cat.id + ' targets fruit ' + cat.target + ' which does not exist');
      else if (claimed.state !== 'ground' || claimed.claimedBy !== cat.id) bad.push('cat ' + cat.id + ' targets fruit ' + cat.target + ' (' + claimed.state + ', claimedBy ' + claimed.claimedBy + ')');
    }
    var produced = 0, sold = 0;
    for (t = 0; t < n; t++) {
      num(T.produced[t], 'tally.produced[' + t + ']'); num(T.sold[t], 'tally.sold[' + t + ']');
      produced += T.produced[t]; sold += T.sold[t];
      if (T.produced[t] !== here[t] + T.sold[t]) {
        bad.push('fruit not conserved for ' + C.fruits[t].id + ': produced ' + T.produced[t] +
                 ' != in the world ' + here[t] + ' + sold ' + T.sold[t]);
      }
      if (here[t] > 0 && !state.unlocked[t]) bad.push(C.fruits[t].id + ' exists in the world but is not unlocked');
    }
    if (produced !== T.fruitProduced) bad.push('tally.fruitProduced ' + T.fruitProduced + ' != sum by type ' + produced);
    if (sold !== T.fruitSold) bad.push('tally.fruitSold ' + T.fruitSold + ' != sum by type ' + sold);
    if (alive !== state.fruitsAlive) bad.push('fruitsAlive ' + state.fruitsAlive + ' != counted ' + alive);
    if (growing !== state.tree.growing) bad.push('tree.growing ' + state.tree.growing + ' != counted ' + growing);
    if (out !== state.tree.out) bad.push('tree.out ' + state.tree.out + ' != counted ' + out);
    // --- unlocked fruit follow the purchases: a rarity is open as a whole, or not at all
    for (t = 0; t < n; t++) {
      var un = C.fruits[t].unlock;
      if (un.by === 'start' && !state.unlocked[t]) bad.push(C.fruits[t].id + ' is a start fruit but locked');
      if (un.by === 'newFruits' && state.unlocked[t] !== (un.level < state.eff.rarities)) bad.push(C.fruits[t].id + ' unlocked = ' + state.unlocked[t] + ' with ' + state.eff.rarities + ' rarities open');
    }

    // --- coins: earned + granted = on the mat + balance + spent
    var mat = 0, coinObjects = 0;
    for (i = 0; i < state.coins.length; i++) {
      var co = state.coins[i];
      if (!co.alive) continue;
      coinObjects++;
      mat += co.value;
      if (!(co.value > 0) || Math.floor(co.value) !== co.value) bad.push('coin ' + co.id + ' has a bad value ' + co.value);
      if (ids[co.id]) bad.push('two objects share the id ' + co.id);
      ids[co.id] = true;
      if (co.x !== co.x || co.y !== co.y) bad.push('coin ' + co.id + ' has a NaN position');
    }
    num(state.balance, 'balance'); num(state.matValue, 'matValue');
    num(T.coinsEarned, 'tally.coinsEarned'); num(T.coinsSpent, 'tally.coinsSpent');
    num(T.coinsGranted, 'tally.coinsGranted'); num(T.coinsCollected, 'tally.coinsCollected');
    if (mat !== state.matValue) bad.push('matValue ' + state.matValue + ' != sum of coin objects ' + mat);
    if (coinObjects !== state.coinsAlive) bad.push('coinsAlive ' + state.coinsAlive + ' != counted ' + coinObjects);
    if (T.coinsEarned + T.coinsGranted !== state.matValue + state.balance + T.coinsSpent) {
      bad.push('coins not conserved: earned ' + T.coinsEarned + ' + granted ' + T.coinsGranted +
               ' != mat ' + state.matValue + ' + balance ' + state.balance + ' + spent ' + T.coinsSpent);
    }
    if (Math.floor(state.balance) !== state.balance) bad.push('balance is not an integer: ' + state.balance);

    // --- caps
    if (coinObjects > C.coins.maxObjects) bad.push('coin objects ' + coinObjects + ' > cap ' + C.coins.maxObjects);
    if (state.stand.stock.length > state.eff.storageCap) bad.push('stand stock ' + state.stand.stock.length + ' > storage ' + state.eff.storageCap);
    if (state.player.stack.length > state.eff.stackCap) bad.push('player stack ' + state.player.stack.length + ' > cap ' + state.eff.stackCap);
    // ground fruit may reach the cap plus one harvest; the finale burst is exempt
    if (!state.finale.started) {
      var maxHarvest = C.slot.reels * C.slot.multTriple * state.eff.q;
      if (out > state.eff.groundCap + maxHarvest) bad.push('fruit out ' + out + ' > ground cap ' + state.eff.groundCap + ' + one harvest ' + maxHarvest);
    }
    // --- customers: recount, and every queue entry is a live customer of that counter
    var custById = {}, custAlive = 0, queued = [0, 0], k;
    for (i = 0; i < state.customers.length; i++) {
      var cu = state.customers[i];
      if (!cu.alive) continue;
      custAlive++;
      if (custById[cu.id]) bad.push('two customers share the id ' + cu.id);
      if (ids[cu.id]) bad.push('two objects share the id ' + cu.id);
      custById[cu.id] = cu;
      if (cu.x !== cu.x || cu.y !== cu.y) bad.push('customer ' + cu.id + ' has a NaN position');
      if (cu.counter !== 0 && cu.counter !== 1) bad.push('customer ' + cu.id + ' has counter ' + cu.counter);
      else if (cu.state !== 'leave') queued[cu.counter]++;
      if (FTS.Events.ENUMS.customerState.indexOf(cu.state) < 0) bad.push('customer ' + cu.id + ' is in the state ' + cu.state);
      if (cu.basket.length > state.eff.basket) bad.push('customer ' + cu.id + ' holds ' + cu.basket.length + ' fruit, the basket takes ' + state.eff.basket);
      var owed = 0;
      for (k = 0; k < cu.basket.length; k++) owed += isType(cu.basket[k]) ? C.fruits[cu.basket[k]].value : NaN;
      if (owed !== cu.value) bad.push('customer ' + cu.id + ' owes ' + cu.value + ' for a basket worth ' + owed);
    }
    if (custAlive !== state.customersAlive) bad.push('customersAlive ' + state.customersAlive + ' != counted ' + custAlive);
    for (i = 0; i < state.counters.length; i++) {
      var ctr = state.counters[i];
      if (ctr.queue.length > C.stand.queueMax) bad.push('queue ' + i + ' holds ' + ctr.queue.length + ' > ' + C.stand.queueMax);
      for (k = 0; k < ctr.queue.length; k++) {
        var qc = custById[ctr.queue[k]];
        if (!qc) bad.push('queue ' + i + ' lists customer ' + ctr.queue[k] + ' who does not exist');
        else if (qc.counter !== i || qc.state === 'leave') bad.push('queue ' + i + ' lists customer ' + qc.id + ' (counter ' + qc.counter + ', ' + qc.state + ')');
        else if (ctr.queue.indexOf(ctr.queue[k]) !== k) bad.push('queue ' + i + ' lists customer ' + qc.id + ' twice');
        else if (qc.slot !== k) bad.push('customer ' + qc.id + ' is number ' + k + ' in queue ' + i + ' but stands on slot ' + qc.slot);
      }
      if (queued[i] !== ctr.queue.length) bad.push('queue ' + i + ' holds ' + ctr.queue.length + ' but ' + queued[i] + ' customers of that counter have not left');
      if (ctr.servingId !== -1) {
        var sc = custById[ctr.servingId];
        if (!sc || sc.state !== 'serve' || sc.counter !== i) bad.push('counter ' + i + ' serves customer ' + ctr.servingId + ' who is not being served there');
      }
      if (!ctr.open && ctr.queue.length) bad.push('closed counter ' + i + ' has a queue');
      if (ctr.open !== (i < state.eff.counters)) bad.push('counter ' + i + ' open = ' + ctr.open + ' with ' + state.eff.counters + ' counters bought');
    }
    // --- one spin at most (structural: there is one spin object) and its bookkeeping
    if (state.spin.active === state.tree.ready) bad.push('spin.active and tree.ready disagree');
    if (state.tree.paused && !state.tree.ready) bad.push('tree is paused while a spin is running');
    // a harvest already started always drops in full: every drop is a fruit object before the cycle ends
    if (!state.spin.active && state.spin.nextGrow < state.spin.drops.length) bad.push('spin ' + state.spin.n + ' ended with fruit never grown');
    if (state.spin.nextGrow > state.spin.drops.length) bad.push('spin.nextGrow is past the end of spin.drops');
    if (state.spin.n !== T.spins) bad.push('spin.n ' + state.spin.n + ' != tally.spins ' + T.spins);
    // every spin is counted once as standard, pair or jackpot, when its result shows
    var shown = T.spins - (state.spin.active && state.step < state.spin.highlightStep ? 1 : 0);
    if (T.standards + T.pairs + T.jackpots !== shown) bad.push('outcomes ' + T.standards + ' + ' + T.pairs + ' + ' + T.jackpots + ' != spins shown ' + shown);
    // --- finale flags
    var fin = state.finale;
    if ((fin.megaPending || fin.megaDone || fin.card) && !fin.started) bad.push('finale flags are set before the finale started');
    if (fin.megaPending && fin.megaDone) bad.push('finale.megaPending and megaDone are both true');
    if (fin.megaPending && state.tree.ready && state.step > fin.startStep) bad.push('the mega Jackpot is pending while the tree is ready');
    if (fin.started !== state.eff.golden) bad.push('finale.started = ' + fin.started + ' but Golden Tree bought = ' + state.eff.golden);
    // --- player
    var p = state.player, W = C.layout.walk;
    if (p.x !== p.x || p.y !== p.y) bad.push('player position is NaN');
    else if (p.x < W.x0 || p.x > W.x1 || p.y < W.y0 || p.y > W.y1) bad.push('the player is outside the walkable area: ' + p.x + ', ' + p.y);
    if (p.vx !== p.vx || p.vy !== p.vy) bad.push('player velocity is NaN');
    num(p.unloadN, 'player.unloadN'); num(p.pickCd, 'player.pickCd'); num(p.unloadCd, 'player.unloadCd');
    // --- purchases; coins spent = the prices of everything bought or being paid for
    var count = 0, spent = 0, lv = [];
    for (i = 0; i < state.pads.length; i++) lv.push(0);
    for (i = 0; i < state.bought.length; i++) if (state.bought[i]) { count++; spent += C.purchases[i].cost; lv[C.purchases[i].padIndex]++; }
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      if (pad.state === 'paying') spent += pad.cost;
      if (FTS.Events.ENUMS.padState.indexOf(pad.state) < 0) bad.push('pad ' + pad.id + ' is in the state ' + pad.state);
      if (lv[i] !== state.levels[i] || pad.level !== state.levels[i]) bad.push('pad ' + pad.id + ': level ' + pad.level + ', levels[] ' + state.levels[i] + ', purchases bought ' + lv[i]);
      if (pad.state === 'open' || pad.state === 'paying') {
        var pu = C.purchases[pad.purchase];
        if (!pu || pu.padIndex !== i || pu.level !== pad.level + 1 || pad.cost !== pu.cost || state.bought[pad.purchase]) bad.push('pad ' + pad.id + ' offers purchase ' + pad.purchase + ' at ' + pad.cost);
      } else if (pad.purchase !== -1 || pad.cost !== 0) bad.push('pad ' + pad.id + ' (' + pad.state + ') still offers purchase ' + pad.purchase);
      if (pad.state === 'done' && pad.level !== pad.maxLevel) bad.push('pad ' + pad.id + ' is done at level ' + pad.level + ' of ' + pad.maxLevel);
      if (pad.state === 'hidden' && pad.level !== 0) bad.push('pad ' + pad.id + ' is hidden at level ' + pad.level);
      if (!(pad.dwell >= 0 && pad.dwell <= U.steps(C.padRules.dwell))) bad.push('pad ' + pad.id + ' has dwell ' + pad.dwell);
      if (pad.dwell > 0 && pad.state !== 'open') bad.push('pad ' + pad.id + ' (' + pad.state + ') has a running dwell');
    }
    if (count !== state.boughtCount) bad.push('boughtCount ' + state.boughtCount + ' != counted ' + count);
    if (spent !== T.coinsSpent) bad.push('tally.coinsSpent ' + T.coinsSpent + ' != prices of the bought purchases and paying pads ' + spent);
    if (state.bought[C.purchases.length - 1] && count !== C.purchases.length) bad.push('Golden Tree is bought with only ' + count + ' purchases');
    // --- eff is what the levels say
    var want = Sim.computeEff(state.levels);
    for (var key in want) if (want[key] !== state.eff[key]) bad.push('eff.' + key + ' is ' + state.eff[key] + ', the levels give ' + want[key]);
    return bad;
  };

  // --------------------------------------------------------------------------
  // stats(state) -> plain object for __game.stats() and the tests (times in s)
  // --------------------------------------------------------------------------
  Sim.stats = function (state) {
    var S2 = state.stats, hz = C.sim.hz, i, k;
    function sec(step) { return step < 0 ? null : Math.round(step / hz * 10) / 10; }
    function windowSum(arr, fromSec, toSec) {      // [fromSec, toSec)
      var s = 0;
      for (var j = Math.max(0, fromSec); j < toSec && j < arr.length; j++) s += arr[j] || 0;
      return s;
    }
    function windowMax(arr, fromSec, toSec) {
      var m = 0;
      for (var j = Math.max(0, fromSec); j < toSec && j < arr.length; j++) if ((arr[j] || 0) > m) m = arr[j];
      return m;
    }
    var milestones = {};
    for (k in S2.milestones) milestones[k] = sec(S2.milestones[k]);
    var purchases = [];
    for (i = 0; i < S2.purchaseStep.length; i++) purchases.push(sec(S2.purchaseStep[i]));
    var seconds = state.step / hz;
    var minutes = Math.max(seconds / 60, 1 / 60);
    // escalation: the last minute before the finale against the first minute (§17 test 6)
    var esc = null;
    var endSec = S2.milestones.goldenTree >= 0 ? Math.floor(S2.milestones.goldenTree / hz) : -1;
    if (endSec >= 120) {
      var first = { coins: windowSum(S2.secCoins, 0, 60), sold: windowSum(S2.secSold, 0, 60), moving: windowMax(S2.secMoving, 0, 60) };
      var last = { coins: windowSum(S2.secCoins, endSec - 60, endSec), sold: windowSum(S2.secSold, endSec - 60, endSec), moving: windowMax(S2.secMoving, endSec - 60, endSec) };
      esc = {
        first: first, last: last,
        coins: first.coins > 0 ? last.coins / first.coins : null,
        sold: first.sold > 0 ? last.sold / first.sold : null,
        moving: first.moving > 0 ? last.moving / first.moving : null
      };
    }
    return {
      step: state.step,
      seconds: Math.round(seconds * 10) / 10,
      milestones: milestones,                 // name -> seconds or null
      purchases: purchases,                   // [25] seconds or null
      purchasesBought: state.boughtCount,
      longestPurchaseGap: Math.round(S2.longestGapSteps / hz * 10) / 10,
      coinsEarned: state.tally.coinsEarned,
      coinsSpent: state.tally.coinsSpent,
      balance: state.balance,
      matValue: state.matValue,
      fruitProduced: state.tally.fruitProduced,
      fruitSold: state.tally.fruitSold,
      spins: state.tally.spins,
      jackpots: state.tally.jackpots,
      coinsPerMinute: Math.round(state.tally.coinsEarned / minutes * 10) / 10,
      soldPerMinute: Math.round(state.tally.fruitSold / minutes * 10) / 10,
      peaks: {
        out: S2.peaks.out, coinObjects: S2.peaks.coinObjects, customers: S2.peaks.customers,
        moving: S2.peaks.moving, stock: S2.peaks.stock, carried: S2.peaks.carried
      },
      escalation: esc                         // null until the finale; ratios last/first minute
    };
  };

  // --------------------------------------------------------------------------
  // Debug entry points (used by FTS.Debug; keep conservation intact)
  // --------------------------------------------------------------------------
  /** Adds coins to the balance (counted in tally.coinsGranted). */
  Sim.grant = function (state, coins) {
    coins = Math.max(0, Math.floor(coins || 0));
    state.balance += coins;
    state.tally.coinsGranted += coins;
    return state.balance;
  };

  /**
   * Fills every cap for the performance test (§17 test 7): all purchases bought, fruit out at the
   * ground cap, 60 coin objects, a full stand, full queues, every cat hired with a full stack
   * (haulers waiting at the full stand), the player's stack full. check() stays clean; the game
   * keeps running from here. A game whose finale had not started comes out FINISHED (golden tree,
   * no mega Jackpot, no end card), like a loaded finished game.
   */
  Sim.stress = function (state) {
    var T = state.tally, Lc = C.layout, rng = state.rng, step = state.step, i, t, k;

    // ---- every purchase bought, every pad done -----------------------------------------------
    T.coinsSpent = 0;
    for (i = 0; i < C.purchases.length; i++) {
      var pu = C.purchases[i];
      T.coinsSpent += pu.cost;
      if (state.bought[i]) continue;
      state.bought[i] = true;
      state.stats.purchaseStep[i] = step;
    }
    state.boughtCount = C.purchases.length;
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      state.levels[i] = pad.maxLevel;
      pad.level = pad.maxLevel; pad.state = 'done'; pad.purchase = -1; pad.cost = 0; pad.dwell = 0;
      pad.needStepOff = false; pad.payStep = -1; pad.doneStep = -1;
      if (pad.openedStep < 0) pad.openedStep = step;
    }
    state.eff = Sim.computeEff(state.levels);
    var eff = state.eff;
    state.stats.lastPurchaseStep = step;
    for (t = 0; t < C.fruits.length; t++) state.unlocked[t] = true;
    var F = state.flags;
    F.firstCoins = F.firstPurchase = F.firstCat = true; F.pairRarity = -1;
    var ms = state.stats.milestones;
    for (k in ms) if (ms[k] < 0 && k !== 'firstSpin' && k !== 'firstSale' && k !== 'firstJackpot') ms[k] = step;
    if (!state.finale.started) {
      state.finale.started = true; state.finale.startStep = step;
      state.finale.megaPending = false; state.finale.megaDone = true;
      state.finale.card = true; state.finale.cardStep = step;
    }
    state.player.onPad = -1;
    state.guide.on = false; state.guide.kind = 'none'; state.guide.pad = -1;

    function anyFruit() {
      var f = rollFruit(state);
      T.produced[f]++; T.fruitProduced++;
      state.seen[f] = true;
      return f;
    }

    // ---- fruit on the ground up to the cap ----------------------------------------------------
    for (i = 0; i < state.fruits.length; i++) state.fruits[i].claimedBy = 0;
    while (state.tree.out + state.tree.growing < eff.groundCap) {
      var f = freeSlot(state.fruits);
      if (!f) {
        f = { id: 0, alive: false, type: 0, state: 'ground', reel: 0, spin: 0, i: 0, wave: 0, n: 0, pulledBy: 'player', fountain: false,
              bx: 0, by: 0, x: 0, y: 0, growStep: 0, detachStep: 0, landStep: 0, claimedBy: 0 };
        state.fruits.push(f);
      }
      f.id = state.nextId++; f.alive = true; f.type = anyFruit(); f.state = 'ground';
      f.reel = 0; f.spin = state.spin.n; f.i = 0; f.wave = 0; f.n = 1; f.pulledBy = 'player'; f.fountain = false;
      f.bx = Lc.tree.fruitZone[eff.treeStage].cx; f.by = Lc.tree.fruitZone[eff.treeStage].cy;
      f.x = RNG.range(rng, eff.drop.x0, eff.drop.x1); f.y = RNG.range(rng, eff.drop.y0, eff.drop.y1);
      f.growStep = f.detachStep = f.landStep = step; f.claimedBy = 0;
      state.fruitsAlive++; state.tree.out++;
    }

    // ---- stacks: the player and every cat ------------------------------------------------------
    while (state.player.stack.length < eff.stackCap) state.player.stack.push(anyFruit());
    var haulers = 0, lever = false, cashier = false;
    for (i = 0; i < state.cats.length; i++) {
      if (state.cats[i].role === 'hauler') haulers++;
      else if (state.cats[i].role === 'lever') lever = true;
      else cashier = true;
    }
    while (haulers < C.cats.maxHaulers) { addCat(state, 'hauler'); haulers++; }
    if (!lever) addCat(state, 'lever');
    if (!cashier) addCat(state, 'cashier');
    while (state.stand.stock.length < eff.storageCap) state.stand.stock.push(anyFruit());
    for (i = 0; i < state.cats.length; i++) {
      var cat = state.cats[i];
      cat.target = -1;
      if (cat.role !== 'hauler') { if (cat.state === 'intro') settleCat(state, cat); continue; }
      // haulers stand at their slots with full stacks, waiting for room in the full stand
      var slot = Lc.stand.deliverySlots[cat.n];
      while (cat.stack.length < eff.haulerCap) cat.stack.push(anyFruit());
      cat.x = cat.px = cat.tx = slot.x; cat.y = cat.py = cat.ty = slot.y;
      cat.state = 'wait'; cat.stateStep = step; cat.cd = 0; cat.unloadN = 0; cat.wp = 0; cat.faceY = 1;
    }

    // ---- both queues full ----------------------------------------------------------------------
    for (var c = 0; c < state.counters.length; c++) {
      var ctr = state.counters[c], lay = Lc.stand.counters[c];
      if (!ctr.open) { ctr.open = true; ctr.nextArrivalStep = step; }
      while (ctr.queue.length < C.stand.queueMax) {
        var cu = newCustomer(state, c, ctr.queue.length);
        cu.state = 'queue';
        cu.x = cu.px = lay.slots[cu.slot].x; cu.y = cu.py = lay.slots[cu.slot].y;
      }
    }

    // ---- 60 coin objects on the mat (coin, stack and sack looks) -------------------------------
    var mat = Lc.stand.mat, e = TUNE.coinEdge, values = [1, 3, 8, 12, 20, 45, 120, 300];
    while (state.coinsAlive < C.coins.maxObjects) {
      var co = freeSlot(state.coins);
      if (!co) { co = { id: 0, alive: false, value: 0, kind: 0, x: 0, y: 0, bornStep: 0 }; state.coins.push(co); }
      co.id = state.nextId++; co.alive = true; co.value = values[state.coinsAlive % values.length]; co.kind = coinKind(co.value);
      co.x = RNG.range(rng, mat.x0 + e, mat.x1 - e); co.y = RNG.range(rng, mat.y0 + e, mat.y1 - e); co.bornStep = step;
      state.coinsAlive++; state.matValue += co.value;
    }

    // ---- the coin equation: what was invented is "granted" ---------------------------------------
    T.coinsGranted = state.matValue + state.balance + T.coinsSpent - T.coinsEarned;
    if (T.coinsGranted < 0) { state.balance -= T.coinsGranted; T.coinsGranted = 0; }
    state.events.length = 0;
    return state;
  };

  FTS.Sim = Sim;

})(FTS);

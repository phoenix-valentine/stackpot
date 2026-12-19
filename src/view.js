/* ==========================================================================
 * src/view.js  —  FTS.View: camera + view-model (state and events -> animated things).
 * Owner: render agent (together with render.js).   Browser-only.
 *
 * The view-model owns HOW THINGS MOVE: every cosmetic animation attached to a
 * scene object. render.js only stamps what this file computes.
 *
 * Three kinds of animation live here, and the split is what keeps the scene
 * rebuildable from the state alone (reset(state), CONTRACT F.3):
 *
 *  1. SCHEDULE-DRIVEN (no memory at all): reels, lever, fruit growing, falling
 *     and bouncing. They are pure functions of the state and the clock
 *     View.clock = state.step - 1 + alpha (the same instant the interpolated
 *     positions lerp(px, x, alpha) show). Exact at any ?speed and in __game.frame().
 *  2. EVENT-DRIVEN flights and pops (pooled): hops into stacks, unload arcs,
 *     sale hops, coin pops and streams, pad rise / sink, upgrade transformations.
 *     Counts changed at the sim event; a flight only hides the object at its
 *     destination until it lands, so nothing is ever visible twice or missing.
 *     After reset() they simply appear finished.
 *  3. CONTINUOUS feel (springs integrated in update): the stack sway, the lever
 *     at rest, the canopy shake, body lean, the camera.
 *
 * Never writes the sim state, never draws from state.rng (cosmetic randomness
 * is a hash of the object id, so a redraw of the same frame is identical).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util;
  var LAY = C.layout, LOOK = C.look, HZ = C.sim.hz;
  var TREE = LAY.tree, STAND = LAY.stand;

  // ---------------------------------------------------------------------------
  // Cosmetic tunables of the view-model (CONTRACT A.6). Times in s, lengths in u.
  // ---------------------------------------------------------------------------
  var VT = C.viewTune = {
    reel: {
      speed: 13,            // cells per second at the base cycle; divided by the spin's beat factor (cat pull: lazier)
      maxSpeed: 20,         // cells/s cap (faster would alias on a 60 Hz screen; the blur sprite carries the speed)
      spread: 0.09,         // reel 0 runs this much slower, reel 2 this much faster than reel 1
      accel: 0.16,          // s (scaled with the cycle): standstill -> full speed
      decel: 0.30,          // s (scaled): braking before a normal stop
      endSpeed: 0.28,       // fraction of full speed left at the stop (it lands with a clunk, not a glide)
      teaseCrawl: 0.10,     // fraction of full speed a teased reel crawls at just before it stops
      overshoot: 0.17,      // cells the symbol swings past its rest position
      settleFreq: 38, settleDecay: 14, settle: 0.4,   // rad/s, 1/s, s: the damped bounce after a stop
      blurFrom: 6, blurFull: 14,                      // cells/s: sym_blur fades in between these speeds
      stretch: 0.018,       // vertical stretch of a moving symbol per cell/s
      pulsePair: 0.22,      // scale pulse of matched symbols during the highlight beat
      pulseIdle: 0.05,      // their gentle pulse until the cycle ends
      pulseJackpot: 0.17, pulseRate: 2.4,             // Jackpot: all reels pulse, this many times per second (< 3)
      highlightMin: 0.25    // s: the strong pulse is never shorter
    },
    lever: {
      wind: 0.12, back: 0.16,                         // anticipation: this share of the beat, this far back (rad)
      down: 0.4,            // by this share of the beat it has slammed down ...
      hold: 0.52, thud: 0.09,                         // ... rebounds a little at the stop until here, then springs back
      wobble: 0.2, wobbleFreq: 30, wobbleDecay: 11, settle: 0.35,   // spring-back overshoot after the beat
      omega: 15, zeta: 0.32 // the lever at rest (up <-> drooping) is a soft spring
    },
    canopy: {
      omega: 21, zeta: 0.16, max: 0.075,              // branch shake spring (shear factor)
      grow: 0.24, detach: 0.10,                       // impulse per growing / detaching fruit
      standard: 0.5, pair: 1.4, jackpot: 2.4,         // impulse at the result
      breathe: 0.011, breatheRate: 1.3,               // idle breathing of the canopy
      sag: 0.025                                      // a paused tree sags a little
    },
    fruit: {
      popTime: 0.22,        // s: 0 -> overshoot -> 1 on the branch
      swellTime: 0.12, swell: 0.18,                   // anticipation just before it detaches
      popOff: 0.16,         // u: little upward pop when it leaves the branch
      fountainH: 1.5, fountainVar: 1.1,               // u: extra apex height of Jackpot fountain fruit
      spin: 2.4,            // rad/s: tumble while falling (sign and amount per fruit)
      bounce1: 0.30, bounce2: 0.10, bounceSplit: 0.6, // u, u, share of spin.bounceTime for the first bounce
      squash: 0.24, squashTime: 0.06                  // contact squash
    },
    deco: { count: 7, perStage: 2, stagger: 0.05, pop: 0.3, out: 0.18 },   // ripe decoration fruit of a paused tree
    stack: {
      refHeight: 2.4,       // u: sway numbers refer to a fruit this high above the stack base
      lean: 0.085,          // s: lean back = carrier velocity x this (at refHeight)
      leanTime: 0.14,       // s: how fast the lean follows
      kick: 0.62,           // share of a velocity change that becomes wobble (stop, turn)
      omega: 11.5, zeta: 0.2,                         // the wobble spring
      delay: 0.055,         // s per u of height: each fruit follows the one below (whip)
      max: 0.5,             // u: wobble clamp at refHeight
      power: 1.5,           // bend of the tower (1 = straight lean)
      ySquash: 0.6,         // sway toward / away from the camera is drawn smaller
      minHeight: 1.6, topMargin: 0.15,                // u: a tower near the top of the screen closes up, but never below minHeight
      bump: 0.16, bumpTime: 0.2, bumpDelay: 0.035,    // "the stack does one bump" (stackFull): travelling wave
      landBump: -0.05, landPop: 0.3, landPopTime: 0.14 // a landing fruit: the stack dips, the fruit pops
    },
    hop: {
      collectArc: 0.5, collectSwell: 0.22,            // ground -> stack
      unloadArc: 0.75, unloadSpin: 1.6,               // stack -> crate
      saleArc: 0.35                                   // crate -> customer basket
    },
    stand: { fruitScale: 0.6, slotPop: 0.16, cratePop: 0.14 },
    coin: {
      popTime: 0.44, popArc: 1.25, popStagger: 0.07, flips: 3,   // sale: over the counter onto the mat
      landPop: 0.26,        // s: little bounce where it lands / when income merges into it
      streamPer: 0.035, streamMax: 0.48,              // collect: stagger per coin, capped (whole mat < coins.collectTime)
      fly: 0.3, flyArc: 0.45,                         // mat -> collector
      toHud: 0.34, toHudVar: 0.14, toHudBend: 0.9,    // collector -> balance read-out
      payMin: 5, payMax: 26, payFly: 0.3, payArc: 0.7, paySpan: 0.72   // pad payment stream
    },
    pad: {
      rise: 0.55, hop: 0.34,                          // pops out of the ground with a bounce
      sink: 0.95, checkAt: 0.0, sinkAt: 0.5,          // check mark first, then it sinks
      idleScale: 0.035, idleLift: 0.05, idleRate: 2.6, // an affordable pad bounces gently
      sunkAlpha: 0.6, sunkScale: 0.72                 // the check mark that stays on the ground
    },
    upgrade: { squash: 0.12, stretch: 0.22, propPop: 0.45 },   // 0.25 s pop + 0.6 s transformation (padRules)
    actor: {
      playerBob: 0.055, catBob: 0.05, custBob: 0.045,
      playerLean: 0.075, catLean: 0.09,               // rad
      breathe: 0.02, breatheRate: 2.3,
      cheerHop: 0.32, cheerRate: 1.45,                // finale hops per second (< 3)
      purchaseCheer: 0.4,   // s the player cheers after a purchase
      leaveHop: 0.16, leaveTime: 0.3,                 // a served customer skips off
      appear: 0.35,         // a hired cat pops out of the door
      sitHop: 0.3,          // onto the stool
      zzzRate: 0.42, bubbleSwap: 2.6, bubblePop: 0.3
    },
    ring: { follow: 14, pop: 0.3 },
    punch: 0.32             // strength of View.punch at amount 1
  };

  // ---------------------------------------------------------------------------
  // small maths
  // ---------------------------------------------------------------------------
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut2(u) { return u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); }
  function easeInBack(u, s) { return u * u * ((s + 1) * u - s); }
  /** 0 -> 1 with one overshoot and a settle: everything that pops into existence. */
  function popIn(u) {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return 1 - Math.exp(-6.5 * u) * Math.cos(u * 10.5);
  }
  /** integer hash -> uint32 / [0, 1). Cosmetic randomness that is the same on every redraw. */
  function h32(a) {
    a |= 0;
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    return (a ^ (a >>> 16)) >>> 0;
  }
  function h01(a) { return h32(a) / 4294967296; }

  // ---------------------------------------------------------------------------
  // the view-model
  // ---------------------------------------------------------------------------
  var MAXC = 7;                 // carriers: the player (0) + up to 6 cats (id 1..6)
  var HIST = 48;                // sway history samples, 1/60 s apart
  var NEVER = -1e6;             // "long ago" for View.time stamps

  var M_HIDDEN = 0, M_UP = 1, M_RISE = 2, M_SINK = 3, M_SUNK = 4;                   // pad modes
  var F_COLLECT = 1, F_UNLOAD = 2, F_SALE = 3, F_COINPOP = 4, F_COINGET = 5, F_COINHUD = 6, F_PAY = 7;   // flight kinds

  function Carrier() {
    this.x = 0; this.y = 0;              // interpolated ground position this frame
    this.vx = 0; this.vy = 0;            // u/s
    this.pvx = 0; this.pvy = 0;          // velocity at the previous update (its change kicks the stack)
    this.moving = false; this.walkT = 0; this.frame = 0;
    this.bob = 0;                        // body height this frame (walk bob + hops), u
    this.lean = 0;                       // body lean, rad (clockwise = toward screen-right)
    this.ex = 0; this.ey = 0; this.evx = 0; this.evy = 0;   // wobble spring (offset at stack.refHeight)
    this.lx = 0; this.ly = 0;            // smoothed lean-back of the stack
    this.hx = new Float32Array(HIST); this.hy = new Float32Array(HIST); this.hp = 0; this.hacc = 0;
    this.inflight = 0;                   // collect hops still in the air (those slots are not drawn yet)
    this.bumpT = NEVER; this.bumpA = 0;  // travelling vertical bump of the stack
    this.popT = NEVER; this.popIndex = -1;   // landing pop of one slot
    this.appearT = NEVER;                // a hired cat pops out of the cat house
    this.stateT = NEVER; this.statePrev = '';   // last AI state change of a cat
    this.catchT = NEVER;                 // last coin caught
  }
  function CustV() {
    this.id = -1; this.x = 0; this.y = 0; this.moving = false; this.walkT = 0; this.frame = 0; this.bob = 0;
    this.alpha = 1; this.inflight = 0; this.takeT = NEVER; this.leaveT = NEVER;
    this.bubbleOn = false; this.bubbleT = NEVER;
  }
  function CoinV() { this.id = -1; this.hidden = false; this.popT = NEVER; }
  function Flight() {
    this.on = false; this.kind = 0; this.t0 = 0; this.dur = 1;
    this.x0 = 0; this.y0 = 0; this.x1 = 0; this.y1 = 0;      // draw-space end points (u)
    this.gy0 = 0; this.gy1 = 0;                              // ground y of the end points (shadow)
    this.type = 0;                                           // fruit type, or coin kind for coin flights
    this.who = 0; this.index = 0; this.id = -1; this.pi = -1; this.slot = 0; this.crate = 0; this.seq = -1;
    this.started = false; this.jit = 0;
  }
  function Pulse() { this.t0 = NEVER; this.dur = 1; this.amt = 0; }

  var vm = {
    // reels
    reelPrev: [0, 1, 2],        // what each reel showed before the running spin (strip index 0)
    reelShown: [0, 1, 2],       // what each reel shows when it stands still
    tickIdx: [-1, -1, -1],      // last symbol index that passed the window centre (reelTick)
    unl: [0, 1, 2], unlN: -1,   // unlocked fruit types (reel strips, decoration fruit, thought bubbles)
    // tree
    lever: { a: TREE.lever.angleUp, v: 0 },
    canopy: { x: 0, v: 0 },
    paused: false, decoT: NEVER,
    jackT: NEVER, jackShort: false, jackOn: false,
    finaleT: NEVER, finaleOn: false, cheerT: NEVER,
    // what the world LOOKS like (lags state.eff by the 0.25 s pop of an upgrade)
    show: null, prev: null, swapT: NEVER, swapAt: 0, swapPending: false,
    pop: { clover: NEVER, stool: NEVER, till: NEVER, sign: NEVER, counter1: NEVER, basket: NEVER, boots: NEVER, packs: NEVER,
           blossom: [NEVER, NEVER, NEVER, NEVER] },
    xf: { tree: new Pulse(), machine: new Pulse(), stand: new Pulse(), catHouse: new Pulse(), player: new Pulse() },
    punch: { tree: new Pulse(), machine: new Pulse(), stand: new Pulse(), catHouse: new Pulse(), player: new Pulse() },
    padPunch: [], pad: [],
    // characters
    car: [], cust: [], coin: [],
    // flights and what they hide
    flights: [], unloadFly: 0, spawnT: NEVER, spawnN: 0,
    slotPopT: new Float32Array(128), cratePopT: new Float32Array(16), saleT: [NEVER, NEVER],
    ring: { frac: 0, popT: NEVER },
    shake: { t0: NEVER, dur: 0, px: 0 },
    balX: 6, balY: -2,          // the balance read-out in world draw space (coins fly there)
    visTop: -99,                // world y of the top edge of the screen (shake excluded)
    // constants render.js needs
    F_COLLECT: F_COLLECT, F_UNLOAD: F_UNLOAD, F_SALE: F_SALE, F_COINPOP: F_COINPOP, F_COINGET: F_COINGET, F_COINHUD: F_COINHUD, F_PAY: F_PAY,
    M_HIDDEN: M_HIDDEN, M_UP: M_UP, M_RISE: M_RISE, M_SINK: M_SINK, M_SUNK: M_SUNK
  };
  (function () {
    var i;
    for (i = 0; i < MAXC; i++) vm.car.push(new Carrier());
    for (i = 0; i < C.pads.length; i++) { vm.pad.push({ mode: M_HIDDEN, t0: NEVER }); vm.padPunch.push(new Pulse()); }
    for (i = 0; i < vm.slotPopT.length; i++) vm.slotPopT[i] = NEVER;
    for (i = 0; i < vm.cratePopT.length; i++) vm.cratePopT[i] = NEVER;
    vm.show = blankShow(); vm.prev = blankShow();
  })();

  function blankShow() {
    return { treeStage: 0, golden: false, blossoms: 0, reelsLevel: 0, clover: false, leverCat: false, cashierCat: false,
             standSize: 0, signboard: false, counters: 1, basketLevel: 0, boots: false, backpacks: false, dropLevel: 0 };
  }
  function readShow(state, o) {
    var e = state.eff;
    o.treeStage = e.treeStage; o.golden = e.golden; o.blossoms = Math.max(0, Math.min(4, e.rarities - 1));
    o.reelsLevel = e.reelsLevel; o.clover = e.clover; o.leverCat = e.leverCat; o.cashierCat = e.cashierCat;
    o.standSize = e.standSize; o.signboard = e.signboard; o.counters = e.counters;
    o.basketLevel = e.basketLevel; o.boots = e.boots; o.backpacks = e.backpacks;
    o.dropLevel = state.levels[C.padIndex.bushierTree];
    return o;
  }
  function copyShow(a, b) { for (var k in a) b[k] = a[k]; }

  // scratch objects (never allocate in the per-frame path)
  var S3 = { x: 0, y: 0, z: 0 }, SW = { x: 0, y: 0 }, P2 = { x: 0, y: 0 }, tmp = { x: 0, y: 0 };
  var FP = { x: 0, y: 0, s: 1, sx: 1, rot: 0, alpha: 1, vis: true, wait: false, shadow: false, gx: 0, gy: 0, z: 0 };
  var RL = { p: 0, speed: 0, N: 0, moving: false, pulse: 1, type: 0 };
  var TICK_OPTS = { quiet: false };
  var order = new Int16Array(64), orderD = new Float32Array(64);
  var airX = new Float32Array(64), airY = new Float32Array(64), airOn = new Uint8Array(64);

  var View = {
    // ---- screen ----------------------------------------------------------------
    w: 300, h: 150,          // canvas size in CSS px
    dpr: 1,                  // backing-store scale in use (min(devicePixelRatio, 2))
    safe: { top: 0, right: 0, bottom: 0, left: 0 },   // safe-area insets, CSS px
    portrait: false,         // h > w
    avail: { x0: 0, y0: 0, x1: 300, y1: 150 },        // CSS px rectangle the world is fitted into
    // ---- camera ----------------------------------------------------------------
    cam: {
      ppu: 26,               // CSS px per u
      x: 6, y: 7,            // world point shown at the centre of `avail`
      follow: false,         // true when the world does not fit at minPpu (camera follows the player)
      shakeX: 0, shakeY: 0   // current shake offset, CSS px
    },
    ox: 0, oy: 0,            // CSS px position of world (0, 0), shake included (updated every frame)
    // ---- time ------------------------------------------------------------------
    time: 0,                 // presentation clock in game seconds (advances with dt passed to update)
    alpha: 0,                // interpolation factor of the current frame, 0..1
    clock: 0,                // schedule clock in steps: state.step - 1 + alpha (reels, lever, falls)
    reducedMotion: false,    // prefers-reduced-motion (no camera shake, calmer sway, steady glows)

    vm: vm,                  // the view-model, read by render.js (private to view + render)
    tune: VT,

    // ---- lifecycle (called by main.js) ----------------------------------------
    init: function (canvas) {
      View.canvas = canvas;
      try {
        var mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
        View.reducedMotion = !!(mq && mq.matches);
        if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { View.reducedMotion = !!e.matches; });
      } catch (e) { View.reducedMotion = false; }
    },

    /** New canvas size. Implements the camera rule (GDD §12, CONTRACT F). */
    resize: function (w, h, dpr, safe) {
      var cam = C.camera;
      View.w = w; View.h = h; View.dpr = dpr;
      View.safe = safe || { top: 0, right: 0, bottom: 0, left: 0 };
      View.portrait = h > w;
      var a = View.avail;
      a.x0 = View.safe.left; a.x1 = w - View.safe.right;
      a.y0 = View.safe.top; a.y1 = h - View.safe.bottom;
      if (View.portrait) {
        a.y0 += cam.hudBand;                               // HUD row at the top
        a.y1 = Math.min(a.y1, h * (1 - cam.thumbZone));    // thumb zone stays plain ground
      }
      var aw = Math.max(1, a.x1 - a.x0), ah = Math.max(1, a.y1 - a.y0);
      var ppu = Math.min(aw / cam.fitW, ah / cam.fitH);
      View.cam.follow = ppu < cam.minPpu;
      if (View.cam.follow) ppu = cam.minPpu;
      View.cam.ppu = ppu;
      if (!View.cam.follow) { View.cam.x = cam.fitW / 2; View.cam.y = cam.fitH / 2; }
      else if (FTS.App && FTS.App.state) snapFollow(FTS.App.state);
      FTS.Sprites.setScale(ppu, dpr);
      updateOrigin();
    },

    /** Hard sync to a state without animations (boot, restart, after advance / load). CONTRACT F.3. */
    reset: function (state) {
      View.cam.shakeX = View.cam.shakeY = 0;
      vm.shake.t0 = NEVER;
      if (!state) { updateOrigin(); return; }
      if (View.cam.follow) snapFollow(state);
      resetModel(state);
      frame(state, 0);
    },

    /** Called once per sim step with that step's events (may be called several times per frame). */
    onEvents: function (state, events) {
      for (var i = 0; i < events.length; i++) onEvent(state, events[i]);
    },

    /**
     * Called once per rendered frame, before Render.draw.
     * dt: game seconds since the last frame (already multiplied by the game speed);
     * alpha: 0..1 position between the previous and the current sim step.
     */
    update: function (state, dt, alpha) {
      View.time += dt;
      View.alpha = alpha;
      if (!state) { updateOrigin(); return; }
      frame(state, dt);
    },

    // ---- transforms -------------------------------------------------------------
    /** World x -> CSS px. */
    sx: function (x) { return View.ox + x * View.cam.ppu; },
    /** World ground y and height z -> CSS px. */
    sy: function (y, z) { return View.oy + (y - (z || 0)) * View.cam.ppu; },
    /** World (x, y, z) -> out {x, y} in CSS px. */
    toScreen: function (x, y, z, out) {
      out = out || {};
      out.x = View.ox + x * View.cam.ppu;
      out.y = View.oy + (y - (z || 0)) * View.cam.ppu;
      return out;
    },
    /** CSS px -> world ground point out {x, y}. */
    toWorld: function (px, py, out) {
      out = out || {};
      out.x = (px - View.ox) / View.cam.ppu;
      out.y = (py - View.oy) / View.cam.ppu;
      return out;
    },
    /** World rectangle currently visible: out {x0, y0, x1, y1}. */
    visibleWorld: function (out) {
      out = out || {};
      out.x0 = -View.ox / View.cam.ppu; out.y0 = -View.oy / View.cam.ppu;
      out.x1 = (View.w - View.ox) / View.cam.ppu; out.y1 = (View.h - View.oy) / View.cam.ppu;
      return out;
    },
    /**
     * Every camera centre the follow camera can reach: out {x0, y0, x1, y1} (a point when the
     * camera is static). render.js sizes its cached background with it.
     */
    camRange: function (out) {
      out = out || {};
      var cam = C.camera, a = View.avail, ppu = View.cam.ppu;
      var hw = (a.x1 - a.x0) / 2 / ppu, hh = (a.y1 - a.y0) / 2 / ppu;
      if (!View.cam.follow || hw * 2 >= cam.fitW) { out.x0 = out.x1 = cam.fitW / 2; } else { out.x0 = hw; out.x1 = cam.fitW - hw; }
      if (!View.cam.follow || hh * 2 >= cam.fitH) { out.y0 = out.y1 = cam.fitH / 2; } else { out.y0 = hh; out.y1 = cam.fitH - hh; }
      return out;
    },

    // ---- positions of animated things (for fx.js and hud.js) --------------------
    /**
     * Interpolated ground position of a carrier / character.
     * who: 0 = player, n >= 1 = cat id. out {x, y} in u.
     */
    actorPos: function (state, who, out) {
      out = out || {};
      var a = who === 0 ? state.player : state.cats[who - 1];
      if (!a) { out.x = 0; out.y = 0; return out; }
      out.x = lerp(a.px, a.x, View.alpha);
      out.y = lerp(a.py, a.y, View.alpha);
      return out;
    },
    /** Interpolated ground position of a customer by id. out {x, y}; returns null when unknown. */
    customerPos: function (state, id, out) {
      for (var i = 0; i < state.customers.length; i++) {
        var c = state.customers[i];
        if (c.alive && c.id === id) {
          out = out || {};
          out.x = lerp(c.px, c.x, View.alpha); out.y = lerp(c.py, c.y, View.alpha);
          return out;
        }
      }
      return null;
    },
    /**
     * Where stack slot `index` of a carrier is drawn right now (sway included).
     * out {x, y, z} in u: ground x, ground y, height z. index = stack.length is
     * "the next free slot" (the target of a hop); index -1 or omitted = the top fruit.
     */
    stackSlot: function (state, who, index, out) {
      out = out || {};
      var a = who === 0 ? state.player : state.cats[who - 1], car = vm.car[who];
      if (!a || !car) { out.x = 0; out.y = 0; out.z = 0; return out; }
      var n = a.stack.length;
      if (index == null || index < 0) index = Math.max(0, n - 1);
      var count = Math.max(n, index + 1), base = stackBase(who);
      // never taller than look.stack.maxHeight, and never out of the top of the screen: where the
      // screen ends just above the tree (height-limited landscape) a tall tower closes up as its
      // carrier walks north, so its top fruit (where pickups land) stays in sight
      var maxH = LOOK.stack.maxHeight, room = car.y - vm.visTop - base - C.fruitSizeNormal - VT.stack.topMargin;
      if (room < maxH) maxH = Math.max(VT.stack.minHeight, room);
      var spacing = Math.min(LOOK.stack.spacing, maxH / Math.max(1, count));
      var hgt = index * spacing;
      swayAt(car, hgt, SW);
      out.x = car.x + Math.sin(car.lean) * base + SW.x;
      out.y = car.y + SW.y;
      out.z = base + C.fruitSizeNormal / 2 + hgt + car.bob + bumpAt(car, hgt);
      return out;
    },
    /** Top of a carrier's stack (top fruit centre). out {x, y, z}. */
    stackTop: function (state, who, out) { return View.stackSlot(state, who, -1, out); },

    /**
     * Named anchors in world DRAW space: out {x, y, z} (use toScreen(out.x, out.y, out.z)).
     * 'reel0' 'reel1' 'reel2' 'machine' 'leverKnob' 'canopy' 'treeTop' 'treeBase'
     * 'stand' 'counter0' 'counter1' 'mat' 'catHouseDoor' 'spinSpot' 'delivery' 'pad0'..'pad13'
     */
    anchor: function (state, name, out) {
      out = out || {};
      var T = TREE, stage = vm.show.treeStage, m;
      out.z = 0;
      if ((m = /^reel(\d)$/.exec(name)) && T.reels[+m[1]]) { out.x = T.reels[+m[1]].x; out.y = T.reels[+m[1]].y; }
      else if ((m = /^pad(\d+)$/.exec(name)) && LAY.pads[+m[1]]) { out.x = LAY.pads[+m[1]].x; out.y = LAY.pads[+m[1]].y; }
      else if ((m = /^counter(\d)$/.exec(name)) && STAND.counters[+m[1]]) { out.x = STAND.counters[+m[1]].x; out.y = STAND.counters[+m[1]].y; out.z = 0.7; }
      else if (name === 'machine') { out.x = T.machine.x; out.y = T.machine.y; }
      else if (name === 'leverKnob') {
        var ang = state ? View.leverAngle(state) : T.lever.angleUp;
        out.x = T.lever.pivot.x + Math.sin(ang) * T.lever.length;
        out.y = T.lever.pivot.y - Math.cos(ang) * T.lever.length;
      }
      else if (name === 'canopy') { out.x = T.fruitZone[stage].cx; out.y = T.fruitZone[stage].cy; }
      else if (name === 'treeTop') { out.x = T.canopyAnchor.x; out.y = T.canopyAnchor.y - T.canopy[stage].h; }
      else if (name === 'treeBase') { out.x = T.x; out.y = T.y; }
      else if (name === 'stand') { out.x = STAND.x; out.y = STAND.y; out.z = 0.8; }
      else if (name === 'mat') { out.x = STAND.matPoint.x; out.y = STAND.matPoint.y; }
      else if (name === 'catHouseDoor') { out.x = LAY.catHouse.door.x; out.y = LAY.catHouse.door.y; }
      else if (name === 'spinSpot') { out.x = LAY.spinSpot.x; out.y = LAY.spinSpot.y; }
      else if (name === 'delivery') { out.x = STAND.deliveryPoint.x; out.y = STAND.deliveryPoint.y; }
      else { out.x = 0; out.y = 0; return null; }
      return out;
    },

    /**
     * How pad i is shown right now: out { shown (0 hidden .. 1 fully up), scale, lift (u) }.
     * hud.js uses it so labels pop and sink together with the plate. Extras for render.js:
     * out.check (0..1 visibility of the check mark) and out.checkScale.
     */
    padVis: function (state, i, out) {
      out = out || {};
      var P = vm.pad[i], PT = VT.pad, t = View.time, u;
      out.shown = 0; out.scale = 1; out.lift = 0; out.check = 0; out.checkScale = 1;
      if (!P) return out;
      var a = t - P.t0;
      if (P.mode === M_UP || (P.mode === M_RISE && a >= PT.rise)) {
        out.shown = 1;
        var p = state.pads[i];
        if (!View.reducedMotion && p && p.state === 'open' && state.balance >= p.cost) {   // affordable: gently bouncing
          var ph = t * PT.idleRate + i * 0.7;
          out.lift = Math.abs(Math.sin(ph)) * PT.idleLift;
          out.scale = 1 + Math.sin(ph * 2) * PT.idleScale * 0.5;
        }
      } else if (P.mode === M_RISE) {
        u = a / PT.rise;
        out.shown = clamp01(u * 3.5);
        out.scale = popIn(u * 1.15);
        out.lift = u < 0.55 ? PT.hop * Math.sin(Math.PI * u / 0.55) : (u < 0.85 ? PT.hop * 0.22 * Math.sin(Math.PI * (u - 0.55) / 0.3) : 0);
      } else if (P.mode === M_SINK && a < PT.sink) {
        var c0 = PT.sink * PT.checkAt, s0 = PT.sink * PT.sinkAt;
        out.check = clamp01((a - c0) / 0.08);
        out.checkScale = popIn((a - c0) / 0.3) * (a < s0 ? 1 : 1);
        if (a < s0) { out.shown = 1; out.scale = 1 + 0.08 * Math.sin(Math.PI * clamp01((a - c0) / 0.2)); }
        else {
          u = (a - s0) / (PT.sink - s0);
          var k = 1 - easeInBack(u, 2.2);
          out.shown = clamp01(1 - u); out.scale = k < 0 ? 0 : k;
          // the plate shrinks into the ground; the check mark settles to its resting stamp
          out.checkScale = lerp(1, PT.sunkScale, u); out.check = lerp(1, PT.sunkAlpha, u);
        }
      } else if (P.mode === M_SUNK || P.mode === M_SINK) {
        out.check = PT.sunkAlpha; out.checkScale = PT.sunkScale;
      }
      var pu = vm.padPunch[i], pa = t - pu.t0;
      if (pa >= 0 && pa < pu.dur && out.shown > 0) {
        var q = 1 - pa / pu.dur;
        out.scale *= 1 + Math.sin(pa / pu.dur * 9.42) * q * q * pu.amt * VT.punch;
      }
      return out;
    },

    // ---- requests from fx.js ------------------------------------------------------
    /**
     * Camera shake. The view enforces the comfort limits: at most camera.shakeMaxPx,
     * camera.shakeMaxTime, once per camera.shakeMinGap seconds, none with reduced
     * motion. Returns true when the shake was accepted.
     */
    shake: function (px, seconds) {
      var cam = C.camera, sh = vm.shake;
      if (View.reducedMotion) return false;
      px = Math.min(Number(px) || 0, cam.shakeMaxPx); seconds = Math.min(Number(seconds) || 0, cam.shakeMaxTime);
      if (!(px > 0) || !(seconds > 0)) return false;
      if (View.time - sh.t0 < cam.shakeMinGap) return false;
      sh.t0 = View.time; sh.px = px; sh.dur = seconds;
      return true;
    },
    /**
     * One-shot squash-and-stretch of a scene object.
     * target: 'tree' | 'stand' | 'catHouse' | 'machine' | 'player' | 'pad<i>'; amount 0..1; seconds.
     */
    punch: function (target, amount, seconds) {
      var rec = vm.punch[target];
      if (!rec) {
        var m = /^pad(\d+)$/.exec(String(target));
        rec = m ? vm.padPunch[+m[1]] : null;
      }
      if (!rec) return;
      rec.t0 = View.time; rec.amt = U.clamp(amount == null ? 0.5 : Number(amount) || 0, 0, 1);
      rec.dur = Math.max(0.05, seconds == null ? 0.3 : Number(seconds) || 0.3);
    },

    // ---- motion functions for render.js (all pure: safe to call any number of times per frame) ----

    /** Squash and stretch of a scene object now (View.punch + upgrade transformation): out {sx, sy}. */
    scaleOf: function (target, out) {
      out.sx = 1; out.sy = 1;
      var t = View.time, pu = vm.punch[target], X = vm.xf[target], a, u, q, w;
      if (pu) {
        a = t - pu.t0;
        if (a >= 0 && a < pu.dur) {
          u = a / pu.dur; q = 1 - u; w = Math.sin(u * 9.42) * q * q * pu.amt * VT.punch;
          out.sy *= 1 + w; out.sx *= 1 - w * 0.55;
        }
      }
      if (X) {
        a = t - X.t0;
        var pop = C.padRules.popTime, tr = C.padRules.transformTime, UG = VT.upgrade;
        if (a >= 0 && a < pop) {                       // 0.25 s pop: anticipation, the old look squashes down
          u = a / pop; w = Math.sin(u * Math.PI / 2);
          out.sy *= 1 - UG.squash * w; out.sx *= 1 + UG.squash * 0.6 * w;
        } else if (a >= pop && a < pop + tr) {         // 0.6 s transformation: the new look springs up and settles
          u = (a - pop) / tr; q = 1 - u;
          w = Math.exp(-4.2 * u) * Math.cos(u * 10.2) * q;
          out.sy *= 1 + UG.stretch * w; out.sx *= 1 - UG.stretch * 0.5 * w;
        }
      }
      return out;
    },
    /** Scale of a prop that popped into the world at View.time t0 (stool, till, signboard, clover ...). */
    propPop: function (t0) { return popIn((View.time - t0) / VT.upgrade.propPop); },

    /** Lever angle now, rad clockwise from straight up (CONTRACT F.4). */
    leverAngle: function (state) {
      var sp = state.spin, lv = TREE.lever, LT = VT.lever, clk = View.clock;
      if (sp.leverStep >= 0 && sp.leverEndStep > sp.leverStep && clk >= sp.leverStep) {
        var u = (clk - sp.leverStep) / (sp.leverEndStep - sp.leverStep), w;
        if (u < LT.wind) { w = 1 - u / LT.wind; return vm.lever.a - LT.back * (1 - w * w); }            // a short wind-up ...
        if (u < LT.down) { w = (u - LT.wind) / (LT.down - LT.wind); return lerp(vm.lever.a - LT.back, lv.angleDown, w * w); }   // ... and it slams down
        if (u < LT.hold) return lv.angleDown - LT.thud * Math.sin(Math.PI * (u - LT.down) / (LT.hold - LT.down));         // the clunk at the stop
        if (u < 1) return lerp(lv.angleDown, lv.angleUp, easeInOut2((u - LT.hold) / (1 - LT.hold)));
        var tau = (clk - sp.leverEndStep) / HZ;
        if (tau < LT.settle && !state.tree.paused) return lv.angleUp - LT.wobble * Math.exp(-tau * LT.wobbleDecay) * Math.sin(tau * LT.wobbleFreq);
      }
      return vm.lever.a;
    },

    /**
     * Reel i now: out { p (cells scrolled since the lever pull), speed (cells/s), N (strip index of
     * the final symbol), moving (draw two cells, clipped), pulse (symbol scale), type (symbol when standing) }.
     */
    reel: function (state, i, out) { return reelCalc(state, i, out); },
    /** Fruit type at strip index j of reel i of the running spin (N from View.reel). */
    reelSymbol: function (state, i, j, N) {
      var sp = state.spin;
      if (j === N) return sp.symbols[i];
      if (j <= 0) return vm.reelPrev[i];
      // a teased reel that misses: the hoped-for fruit slides past just before the stop
      if (i === 2 && sp.tease && j === N - 1 && sp.symbols[2] !== sp.symbols[0]) return sp.symbols[0];
      var list = vm.unl, n = list.length, k = h32(sp.n * 7919 + i * 131 + j * 31) % n;
      if ((j === N - 1 || j === N + 1) && list[k] === sp.symbols[i] && n > 1) k = (k + 1) % n;   // a clean read of the stop
      return list[k];
    },

    /** Machine bulb i lit? (CONTRACT E.4 "Machine lights") */
    lightOn: function (state, i) {
      var LT = LOOK.lights, n = TREE.lights, k;
      if (vm.jackOn) {
        if (View.reducedMotion) return true;
        var per = Math.max(1, Math.round(n / LT.fastLit));
        k = (i - Math.floor(View.time / LT.fastStep)) % per;
        return (k < 0 ? k + per : k) === 0;
      }
      if (vm.show.clover) {
        if (View.reducedMotion) return true;
        k = (i - Math.floor(View.time / LT.step)) % n;
        return (k < 0 ? k + n : k) === 0;
      }
      return false;
    },

    /**
     * A fruit object now: out { mode (0 on the branch, 1 in the air: falling or bouncing, 2 resting),
     * x, y (draw position of its centre), gx, gy (ground point for the shadow), z (centre height),
     * s (scale), sx, sy (squash), rot }.
     */
    fruitPose: function (state, f, O) {
      var clk = View.clock, FT = VT.fruit, st = f.state, r = C.fruits[f.type].size / 2, u;
      O.rot = 0; O.sx = 1; O.sy = 1; O.s = 1; O.z = r;
      if (st === 'grow' || (st === 'fall' && clk < f.detachStep)) {
        var tg = (clk - f.growStep) / HZ, win = (f.detachStep - f.growStep) / HZ;
        var s = popIn(tg / Math.min(FT.popTime, Math.max(0.07, win * 0.8)));
        var td = (f.detachStep - clk) / HZ;
        if (td >= 0 && td < FT.swellTime && win > FT.swellTime) s *= 1 + FT.swell * (1 - td / FT.swellTime);
        O.mode = 0; O.x = f.bx; O.y = f.by; O.gx = f.bx; O.gy = f.y; O.s = s;
        return O;
      }
      var fallSteps = f.landStep - f.detachStep, tumble = (h01(f.id * 7 + 1) - 0.5) * 2 * FT.spin * (fallSteps / HZ);
      if (st === 'fall') {
        u = fallSteps > 0 ? clamp01((clk - f.detachStep) / fallSteps) : 1;
        var z0 = f.y - f.by, H = (z0 - r) * 0.25 + FT.popOff;       // H = (z0 - r) / 4: no vertical speed at the start
        if (fallSteps > U.steps(C.spin.fall) + 2) H += FT.fountainH + FT.fountainVar * h01(f.id * 13 + 5);   // Jackpot fountain
        O.z = lerp(z0, r, u) + 4 * H * u * (1 - u);
        O.gx = lerp(f.bx, f.x, u); O.gy = f.y;
        O.x = O.gx; O.y = f.y - O.z;
        O.rot = tumble * u;
        O.mode = 1;
        return O;
      }
      // on the ground: two cosmetic bounces, then it sleeps
      var tb = (clk - f.landStep) / HZ, B = C.spin.bounceTime;
      O.gx = f.x; O.gy = f.y; O.x = f.x;
      if (tb < 0) tb = 0;
      if (tb < B) {
        var d1 = B * FT.bounceSplit, v, tc, hgt, amp = 1;
        if (tb < d1) { v = tb / d1; hgt = FT.bounce1; tc = Math.min(tb, d1 - tb); }
        else { v = (tb - d1) / (B - d1); hgt = FT.bounce2; tc = Math.min(tb - d1, B - tb); amp = 0.5; }
        if (fallSteps > U.steps(C.spin.fall) + 2) hgt *= 1.35;
        var q = clamp01(1 - tc / FT.squashTime) * amp;
        O.z = r + hgt * 4 * v * (1 - v);
        O.sy = 1 - FT.squash * q; O.sx = 1 + FT.squash * 0.6 * q;
        u = 1 - tb / B;
        O.rot = tumble * u * u;                                     // it rolls upright while it settles
        O.y = f.y - O.z + r * (1 - O.sy);
        O.mode = 1;
        return O;
      }
      O.y = f.y - r; O.mode = 2;
      return O;
    },

    /** Decoration fruit j of a paused tree: out { x, y (draw), type, s }. Count: View.decoCount(). */
    decoCount: function () { return VT.deco.count + VT.deco.perStage * vm.show.treeStage; },
    decoFruit: function (state, j, O) {
      var DT = VT.deco, fz = TREE.fruitZone[vm.show.treeStage] || TREE.fruitZone[0];
      var a = h01(j * 97 + 13) * 6.2832, rr = Math.sqrt(0.12 + 0.88 * h01(j * 57 + 5));
      O.x = fz.cx + Math.cos(a) * rr * fz.rx * 0.9;
      O.y = fz.cy + Math.sin(a) * rr * fz.ry * 0.82;
      O.type = vm.unl[h32(j * 31 + 7) % vm.unl.length];
      var t = View.time - vm.decoT;
      O.s = vm.paused ? popIn((t - j * DT.stagger) / DT.pop) : 1 - clamp01(t / DT.out);
      return O;
    },

    /** Draw-space position of a stand crate slot: out { x, y, crate }. */
    slotPos: function (size, slot, out) { return slotPos(size, slot, out); },
    /** Number of stock slots of a stand size. */
    slotCount: function (size) { var Z = STAND.sizes[size]; return Z.crates.length * Z.crateCap; },

    /**
     * A flight now: out { vis, wait (a collected coin still lying on the mat), x, y (draw space, u),
     * s, sx, rot, alpha, shadow, gx, gy, z }.
     */
    flightPose: function (state, f, O) { return flightPose(state, f, O); }
  };

  // ---------------------------------------------------------------------------
  // camera
  // ---------------------------------------------------------------------------
  function followTarget(state) {
    var p = state.player, x = lerp(p.px, p.x, View.alpha), y = lerp(p.py, p.y, View.alpha);
    View.camRange(RNG4);
    tmp.x = U.clamp(x, RNG4.x0, RNG4.x1);
    tmp.y = U.clamp(y, RNG4.y0, RNG4.y1);
    return tmp;
  }
  var RNG4 = { x0: 0, y0: 0, x1: 0, y1: 0 };
  function snapFollow(state) { var t = followTarget(state); View.cam.x = t.x; View.cam.y = t.y; }
  function updateOrigin() {
    var a = View.avail, cam = View.cam;
    View.ox = (a.x0 + a.x1) / 2 - cam.x * cam.ppu + cam.shakeX;
    View.oy = (a.y0 + a.y1) / 2 - cam.y * cam.ppu + cam.shakeY;
  }

  // ---------------------------------------------------------------------------
  // reset: the whole model from the state alone
  // ---------------------------------------------------------------------------
  function resetModel(state) {
    var i, sp = state.spin;
    View.clock = state.step - 1 + View.alpha;
    for (i = 0; i < vm.flights.length; i++) vm.flights[i].on = false;
    vm.unloadFly = 0; vm.spawnT = NEVER; vm.spawnN = 0; vm.saleT[0] = vm.saleT[1] = NEVER;
    for (i = 0; i < vm.slotPopT.length; i++) vm.slotPopT[i] = NEVER;
    for (i = 0; i < vm.cratePopT.length; i++) vm.cratePopT[i] = NEVER;
    vm.unlN = -1; syncUnlocked(state);
    for (i = 0; i < 3; i++) {
      vm.reelShown[i] = sp.symbols[i] >= 0 ? sp.symbols[i] : vm.unl[i % vm.unl.length];
      vm.reelPrev[i] = sp.active ? vm.unl[h32(sp.n * 53 + i * 17) % vm.unl.length] : vm.reelShown[i];
      vm.tickIdx[i] = -1;
    }
    vm.lever.a = state.tree.paused ? TREE.lever.angleDroop : TREE.lever.angleUp; vm.lever.v = 0;
    vm.canopy.x = 0; vm.canopy.v = 0;
    vm.paused = !!state.tree.paused; vm.decoT = NEVER;
    vm.jackT = NEVER; vm.jackShort = false; vm.finaleT = NEVER; vm.cheerT = NEVER;
    readShow(state, vm.show); copyShow(vm.show, vm.prev);
    vm.swapT = NEVER; vm.swapPending = false;
    var pp = vm.pop;
    pp.clover = pp.stool = pp.till = pp.sign = pp.counter1 = pp.basket = pp.boots = pp.packs = NEVER;
    for (i = 0; i < pp.blossom.length; i++) pp.blossom[i] = NEVER;
    for (var k in vm.xf) { vm.xf[k].t0 = NEVER; vm.punch[k].t0 = NEVER; }
    for (i = 0; i < vm.pad.length; i++) {
      var st = state.pads[i] ? state.pads[i].state : 'hidden';
      vm.pad[i].mode = (st === 'open' || st === 'paying') ? M_UP : ((st === 'sunk' || st === 'done') ? M_SUNK : M_HIDDEN);
      vm.pad[i].t0 = NEVER; vm.padPunch[i].t0 = NEVER;
    }
    for (i = 0; i < MAXC; i++) {
      var car = vm.car[i], a = i === 0 ? state.player : state.cats[i - 1];
      car.ex = car.ey = car.evx = car.evy = car.lx = car.ly = 0;
      car.hx.fill(0); car.hy.fill(0); car.hp = 0; car.hacc = 0;
      car.inflight = 0; car.bumpT = car.popT = car.appearT = car.stateT = car.catchT = NEVER; car.popIndex = -1;
      car.walkT = 0; car.lean = 0; car.bob = 0; car.statePrev = '';
      if (a) {
        car.vx = i === 0 ? a.vx : (a.x - a.px) * HZ; car.vy = i === 0 ? a.vy : (a.y - a.py) * HZ;
        // a carrier that is on its way arrives leaning: no kick, the lean is already there
        var rm = View.reducedMotion ? 0.4 : 1;
        car.lx = -car.vx * VT.stack.lean * rm; car.ly = -car.vy * VT.stack.lean * rm;
        car.hx.fill(car.lx); car.hy.fill(car.ly);
      } else { car.vx = car.vy = 0; }
      car.pvx = car.vx; car.pvy = car.vy;
    }
    for (i = 0; i < vm.cust.length; i++) vm.cust[i].id = -1;
    for (i = 0; i < vm.coin.length; i++) { vm.coin[i].id = -1; vm.coin[i].hidden = false; vm.coin[i].popT = NEVER; }
    vm.ring.frac = state.eff.stackCap > 0 ? state.player.stack.length / state.eff.stackCap : 0; vm.ring.popT = NEVER;
  }

  function syncUnlocked(state) {
    var n = 0, i;
    for (i = 0; i < state.unlocked.length; i++) if (state.unlocked[i]) n++;
    if (n === vm.unlN) return;
    vm.unl.length = 0;
    for (i = 0; i < state.unlocked.length; i++) if (state.unlocked[i]) vm.unl.push(i);
    if (!vm.unl.length) vm.unl.push(0);
    vm.unlN = n;
  }

  // ---------------------------------------------------------------------------
  // one presentation frame (also the tail of reset, with dt 0)
  // ---------------------------------------------------------------------------
  function frame(state, dt) {
    var t = View.time, i, cam = View.cam;
    View.clock = state.step - 1 + View.alpha;
    syncUnlocked(state);

    // camera
    if (cam.follow) {
      var ft = followTarget(state), k = Math.min(1, C.camera.followLerp * dt);
      cam.x += (ft.x - cam.x) * k; cam.y += (ft.y - cam.y) * k;
    }
    var sh = vm.shake, sa = t - sh.t0;
    if (sa >= 0 && sa < sh.dur && !View.reducedMotion) {
      var sq = 1 - sa / sh.dur; sq *= sq;
      cam.shakeX = sh.px * sq * Math.sin(sa * 61); cam.shakeY = sh.px * sq * 0.8 * Math.sin(sa * 47 + 1.3);
    } else { cam.shakeX = 0; cam.shakeY = 0; }
    updateOrigin();

    vm.visTop = -(View.oy - cam.shakeY) / cam.ppu;

    // where the balance read-out is, in world draw space (coins fly there)
    if (FTS.Hud && FTS.Hud.balancePos) {
      FTS.Hud.balancePos(P2);
      vm.balX = (P2.x - View.ox) / cam.ppu; vm.balY = (P2.y - View.oy) / cam.ppu;
    }

    // upgrade: after the 0.25 s pop the new look replaces the old one
    if (vm.swapPending && t >= vm.swapAt) swapLook(state);

    // the tree
    if (!!state.tree.paused !== vm.paused) { vm.paused = !!state.tree.paused; vm.decoT = t; }
    var jd = vm.jackShort ? C.spin.jackpotShortShow : C.spin.jackpotShow;
    vm.jackOn = (t - vm.jackT < jd) || (state.tree.lastJackpotStep > 0 && View.clock - state.tree.lastJackpotStep < jd * HZ);
    var fin = state.finale;
    vm.finaleOn = (t - vm.finaleT < C.finale.show) || (fin.started && fin.startStep >= 0 && View.clock - fin.startStep < C.finale.show * HZ && !fin.card);
    if (dt > 0) {
      var steps = Math.min(8, Math.ceil(dt * 120)), h = dt / steps, s;
      var lv = vm.lever, LT = VT.lever, target = vm.paused ? TREE.lever.angleDroop : TREE.lever.angleUp;
      var cn = vm.canopy, CT = VT.canopy;
      if (dt > 0.2) { lv.a = target; lv.v = 0; cn.x = 0; cn.v = 0; }
      else for (s = 0; s < steps; s++) {
        lv.v += (LT.omega * LT.omega * (target - lv.a) - 2 * LT.zeta * LT.omega * lv.v) * h; lv.a += lv.v * h;
        cn.v += (-CT.omega * CT.omega * cn.x - 2 * CT.zeta * CT.omega * cn.v) * h; cn.x += cn.v * h;
      }
      cn.x = U.clamp(cn.x, -CT.max, CT.max);
    }

    // pads: finished animations, and a pad the state shows that the model missed
    for (i = 0; i < vm.pad.length; i++) {
      var P = vm.pad[i], ps = state.pads[i] ? state.pads[i].state : 'hidden';
      if (P.mode === M_RISE && t - P.t0 >= VT.pad.rise) P.mode = M_UP;
      else if (P.mode === M_SINK && t - P.t0 >= VT.pad.sink) P.mode = M_SUNK;
      if ((ps === 'open' || ps === 'paying') && (P.mode === M_HIDDEN || P.mode === M_SUNK)) { P.mode = M_RISE; P.t0 = t; }
    }

    actors(state, dt);
    flights(state, t);
    reelTicks(state, dt);

    // capacity ring
    var rg = vm.ring, want = state.eff.stackCap > 0 ? Math.min(1, state.player.stack.length / state.eff.stackCap) : 0;
    rg.frac += (want - rg.frac) * (dt > 0 ? Math.min(1, dt * VT.ring.follow) : 1);
  }

  function swapLook(state) {
    var t = View.time, a = vm.prev, b = vm.show, pp = vm.pop, i;
    copyShow(b, a);
    readShow(state, b);
    vm.swapPending = false; vm.swapT = t;
    if (b.clover && !a.clover) pp.clover = t;
    if (b.leverCat && !a.leverCat) pp.stool = t;
    if (b.cashierCat && !a.cashierCat) pp.till = t;
    if (b.signboard && !a.signboard) pp.sign = t;
    if (b.counters > a.counters) pp.counter1 = t;
    if (b.basketLevel !== a.basketLevel) pp.basket = t;
    if (b.boots && !a.boots) pp.boots = t;
    if (b.backpacks && !a.backpacks) pp.packs = t;
    for (i = a.blossoms; i < b.blossoms && i < pp.blossom.length; i++) pp.blossom[i] = t + (i - a.blossoms) * 0.08;
    // ground markings that are part of the cached background
    if ((b.dropLevel !== a.dropLevel || b.standSize !== a.standSize) && FTS.Render) FTS.Render.groundChanged();
  }

  // ---------------------------------------------------------------------------
  // characters: walk cycle, bob, lean, hops; the stack sway
  // ---------------------------------------------------------------------------
  function actors(state, dt) {
    var a = View.alpha, AT = VT.actor, t = View.time, i, car, p = state.player;
    var hopAll = vm.finaleOn && !View.reducedMotion;

    car = vm.car[0];
    car.x = lerp(p.px, p.x, a); car.y = lerp(p.py, p.y, a);
    walk(car, !!p.moving, p.vx, p.vy, state.eff.playerSpeed, dt, AT.playerBob, AT.playerLean);
    if (!car.moving) {
      var ca = t - vm.cheerT;
      if (ca >= 0 && ca < AT.purchaseCheer) car.bob += Math.sin(Math.PI * ca / AT.purchaseCheer) * AT.cheerHop;
      else if (hopAll) car.bob += cheerHop(t, 0);
    }
    sway(car, dt);

    for (i = 0; i < state.cats.length && i < MAXC - 1; i++) {
      var c = state.cats[i];
      car = vm.car[i + 1];
      car.x = lerp(c.px, c.x, a); car.y = lerp(c.py, c.y, a);
      var vx = (c.x - c.px) * HZ, vy = (c.y - c.py) * HZ;
      walk(car, vx * vx + vy * vy > 0.01, vx, vy, state.eff.haulerSpeed, dt, AT.catBob, AT.catLean);
      if (hopAll) car.bob += cheerHop(t, c.id);
      else if (car.statePrev === 'nap' && t - car.stateT < 0.28 && !View.reducedMotion) car.bob += Math.sin(Math.PI * (t - car.stateT) / 0.28) * 0.22;   // wakes with a start
      sway(car, dt);
    }

    var stockEmpty = state.stand.stock.length === 0;
    for (i = 0; i < state.customers.length; i++) {
      var cu = state.customers[i], cv = vm.cust[i] || (vm.cust[i] = new CustV());
      if (!cu.alive) { cv.id = -1; continue; }
      var fresh = cv.id !== cu.id;
      if (fresh) initCust(cv, cu.id);
      cv.x = lerp(cu.px, cu.x, a); cv.y = lerp(cu.py, cu.y, a);
      var dx = cu.x - cu.px, dy = cu.y - cu.py, mv = dx * dx + dy * dy > 1e-6;
      if (mv) cv.walkT += dt; else cv.walkT = 0;
      cv.moving = mv;
      var ph = cv.walkT / LOOK.walkFrame;
      cv.frame = (ph | 0) & 1;
      cv.bob = mv ? Math.abs(Math.sin(ph * Math.PI)) * AT.custBob : 0;
      var la = t - cv.leaveT;
      if (la >= 0 && la < AT.leaveTime) cv.bob += Math.sin(Math.PI * la / AT.leaveTime) * AT.leaveHop;   // leaves happy
      if (hopAll) cv.bob += cheerHop(t, cu.id);
      // fade at the road ends
      var fe = LOOK.fadeEdge, al = 1;
      if (cv.x < 0) al = 1 + cv.x / fe; else if (cv.x > C.world.w) al = 1 - (cv.x - C.world.w) / fe;
      cv.alpha = clamp01(al);
      // waiting at an empty stand: fruit thought bubble
      var wantBubble = cu.state === 'queue' && cu.slot === 0 && stockEmpty && !mv;
      if (fresh) { cv.bubbleOn = wantBubble; cv.bubbleT = NEVER; }              // after a reset it is simply there
      else if (wantBubble !== cv.bubbleOn) { cv.bubbleOn = wantBubble; cv.bubbleT = t; }
    }
    while (vm.coin.length < state.coins.length) vm.coin.push(new CoinV());
  }
  function initCust(cv, id) {
    cv.id = id; cv.walkT = 0; cv.inflight = 0; cv.takeT = NEVER; cv.leaveT = NEVER; cv.bubbleOn = false; cv.bubbleT = NEVER;
  }
  function cheerHop(t, id) {
    var s = Math.sin((t * VT.actor.cheerRate + h01(id * 11 + 3)) * 6.2832);
    return s > 0 ? s * VT.actor.cheerHop : 0;
  }
  function walk(car, moving, vx, vy, vref, dt, bobAmp, leanAmp) {
    if (moving) car.walkT += dt; else car.walkT = 0;
    car.moving = moving; car.vx = vx; car.vy = vy;
    var ph = car.walkT / LOOK.walkFrame, sp = vref > 0 ? Math.min(1, Math.sqrt(vx * vx + vy * vy) / vref) : 1;
    car.frame = (ph | 0) & 1;
    car.bob = moving ? Math.abs(Math.sin(ph * Math.PI)) * bobAmp * (0.4 + 0.6 * sp) : 0;
    var tl = moving && vref > 0 ? U.clamp(vx / vref, -1, 1) * leanAmp : 0;
    if (View.reducedMotion) tl *= 0.4;
    car.lean += (tl - car.lean) * (dt > 0 ? Math.min(1, dt * 14) : 0);
  }

  /** The stack follows its carrier like a chain: lean back, kick on every change of velocity, delayed up the tower. */
  function sway(car, dt) {
    var ST = VT.stack, rm = View.reducedMotion ? 0.4 : 1;
    var dvx = car.vx - car.pvx, dvy = car.vy - car.pvy;
    car.pvx = car.vx; car.pvy = car.vy;
    if (!(dt > 0)) return;
    if (dt > 0.2) {                                   // a stall: come to rest instead of exploding
      car.ex = car.ey = car.evx = car.evy = 0;
      car.lx = -car.vx * ST.lean * rm; car.ly = -car.vy * ST.lean * rm;
      car.hx.fill(car.lx); car.hy.fill(car.ly); car.hacc = 0;
      return;
    }
    car.evx -= dvx * ST.kick * rm; car.evy -= dvy * ST.kick * rm;
    var kl = 1 - Math.exp(-dt / ST.leanTime);
    car.lx += (-car.vx * ST.lean * rm - car.lx) * kl; car.ly += (-car.vy * ST.lean * rm - car.ly) * kl;
    var steps = Math.min(8, Math.ceil(dt * 120)), h = dt / steps, w2 = ST.omega * ST.omega, cd = 2 * ST.zeta * ST.omega, s;
    for (s = 0; s < steps; s++) {
      car.evx += (-w2 * car.ex - cd * car.evx) * h; car.ex += car.evx * h;
      car.evy += (-w2 * car.ey - cd * car.evy) * h; car.ey += car.evy * h;
    }
    car.ex = U.clamp(car.ex, -ST.max, ST.max); car.ey = U.clamp(car.ey, -ST.max, ST.max);
    car.hacc += dt;
    var guard = 0;
    while (car.hacc >= 1 / 60 && guard++ < 8) {
      car.hacc -= 1 / 60;
      car.hp = (car.hp + 1) % HIST;
      car.hx[car.hp] = car.lx + car.ex; car.hy[car.hp] = car.ly + car.ey;
    }
    if (car.hacc >= 1 / 60) car.hacc = 0;
  }
  /** Sway offset of a fruit `hgt` above the stack base: the tip offset of `delay` seconds ago, bent by height. */
  function swayAt(car, hgt, out) {
    var ST = VT.stack;
    if (hgt <= 0) { out.x = 0; out.y = 0; return out; }
    var s = hgt / ST.refHeight, k = ST.power === 1.5 ? s * Math.sqrt(s) : Math.pow(s, ST.power);
    var D = hgt * ST.delay, ox, oy, nx = car.lx + car.ex, ny = car.ly + car.ey;
    if (D <= car.hacc) {
      var f0 = car.hacc > 0 ? D / car.hacc : 0;
      ox = lerp(nx, car.hx[car.hp], f0); oy = lerp(ny, car.hy[car.hp], f0);
    } else {
      var d = (D - car.hacc) * 60, i0 = d | 0, fr = d - i0;
      if (i0 > HIST - 2) { i0 = HIST - 2; fr = 1; }
      var ia = car.hp - i0; if (ia < 0) ia += HIST;
      var ib = ia - 1; if (ib < 0) ib += HIST;
      ox = lerp(car.hx[ia], car.hx[ib], fr); oy = lerp(car.hy[ia], car.hy[ib], fr);
    }
    out.x = ox * k; out.y = oy * k * ST.ySquash;
    return out;
  }
  function bumpAt(car, hgt) {
    var ST = VT.stack, tau = View.time - car.bumpT - hgt * ST.bumpDelay;
    return (tau > 0 && tau < ST.bumpTime) ? car.bumpA * Math.sin(Math.PI * tau / ST.bumpTime) : 0;
  }
  /** Height of the stack base (the centre of fruit 0 is half a fruit above it). */
  function stackBase(who) {
    var at = LOOK.attach;
    return who === 0 ? at.player.stackBase.z + at.player.basketH[vm.show.basketLevel] * 0.6 : at.cat.stackBase.z;
  }

  // ---------------------------------------------------------------------------
  // reels (CONTRACT F.4): position is a closed-form function of the schedule
  // ---------------------------------------------------------------------------
  function reelCalc(state, i, R) {
    var sp = state.spin, clk = View.clock, RT = VT.reel;
    R.moving = false; R.p = 0; R.speed = 0; R.N = 0; R.pulse = 1; R.type = vm.reelShown[i];
    if (sp.n <= 0 || sp.leverStep < 0 || sp.symbols[i] < 0 || sp.stopStep[i] <= sp.leverStep) return R;
    var L = sp.leverStep, t = (clk - L) / HZ, T = (sp.stopStep[i] - L) / HZ;
    if (t < 0) { R.type = vm.reelPrev[i]; return R; }
    var k = sp.cycleSteps > 0 ? sp.cycleSteps / (HZ * C.spin.baseCycle) : 1;        // beat factor of THIS spin (fixed at its pull)
    var v = Math.min(RT.maxSpeed, RT.speed / k) * (1 + RT.spread * (i - 1));         // never three strips in step
    var a = Math.min(RT.accel * k, T * 0.3);
    var t1, d, ve, m;
    if (i === 2 && sp.tease && sp.stopStep[1] > L) {                               // visibly slowing from reel 1's stop on
      t1 = Math.max(a, (sp.stopStep[1] - L) / HZ); d = T - t1; ve = v * RT.teaseCrawl; m = 4;
    } else { d = Math.min(RT.decel * k, T * 0.4); t1 = T - d; ve = v * RT.endSpeed; m = 3; }
    if (d <= 0) { d = 1e-3; t1 = T - d; }
    var D = v * a / 2 + v * (t1 - a) + d * (ve + (v - ve) / m);
    var N = Math.max(3, Math.round(D)), f = N / D;                                  // land exactly on a symbol
    R.N = N;
    if (t < T) {
      var p, s;
      if (t < a) { p = v * t * t / (2 * a); s = v * t / a; }
      else if (t < t1) { p = v * a / 2 + v * (t - a); s = v; }
      else {
        var u = (t - t1) / d, q = 1 - u, q2 = q * q, qm = m === 3 ? q2 * q : q2 * q2;
        p = v * a / 2 + v * (t1 - a) + d * (ve * u + (v - ve) * (1 - qm) / m);
        s = ve + (v - ve) * (m === 3 ? q2 : q2 * q);
      }
      R.moving = true; R.p = p * f; R.speed = s * f;
      return R;
    }
    // stopped: a small overshoot, then the result
    var tau = t - T, jack = sp.outcome === 'jackpot';
    if (jack && i === 2) tau -= C.spin.jackpotFreeze;                               // the 60 ms freeze on the last stop
    R.p = N; R.type = sp.symbols[i];
    if (tau > 0 && tau < RT.settle) { R.moving = true; R.p = N + RT.overshoot * Math.exp(-tau * RT.settleDecay) * Math.sin(tau * RT.settleFreq); }
    // matched symbols pulse together from the highlight on
    if (sp.match[i] && sp.highlightStep >= 0) {
      var th = (clk - sp.highlightStep) / HZ - (jack ? C.spin.jackpotFreeze : 0);
      if (th >= 0) {
        if (jack) {
          if (th < C.spin.jackpotShow) R.pulse = 1 + RT.pulseJackpot * Math.abs(Math.sin(Math.PI * th * RT.pulseRate)) * (View.reducedMotion ? 0.4 : 1);
        } else {
          var hd = Math.max(RT.highlightMin, C.spin.highlight * k);
          if (th < hd) R.pulse = 1 + RT.pulsePair * Math.sin(Math.PI * th / hd);
          else if (sp.active && !View.reducedMotion) R.pulse = 1 + RT.pulseIdle * (0.5 - 0.5 * Math.cos((th - hd) * 9.4));
        }
      }
    }
    return R;
  }

  /** 'reelTick' when a symbol passes the window centre (audio throttles it). */
  function reelTicks(state, dt) {
    var sp = state.spin, i;
    if (!sp.active || sp.n <= 0) { vm.tickIdx[0] = vm.tickIdx[1] = vm.tickIdx[2] = -1; return; }
    for (i = 0; i < 3; i++) {
      reelCalc(state, i, RL);
      if (!RL.moving || RL.p >= RL.N) { vm.tickIdx[i] = -1; continue; }
      var idx = Math.floor(RL.p + 0.5);
      if (vm.tickIdx[i] >= 0 && idx !== vm.tickIdx[i] && dt > 0 && FTS.Audio && FTS.Audio.play) {
        TICK_OPTS.quiet = sp.by === 'cat';
        FTS.Audio.play('reelTick', TICK_OPTS);
      }
      vm.tickIdx[i] = idx;
    }
  }

  // ---------------------------------------------------------------------------
  // the stand's crate slots
  // ---------------------------------------------------------------------------
  var ROWS = { 5: [3, 2], 8: [3, 3, 2], 10: [4, 3, 3] };
  function slotPos(size, slot, out) {
    var Z = STAND.sizes[size] || STAND.sizes[0], cap = Z.crateCap;
    var crate = Math.min(Z.crates.length - 1, (slot / cap) | 0), p = slot - crate * cap;
    var rows = ROWS[cap] || ROWS[5], r = 0;
    while (r < rows.length - 1 && p >= rows[r]) { p -= rows[r]; r++; }
    var n = rows[r], stepX = rows[0] > 3 ? 0.165 : 0.21;
    var cr = Z.crates[crate];
    out.x = STAND.x + cr.dx + (p - (n - 1) / 2) * stepX;
    out.y = STAND.y + cr.dy + 0.07 - r * 0.125;
    out.crate = crate;
    return out;
  }
  function seqSlot(size, seq) {
    var n = View.slotCount(size), s = seq % n;
    return s < 0 ? s + n : s;
  }

  // ---------------------------------------------------------------------------
  // flights
  // ---------------------------------------------------------------------------
  function newFlight(kind, t0, dur) {
    var F = vm.flights, f = null, i;
    for (i = 0; i < F.length; i++) if (!F[i].on) { f = F[i]; break; }
    if (!f) { f = new Flight(); F.push(f); }
    f.on = true; f.kind = kind; f.t0 = t0; f.dur = dur; f.started = false;
    f.id = -1; f.pi = -1; f.seq = -1; f.who = 0; f.index = 0; f.jit = 0;
    return f;
  }
  function coinZ(kind) { return kind === 0 ? 0.1 : 0; }
  function poolIndex(pool, id) {
    for (var i = 0; i < pool.length; i++) if (pool[i].alive && pool[i].id === id) return i;
    return -1;
  }

  function flights(state, t) {
    var F = vm.flights, i, f, cv;
    for (i = 0; i < F.length; i++) {
      f = F[i];
      if (!f.on) continue;
      if (f.kind === F_PAY && !f.started && t >= f.t0) {          // leaves the player where the player is NOW
        f.started = true;
        f.x0 = vm.car[0].x + (f.jit - 0.5) * 0.3; f.y0 = vm.car[0].y - 0.85 - vm.car[0].bob;
      }
      if (t < f.t0 + f.dur) continue;
      // ---- arrival ----
      switch (f.kind) {
        case F_COLLECT: {
          var car = vm.car[f.who];
          if (car) {
            if (car.inflight > 0) car.inflight--;
            car.popIndex = f.index; car.popT = t;
            if (t - car.bumpT > VT.stack.bumpTime) { car.bumpT = t; car.bumpA = VT.stack.landBump; }
          }
          f.on = false; break;
        }
        case F_UNLOAD:
          if (vm.unloadFly > 0) vm.unloadFly--;
          vm.slotPopT[f.slot] = t; vm.cratePopT[f.crate] = t;
          f.on = false; break;
        case F_SALE:
          cv = f.pi >= 0 ? vm.cust[f.pi] : null;
          if (cv && cv.id === f.id) { if (cv.inflight > 0) cv.inflight--; cv.takeT = t; }
          f.on = false; break;
        case F_COINPOP:
          cv = f.pi >= 0 ? vm.coin[f.pi] : null;
          if (cv && cv.id === f.id) { cv.hidden = false; cv.popT = t; }
          f.on = false; break;
        case F_COINGET:                                            // caught: on to the balance read-out
          flightPose(state, f, FP);
          f.kind = F_COINHUD; f.x0 = FP.x; f.y0 = FP.y; f.t0 = t; f.dur = VT.coin.toHud + VT.coin.toHudVar * f.jit;
          if (vm.car[f.who]) vm.car[f.who].catchT = t;
          break;
        case F_PAY:
          View.punch('pad' + f.index, 0.3, 0.16);
          f.on = false; break;
        default: f.on = false;
      }
    }
  }

  function flightPose(state, f, O) {
    var tm = View.time - f.t0, u = clamp01(tm / f.dur), q, tx, ty, cv, cu, HT = VT.hop, CN = VT.coin;
    O.vis = true; O.wait = false; O.shadow = false; O.s = 1; O.sx = 1; O.rot = 0; O.alpha = 1; O.z = 0;
    switch (f.kind) {
      case F_COLLECT:                                              // magnetic: leaps up, then is pulled in
        View.stackSlot(state, f.who, f.index, S3);
        q = u * u;
        O.x = lerp(f.x0, S3.x, q); O.y = lerp(f.y0, S3.y - S3.z, q) - HT.collectArc * Math.sin(Math.PI * u) * (1 - u * 0.5);
        O.s = 1 + HT.collectSwell * Math.sin(Math.PI * u);
        O.rot = (f.jit - 0.5) * 1.6 * (1 - u);
        return O;
      case F_UNLOAD:
        O.x = lerp(f.x0, f.x1, u); O.y = lerp(f.y0, f.y1, u) - HT.unloadArc * 4 * u * (1 - u);
        O.s = lerp(1, VT.stand.fruitScale, u * u);
        O.rot = (f.jit - 0.5) * 2 * HT.unloadSpin * u;
        return O;
      case F_SALE:
        tx = f.x1; ty = f.y1;
        cu = f.pi >= 0 ? state.customers[f.pi] : null; cv = f.pi >= 0 ? vm.cust[f.pi] : null;
        if (cu && cv && cu.alive && cu.id === f.id) {
          var bk = LOOK.attach.customer.basket;
          tx = cv.x + (cu.faceX < 0 ? -bk.x : bk.x); ty = cv.y - bk.z - cv.bob - 0.08;
          f.x1 = tx; f.y1 = ty;
        }
        q = easeInOut2(u);
        O.x = lerp(f.x0, tx, q); O.y = lerp(f.y0, ty, q) - HT.saleArc * 4 * u * (1 - u);
        O.s = lerp(1, 0.8, u);
        return O;
      case F_COINPOP:
        if (tm < 0) { O.vis = false; return O; }
        O.x = lerp(f.x0, f.x1, u);
        O.z = CN.popArc * 4 * u * (1 - u);
        O.y = lerp(f.y0, f.y1, u) - O.z;
        O.sx = Math.max(0.18, Math.abs(Math.cos(u * Math.PI * CN.flips)));   // it flips as it flies
        O.s = 0.6 + 0.4 * clamp01(u * 4);
        O.shadow = true; O.gx = O.x; O.gy = lerp(f.gy0, f.gy1, u);
        return O;
      case F_COINGET:
        if (tm < 0) { O.wait = true; O.x = f.x0; O.y = f.y0; return O; }
        if (f.who === 0 || !vm.car[f.who]) { tx = vm.car[0].x; ty = vm.car[0].y - 0.75 - vm.car[0].bob; }
        else { tx = LAY.cats.till.x; ty = LAY.cats.till.y - 0.4; }
        q = u * u;
        O.x = lerp(f.x0, tx, q); O.y = lerp(f.y0, ty, q) - CN.flyArc * Math.sin(Math.PI * u);
        O.s = lerp(1, 0.8, u);
        return O;
      case F_COINHUD:
        q = u * u;
        var bx = vm.balX - f.x0, by = vm.balY - f.y0, len = Math.sqrt(bx * bx + by * by) || 1, bend = (f.jit - 0.5) * CN.toHudBend * Math.sin(Math.PI * u);
        O.x = lerp(f.x0, vm.balX, q) - by / len * bend; O.y = lerp(f.y0, vm.balY, q) + bx / len * bend;
        O.s = lerp(0.8, 0.55, u);
        return O;
      case F_PAY:
        if (!f.started) { O.vis = false; return O; }
        O.x = lerp(f.x0, f.x1, u); O.y = lerp(f.y0, f.y1, u * u) - CN.payArc * 4 * u * (1 - u);
        O.s = lerp(0.9, 0.5, u * u);
        O.sx = Math.max(0.18, Math.abs(Math.cos(u * Math.PI * 2 + f.jit * 3)));
        return O;
    }
    O.vis = false;
    return O;
  }

  // ---------------------------------------------------------------------------
  // events (CONTRACT C.2, column "view")
  // ---------------------------------------------------------------------------
  function onEvent(state, ev) {
    var t = View.time, car, f, i, cv, pi, CT = VT.canopy;
    switch (ev.t) {
      // ---- spin and tree: reels, lever, growth and falls follow the schedule; these only add the shakes ----
      case 'spinStart':
        for (i = 0; i < 3; i++) { vm.reelPrev[i] = vm.reelShown[i]; vm.tickIdx[i] = -1; }
        break;
      case 'reelStop':
        if (ev.reel >= 0 && ev.reel < 3) vm.reelShown[ev.reel] = ev.type;
        View.punch('machine', ev.last ? 0.3 : 0.2, 0.18);                     // the clunk
        break;
      case 'spinResult':
        if (ev.symbols) for (i = 0; i < 3; i++) if (ev.symbols[i] >= 0) vm.reelShown[i] = ev.symbols[i];
        vm.canopy.v += (ev.outcome === 'jackpot' ? CT.jackpot : (ev.outcome === 'pair' ? CT.pair : CT.standard)) * (ev.n & 1 ? 1 : -1);
        break;
      case 'jackpot':
        vm.jackT = t; vm.jackShort = !!ev.short;
        break;
      case 'fruitGrow':
        vm.canopy.v = U.clamp(vm.canopy.v + CT.grow * (ev.id & 1 ? 1 : -1), -2.5, 2.5);
        break;
      case 'fruitDetach':
        vm.canopy.v = U.clamp(vm.canopy.v + CT.detach * (ev.x > TREE.x ? -1 : 1), -2.5, 2.5);
        break;

      // ---- collecting and carrying ----
      case 'fruitCollect':
        car = vm.car[ev.who]; if (!car) break;
        f = newFlight(F_COLLECT, t, LOOK.stack.hopTime);
        f.type = ev.type; f.who = ev.who; f.index = ev.index; f.jit = h01(ev.id * 3 + 1);
        f.x0 = ev.x; f.y0 = ev.y - C.fruits[ev.type].size / 2;
        car.inflight++;
        break;
      case 'stackFull':
        car = vm.car[ev.who]; if (!car) break;
        car.bumpT = t + LOOK.stack.hopTime; car.bumpA = VT.stack.bump;          // one bump when the last fruit lands
        if (ev.who === 0) vm.ring.popT = t + LOOK.stack.hopTime;
        break;
      case 'fruitUnload': {
        car = vm.car[ev.who]; if (!car) break;
        View.stackSlot(state, ev.who, ev.index, S3);
        var ux = S3.x, uy = S3.y - S3.z;
        for (i = 0; i < vm.flights.length; i++) {                               // unloaded before its pick-up hop landed
          var hf = vm.flights[i];
          if (hf.on && hf.kind === F_COLLECT && hf.who === ev.who && hf.index === ev.index) {
            flightPose(state, hf, FP); ux = FP.x; uy = FP.y;
            hf.on = false; if (car.inflight > 0) car.inflight--;
          }
        }
        f = newFlight(F_UNLOAD, t, LOOK.stack.unloadArc);
        f.type = ev.type; f.who = ev.who; f.seq = ev.seq; f.jit = h01(ev.seq * 5 + 2);
        f.x0 = ux; f.y0 = uy;
        f.slot = seqSlot(vm.show.standSize, ev.seq);
        slotPos(vm.show.standSize, f.slot, S3);
        f.x1 = S3.x; f.y1 = S3.y; f.crate = S3.crate;
        vm.unloadFly++;
        break;
      }
      case 'standFull':
        car = vm.car[ev.who]; if (!car) break;
        car.evx += 0.9 * (ev.who & 1 ? 1 : -1);                                // the waiting stack wobbles to a halt
        break;

      // ---- customers and sales ----
      case 'fruitSold': {
        slotPos(vm.show.standSize, seqSlot(vm.show.standSize, ev.seq), S3);
        var x0 = S3.x, y0 = S3.y;
        for (i = 0; i < vm.flights.length; i++) {                               // sold before its unload arc landed
          var g = vm.flights[i];
          if (g.on && g.kind === F_UNLOAD && g.seq === ev.seq) {
            flightPose(state, g, FP); x0 = FP.x; y0 = FP.y;
            g.on = false; if (vm.unloadFly > 0) vm.unloadFly--;
          }
        }
        pi = poolIndex(state.customers, ev.id);
        f = newFlight(F_SALE, t, LOOK.stack.saleHop);
        f.type = ev.type; f.id = ev.id; f.pi = pi; f.x0 = x0; f.y0 = y0;
        var ctr = STAND.counters[ev.counter] || STAND.counters[0];
        f.x1 = ctr.x; f.y1 = ctr.y - 0.2;
        if (pi >= 0) {
          cv = vm.cust[pi] || (vm.cust[pi] = new CustV());
          if (cv.id !== ev.id) initCust(cv, ev.id);
          cv.inflight++;
        }
        break;
      }
      case 'sale':
        if (ev.counter === 0 || ev.counter === 1) vm.saleT[ev.counter] = t;
        break;
      case 'customerLeave':
        pi = poolIndex(state.customers, ev.id);
        if (pi >= 0 && vm.cust[pi] && vm.cust[pi].id === ev.id) vm.cust[pi].leaveT = t;
        break;

      // ---- coins ----
      case 'coinSpawn': {
        var ct = STAND.counters[ev.counter] || STAND.counters[0];
        if (t !== vm.spawnT) { vm.spawnT = t; vm.spawnN = 0; }
        f = newFlight(F_COINPOP, t + vm.spawnN * VT.coin.popStagger, VT.coin.popTime * (0.9 + 0.25 * h01(ev.id * 9 + 4)));
        vm.spawnN++;
        f.type = ev.kind; f.id = ev.id;
        f.x0 = ct.x; f.y0 = ct.y - 0.7; f.gy0 = ct.y;
        f.x1 = ev.x; f.y1 = ev.y - coinZ(ev.kind); f.gy1 = ev.y;
        pi = poolIndex(state.coins, ev.id);
        f.pi = pi;
        if (pi >= 0) {
          while (vm.coin.length <= pi) vm.coin.push(new CoinV());
          cv = vm.coin[pi]; cv.id = ev.id; cv.hidden = true; cv.popT = NEVER;
        }
        break;
      }
      case 'coinMerge':
        pi = poolIndex(state.coins, ev.id);
        if (pi >= 0) {
          while (vm.coin.length <= pi) vm.coin.push(new CoinV());
          cv = vm.coin[pi];
          if (cv.id !== ev.id) { cv.id = ev.id; cv.hidden = false; }
          cv.popT = t;
        }
        break;
      case 'coinsCollect': coinStream(state, ev); break;

      // ---- pads, upgrades, cats ----
      case 'padOpen':
        if (!vm.pad[ev.pad]) break;
        if (vm.pad[ev.pad].mode === M_UP) View.punch('pad' + ev.pad, 0.9, 0.45);   // the next level of a pad that is up
        else { vm.pad[ev.pad].mode = M_RISE; vm.pad[ev.pad].t0 = t; }
        break;
      case 'padSink':
        if (!vm.pad[ev.pad]) break;
        vm.pad[ev.pad].mode = M_SINK; vm.pad[ev.pad].t0 = t;
        break;
      case 'padPay': {
        var pd = LAY.pads[ev.pad]; if (!pd) break;
        var CN = VT.coin, n = Math.round(U.clamp(3 + Math.sqrt(Math.max(1, ev.cost)) * 0.8, CN.payMin, CN.payMax));
        var span = Math.max(0.1, (ev.streamSteps || U.steps(C.padRules.payStream)) / HZ * CN.paySpan - CN.payFly);
        for (i = 0; i < n; i++) {
          f = newFlight(F_PAY, t + (n > 1 ? i / (n - 1) : 0) * span, CN.payFly);
          f.type = 0; f.index = ev.pad; f.jit = h01(ev.purchase * 131 + i * 17 + 3);
          f.x1 = pd.x + (f.jit - 0.5) * 0.3; f.y1 = pd.y - 0.05;
        }
        break;
      }
      case 'purchase':
        vm.cheerT = t;
        break;
      case 'upgrade': {
        var def = C.pads[ev.pad], X = def ? vm.xf[def.target] : null;
        if (X) X.t0 = t;
        if (!vm.swapPending) { vm.swapPending = true; vm.swapAt = t + C.padRules.popTime; }
        break;
      }
      case 'catHired':
        car = vm.car[ev.cat];
        if (car) car.appearT = t;
        View.punch('catHouse', 0.7, 0.45);
        break;
      case 'catState':
        car = vm.car[ev.cat];
        if (car) { car.stateT = t; car.statePrev = ev.prev || ''; }
        break;

      // ---- finale ----
      case 'finaleStart':
        vm.finaleT = t;
        break;
    }
  }

  /** coinsCollect: the listed coins leave the mat one after the other, nearest first, to the collector. */
  function coinStream(state, ev) {
    var list = ev.coins || [], n = Math.min(list.length, order.length), t = View.time, CN = VT.coin, i, j, f, g;
    // every coin of the mat has been collected, the ones still popping through the air included:
    // those go on from where they are
    for (i = 0; i < n; i++) {
      airX[i] = list[i].x; airY[i] = list[i].y - coinZ(list[i].kind); airOn[i] = 0;
      for (j = 0; j < vm.flights.length; j++) {
        g = vm.flights[j];
        if (!g.on || g.kind !== F_COINPOP || g.id !== list[i].id) continue;
        flightPose(state, g, FP);
        if (FP.vis) { airX[i] = FP.x; airY[i] = FP.y; airOn[i] = 1; }
      }
    }
    for (i = 0; i < vm.flights.length; i++) if (vm.flights[i].on && vm.flights[i].kind === F_COINPOP) vm.flights[i].on = false;
    for (i = 0; i < vm.coin.length; i++) vm.coin[i].hidden = false;
    if (!n) return;
    var who = ev.who > 0 && vm.car[ev.who] ? ev.who : 0;
    var tx = who === 0 ? vm.car[0].x : LAY.cats.till.x, ty = who === 0 ? vm.car[0].y : LAY.cats.till.y;
    for (i = 0; i < n; i++) {
      var dd = U.dist2(list[i].x, list[i].y, tx, ty);
      for (j = i; j > 0 && orderD[j - 1] > dd; j--) { order[j] = order[j - 1]; orderD[j] = orderD[j - 1]; }
      order[j] = i; orderD[j] = dd;
    }
    var stag = Math.min(CN.streamMax, Math.max(0, C.coins.collectTime - CN.fly - 0.02), n * CN.streamPer);
    for (i = 0; i < n; i++) {
      var k = order[i], c = list[k];
      f = newFlight(F_COINGET, airOn[k] ? t : t + (n > 1 ? i / (n - 1) : 0) * stag, CN.fly);
      f.type = c.kind; f.who = who; f.id = c.id; f.jit = h01(c.id * 7 + 5);
      f.x0 = airX[k]; f.y0 = airY[k];
    }
  }

  FTS.View = View;

})(FTS);

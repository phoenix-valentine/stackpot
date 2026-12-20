/* ==========================================================================
 * src/fx.js  —  FTS.Fx: particles, celebrations, jackpot / discovery / finale staging.
 * Owner: fx agent.   Browser-only.
 *
 * Fx owns everything that is NOT attached to a scene object (CONTRACT C.2, D.10):
 *   - one pool of particles (CONFIG.perf.maxParticles, half with reduced motion):
 *     dust and landing rings, pickup sparkles, unload pops, sale glints, the plus
 *     shower of a coin collection, pad and purchase bursts, the celebration on an
 *     upgraded object, hearts for a hired cat, sparks from the reel symbols to
 *     their branches, leaves, confetti, stars
 *   - the staged shows: Pair, Jackpot (short / full, richer with rarity), the
 *     finale (Golden Tree transformation, mega Jackpot, confetti rain, fireworks,
 *     the cosmetic coin fountain from the stand)
 *   - the sunburst: one big ray burst on the ground layer BEHIND the tree, in the
 *     colour of the rarity (every full Jackpot; golden and lasting in the finale)
 *   - the discovery pop above the tree (large copy of the fruit, rays, pips)
 *   - the Speedy Boots dust trail and the twinkle of the golden canopy (no event)
 *   - haptics (a tick on an upgrade, a pattern on a Jackpot; off when muted)
 * It asks the view for camera shake and squash (View.shake / View.punch).
 * NOT fx: the machine lights (view / render), the coins of a sale (real coin
 * objects, the view's), anything that changes the simulation.
 *
 * Rules kept here
 *   - Pooled, no allocation per frame. At the cap the OLDEST particle is reused,
 *     but only by the peak budget class (Jackpot, finale); cheaper classes stop
 *     spawning long before the pool is full, so noise never spends the cap and a
 *     Jackpot always has room (the class ceilings below).
 *   - One drawImage per particle, stamped from the sprite cache (p_* names of
 *     CONTRACT E.4 and two private helper sprites fx_*). No shadowBlur, no
 *     gradients, no filter in the per-frame path.
 *   - Two layers (CONTRACT F.1): 'ground' (1b: dust, rings, things that came to
 *     rest: under shadows, fruit and bodies) and 'air' (7: over flying fruit, under
 *     pad labels and HUD). Whatever falls is moved to the ground layer when it
 *     lands and fades there, so it never hides fruit; nothing rests on a pad.
 *   - Cosmetic randomness comes from its own generator, never from state.rng.
 *   - All tunables: FTS.CONFIG.fx (first thing below).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, SP = FTS.Sprites, RNG = FTS.RNG;
  var L = C.layout, TAU = Math.PI * 2;

  // ===========================================================================
  // Tunables (cosmetic only). Lengths in u, times in game seconds, speeds in u/s.
  // ===========================================================================
  var T = C.fx = {
    seed: 7919,                 // seed of the cosmetic generator (re-seeded at every reset)

    // ---- budget ---------------------------------------------------------------
    // Every spawn belongs to a class: 0 noise, 1 minor, 2 event, 3 milestone, 4 peak.
    // A class may fill the pool only up to its ceiling (fraction of the cap) and thins
    // out from `soft` x ceiling on. Only class 4 reuses the oldest particle at the cap.
    ceil: [0.34, 0.54, 0.74, 0.9, 1],
    soft: 0.5,
    reduced: 0.5,               // prefers-reduced-motion: cap and every count x this
    substep: 1 / 30,            // longest integration step (s); longer frames are split ...
    maxSubsteps: 5,             // ... into at most this many
    padClear: 0.85,             // nothing comes to rest closer than this to an open pad
    fallMax: 4.5,               // s: longest life of a piece that falls from the canopy to the ground
    // token buckets against event storms: [capacity, refill per second]
    bucket: {
      land: [8, 26], landDust: [6, 14], collect: [5, 18], collectCat: [3, 9], unload: [4, 12],
      merge: [3, 6], detach: [8, 30], detachPlain: [2, 2.5], sale: [3, 5], result: [3, 2.5],
      pad: [6, 6], celebrate: [4, 2], hearts: [3, 2], coins: [3, 3], discovery: [6, 6], ext: [16, 48]
    },

    // ---- how each kind of particle moves ----------------------------------------
    m: {
      star:     { g: 7, drag: 1.3, lift: 0.6, spin: 7, pop: 0.09, shrink: 0.55, life: [0.55, 0.9], fout: 0.28 },
      confetti: { g: 4.6, drag: 1.9, sway: [0.35, 0.9], swayF: [2.4, 4.4], spin: 5, flip: [7, 13],
                  scale: [2.1, 3.2], life: [1.7, 2.6], fout: 0.4, rest: 0.4 },
      leaf:     { g: 4.2, drag: 2.2, sway: [0.6, 1.3], swayF: [1.8, 3.2], spin: 2.4, flip: [3, 6],
                  scale: [1.7, 2.6], life: [1.6, 2.4], fout: 0.4, rest: 0.5 },
      dust:     { drag: 4.5, rise: [0.25, 0.55], scale: [0.65, 1.5], alpha: 0.85, life: [0.3, 0.5] },
      twinkle:  { spin: 3, life: [0.26, 0.42] },
      heart:    { rise: [0.9, 1.5], drag: 0.9, sway: [0.35, 0.6], swayF: [3.4, 5], wob: 0.25, scale: [1.3, 2],
                  pop: 0.14, life: [0.95, 1.35], fout: 0.4 },
      plus:     { rise: [1.3, 1.9], drag: 1.2, scale: [1.2, 1.7], pop: 0.12, life: [0.7, 0.95], fout: 0.3 },
      coin:     { g: 15, up: [5.2, 7.6], side: 2.4, depth: [-1.6, 1.3], flip: 15, bounce: 0.42, rest: 0.55, life: 2.6 },
      mote:     { rise: [1.6, 2.8], drag: 0.6, sway: [0.2, 0.5], swayF: [4, 7], scale: [0.22, 0.42], life: [0.7, 1.1] }
    },

    // ---- one group per event class ------------------------------------------------
    land:    { ring: [0.35, 1.05], ringLife: 0.28, ringAlpha: 0.6, squash: 0.45, dust: 2, dustSpeed: [0.5, 1.1],
               strideAt: [6, 14, 40] },                       // harvest size above which only every 2nd / 3rd / 4th fruit puffs
    collect: { n: 2, scale: [1.1, 1.6], ring: [0.25, 0.8] },
    unload:  { ring: [0.18, 0.62], ringLife: 0.2, n: 2 },
    sale:    { stars: [3, 6], speed: [2, 3.4], ring: [0.2, 0.9], bigValue: 150 },
    merge:   { scale: [1.1, 1.5] },
    coins:   { plus: [3, 12], plusPerMag: 0.9, catPlus: 2, delay: 0.2, over: 0.55, stars: [5, 12], burstAt: 0.42, glints: 6 },
    pad:     { openDust: 8, openDustScale: 1.5, openGrass: 7, openSparks: 6, firstStars: 5, ringR: 0.85,
               buyStars: 9, buyRing: [1.5, 3.3] },
    upgrade: { stars: [9, 16], speed: [2.2, 3.8], confetti: 14, sweepTicks: 6, sweepPer: [3, 4],
               ringOver: [1.3, 2.2], glowOver: [0.9, 1.8], flatMin: 0.5,   // ring / flash: at most this much (u) larger than the object
               pop: 0.25, transform: 0.6, shake: 3.5, shakeTime: 0.22 },
    cat:     { hearts: 9, sparkles: 6, trail: 7, trailEvery: 0.22 },
    discovery: { fadeIn: 0.18, fadeOut: 0.2, lift: 0.75, rays: 1.15, raysMin: 0.72, raysSpin: 0.7, spacing: 2.6,
                 max: 3, pipsScale: 1.4, pipsDrop: 0.31, pipsRoom: 0.5, minK: 0.62,   // pips: centre this far under the copy's edge
                 sparkles: 8, confetti: 6, queue: 8 },
    spark:   { minTime: 0.14, maxTime: 0.5, trail: 0.03, scale: 1.5, goldScale: 2, plain: 1, match: [2, 3], bend: [0.25, 0.6] },
    pair:    { stars: 3, leaves: 5, ring: [1.1, 1.85] },
    jackpot: {
      rarityGain: 0.18,         // particle counts x (1 + this x rarity)
      punch: 0.8, punchPerRarity: 0.05, punchTime: 0.5,
      shake: 4.5, shakePerRarity: 0.375, shakeTime: 0.3,
      glow: 4.2, glowPerRarity: 0.3, glowAlpha: 0.55, ring: 5.6,
      stars: 14, confetti: 34, leaves: 14,
      cannonUp: [3, 6.5], cannonSide: 2.6,
      showerFrom: 0.15, showerTo: 2.5, showerRate: [16, 5],   // pieces per second, start -> end
      twinkleRate: 7,
      secondFrom: 2, secondAt: 1.2,                           // rarity >= secondFrom: a second burst (the second fanfare phrase)
      motesFrom: 3, moteRate: 9,                              // rarity >= motesFrom: glowing motes rise from the roots
      minGap: 0.5,                                            // a full show this young turns a new Jackpot into the short one
      short: { stars: 8, confetti: 10, leaves: 5, punch: 0.35, punchTime: 0.25 },
      // the sunburst on the ground behind the tree, in the colour of the rarity
      sun: { r: 4, rPerRarity: 0.05, time: 1.4, timePerRarity: 0.2, alpha: 1 }
    },
    // sunburst (rarity_rays stamped on the GROUND layer: light from behind the tree, under fruit and bodies),
    // centred on the canopy
    sun:     { fadeIn: 0.14, fadeInRef: 3, fadeOut: 0.6, spin: 0.5, grow: 0.3 },
    finale: {
      calmBefore: 0.8,          // the show has thinned out this long before the end card (finale.show)
      minAfter: 4,              // ... but always lasts this long after the mega Jackpot
      megaTimeout: 5,           // the mega burst plays by itself when no mega Jackpot event came by then
      fadeOut: 1.6,             // the rain thins out over the last seconds
      // the tree turns gold (at finaleStart)
      goldStars: 14, goldLeaves: 18, goldSweepTicks: 8, goldSweepPer: 5, goldRing: 6.5, moteRate: 16,
      // the mega Jackpot
      stars: 26, confetti: 80, leaves: 22, glow: 5.6, glowAlpha: 0.6, rings: [7, 8.5, 10], ringGap: 0.12,
      cannonUp: [4, 8], cannonSide: 3.4, punch: 1, punchTime: 0.6, shake: 6, shakeTime: 0.3,
      // afterwards
      rain: [28, 9], rainDecay: 5, rainStars: 0.16,           // confetti per second from above the screen, start -> end
      twinkleRate: 12,
      fwFirst: 0.5, fwEvery: [0.4, 0.65], fwStars: 14, fwConfetti: 8, fwSpeed: [3.3, 4.5],
      fwRise: [1.6, 2.6], fwRiseTime: 0.3,                    // each firework climbs this far (u) in this time, then bursts
      sunGold: { r: 4.2, time: 1.6, alpha: 0.85 },            // the sunburst when the tree turns gold ...
      sunMega: { r: 5.4, alpha: 1, fadeOut: 1.6 },            // ... and the big one that stays from the mega Jackpot on
      coinPulses: 4, coinFirst: 0.6, coinGap: 1, standPunch: 0.6
    },
    boots:   { every: 0.12 },                                 // CONTRACT D.10: one dust burst per 0.12 s
    golden:  { every: 0.4 },                                  // ambient twinkle on the golden canopy
    haptic:  { upgrade: 12, jackpot: [18, 40, 18, 40, 45], jackpotShort: 14,
               mega: [25, 45, 25, 45, 25, 45, 110], minGapMs: 350 },
    burst:   { maxN: 40 }                                     // Fx.burst: largest n somebody else may ask for
  };
  var M = T.m;

  // ---- enums ---------------------------------------------------------------------
  var NOISE = 0, MINOR = 1, EVENT = 2, MILESTONE = 3, PEAK = 4;   // budget classes
  var GROUND = 0, UNDER = 1, OVER = 2;                            // draw order: ground layer, air (glows, rings), air
  var BALLISTIC = 0, PATH = 1;                                    // motion
  var ARRIVE_BRANCH = 1, ARRIVE_FIREWORK = 2;                     // what a PATH particle does where it arrives
  var LAND_NONE = 0, LAND_FADE = 1, LAND_REST = 2, LAND_BOUNCE = 3;

  // ===========================================================================
  // Private helper sprites (not in the manifest; the renderer never asks for them)
  // ===========================================================================
  var rarityIds = [];
  (function () { for (var i = 0; i < C.rarities.length; i++) rarityIds.push(C.rarities[i].id); })();

  // a gold plus sign: the "+coins" shower over whoever collects the mat
  SP.register('fx_plus', function (g, variant, def) {
    var c = def.w / 2, a = def.w * 0.17, b = def.w * 0.46;
    SP.art.shaded(g, function (g) {
      g.beginPath();
      g.moveTo(c - a, c - b); g.lineTo(c + a, c - b); g.lineTo(c + a, c - a); g.lineTo(c + b, c - a);
      g.lineTo(c + b, c + a); g.lineTo(c + a, c + a); g.lineTo(c + a, c + b); g.lineTo(c - a, c + b);
      g.lineTo(c - a, c + a); g.lineTo(c - b, c + a); g.lineTo(c - b, c - a); g.lineTo(c - a, c - a);
      g.closePath();
    }, SP.PAL.gold);
  }, { w: 0.26, h: 0.26, ax: 0.5, ay: 0.5, outline: true });

  // a soft glow in each rarity colour (p_glow exists only in white and gold)
  SP.register('fx_glow', function (g, variant, def) {
    var col = SP.PAL.gold, i;
    for (i = 0; i < C.rarities.length; i++) if (C.rarities[i].id === variant) col = C.rarities[i].color;
    col = SP.art.mix(col, '#ffffff', variant === 'common' ? 0.6 : 0.22);
    SP.art.soft(g, def.w / 2, def.h / 2, def.w / 2, def.h / 2, col, 0.9);
  }, { w: 0.8, h: 0.8, ax: 0.5, ay: 0.5, outline: false, variants: rarityIds, pad: 0.01 });

  // ===========================================================================
  // Sprite table: each particle holds an index; the cache entry is looked up once
  // per draw call and kind (never per particle), then stamped with one drawImage.
  // ===========================================================================
  var SPR = [];
  function sprite(name, variant, level) {
    SPR.push({ name: name, variant: variant, level: level || 1, stamp: -1, ok: false, cv: null, ox: 0, oy: 0, dw: 0, dh: 0, w: 1 });
    return SPR.length - 1;
  }
  var K = {
    leafG: sprite('p_leaf', 'green', 2), leafO: sprite('p_leaf', 'gold', 2),
    sparkW: sprite('p_spark', 'white', 2), sparkG: sprite('p_spark', 'gold', 2),
    starG: sprite('p_star', 'gold', 2), starW: sprite('p_star', 'white', 2),
    dust: sprite('p_dust', null, 1), heart: sprite('p_heart', null, 2),
    conf: [sprite('p_confetti', 'red', 2), sprite('p_confetti', 'orange', 2), sprite('p_confetti', 'yellow', 2),
           sprite('p_confetti', 'green', 2), sprite('p_confetti', 'blue', 2), sprite('p_confetti', 'purple', 2)],
    glowW: sprite('p_glow', 'white', 1), glowG: sprite('p_glow', 'gold', 1),
    ring: sprite('p_ring', null, 2),
    plus: sprite('fx_plus', null, 2),
    rglow: [],
    rays: [],                 // the fruit artist's ray burst, one per rarity (sunburst behind the tree)
    coin: sprite('coin', null, 1)
  };
  (function () {
    for (var i = 0; i < rarityIds.length; i++) {
      K.rglow.push(sprite('fx_glow', rarityIds[i], 1));
      K.rays.push(sprite('rarity_rays', rarityIds[i], 2));
    }
  })();
  // sprite names of the discovery pop, built once (no string building per frame)
  var FRUIT_SPRITE = [];
  (function () { for (var i = 0; i < C.fruits.length; i++) FRUIT_SPRITE.push('fruit_' + C.fruits[i].id); })();
  // confetti colours (indices into K.conf: red orange yellow green blue purple) that say "this rarity";
  // rarity is never shown by colour alone (pips, halo ...), the colour only flavours the party
  var PALETTE = [[0, 1, 2, 3, 4, 5], [3, 3, 3, 2, 3, 1], [4, 4, 4, 2, 4, 5], [5, 5, 5, 4, 5, 0], [2, 2, 1, 2, 1, 2]];
  var CONF_NAMES = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

  // ===========================================================================
  // The pool
  // ===========================================================================
  var MAX = Math.max(1, C.perf.maxParticles | 0);
  function Particle(idx) {
    this.idx = idx; this.alive = false; this.born = 0;
    this.cls = 0; this.spr = 0; this.ord = OVER; this.mode = BALLISTIC;
    this.x = 0; this.y = 0; this.z = 0;            // ground point and height (u); drawn at (x, y - z)
    this.vx = 0; this.vy = 0; this.vz = 0;         // u/s
    this.g = 0; this.drag = 0;                     // gravity on z (u/s2), drag (1/s)
    this.swayA = 0; this.swayF = 0; this.phase = 0;   // sideways flutter: speed amplitude, rad/s, phase
    this.rot = 0; this.vrot = 0; this.wob = 0;     // rotation, spin, wobble amplitude (follows the sway phase)
    this.flip = 0; this.flipF = 0;                 // tumbling: x scale = cos(flip)
    this.s0 = 1; this.s1 = 1; this.ease = 0;       // scale over life (ease 1 = fast start)
    this.pop = 0; this.syk = 1; this.tw = 0;       // scale-in with overshoot (s), y squash, twinkle curve
    this.a0 = 1; this.fin = 0; this.fout = 0.15;   // alpha, fade in (s), fade out (s)
    this.life = 0.5; this.age = 0; this.delay = 0;
    this.land = LAND_NONE; this.rest = 0.3; this.bounces = 0;
    this.x0 = 0; this.y0 = 0; this.cx = 0; this.cy = 0; this.tx = 0; this.ty = 0;   // PATH: bezier in draw space
    this.trail = 0; this.acc = 0; this.arrive = 0; this.tag = 0;
    this.sc = 0; this.al = 0; this.fx = 1;         // what draw() uses, computed once per frame in update()
  }
  var pool = [], freeStack = new Int16Array(MAX), freeTop = 0, live = 0, seq = 0;
  (function () { for (var i = 0; i < MAX; i++) { pool.push(new Particle(i)); freeStack[freeTop++] = MAX - 1 - i; } })();

  var rng = RNG.create(T.seed);
  var clock = 0;                // fx time, game seconds
  var capNow = MAX, reduced = false;
  var peakLive = 0, spawned = 0, refused = 0, recycled = 0;      // diagnostics (Fx.stats)
  var drawStamp = 0;
  var stress = false;
  var lastBuzz = 0;

  function rnd() { return RNG.next(rng); }
  function rr(a, b) { return a + (b - a) * RNG.next(rng); }
  function num(v, d) { return (typeof v === 'number' && v === v && v !== Infinity && v !== -Infinity) ? v : d; }

  function refresh() {
    var V = FTS.View;
    reduced = !!(V && V.reducedMotion);
    capNow = reduced ? Math.max(1, Math.floor(MAX * T.reduced)) : MAX;
  }

  function kill(p) {
    if (!p.alive) return;
    p.alive = false; p.al = 0;
    freeStack[freeTop++] = p.idx; live--;
  }
  function oldest() {
    var best = null, i, p;
    for (i = 0; i < MAX; i++) { p = pool[i]; if (p.alive && (best === null || p.born < best.born)) best = p; }
    return best;
  }

  /** A fresh particle of budget class cls, or null when that class has no room. */
  function alloc(cls, spr, ord) {
    var p;
    if (cls < PEAK && live >= capNow * T.ceil[cls]) { refused++; return null; }
    if (live >= capNow) {
      p = oldest();                               // at the cap: reuse the oldest (GDD §16)
      if (!p) return null;
      recycled++;
    } else {
      p = pool[freeStack[--freeTop]];
      live++;
      if (live > peakLive) peakLive = live;
    }
    spawned++;
    p.alive = true; p.born = ++seq; p.cls = cls; p.spr = spr; p.ord = ord; p.mode = BALLISTIC;
    p.x = 0; p.y = 0; p.z = 0; p.vx = 0; p.vy = 0; p.vz = 0; p.g = 0; p.drag = 0;
    p.swayA = 0; p.swayF = 0; p.phase = rnd() * TAU;
    p.rot = 0; p.vrot = 0; p.wob = 0; p.flip = rnd() * TAU; p.flipF = 0;
    p.s0 = 1; p.s1 = 1; p.ease = 0; p.pop = 0; p.syk = 1; p.tw = 0;
    p.a0 = 1; p.fin = 0; p.fout = 0.15;
    p.life = 0.5; p.age = 0; p.delay = 0;
    p.land = LAND_NONE; p.rest = 0.3; p.bounces = 0;
    p.trail = 0; p.acc = 0; p.arrive = 0; p.tag = 0;
    p.sc = 0; p.al = 0; p.fx = 1;
    return p;
  }

  /**
   * How many of n particles a class really gets: halved with reduced motion, thinned
   * out as the pool fills toward the class ceiling. The fraction is settled by chance,
   * so a burst of 1 becomes "sometimes" instead of "always" or "never".
   */
  function qty(n, cls) {
    var f = n * (reduced ? T.reduced : 1);
    if (cls < PEAK) {
      var ceil = T.ceil[cls], fill = live / capNow, soft = ceil * T.soft;
      if (fill >= ceil) return 0;
      if (fill > soft) f *= (ceil - fill) / (ceil - soft);
    }
    var k = Math.floor(f);
    if (rnd() < f - k) k++;
    return k;
  }

  // ---- token buckets -----------------------------------------------------------------
  var bucketNames = Object.keys(T.bucket), tokens = {};
  function fillBuckets() { for (var i = 0; i < bucketNames.length; i++) tokens[bucketNames[i]] = T.bucket[bucketNames[i]][0]; }
  function refillBuckets(dt) {
    for (var i = 0; i < bucketNames.length; i++) {
      var b = T.bucket[bucketNames[i]], v = tokens[bucketNames[i]] + b[1] * dt;
      tokens[bucketNames[i]] = v > b[0] ? b[0] : v;
    }
  }
  function take(name) { if (tokens[name] >= 1) { tokens[name] -= 1; return true; } return false; }
  fillBuckets();

  // ===========================================================================
  // Particle makers. Each returns the particle or null (no room in its class).
  // ===========================================================================
  function ring(cls, ord, x, y, z, s0, s1, life, alpha, squash) {
    var p = alloc(cls, K.ring, ord);
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.s0 = s0; p.s1 = s1; p.ease = 1; p.syk = squash;
    p.life = life; p.a0 = alpha; p.fout = life * 0.75;
    return p;
  }
  function glow(cls, spr, x, y, z, s0, s1, life, alpha) {
    var p = alloc(cls, spr, UNDER);
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.s0 = s0; p.s1 = s1; p.ease = 1;
    p.life = life; p.a0 = alpha; p.fout = life * 0.8;
    return p;
  }
  /** A spark that swells and vanishes on the spot. */
  function twinkle(cls, gold, x, y, z, scale) {
    var p = alloc(cls, gold ? K.sparkG : K.sparkW, OVER);
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.s0 = p.s1 = scale; p.tw = 1;
    p.rot = rnd() * TAU; p.vrot = rr(-M.twinkle.spin, M.twinkle.spin);
    p.life = rr(M.twinkle.life[0], M.twinkle.life[1]); p.fout = 0.01;
    return p;
  }
  /** A star thrown at angle ang (0 = screen right, PI / 2 = up) that tumbles and falls. */
  function star(cls, gold, x, y, z, ang, speed, scale) {
    var p = alloc(cls, gold ? K.starG : K.starW, OVER), m = M.star;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z;
    p.vx = Math.cos(ang) * speed; p.vz = Math.sin(ang) * speed + m.lift;
    p.g = m.g; p.drag = m.drag;
    p.rot = rnd() * TAU; p.vrot = rr(-m.spin, m.spin);
    p.s0 = scale; p.s1 = scale * m.shrink; p.pop = m.pop;
    p.life = rr(m.life[0], m.life[1]); p.fout = m.fout;
    return p;
  }
  /** A star that only twinkles where it is (canopy rim, fireworks afterglow). */
  function starTwinkle(cls, gold, x, y, z, scale, life) {
    var p = alloc(cls, gold ? K.starG : K.starW, OVER);
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.s0 = p.s1 = scale; p.tw = 1;
    p.rot = rr(-0.5, 0.5); p.vrot = rr(-1.5, 1.5); p.life = life; p.fout = 0.01;
    return p;
  }
  function dust(cls, ord, x, y, z, vx, vy, scale) {
    var p = alloc(cls, K.dust, ord), m = M.dust;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = rr(m.rise[0], m.rise[1]); p.drag = m.drag;
    p.rot = rnd() * TAU; p.vrot = rr(-1.2, 1.2);
    p.s0 = m.scale[0] * scale; p.s1 = m.scale[1] * scale; p.ease = 1;
    p.life = rr(m.life[0], m.life[1]); p.a0 = m.alpha; p.fout = p.life * 0.7;
    return p;
  }
  function confetti(cls, color, x, y, z, vx, vz, land) {
    var p = alloc(cls, K.conf[color], OVER), m = M.confetti;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vz = vz; p.g = m.g; p.drag = m.drag;
    p.swayA = rr(m.sway[0], m.sway[1]); p.swayF = rr(m.swayF[0], m.swayF[1]);
    p.rot = rnd() * TAU; p.vrot = rr(-m.spin, m.spin); p.flipF = reduced ? 0 : rr(m.flip[0], m.flip[1]);
    p.s0 = p.s1 = rr(m.scale[0], m.scale[1]); p.pop = 0.06;
    p.life = rr(m.life[0], m.life[1]); p.fout = m.fout; p.land = land; p.rest = m.rest;
    return p;
  }
  function leaf(cls, gold, x, y, z, vx, vz, land) {
    var p = alloc(cls, gold ? K.leafO : K.leafG, OVER), m = M.leaf;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vz = vz; p.g = m.g; p.drag = m.drag;
    p.swayA = rr(m.sway[0], m.sway[1]); p.swayF = rr(m.swayF[0], m.swayF[1]);
    p.rot = rnd() * TAU; p.vrot = rr(-m.spin, m.spin); p.flipF = reduced ? 0 : rr(m.flip[0], m.flip[1]);
    p.s0 = p.s1 = rr(m.scale[0], m.scale[1]); p.pop = 0.08;
    p.life = rr(m.life[0], m.life[1]); p.fout = m.fout; p.land = land; p.rest = m.rest;
    return p;
  }
  function heart(cls, x, y, z, vx, kick) {
    var p = alloc(cls, K.heart, OVER), m = M.heart;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vx = vx; p.vz = rr(m.rise[0], m.rise[1]) + kick; p.drag = m.drag;
    p.swayA = rr(m.sway[0], m.sway[1]); p.swayF = rr(m.swayF[0], m.swayF[1]); p.wob = m.wob;
    p.s0 = rr(m.scale[0], m.scale[1]); p.s1 = p.s0 * 1.1; p.pop = m.pop;
    p.life = rr(m.life[0], m.life[1]); p.fout = m.fout;
    return p;
  }
  function plus(cls, x, y, z) {
    var p = alloc(cls, K.plus, OVER), m = M.plus;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vz = rr(m.rise[0], m.rise[1]); p.drag = m.drag;
    p.swayA = 0.15; p.swayF = 5; p.rot = rr(-0.12, 0.12);
    p.s0 = rr(m.scale[0], m.scale[1]); p.s1 = p.s0; p.pop = m.pop;
    p.life = rr(m.life[0], m.life[1]); p.fout = m.fout;
    return p;
  }
  /** A glowing mote that drifts upward (Epic / Legendary Jackpots, the tree turning gold). */
  function mote(cls, spr, x, y, z) {
    var p = alloc(cls, spr, UNDER), m = M.mote;
    if (!p) return null;
    p.x = x; p.y = y; p.z = z; p.vz = rr(m.rise[0], m.rise[1]); p.drag = m.drag;
    p.swayA = rr(m.sway[0], m.sway[1]); p.swayF = rr(m.swayF[0], m.swayF[1]);
    p.s0 = rr(m.scale[0], m.scale[1]); p.s1 = p.s0 * 0.5; p.tw = 0;
    p.life = rr(m.life[0], m.life[1]); p.a0 = 0.9; p.fin = 0.1; p.fout = p.life * 0.6;
    return p;
  }

  // ===========================================================================
  // World helpers
  // ===========================================================================
  var A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 }, VW = { x0: 0, y0: 0, x1: 12, y1: 14 };
  var CN = { cx: 0, cy: 0, rx: 1, ry: 1, top: 0, w: 1, h: 1 };
  var NO3 = [false, false, false];

  function stage(state) {
    var s = state && state.eff ? state.eff.treeStage | 0 : 0;
    return s < 0 ? 0 : (s > 3 ? 3 : s);
  }
  /** The canopy now: fruit ellipse (draw space), top edge, sprite size. */
  function canopy(state) {
    var st = stage(state), fz = L.tree.fruitZone[st], box = L.tree.canopy[st];
    CN.cx = fz.cx; CN.cy = fz.cy; CN.rx = fz.rx; CN.ry = fz.ry;
    CN.w = box.w; CN.h = box.h; CN.top = L.tree.canopyAnchor.y - box.h;
    return CN;
  }
  function golden(state) { return !!(state && state.eff && state.eff.golden); }
  /** Named view anchor as a DRAW point (x, y); falls back to the tree base. */
  function anchor(state, name, out) {
    var V = FTS.View, r = (V && V.anchor) ? V.anchor(state, name, out) : null;
    if (!r) { out.x = L.tree.x; out.y = L.tree.y; out.z = 0; return out; }
    out.x = num(out.x, L.tree.x); out.y = num(out.y, L.tree.y) - num(out.z, 0); out.z = 0;
    return out;
  }
  /** Ground position of the player (0) or a cat (id); falls back to the coin mat point. */
  function actor(state, who, out) {
    var V = FTS.View, ok = who === 0 ? !!state.player : !!(state.cats && state.cats[who - 1]);
    if (ok && V && V.actorPos) { V.actorPos(state, who, out); out.x = num(out.x, 0); out.y = num(out.y, 0); }
    else { out.x = L.stand.matPoint.x; out.y = L.stand.matPoint.y; }
    out.z = 0;
    return out;
  }
  function visible(out) {
    var V = FTS.View;
    if (V && V.visibleWorld) V.visibleWorld(out); else { out.x0 = 0; out.y0 = 0; out.x1 = C.world.w; out.y1 = C.world.h; }
    return out;
  }
  function nearPad(state, x, y) {
    var pads = state && state.pads, r2 = T.padClear * T.padClear, i, p;
    if (!pads) return false;
    for (i = 0; i < pads.length; i++) {
      p = pads[i];
      if ((p.state === 'open' || p.state === 'paying') && U.dist2(x, y, p.x, p.y) < r2) return true;
    }
    return false;
  }
  /** Random point on the rim of a box; out.z = the outward direction (angle, screen-up positive). */
  function rimPoint(cx, cy, w, h, out) {
    var d = rnd() * 2 * (w + h), x, y;
    if (d < w) { x = -w / 2 + d; y = -h / 2; }
    else if (d < w + h) { x = w / 2; y = -h / 2 + (d - w); }
    else if (d < 2 * w + h) { x = w / 2 - (d - w - h); y = h / 2; }
    else { x = -w / 2; y = h / 2 - (d - 2 * w - h); }
    out.x = cx + x; out.y = cy + y; out.z = Math.atan2(-y / h, x / w);
    return out;
  }
  function pickColor(rarity) {
    if (rnd() < 0.25) return Math.floor(rnd() * 6);            // always a little of every colour
    var pal = PALETTE[rarity] || PALETTE[0];
    return pal[Math.floor(rnd() * pal.length)];
  }
  /**
   * Decide where a piece that falls from the tree (now at draw height drawY, drifting to
   * xEnd) comes to rest: on the ground of the drop area, where it is moved to the ground
   * layer and fades under the fruit; or, when it would fall in front of the reels, on top
   * of the machine frame, where it fades at once. The reels are never crossed.
   */
  function settle(state, p, drawY, xEnd, terminal) {
    var m = L.tree.machine, d = (state && state.eff && state.eff.drop) || L.drop[0], lo, hi;
    if (xEnd > m.x - m.w / 2 - 0.1 && xEnd < m.x + m.w / 2 + 0.1) {
      p.y = Math.max(drawY + 0.05, m.y - m.h / 2 + rr(-0.06, 0.04));
      p.land = LAND_FADE;
    } else {
      lo = d.x0 - 0.2; hi = d.x1 + 0.2;
      if (xEnd < lo || xEnd > hi) p.vx += ((xEnd < lo ? lo : hi) - xEnd) * p.drag;   // keep it over the drop area
      p.y = rr(d.y0 + 0.1, Math.min(d.y1 - 0.1, d.y0 + 2.6));
      p.land = LAND_REST;
    }
    p.z = Math.max(0.05, p.y - drawY);
    p.life = Math.max(p.life, Math.min(p.z / terminal + 0.9, T.fallMax));
  }

  // ---- compound bursts -------------------------------------------------------------
  /** Dust on the ground around (x, y): n puffs spreading sideways. */
  function dustPuff(cls, x, y, n, power) {
    var i, s;
    for (i = 0; i < n; i++) {
      s = (i % 2 ? 1 : -1) * rr(T.land.dustSpeed[0], T.land.dustSpeed[1]) * power;
      dust(cls, GROUND, x + rr(-0.08, 0.08), y + rr(-0.04, 0.06), 0.03, s, rr(-0.15, 0.15), power > 1.4 ? 1.25 : 1);
    }
  }
  function sparkles(cls, gold, x, y, z, n, spread, scale) {
    for (var i = 0; i < n; i++) {
      var p = twinkle(cls, gold, x + rr(-spread, spread), y, z + rr(-spread, spread), scale * rr(0.8, 1.25));
      if (p) p.delay = i * 0.03;
    }
  }
  /** n stars thrown from one point into the fan [a0, a1] (radians, screen-up positive). */
  function starFan(cls, n, x, y, z, a0, a1, v0, v1, scale, goldEvery) {
    for (var i = 0; i < n; i++) {
      var a = a0 + (a1 - a0) * ((i + rnd()) / n);
      star(cls, goldEvery <= 0 || i % goldEvery !== 0, x, y, z, a, rr(v0, v1), scale * rr(0.8, 1.2));
    }
  }
  /** A falling leaf from a random place in the canopy. kick > 0: it is shaken loose with a hop. */
  function canopyLeaf(state, cls, kick) {
    var cn = canopy(state), a = rnd() * TAU, r = Math.sqrt(rnd());
    var x = cn.cx + Math.cos(a) * (cn.rx + 0.25) * r, y = cn.cy + Math.sin(a) * (cn.ry + 0.15) * r;
    var vx = (x - cn.cx) * 0.35 * kick + rr(-0.5, 0.5);
    var p = leaf(cls, golden(state), x, 0, 0, vx, rr(-0.2, 1.3) * kick, LAND_NONE);
    if (p) settle(state, p, y, x + vx / M.leaf.drag, M.leaf.g / M.leaf.drag);
    return p;
  }
  /** A piece of confetti shot up out of the canopy. */
  function cannon(state, cls, rarity, up0, up1, side) {
    var cn = canopy(state), x = cn.cx + rr(-1, 1) * cn.rx * 0.85, y = cn.cy - cn.ry * rr(-0.3, 0.9);
    var vx = rr(-1, 1) * side + (x - cn.cx) * 0.5, vz = rr(up0, up1);
    var p = confetti(cls, pickColor(rarity), x, 0, 0, vx, vz, LAND_NONE);
    if (p) settle(state, p, y, x + vx / M.confetti.drag, M.confetti.g / M.confetti.drag);
    return p;
  }
  /** Confetti thrown up from a draw point that comes down on the ground line groundY. */
  function confettiUp(state, cls, rarity, x, drawY, groundY, power) {
    var vx = rr(-1.6, 1.6) * power, gy = Math.max(groundY, drawY + 0.1);
    var p = confetti(cls, pickColor(rarity), x, gy, gy - drawY, vx, rr(2.4, 4.6) * power, LAND_REST);
    if (p) p.life = Math.max(p.life, 2.2);
    return p;
  }

  // ===========================================================================
  // Cues: things that happen a little later or several times in a row. A small
  // fixed pool; no closures, so nothing is allocated when an event schedules one.
  // ===========================================================================
  var CUE_POP = 1, CUE_PLUS = 2, CUE_ARRIVE = 3, CUE_SWEEP = 4, CUE_HEART = 5, CUE_GLINT = 6;
  var CUES = 48, cues = [];
  (function () {
    for (var i = 0; i < CUES; i++) cues.push({ on: false, at: 0, kind: 0, x: 0, y: 0, a: 0, b: 0, c: 0, d: 0, who: -1, i: 0, n: 1, every: 0 });
  })();
  function cue(delay, kind, x, y, a, b, c, d, who, n, every) {
    for (var i = 0; i < CUES; i++) {
      var q = cues[i];
      if (q.on) continue;
      q.on = true; q.at = clock + delay; q.kind = kind; q.x = x; q.y = y; q.a = a; q.b = b; q.c = c; q.d = d;
      q.who = who; q.i = 0; q.n = n > 0 ? n : 1; q.every = every > 0 ? every : 0;
      return q;
    }
    return null;                                   // all busy: the cue is dropped (cosmetic)
  }
  function runCues(state) {
    for (var i = 0; i < CUES; i++) {
      var q = cues[i], guard = 0;
      while (q.on && clock >= q.at && guard++ < 32) {
        fire(state, q);
        q.i++;
        if (q.i >= q.n) q.on = false; else q.at += q.every;
      }
    }
  }
  function fire(state, q) {
    var i, n, p, band, cx, cy;
    switch (q.kind) {
      case CUE_POP:                                // a fruit drops into its crate: q.a = class, q.b = 1 for a cat
        if (q.b) { if (qty(1, q.a)) twinkle(q.a, false, q.x, q.y, 0.1, 1.1); break; }
        ring(q.a, UNDER, q.x, q.y, 0, T.unload.ring[0], T.unload.ring[1], T.unload.ringLife, 0.7, 0.6);
        n = qty(T.unload.n, q.a);
        for (i = 0; i < n; i++) {
          p = twinkle(q.a, false, q.x + rr(-0.18, 0.18), q.y, rr(0.05, 0.2), rr(0.9, 1.3));
          if (p) { p.vz = rr(0.8, 1.6); p.vx = rr(-0.6, 0.6); p.drag = 2; }
        }
        break;
      case CUE_PLUS:                               // one plus sign over the collector: q.a = class
        if (!qty(1, q.a)) break;
        actor(state, q.who, A);
        plus(q.a, A.x + rr(-0.5, 0.5), A.y, rr(0.9, 1.5));
        break;
      case CUE_ARRIVE:                             // the coins reach the collector: q.a = stars, q.b = class
        actor(state, q.who, A);
        glow(q.b, K.glowG, A.x, A.y, 0.8, 0.5, 2.4, 0.32, 0.55);
        starFan(q.b, qty(q.a, q.b), A.x, A.y, 0.8, 0.25, Math.PI - 0.25, 2, 3.6, 1.4, 4);
        break;
      case CUE_SWEEP:                              // sparkles climb a box (draw centre q.x, q.y; size q.a x q.b);
        cx = q.x; cy = q.y;                        // q.c per tick, q.d gold, q.who >= 0: the box follows that actor
        if (q.who >= 0) { actor(state, q.who, A); cx = A.x + q.x; cy = A.y - q.y; }
        band = cy + q.b / 2 - (q.i + 0.5) / q.n * q.b;
        n = qty(q.c, MILESTONE);
        for (i = 0; i < n; i++) {
          twinkle(MILESTONE, q.d ? i % 3 !== 2 : i % 2 === 0, cx + rr(-0.5, 0.5) * q.a, band + rr(-0.5, 0.5) * q.b / q.n, 0, rr(1.2, 1.9));
        }
        break;
      case CUE_HEART:                              // a heart over a cat that walks out of the cat house
        if (!qty(1, EVENT)) break;
        actor(state, q.who, A);
        heart(EVENT, A.x + rr(-0.2, 0.2), A.y, 1.15, rr(-0.2, 0.2), 0);
        break;
      case CUE_GLINT:                              // a shine runs along a line from (q.x, q.y) to (q.a, q.b)
        band = (q.i + 0.5) / q.n;
        if (qty(1, MILESTONE)) twinkle(MILESTONE, q.i % 2 === 0, U.lerp(q.x, q.a, band), U.lerp(q.y, q.b, band) + rr(-0.05, 0.05), 0, rr(1.4, 2));
        if (q.c && qty(1, MILESTONE)) twinkle(MILESTONE, q.i % 2 === 1, U.lerp(q.x, q.a, band), U.lerp(q.y, q.b, band) + q.c + rr(-0.05, 0.05), 0, rr(1.2, 1.7));
        break;
      default: break;
    }
  }

  // ===========================================================================
  // Requests to the view, haptics
  // ===========================================================================
  function shake(px, seconds) {
    var V = FTS.View;
    if (reduced || !V || !V.shake) return false;   // reduced motion: no shake is even asked for
    return !!V.shake(Math.min(px, C.camera.shakeMaxPx), Math.min(seconds, C.camera.shakeMaxTime));
  }
  function punch(target, amount, seconds) {
    var V = FTS.View;
    if (V && V.punch) V.punch(target, amount, seconds);
  }
  /**
   * Haptics (GDD §16 Should): only where the browser vibrates, never while muted or hidden,
   * never before the player has touched the page (a blocked call would log an intervention
   * warning), never more often than haptic.minGapMs, and it can never throw.
   */
  function buzz(pattern) {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      if (FTS.Audio && FTS.Audio.isMuted && FTS.Audio.isMuted()) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      var ua = navigator.userActivation;
      if (ua ? !ua.hasBeenActive : !(FTS.Input && FTS.Input.everMoved)) return;
      var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (now - lastBuzz < T.haptic.minGapMs) return;
      lastBuzz = now;
      navigator.vibrate(pattern);
    } catch (e) { /* a nicety: never let it break a frame */ }
  }

  // ===========================================================================
  // Events
  // ===========================================================================

  // ---- spin result: a spark from every symbol to the branches where its fruit grows -----
  function sparkTo(cls, gold, x0, y0, x1, y1, dur) {
    var p = alloc(cls, gold ? K.sparkG : K.sparkW, OVER), S = T.spark;
    if (!p) return null;
    var dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy) || 1, bend = rr(S.bend[0], S.bend[1]) * (rnd() < 0.5 ? -1 : 1);
    p.mode = PATH;
    p.x0 = x0; p.y0 = y0; p.tx = x1; p.ty = y1;
    p.cx = (x0 + x1) / 2 - dy / len * bend; p.cy = (y0 + y1) / 2 + dx / len * bend - 0.25;
    p.x = x0; p.y = y0;
    p.s0 = p.s1 = gold ? S.goldScale : S.scale; p.rot = rnd() * TAU; p.vrot = 9;
    p.life = dur; p.fin = 0.03; p.fout = 0.04;
    p.trail = reduced ? 0 : S.trail; p.arrive = ARRIVE_BRANCH;
    return p;
  }
  function onSpinResult(state, ev) {
    var sp = state.spin, drops = sp ? sp.drops : null, match = ev.match || NO3;
    var outcome = ev.outcome, byCat = ev.by === 'cat', S = T.spark, r, i, j, n, count, want, hit, d, dur;
    var cls = outcome === 'jackpot' ? EVENT : (outcome === 'pair' ? (byCat ? MINOR : EVENT) : (byCat ? NOISE : MINOR));
    if (!take('result')) return;
    if (drops && drops.length) {
      for (r = 0; r < 3; r++) {
        count = 0;
        for (i = 0; i < drops.length; i++) if (drops[i].reel === r) count++;
        if (!count) continue;
        want = match[r] ? (outcome === 'jackpot' ? S.match[1] : S.match[0]) : S.plain;
        want = qty(Math.min(want, count), cls);
        anchor(state, 'reel' + r, B);
        for (j = 0; j < want; j++) {
          hit = Math.floor((j + 0.5) * count / want); n = 0; d = null;
          for (i = 0; i < drops.length; i++) if (drops[i].reel === r && n++ === hit) { d = drops[i]; break; }
          if (!d) continue;
          dur = U.clamp((num(d.growStep, state.step + 12) - state.step) / C.sim.hz, S.minTime, S.maxTime);
          sparkTo(cls, !!match[r], B.x + rr(-0.12, 0.12), B.y - 0.12, num(d.bx, L.tree.x), num(d.by, 1.4), dur);
        }
      }
    }
    if (outcome === 'pair') {
      // a Pair is clearly nicer: the two matching reels ring and throw stars, the canopy sheds leaves
      var mTop = L.tree.machine.y - L.tree.machine.h / 2;
      for (r = 0; r < 3; r++) {
        if (!match[r]) continue;
        anchor(state, 'reel' + r, B);
        ring(cls, UNDER, B.x, B.y, 0, T.pair.ring[0], T.pair.ring[1], 0.34, 0.8, 1);
        starFan(cls, qty(T.pair.stars, cls), B.x, mTop, 0, 0.7, Math.PI - 0.7, 2.2, 3.6, 1.3, 3);
      }
      n = qty(T.pair.leaves, cls);
      for (i = 0; i < n; i++) canopyLeaf(state, cls, 1);
    }
  }

  // ---- sunburst --------------------------------------------------------------------------
  // One big ray burst (the fruit artist's rarity_rays) on the GROUND layer, centred on the
  // canopy: light breaking out from behind the tree, in the colour of the rarity.
  // It lies under fruit, shadows and bodies, so it hides nothing; its radius stays short of the
  // pads beside the tree. Jackpots flash it, the finale keeps the golden one up.
  var sun = { on: false, t: 0, dur: 1, r: 3, rarity: 0, alpha: 0.8, fin: 0.14, fout: 0.6, x: 0, y: 0 };
  function startSun(state, rarity, r, dur, alpha, fout) {
    var cn = canopy(state);
    // a running bigger or longer one is never replaced by a smaller one (finale > Jackpot)
    if (sun.on && sun.r > r && sun.dur - sun.t > dur) return;
    sun.on = true; sun.t = 0; sun.dur = dur; sun.r = r; sun.rarity = U.clamp(rarity | 0, 0, 4);
    sun.alpha = alpha; sun.fout = Math.min(fout, dur * 0.6);
    sun.fin = T.sun.fadeIn * Math.max(1, r / T.sun.fadeInRef);   // a bigger one opens more slowly (comfort: no flash)
    sun.x = cn.cx; sun.y = cn.cy;
  }
  function runSun(dt) {
    if (!sun.on) return;
    sun.t += dt;
    if (sun.t >= sun.dur) sun.on = false;
  }
  function drawSun(ctx) {
    var V = FTS.View, S = T.sun, s = SPR[K.rays[sun.rarity]], t = sun.t, left = sun.dur - t, a = sun.alpha, k, u, c, sn;
    var dpr, ppu, X, Y;
    if (!sun.on || !V) return;
    if (s.stamp !== drawStamp) prepare(s, V.cam.ppu);
    if (!s.ok) return;
    // opens fast with a little overshoot, breathes slowly, fades out
    if (t < sun.fin) { u = t / sun.fin; a *= u; k = 0.55 + 0.45 * u * (2 - u); }
    else { u = Math.min(1, (t - sun.fin) / S.grow); k = 1 + 0.1 * Math.sin(Math.PI * u) * (1 - u) + (reduced ? 0 : 0.03 * Math.sin(t * 2.6)); }
    if (left < sun.fout) a *= left / sun.fout;
    if (a <= 0.01) return;
    dpr = V.dpr; ppu = V.cam.ppu;
    X = (V.ox + sun.x * ppu) * dpr; Y = (V.oy + sun.y * ppu) * dpr;
    k *= 2 * sun.r / s.w * dpr;                            // the sprite's box (s.w u wide) -> a burst of radius sun.r
    u = reduced ? 0.2 : 0.2 + t * S.spin;
    c = Math.cos(u) * k; sn = Math.sin(u) * k;
    ctx.globalAlpha = a > 1 ? 1 : a;
    ctx.setTransform(c, sn, -sn, c, X, Y);
    ctx.drawImage(s.cv, -s.ox, -s.oy, s.dw, s.dh);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
  }

  // ---- Jackpot ---------------------------------------------------------------------------
  var jack = { on: false, t: 0, dur: 0, k: 1, rarity: 0, accShower: 0, accTwinkle: 0, accMote: 0, second: true };

  function jackpotBurst(state, rarity, k, amount, cls) {
    var J = T.jackpot, cn = canopy(state), m = L.tree.machine, i, n;
    glow(cls, K.rglow[rarity], cn.cx, cn.cy, 0, 1.2, (J.glow + rarity * J.glowPerRarity) * amount, 0.55, J.glowAlpha);
    ring(cls, UNDER, m.x, m.y, 0, 1.3, J.ring * amount, 0.5, 0.8, 1);
    n = qty(J.stars * k * amount, cls);
    for (i = 0; i < n; i++) {
      rimPoint(m.x, m.y, m.w, m.h, A);
      star(cls, i % 3 !== 0, A.x, A.y, 0, A.z + rr(-0.4, 0.4), rr(3, 5.5), rr(1.3, 2.1));
    }
    n = qty(J.confetti * k * amount, cls);
    for (i = 0; i < n; i++) cannon(state, cls, rarity, J.cannonUp[0], J.cannonUp[1], J.cannonSide);
    n = qty(J.leaves * amount, cls);
    for (i = 0; i < n; i++) canopyLeaf(state, cls, 1.6);
  }
  function shortJackpot(state, rarity, k) {
    var Sh = T.jackpot.short, m = L.tree.machine, i, n;
    punch('tree', Sh.punch, Sh.punchTime);
    buzz(T.haptic.jackpotShort);
    // few particles, but of the peak class: a Jackpot always has room, also right after a big one
    ring(PEAK, UNDER, m.x, m.y, 0, 1.3, 3.6, 0.35, 0.7, 1);
    n = qty(Sh.stars * k, PEAK);
    for (i = 0; i < n; i++) { rimPoint(m.x, m.y, m.w, m.h, A); star(PEAK, i % 3 !== 0, A.x, A.y, 0, A.z + rr(-0.4, 0.4), rr(2.6, 4.4), rr(1.2, 1.8)); }
    n = qty(Sh.confetti * k, PEAK);
    for (i = 0; i < n; i++) cannon(state, PEAK, rarity, 2.4, 4.6, 2);
    n = qty(Sh.leaves, PEAK);
    for (i = 0; i < n; i++) canopyLeaf(state, PEAK, 1.3);
  }
  function onJackpot(state, ev) {
    var J = T.jackpot, rarity = U.clamp(num(ev.rarity, 0) | 0, 0, 4), k = 1 + J.rarityGain * rarity;
    if (ev.mega) { megaJackpot(state, rarity); return; }
    if (ev.short || (jack.on && jack.t < J.minGap) || fin.on) { shortJackpot(state, rarity, k); return; }
    jack.on = true; jack.t = 0; jack.dur = C.spin.jackpotShow; jack.k = k; jack.rarity = rarity;
    jack.accShower = 0; jack.accTwinkle = 0; jack.accMote = 0; jack.second = rarity < J.secondFrom;
    punch('tree', Math.min(1, J.punch + J.punchPerRarity * rarity), J.punchTime);
    shake(J.shake + J.shakePerRarity * rarity, J.shakeTime);
    buzz(T.haptic.jackpot);
    startSun(state, rarity, J.sun.r + J.sun.rPerRarity * rarity, J.sun.time + J.sun.timePerRarity * rarity, J.sun.alpha, T.sun.fadeOut);
    jackpotBurst(state, rarity, k, 1, PEAK);
  }
  /** One piece of the shower that follows a Jackpot: a leaf or a bit of confetti from the canopy. */
  function showerPiece(state, rarity, cls) {
    var cn, a, r, x, y, vx, p;
    if (rnd() < 0.55) { canopyLeaf(state, cls, 0.6); return; }
    cn = canopy(state); a = rnd() * TAU; r = Math.sqrt(rnd());
    x = cn.cx + Math.cos(a) * cn.rx * r; y = cn.cy + Math.sin(a) * cn.ry * r; vx = rr(-0.7, 0.7);
    p = confetti(cls, pickColor(rarity), x, 0, 0, vx, rr(-0.3, 1.2), LAND_NONE);
    if (p) settle(state, p, y, x + vx / M.confetti.drag, M.confetti.g / M.confetti.drag);
  }
  function rimTwinkle(state, cls, goldShare) {
    var cn = canopy(state), a = rnd() * TAU, r = rr(0.8, 1.12);
    starTwinkle(cls, rnd() < goldShare, cn.cx + Math.cos(a) * (cn.rx + 0.3) * r, cn.cy + Math.sin(a) * (cn.ry + 0.2) * r - 0.1, 0, rr(1.3, 2.2), rr(0.35, 0.55));
  }
  function runJackpot(state, dt) {
    var J = T.jackpot, t, u, cn;
    if (!jack.on) return;
    jack.t += dt; t = jack.t;
    if (t >= jack.dur) { jack.on = false; return; }
    if (t > J.showerFrom && t < J.showerTo) {
      u = (t - J.showerFrom) / (J.showerTo - J.showerFrom);
      jack.accShower += dt * U.lerp(J.showerRate[0], J.showerRate[1], u) * jack.k;
      while (jack.accShower >= 1) { jack.accShower -= 1; if (qty(1, PEAK)) showerPiece(state, jack.rarity, PEAK); }
      jack.accTwinkle += dt * J.twinkleRate * jack.k;
      while (jack.accTwinkle >= 1) { jack.accTwinkle -= 1; if (qty(1, PEAK)) rimTwinkle(state, PEAK, 0.7); }
      if (jack.rarity >= J.motesFrom) {
        jack.accMote += dt * J.moteRate;
        cn = canopy(state);
        while (jack.accMote >= 1) {
          jack.accMote -= 1;
          if (qty(1, PEAK)) mote(PEAK, K.rglow[jack.rarity], cn.cx + rr(-1, 1) * (cn.rx + 0.4), L.tree.y + rr(-0.2, 0.5), rr(0, 0.6));
        }
      }
    }
    if (!jack.second && t >= J.secondAt) {         // Rare and better: a second burst with the second fanfare phrase
      jack.second = true;
      jackpotBurst(state, jack.rarity, jack.k, 0.6, PEAK);
    }
  }

  // ---- finale -----------------------------------------------------------------------------
  var fin = { on: false, t: 0, tj: -1, end: 0, rarity: 4, accRain: 0, accTwinkle: 0, accMote: 0, nextFw: 0, pulse: 0 };

  function startFinale(state, transform) {
    var F = T.finale;
    fin.on = true; fin.t = 0; fin.tj = -1; fin.rarity = 4;
    fin.end = Math.max(F.minAfter, C.finale.show - F.calmBefore);
    fin.accRain = 0; fin.accTwinkle = 0; fin.accMote = 0; fin.nextFw = 0; fin.pulse = 0;
    jack.on = false;
    if (transform) goldTransform(state);
  }
  /** The tree turns gold: rings run over the ground, gold climbs the trunk, the canopy flashes. */
  function goldTransform(state) {
    var F = T.finale, cn = canopy(state), i, n, p, a;
    startSun(state, 4, F.sunGold.r, F.sunGold.time, F.sunGold.alpha, T.sun.fadeOut);
    p = ring(PEAK, GROUND, L.tree.x, L.tree.y + 0.2, 0, 1, F.goldRing, 0.6, 0.8, T.land.squash);
    p = ring(PEAK, GROUND, L.tree.x, L.tree.y + 0.2, 0, 1, F.goldRing * 1.2, 0.7, 0.6, T.land.squash);
    if (p) p.delay = 0.18;
    glow(PEAK, K.glowG, cn.cx, cn.cy, 0, 1, F.glow, 0.7, F.glowAlpha);
    cue(0, CUE_SWEEP, L.tree.x, (cn.top + L.tree.y) / 2, cn.w * 0.85, L.tree.y - cn.top, F.goldSweepPer, 1, -1, F.goldSweepTicks, 0.7 / F.goldSweepTicks);
    n = qty(F.goldStars, PEAK);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd()) / n;
      star(PEAK, true, cn.cx + Math.cos(a) * cn.rx, cn.cy - Math.sin(a) * cn.ry, 0, a, rr(2.6, 4.6), rr(1.4, 2.2));
    }
    n = qty(F.goldLeaves, PEAK);
    for (i = 0; i < n; i++) {
      p = canopyLeaf(state, PEAK, 1.8);
      if (p) p.spr = K.leafO;                      // the leaves it sheds are already gold
    }
  }
  function megaBurst(state, rarity) {
    var F = T.finale, cn = canopy(state), i, n, p, a;
    fin.tj = fin.t; fin.rarity = rarity;
    fin.end = Math.max(fin.end, fin.tj + F.minAfter);
    fin.nextFw = fin.t + F.fwFirst; fin.pulse = 0;
    punch('tree', F.punch, F.punchTime);
    shake(F.shake, F.shakeTime);
    buzz(T.haptic.mega);
    sun.on = false;                                           // the big golden sunburst stays until the show calms down
    startSun(state, 4, F.sunMega.r, Math.max(2, fin.end - fin.t), F.sunMega.alpha, F.sunMega.fadeOut);
    glow(PEAK, K.glowG, cn.cx, cn.cy, 0, 1.5, F.glow * 1.15, 0.7, F.glowAlpha);
    glow(PEAK, K.rglow[rarity], cn.cx, cn.cy, 0, 1, F.glow * 0.7, 0.5, F.glowAlpha * 0.8);
    for (i = 0; i < F.rings.length; i++) {
      p = ring(PEAK, UNDER, cn.cx, cn.cy + 0.4, 0, 1.5, F.rings[i], 0.6, 0.8, 1);
      if (p) p.delay = i * F.ringGap;
    }
    ring(PEAK, GROUND, L.tree.x, L.tree.y + 0.2, 0, 1, F.goldRing, 0.6, 0.8, T.land.squash);
    n = qty(F.stars, PEAK);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd()) / n;
      star(PEAK, i % 4 !== 0, cn.cx + Math.cos(a) * cn.rx * 0.9, cn.cy - Math.sin(a) * cn.ry * 0.9, 0, a, rr(3.5, 7), rr(1.5, 2.5));
    }
    n = qty(F.confetti, PEAK);
    for (i = 0; i < n; i++) cannon(state, PEAK, 0, F.cannonUp[0], F.cannonUp[1], F.cannonSide);
    n = qty(F.leaves, PEAK);
    for (i = 0; i < n; i++) { p = canopyLeaf(state, PEAK, 2); if (p) p.spr = K.leafO; }
  }
  function megaJackpot(state, rarity) {
    if (!fin.on) startFinale(state, false);
    megaBurst(state, rarity);
  }
  /**
   * A firework over the yard. A rocket (a spark with a trail) climbs for a moment, then bursts:
   * flash, ring, a clean wheel of stars, a puff of confetti in one colour. Never over the reels.
   */
  function firework(state) {
    var F = T.finale, m = L.tree.machine, x, y, color = Math.floor(rnd() * 6), gold = rnd() < 0.6, tries = 0, p;
    visible(VW);
    do {
      x = rr(Math.max(0.8, VW.x0 + 0.8), Math.min(C.world.w - 0.8, VW.x1 - 0.8));
      y = rr(Math.max(0.4, VW.y0 + 0.8), Math.min(9.5, VW.y1 - 1.5));
    } while (tries++ < 6 && Math.abs(x - m.x) < m.w / 2 + 0.9 && Math.abs(y - m.y) < m.h / 2 + 0.9);
    if (reduced) { fireworkBurst(x, y, color, gold); return; }
    p = sparkTo(PEAK, gold, x + rr(-0.5, 0.5), y + rr(F.fwRise[0], F.fwRise[1]), x, y, F.fwRiseTime);
    if (!p) return;
    p.arrive = ARRIVE_FIREWORK; p.tag = color + (gold ? 8 : 0);
    p.cx = (p.x0 + x) / 2 + rr(-0.15, 0.15); p.cy = (p.y0 + y) / 2;   // nearly straight up
    p.s0 = p.s1 = 2.1; p.trail = 0.022;
  }
  function fireworkBurst(x, y, color, gold) {
    var F = T.finale, i, n, a, a0 = rnd() * TAU, p, v;
    glow(PEAK, gold ? K.glowG : K.glowW, x, y, 0, 0.5, 3.8, 0.32, 0.75);
    ring(PEAK, UNDER, x, y, 0, 0.4, 3.1, 0.45, 0.8, 1);
    n = qty(F.fwStars, PEAK); v = rr(F.fwSpeed[0], F.fwSpeed[1]);
    for (i = 0; i < n; i++) {                       // one speed for the whole wheel: it opens as a clean circle
      a = a0 + TAU * i / n;
      star(PEAK, gold ? i % 3 !== 0 : i % 3 === 0, x, y, 0, a, v * rr(0.94, 1.06), rr(1.4, 2.1));
    }
    n = qty(F.fwConfetti, PEAK);
    for (i = 0; i < n; i++) {
      a = a0 + TAU * (i + 0.5) / n;
      p = confetti(PEAK, rnd() < 0.8 ? color : Math.floor(rnd() * 6), x, y, 0, Math.cos(a) * v * 0.5, Math.sin(a) * v * 0.5 + 0.8, LAND_NONE);
      if (p) p.life = rr(0.9, 1.4);
    }
  }
  /** Cosmetic coins fountain out of the stand (finale only; never onto the coin mat). */
  function coinPulse(state) {
    var F = T.finale, m = M.coin, S = L.stand, size = S.sizes[(state.eff && state.eff.standSize) | 0] || S.sizes[0];
    var n = qty(Math.max(1, Math.round(C.finale.coinFountain / F.coinPulses)), PEAK), i, p, x, vx, xEnd, top = S.y - size.spriteH * 0.6;
    punch('stand', F.standPunch, 0.3);
    glow(PEAK, K.glowG, S.x, top, 0, 0.6, 3.6, 0.35, 0.6);
    starFan(PEAK, qty(8, PEAK), S.x, top, 0, 0.5, Math.PI - 0.5, 2.6, 4.4, 1.5, 3);
    for (i = 0; i < n; i++) {
      p = alloc(PEAK, K.coin, OVER);
      if (!p) continue;
      x = S.x + rr(-0.4, 0.4) * size.w;
      vx = rr(-m.side, m.side);
      xEnd = U.clamp(x + vx * 1.1, S.x - size.w / 2 - 0.2, Math.min(S.x + size.w / 2 + 0.1, S.mat.x0 - 0.4));
      p.x = x; p.y = S.y - 0.5; p.z = size.spriteH * 0.6 - 0.5 + 0.3;
      p.vx = (xEnd - x) / 1.1; p.vy = rr(m.depth[0], m.depth[1]); p.vz = rr(m.up[0], m.up[1]);
      p.g = m.g; p.flipF = reduced ? 0 : m.flip * rr(0.7, 1.2);
      p.s0 = p.s1 = 1; p.pop = 0.08; p.life = m.life; p.fout = 0.3;
      p.land = LAND_BOUNCE; p.bounces = 1; p.rest = m.rest; p.delay = i * 0.03;
    }
  }
  function rainPiece(state) {
    var F = T.finale, x, y, gy, p;
    visible(VW);
    x = rr(Math.max(-0.6, VW.x0), Math.min(C.world.w + 0.6, VW.x1));
    y = Math.max(VW.y0, -3) - 0.25;                 // just above the top edge of the screen
    gy = rr(3.5, C.world.h - 0.4);
    if (rnd() < F.rainStars) {
      p = alloc(PEAK, rnd() < 0.7 ? K.starG : K.starW, OVER);
      if (!p) return;
      p.x = x; p.y = gy; p.z = gy - y; p.vz = -rr(2, 3.4); p.vx = rr(-0.3, 0.3);
      p.rot = rnd() * TAU; p.vrot = rr(-4, 4); p.s0 = rr(1.3, 2); p.s1 = p.s0 * 0.7;
      p.life = rr(1.4, 2.4); p.fout = 0.5; p.land = LAND_FADE;
      return;
    }
    p = confetti(PEAK, Math.floor(rnd() * 6), x, gy, gy - y, rr(-0.5, 0.5), -rr(0.6, 2.2), LAND_REST);
    if (p) p.life = rr(2.6, 3.8);
  }
  function runFinale(state, dt) {
    var F = T.finale, cn, s, left, fade;
    if (!fin.on) return;
    fin.t += dt;
    cn = canopy(state);
    if (fin.tj < 0) {
      // the tree has just turned gold and the mega spin is running: gold rises from the roots
      fin.accMote += dt * F.moteRate;
      while (fin.accMote >= 1) {
        fin.accMote -= 1;
        if (qty(1, PEAK)) mote(PEAK, K.glowG, cn.cx + rr(-1, 1) * (cn.rx + 0.5), L.tree.y + rr(-0.3, 0.6), rr(0, 0.5));
      }
      fin.accTwinkle += dt * F.twinkleRate * 0.5;
      while (fin.accTwinkle >= 1) { fin.accTwinkle -= 1; if (qty(1, PEAK)) rimTwinkle(state, PEAK, 1); }
      if (fin.t >= F.megaTimeout) megaBurst(state, 4);
      return;
    }
    s = fin.t - fin.tj; left = fin.end - fin.t;
    if (left <= 0) { fin.on = false; return; }
    fade = U.clamp(left / F.fadeOut, 0, 1);
    fin.accRain += dt * U.lerp(F.rain[0], F.rain[1], U.clamp(s / F.rainDecay, 0, 1)) * fade;
    while (fin.accRain >= 1) { fin.accRain -= 1; if (qty(1, PEAK)) rainPiece(state); }
    fin.accTwinkle += dt * F.twinkleRate * fade;
    while (fin.accTwinkle >= 1) { fin.accTwinkle -= 1; if (qty(1, PEAK)) rimTwinkle(state, PEAK, 0.85); }
    if (fin.t >= fin.nextFw && left > 1.2) { firework(state); fin.nextFw = fin.t + rr(F.fwEvery[0], F.fwEvery[1]); }
    while (fin.pulse < F.coinPulses && s >= F.coinFirst + fin.pulse * F.coinGap) { fin.pulse++; if (left > 1) coinPulse(state); }
  }

  // ---- discovery pop --------------------------------------------------------------------------
  var pops = [], popQueue = [], popQueued = 0;
  (function () {
    var i;
    for (i = 0; i < T.discovery.max; i++) pops.push({ on: false, type: 0, rarity: 0, t: 0, ox: 0, order: 0 });
    for (i = 0; i < T.discovery.queue; i++) popQueue.push(0);
  })();
  var popSeq = 0, popsOn = 0, popK = 1, DO = { variant: null, scale: 1, rot: 0, alpha: 1, hq: false };
  var POPC = { x: 0, y: 0, r: 1, k: 1, rays: 1 };

  function onDiscovery(state, ev) {
    var type = num(ev.type, -1) | 0;
    if (type < 0 || type >= C.fruits.length || popQueued >= popQueue.length) return;
    popQueue[popQueued++] = type;
  }
  /**
   * Where a pop is drawn: centre (draw space, u), the radius r of the copy, its size factor k and the
   * ray scale. It stands above the tree. Where the screen ends just above the tree (landscape: the
   * yard fills the height) it comes down over the canopy instead, and shrinks (never below
   * discovery.minK) so that the copy and its pips end above the reels.
   */
  function popPlace(state, type, offset, out) {
    var V = FTS.View, D = T.discovery, cn = canopy(state), f = C.fruits[type], ppu = (V && V.cam) ? V.cam.ppu : 32;
    var r = f.size * C.discovery.scale / 2, x = cn.cx + offset, y, mTop = L.tree.machine.y - L.tree.machine.h / 2, k = 1;
    var pips = C.rarities[f.rarity].pips > 0 ? D.pipsRoom : 0.06;
    visible(VW);
    var topPx = (V && V.avail) ? V.avail.y0 : 0;               // in portrait: below the HUD row
    var top = (V ? topPx - V.oy : 0) / ppu + 0.12;              // the copy's upper edge may not be above this
    var room = mTop - 0.06 - top;                               // from there down to the top of the machine
    if (cn.top - D.lift - r < top && 2 * r + pips > room) k = U.clamp(room / (2 * r + pips), D.minK, 1);
    r *= k;
    y = cn.top - D.lift;
    if (y < top + r) y = top + r;                               // the whole copy stays on screen ...
    if (y > VW.y1 - r - 0.4) y = VW.y1 - r - 0.4;               // ... also when the camera follows the player
    if (x < VW.x0 + r + 0.1) x = VW.x0 + r + 0.1;
    if (x > VW.x1 - r - 0.1) x = VW.x1 - r - 0.1;
    out.x = x; out.y = y; out.r = r; out.k = k;
    // the rays may not reach down over the reels
    out.rays = U.clamp((mTop - y) / 1.6, D.raysMin, D.rays) * (r / 0.93);
    return out;
  }
  function startPop(state, type) {
    var D = T.discovery, i, p = null, active = 0, rarity = C.fruits[type].rarity, n, c, q;
    for (i = 0; i < pops.length; i++) { if (pops[i].on) active++; else if (!p) p = pops[i]; }
    if (!p) return false;
    p.on = true; p.type = type; p.rarity = rarity; p.t = 0; p.order = ++popSeq;
    p.ox = active * D.spacing / 2;                              // it appears at the right end of the row
    if (take('discovery')) {
      popPlace(state, type, p.ox, POPC);
      ring(MILESTONE, UNDER, POPC.x, POPC.y, 0, 1.2, POPC.r * 4.4, 0.45, 0.85, 1);
      glow(MILESTONE, K.rglow[rarity], POPC.x, POPC.y, 0, 1, POPC.r * 5.2, 0.5, 0.7);
      n = qty(D.sparkles + rarity * 2, MILESTONE);
      for (i = 0; i < n; i++) {
        c = TAU * (i + rnd()) / n;
        q = star(MILESTONE, rarity === 4 || i % 2 === 0, POPC.x + Math.cos(c) * POPC.r * 0.8, POPC.y - Math.sin(c) * POPC.r * 0.8, 0, c, rr(2.2, 3.8), rr(1.2, 1.9));
        if (q) q.ord = UNDER;                                   // the burst comes from BEHIND the copy and never covers it
      }
      n = qty(D.confetti * (1 + rarity * 0.5), MILESTONE);
      for (i = 0; i < n; i++) {
        c = rnd() * TAU;
        q = confetti(MILESTONE, pickColor(rarity), POPC.x, POPC.y, 0, Math.cos(c) * rr(1.2, 3), Math.sin(c) * rr(1.2, 3) + 1.2, LAND_NONE);
        if (q) { q.life = rr(0.9, 1.4); q.ord = UNDER; }
      }
    }
    return true;
  }
  function runPops(state, dt) {
    var D = T.discovery, dur = C.discovery.show, i, j, p, active = 0, rank, target, k;
    for (i = 0; i < pops.length; i++) {
      p = pops[i];
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= dur) {
        p.on = false;
        popPlace(state, p.type, p.ox, POPC);
        sparkles(MILESTONE, true, POPC.x, POPC.y, 0, qty(5, MILESTONE), POPC.r * 0.7, 1.7);
      } else active++;
    }
    while (popQueued > 0 && active < pops.length) {
      if (!startPop(state, popQueue[0])) break;
      for (j = 1; j < popQueued; j++) popQueue[j - 1] = popQueue[j];
      popQueued--; active++;
    }
    // several at once stand side by side; they slide to their places
    if (active) { popPlace(state, 0, 0, POPC); popK = POPC.k < 1 ? Math.max(POPC.k, 0.8) : 1; }
    for (i = 0; i < pops.length; i++) {
      p = pops[i];
      if (!p.on) continue;
      rank = 0;
      for (j = 0; j < pops.length; j++) if (pops[j].on && pops[j].order < p.order) rank++;
      target = (rank - (active - 1) / 2) * D.spacing * popK;
      k = Math.min(1, dt * 10);
      p.ox += (target - p.ox) * k;
    }
    popsOn = active;
  }
  /**
   * The discovery pops, in two parts so that particles can pass between them:
   * rays = true draws the ray bursts, rays = false the big copies and their pips.
   */
  function drawPops(ctx, state, rays) {
    var V = FTS.View, D = T.discovery, dur = C.discovery.show, i, p, env, sc, u, bob, alpha, X, Y, ppu;
    if (!V) return;
    ppu = V.cam.ppu;
    for (i = 0; i < pops.length; i++) {
      p = pops[i];
      if (!p.on) continue;
      popPlace(state, p.type, p.ox, POPC);
      // in with an overshoot, a gentle bob while it shows, out by shrinking and fading
      alpha = 1;
      if (p.t < D.fadeIn) { u = p.t / D.fadeIn - 1; env = 1 + 2.70158 * u * u * u + 1.70158 * u * u; }
      else if (p.t > dur - D.fadeOut) { u = (dur - p.t) / D.fadeOut; env = 0.6 + 0.4 * u; alpha = u < 0 ? 0 : u; }
      else env = 1;
      if (env < 0) env = 0;
      bob = reduced ? 0 : Math.sin(p.t * 3.4) * 0.07;
      sc = C.discovery.scale * POPC.k * env * (reduced ? 1 : 1 + 0.025 * Math.sin(p.t * 7.5));
      X = V.ox + POPC.x * ppu; Y = V.oy + (POPC.y + bob) * ppu;
      if (rays) {
        DO.hq = false;
        DO.variant = rarityIds[p.rarity]; DO.scale = POPC.rays * (0.8 + 0.2 * env); DO.alpha = 0.9 * alpha;
        DO.rot = reduced ? 0 : p.t * D.raysSpin;
        SP.draw(ctx, 'rarity_rays', X, Y, DO);
        continue;
      }
      DO.hq = true;
      DO.variant = null; DO.scale = sc; DO.alpha = alpha; DO.rot = reduced ? 0 : Math.sin(p.t * 3.4 + 1) * 0.05;
      SP.draw(ctx, FRUIT_SPRITE[p.type], X, Y, DO);
      if (C.rarities[p.rarity].pips > 0) {
        DO.variant = rarityIds[p.rarity]; DO.scale = D.pipsScale * POPC.k * env; DO.rot = 0;
        SP.draw(ctx, 'pips', X, Y + (POPC.r * env + D.pipsDrop * POPC.k) * ppu, DO);
      }
    }
  }

  // ---- fruit ------------------------------------------------------------------------------------
  function onDetach(state, ev) {
    var cn, bx, by, vx, p;
    if (ev.fountain) {
      // a fountain wave tears a few leaves off its branches
      if (!take('detach') || !qty(1, MINOR)) return;
      cn = canopy(state); bx = num(ev.bx, cn.cx); by = num(ev.by, cn.cy);
      vx = (bx - cn.cx) * 0.6 + rr(-0.7, 0.7);
      p = leaf(MINOR, golden(state), bx, 0, 0, vx, rr(1.2, 2.8), LAND_NONE);
      if (p) settle(state, p, by, bx + vx / M.leaf.drag, M.leaf.g / M.leaf.drag);
    } else if (take('detachPlain') && qty(1, NOISE)) {
      canopyLeaf(state, NOISE, 0.5);              // an ordinary harvest shakes one loose now and then
    }
  }
  function onLand(state, ev) {
    var La = T.land, x = num(ev.x, -99), y = num(ev.y, -99), n = num(ev.n, 1), i = num(ev.i, 0) | 0;
    var stride = n > La.strideAt[2] ? 4 : (n > La.strideAt[1] ? 3 : (n > La.strideAt[0] ? 2 : 1));
    var byCat = ev.pulledBy === 'cat', rarity, f;
    if (x < -50 || i % stride !== 0 || !take('land')) return;
    // soft ring on the ground where it lands, a little dust left and right
    ring(byCat ? NOISE : MINOR, GROUND, x, y + 0.05, 0, La.ring[0], La.ring[1], La.ringLife, La.ringAlpha, La.squash);
    if (n <= La.strideAt[1] && take('landDust')) dustPuff(NOISE, x, y + 0.08, qty(n <= La.strideAt[0] ? La.dust : 1, NOISE), 1);
    f = C.fruits[num(ev.type, 0) | 0]; rarity = f ? f.rarity : 0;
    if (rarity >= 2 && qty(1, NOISE)) twinkle(NOISE, rarity >= 4, x + rr(-0.2, 0.2), y, rr(0.35, 0.6), rarity >= 4 ? 1.7 : 1.3);
  }
  function onCollect(state, ev) {
    var x = num(ev.x, -99), y = num(ev.y, 0), who = num(ev.who, 0) | 0, Co = T.collect, f = C.fruits[num(ev.type, 0) | 0];
    var gold = !!f && f.rarity >= 2, i, n;
    if (x < -50) return;
    if (who > 0) {                                 // a cat's pickup: one small sparkle, and only while there is room
      if (take('collectCat') && qty(1, NOISE)) twinkle(NOISE, gold, x, y, 0.25, Co.scale[0]);
      return;
    }
    if (!take('collect')) return;
    n = qty(Co.n, MINOR);
    for (i = 0; i < n; i++) twinkle(MINOR, gold || i === 1, x + rr(-0.16, 0.16), y, rr(0.15, 0.5), rr(Co.scale[0], Co.scale[1]));
    ring(NOISE, GROUND, x, y + 0.05, 0, Co.ring[0], Co.ring[1], 0.2, 0.45, T.land.squash);
  }
  function onUnload(state, ev) {
    var S = L.stand, size, slots, slot, cr, who = num(ev.who, 0) | 0, seq = num(ev.seq, 0) | 0;
    if (!take('unload')) return;
    size = S.sizes[(state.eff && state.eff.standSize) | 0] || S.sizes[0];
    slots = size.crates.length * size.crateCap;
    slot = ((seq % slots) + slots) % slots;
    cr = size.crates[Math.floor(slot / size.crateCap)] || size.crates[0];
    // the pop comes when the fruit arrives in its crate (the view's unload arc)
    cue(C.look.stack.unloadArc, CUE_POP, S.x + cr.dx, S.y + cr.dy - 0.12, who > 0 ? NOISE : MINOR, who > 0 ? 1 : 0, 0, 0, -1, 1, 0);
  }

  // ---- stand and coins ------------------------------------------------------------------------------
  function onSale(state, ev) {
    var Sa = T.sale, value = num(ev.value, 1), n, y;
    if (!take('sale')) return;
    anchor(state, 'counter' + (num(ev.counter, 0) | 0), A);
    y = A.y - 0.15;
    // a coin glint over the counter (the coins themselves are real objects, drawn by the view)
    ring(MINOR, UNDER, A.x, y, 0, Sa.ring[0], Sa.ring[1], 0.26, 0.75, 1);
    n = Sa.stars[0] + (value >= 10 ? 1 : 0) + (value >= 40 ? 1 : 0) + (value >= Sa.bigValue ? 1 : 0);
    starFan(MINOR, qty(Math.min(n, Sa.stars[1]), MINOR), A.x, y, 0, 0.6, Math.PI - 0.6, Sa.speed[0], Sa.speed[1], value >= 40 ? 1.5 : 1.25, 0);
    twinkle(MINOR, false, A.x + rr(-0.2, 0.2), y - 0.1, 0, 1.5);
    if (value >= Sa.bigValue) glow(MINOR, K.glowG, A.x, y, 0, 0.4, 2.2, 0.3, 0.55);
  }
  function onMerge(state, ev) {
    var x = num(ev.x, -99);
    if (x < -50 || !take('merge') || !qty(1, NOISE)) return;
    twinkle(NOISE, true, x + rr(-0.1, 0.1), num(ev.y, 0), rr(0.2, 0.4), rr(T.merge.scale[0], T.merge.scale[1]));
  }
  function onCoins(state, ev) {
    var Co = T.coins, who = num(ev.who, 0) | 0, amount = num(ev.amount, 0), coins = ev.coins, mine = who === 0;
    var cls = mine ? EVENT : MINOR, mag, n, i, c;
    if (amount <= 0 || !take('coins')) return;
    mag = Math.log(amount + 1) / Math.LN2;         // 1 coin -> 1, 15 -> 4, 255 -> 8, 4000 -> 12
    // where the pile lay: a ring on the mat and glints over the coins as they lift off
    anchor(state, 'mat', A);
    ring(cls, GROUND, A.x, A.y, 0, 0.6, mine ? 2.3 : 1.6, 0.34, 0.55, T.land.squash);
    if (coins && coins.length) {
      n = qty(Math.min(coins.length, mine ? Co.glints : 2), cls);
      for (i = 0; i < n; i++) {
        c = coins[Math.floor(rnd() * coins.length)];
        if (c) twinkle(cls, true, num(c.x, A.x) + rr(-0.1, 0.1), num(c.y, A.y), rr(0.15, 0.4), rr(1.2, 1.8));
      }
    }
    // the reward: plus signs rise over the collector while the coins stream in, more for more money
    n = mine ? Math.round(U.clamp(Co.plus[0] + (mag - 2) * Co.plusPerMag, Co.plus[0], Co.plus[1])) : Co.catPlus;
    cue(Co.delay, CUE_PLUS, 0, 0, cls, 0, 0, 0, who, n, Co.over / n);
    // and a burst where they arrive
    if (mine) cue(Co.burstAt, CUE_ARRIVE, 0, 0, Math.round(U.clamp(Co.stars[0] + (mag - 2) * 0.8, Co.stars[0], Co.stars[1])), cls, 0, 0, who, 1, 0);
  }

  // ---- pads, upgrades, cats ------------------------------------------------------------------------------
  function padPoint(state, ev, out) {
    var i = num(ev.pad, -1) | 0, p = L.pads[i];
    if (!p) return null;
    out.x = p.x; out.y = p.y; out.z = 0;
    return out;
  }
  function onPadOpen(state, ev) {
    var Pa = T.pad, i, n, a, p;
    if (!padPoint(state, ev, B) || !take('pad')) return;
    // the plate breaks out of the ground: dust rolls away all around, torn grass flies off and
    // lands outside, sparkles run over the rim. The face of the pad stays clear.
    n = qty(Pa.openDust, EVENT);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd() * 0.6) / n;
      p = dust(EVENT, GROUND, B.x + Math.cos(a) * Pa.ringR, B.y + Math.sin(a) * Pa.ringR, 0.03, Math.cos(a) * 1.9, Math.sin(a) * 1.5, Pa.openDustScale);
      if (p) { p.vz *= 0.5; p.life *= 1.25; }
    }
    n = qty(Pa.openGrass, EVENT);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd()) / n;
      p = leaf(EVENT, false, B.x + Math.cos(a) * 0.6, B.y + Math.sin(a) * 0.5, 0.1, Math.cos(a) * rr(2.2, 3.6), rr(2.2, 3.8), LAND_REST);
      if (p) { p.vy = Math.sin(a) * rr(1, 1.8); p.s0 = p.s1 = rr(0.9, 1.4); p.swayA *= 0.4; p.life = 1.4; }
    }
    n = qty(Pa.openSparks, EVENT);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd()) / n;
      // (on the rim, never on the face: the plate is a circle of radius 0.6 seen from above)
      p = twinkle(EVENT, i % 2 === 0, B.x + Math.cos(a) * Pa.ringR, B.y + Math.sin(a) * Pa.ringR, Math.sin(a) < 0 ? rr(0, 0.4) : rr(0, 0.12), rr(1.2, 1.8));
      if (p) p.delay = 0.05 + i * 0.03;
    }
    if (ev.first) starFan(EVENT, qty(Pa.firstStars, EVENT), B.x, B.y - 0.7, 0, 0.5, Math.PI - 0.5, 2, 3.2, 1.3, 2);
  }
  function onPurchase(state, ev) {
    var Pa = T.pad, i, n, a;
    if (!padPoint(state, ev, B) || !take('pad')) return;
    // the pad has swallowed the price: a ring runs outward and stars jump off its rim
    ring(EVENT, GROUND, B.x, B.y, 0, Pa.buyRing[0], Pa.buyRing[1], 0.4, 0.75, 0.8);
    n = qty(Pa.buyStars, EVENT);
    for (i = 0; i < n; i++) {
      a = TAU * (i + rnd()) / n;
      star(EVENT, i % 3 !== 0, B.x + Math.cos(a) * Pa.ringR, B.y - Math.sin(a) * Pa.ringR * 0.8, 0, a * 0.5 + Math.PI * 0.25, rr(2.2, 3.6), rr(1.2, 1.7));
    }
  }
  /**
   * The celebration on an upgraded object: a 0.25 s pop (ring, flash, stars off its rim,
   * confetti for a major upgrade) and 0.6 s of sparkles climbing it while it transforms.
   * (cx, cy) centre in draw space, w x h its size, groundY where confetti comes down.
   */
  function celebrate(state, cx, cy, w, h, groundY, major, gold, rarity, who, whoZ) {
    var Up = T.upgrade, cls = MILESTONE, size = Math.max(w, h), i, n, p;
    // ring and flash keep to the object: a little larger than it, and flat for a wide, low one (the stand)
    var flat = U.clamp(h / w, Up.flatMin, 1);
    var rs = Math.min(size * (major ? 2.3 : 1.7), size + (major ? Up.ringOver[1] : Up.ringOver[0]));
    var gs = Math.min(size * (major ? 2.7 : 1.9), size + (major ? Up.glowOver[1] : Up.glowOver[0]));
    ring(cls, UNDER, cx, cy, 0, size * 0.5, rs, Up.pop * (major ? 1.6 : 1.3), 0.8, flat);
    p = glow(cls, gold ? K.glowG : K.glowW, cx, cy, 0, 0.6, gs, Up.pop * 1.5, major ? 0.65 : 0.5);
    if (p) p.syk = flat;
    n = qty(major ? Up.stars[1] : Up.stars[0], cls);
    for (i = 0; i < n; i++) {
      rimPoint(cx, cy, w * 0.8, h * 0.8, A);
      star(cls, i % 3 !== 0, A.x, A.y, 0, A.z + rr(-0.35, 0.35), rr(Up.speed[0], Up.speed[1]) * (major ? 1.25 : 1), rr(1.2, major ? 2 : 1.7));
    }
    if (major) {
      n = qty(Up.confetti, cls);
      for (i = 0; i < n; i++) confettiUp(state, cls, rarity, cx + rr(-0.4, 0.4) * w, cy - h * 0.35, groundY + rr(-0.1, 0.5), 1);
    }
    if (who >= 0) cue(0.03, CUE_SWEEP, 0, whoZ, w, h, major ? Up.sweepPer[1] : Up.sweepPer[0], gold ? 1 : 0, who, Up.sweepTicks, Up.transform / Up.sweepTicks);
    else cue(0.03, CUE_SWEEP, cx, cy, w, h, major ? Up.sweepPer[1] : Up.sweepPer[0], gold ? 1 : 0, -1, Up.sweepTicks, Up.transform / Up.sweepTicks);
  }
  function onUpgrade(state, ev) {
    var Up = T.upgrade, i = num(ev.pad, -1) | 0, pad = C.pads[i], level = num(ev.level, 1) | 0, n, k, cn, m, S, size, b, cat, p, a;
    if (!pad) return;
    buzz(T.haptic.upgrade);
    if (pad.id === 'goldenTree') return;           // the finale stages this one (finaleStart, same step)
    if (!take('celebrate')) return;
    if (pad.major) shake(Up.shake, Up.shakeTime);
    cn = canopy(state); m = L.tree.machine; S = L.stand;
    size = S.sizes[(state.eff && state.eff.standSize) | 0] || S.sizes[0];
    switch (pad.id) {
      case 'biggerBasket':                         // over the player's head, where the basket grew
        actor(state, 0, B);
        celebrate(state, B.x, B.y - 1.55, 1.1, 0.7, B.y, false, true, 0, 0, 1.3);
        break;
      case 'speedyBoots':                          // at the feet: dust kicked up all around
        actor(state, 0, B);
        celebrate(state, B.x, B.y - 0.3, 1, 0.6, B.y, false, false, 0, 0, 0.5);
        n = qty(8, MILESTONE);
        for (k = 0; k < n; k++) {
          a = TAU * (k + rnd()) / n;
          dust(MILESTONE, GROUND, B.x + Math.cos(a) * 0.3, B.y + Math.sin(a) * 0.2, 0.03, Math.cos(a) * 2.2, Math.sin(a) * 1.4, 1.2);
        }
        break;
      case 'oiledReels':                           // a shine runs along the machine, top and bottom rim
        celebrate(state, m.x, m.y, m.w, m.h, L.tree.y + 0.6, false, false, 0, -1, 0);
        cue(0.05, CUE_GLINT, m.x - m.w / 2, m.y - m.h / 2, m.x + m.w / 2, m.y - m.h / 2, m.h, 0, -1, 9, Up.transform / 9);
        break;
      case 'newFruits':                            // the new blossoming branch, in the colour of its rarity
        b = L.tree.blossoms[U.clamp(level - 1, 0, L.tree.blossoms.length - 1)];
        k = U.clamp(level, 1, 4);
        celebrate(state, b.x, b.y, 1.3, 1, L.tree.y + 1.2, true, k === 4, k, -1, 0);
        glow(MILESTONE, K.rglow[k], b.x, b.y, 0, 0.8, 4.2, 0.6, 0.75);
        n = qty(8, MILESTONE);
        for (k = 0; k < n; k++) canopyLeaf(state, MILESTONE, 1.2);
        cue(0.1, CUE_SWEEP, cn.cx, cn.cy, cn.rx * 2, cn.ry * 2, 3, 0, -1, 5, Up.transform / 5);
        break;
      case 'bushierTree':                          // the whole canopy swells: leaves fly off all around
        celebrate(state, cn.cx, cn.cy, cn.rx * 2, cn.ry * 2, L.tree.y + 1.4, true, false, 1, -1, 0);
        n = qty(20, MILESTONE);
        for (k = 0; k < n; k++) {
          a = TAU * (k + rnd()) / n;
          p = leaf(MILESTONE, false, cn.cx + Math.cos(a) * cn.rx, 0, 0, Math.cos(a) * rr(1.5, 3.2), Math.sin(a) * 2 + rr(0.5, 2), LAND_NONE);
          if (p) settle(state, p, cn.cy - Math.sin(a) * cn.ry, p.x + p.vx / M.leaf.drag, M.leaf.g / M.leaf.drag);
        }
        break;
      case 'luckyClover':                          // the clover on the machine: green and gold
        celebrate(state, L.tree.clover.x, L.tree.clover.y, 0.9, 0.9, L.tree.y + 0.8, false, true, 1, -1, 0);
        n = qty(10, MILESTONE);
        for (k = 0; k < n; k++) confettiUp(state, MILESTONE, 1, L.tree.clover.x + rr(-0.3, 0.3), L.tree.clover.y, m.y - m.h / 2 + rr(-0.05, 0.05), 0.7);
        break;
      case 'leverCat':                             // the lever and the stool beside it
        celebrate(state, L.cats.leverPost.x, L.cats.leverPost.y - 0.8, 1.3, 1.7, L.cats.leverPost.y + 0.3, true, true, 0, -1, 0);
        break;
      case 'haulerCat':                            // the cat house (catHired adds the hearts)
        celebrate(state, L.catHouse.x, L.catHouse.y - L.catHouse.h * 0.5, L.catHouse.w, L.catHouse.h, L.catHouse.y + 0.1, true, true, 0, -1, 0);
        break;
      case 'catBackpacks':                         // the cat house, and a sparkle on every hauler
        celebrate(state, L.catHouse.x, L.catHouse.y - L.catHouse.h * 0.5, L.catHouse.w, L.catHouse.h, L.catHouse.y + 0.1, false, false, 0, -1, 0);
        for (k = 0; state.cats && k < state.cats.length; k++) {
          cat = state.cats[k];
          if (cat.role !== 'hauler') continue;
          actor(state, cat.id, B);
          ring(MILESTONE, UNDER, B.x, B.y - 0.6, 0, 0.4, 1.6, 0.3, 0.7, 1);
          sparkles(MILESTONE, k % 2 === 0, B.x, B.y, 0.6, qty(4, MILESTONE), 0.4, 1.5);
        }
        break;
      case 'signboard':                            // the new sign, and a shine along the bunting
        celebrate(state, S.signboard.x, S.signboard.y - 1.1, 1.1, 1.9, S.signboard.y + 0.3, false, true, 0, -1, 0);
        cue(0.1, CUE_GLINT, 0.3, S.buntingY - S.buntingZ + 0.1, C.world.w - 0.3, S.buntingY - S.buntingZ + 0.1, 0, 0, -1, 14, Up.transform / 14);
        break;
      case 'biggerStand':                          // the stand widens: dust at both ends
        celebrate(state, S.x, S.y - size.spriteH * 0.5, size.w, size.spriteH, S.y + 0.5, true, true, 0, -1, 0);
        dustPuff(MILESTONE, S.x - size.w / 2, S.y - 0.05, qty(4, MILESTONE), 1.6);
        dustPuff(MILESTONE, S.x + size.w / 2, S.y - 0.05, qty(4, MILESTONE), 1.6);
        break;
      case 'cashierCat':                           // the till beside the coin mat
        celebrate(state, L.cats.till.x - 0.25, L.cats.till.y - 0.45, 1.4, 1, L.cats.till.y + 0.3, true, true, 4, -1, 0);
        break;
      case 'secondCounter':                        // the second counter
        b = S.counters[1];
        celebrate(state, b.x, b.y + S.counterSprite.dy - 0.45, 1.1, 0.95, b.y + 0.6, true, true, 0, -1, 0);
        dustPuff(MILESTONE, b.x, b.y + S.counterSprite.dy, qty(4, MILESTONE), 1.5);
        break;
      default:                                     // a pad this file does not know: celebrate on its target
        if (pad.target === 'player') { actor(state, 0, B); celebrate(state, B.x, B.y - 0.75, 1, 1.5, B.y, !!pad.major, true, 0, 0, 0.75); }
        else if (pad.target === 'stand') celebrate(state, S.x, S.y - size.spriteH * 0.5, size.w, size.spriteH, S.y + 0.5, !!pad.major, true, 0, -1, 0);
        else if (pad.target === 'catHouse') celebrate(state, L.catHouse.x, L.catHouse.y - L.catHouse.h * 0.5, L.catHouse.w, L.catHouse.h, L.catHouse.y + 0.1, !!pad.major, true, 0, -1, 0);
        else if (pad.target === 'machine') celebrate(state, m.x, m.y, m.w, m.h, L.tree.y + 0.6, !!pad.major, true, 0, -1, 0);
        else celebrate(state, cn.cx, cn.cy, cn.rx * 2, cn.ry * 2, L.tree.y + 1.4, !!pad.major, true, 0, -1, 0);
        break;
    }
  }
  function onCatHired(state, ev) {
    var Ca = T.cat, x = num(ev.x, L.catHouse.door.x), y = num(ev.y, L.catHouse.door.y), cat = num(ev.cat, 0) | 0, i, n, a, p;
    if (!take('hearts')) return;
    // hiring a cat is a milestone: hearts pour out of the cat-house door and follow the cat on its way
    // (the cat house itself is squashed by the view on this event)
    glow(MILESTONE, K.glowW, x, y, 0.5, 0.5, 2.6, 0.4, 0.6);
    n = qty(Ca.hearts, MILESTONE);
    for (i = 0; i < n; i++) {
      a = Math.PI * (0.15 + 0.7 * (i + rnd()) / n);
      p = heart(MILESTONE, x + rr(-0.25, 0.25), y, rr(0.3, 0.8), Math.cos(a) * rr(0.8, 2), Math.sin(a) * rr(0.6, 1.6));
      if (p) p.delay = i * 0.035;
    }
    sparkles(MILESTONE, true, x, y, 0.6, qty(Ca.sparkles, MILESTONE), 0.6, 1.6);
    if (cat > 0) cue(0.35, CUE_HEART, 0, 0, 0, 0, 0, 0, cat, Ca.trail, Ca.trailEvery);
  }

  // ---- no event: Speedy Boots trail, golden twinkle ---------------------------------------------------------
  var bootAcc = 0, goldAcc = 0;
  function runAmbient(state, dt) {
    var pl = state.player, eff = state.eff, cn, a, r;
    if (eff && eff.boots && pl && pl.moving) {
      bootAcc += dt;
      if (bootAcc >= T.boots.every) {
        bootAcc = bootAcc >= 2 * T.boots.every ? 0 : bootAcc - T.boots.every;
        actor(state, 0, A);
        if (!nearPad(state, A.x, A.y) && qty(1, NOISE)) {
          dust(NOISE, GROUND, A.x + rr(-0.12, 0.12), A.y + rr(-0.02, 0.08), 0.03, -num(pl.vx, 0) * 0.22 + rr(-0.3, 0.3), -num(pl.vy, 0) * 0.15 + rr(-0.1, 0.1), 0.9);
        }
      }
    } else bootAcc = T.boots.every * 0.6;          // the first puff comes soon after setting off
    if (eff && eff.golden && !reduced) {           // the golden canopy keeps twinkling (steady with reduced motion)
      goldAcc += dt;
      if (goldAcc >= T.golden.every) {
        goldAcc = goldAcc >= 2 * T.golden.every ? 0 : goldAcc - T.golden.every;
        if (qty(1, NOISE)) {
          cn = canopy(state); a = rnd() * TAU; r = Math.sqrt(rnd());
          twinkle(NOISE, true, cn.cx + Math.cos(a) * (cn.rx + 0.3) * r, cn.cy + Math.sin(a) * (cn.ry + 0.2) * r, 0, rr(1.3, 2.1));
        }
      }
    }
  }

  // ===========================================================================
  // Simulation of the particles
  // ===========================================================================
  /** A falling piece touches the ground. */
  function landed(state, p) {
    p.z = 0;
    if (p.land === LAND_BOUNCE && p.bounces > 0) {
      p.bounces--; p.vz = -p.vz * M.coin.bounce; p.vx *= 0.55; p.vy *= 0.55;
      return;
    }
    if (p.land === LAND_FADE || nearPad(state, p.x, p.y) || U.inRect(p.x, p.y, L.stand.mat)) {
      // on the machine frame, on a pad or on the coin mat nothing may lie: gone at once
      p.land = LAND_NONE; p.g = 0; p.vx *= 0.2; p.vy = 0; p.vz = 0; p.swayA = 0;
      if (p.life > p.age + 0.14) p.life = p.age + 0.14;
      p.fout = 0.14;
      return;
    }
    // it lies on the ground: under the fruit and the bodies from now on, and fades
    p.land = LAND_NONE; p.g = 0; p.drag = 0; p.vx = 0; p.vy = 0; p.vz = 0; p.swayA = 0; p.vrot = 0;
    p.flipF = 0; p.flip = 0; p.syk = 0.6; p.ord = GROUND;
    p.life = p.age + p.rest; p.fout = p.rest * 0.7;
  }
  /**
   * A PATH particle has reached its end (it is already freed: its slot may be reused here).
   * A reel spark: a twinkle and a tiny ring exactly where the fruit pops. A rocket: the firework.
   */
  function arrive(kind, cls, gold, x, y, tag) {
    if (kind === ARRIVE_FIREWORK) { fireworkBurst(x, y, tag & 7, tag >= 8); return; }
    twinkle(cls, gold, x, y, 0, gold ? 2.3 : 1.8);
    ring(cls, UNDER, x, y, 0, 0.25, gold ? 1.05 : 0.9, 0.2, 0.65, 1);
  }
  function stepParticles(state, dt) {
    var n = 1, i, k, p, d, h, f, t, e, u, sc, al, left, q;
    if (dt > T.substep) n = Math.min(T.maxSubsteps, Math.ceil(dt / T.substep));
    for (i = 0; i < MAX; i++) {
      p = pool[i];
      if (!p.alive) continue;
      d = dt;
      if (p.delay > 0) {
        p.delay -= dt;
        if (p.delay > 0) { p.al = 0; continue; }
        d = -p.delay; p.delay = 0;
      }
      p.age += d;
      if (p.age >= p.life) {
        k = p.arrive; f = p.cls; q = p.spr === K.sparkG; t = p.tx; e = p.ty; u = p.tag;
        kill(p);                                   // free it first: what it sets off may reuse the oldest particle
        if (k) arrive(k, f, q, t, e, u);
        continue;
      }
      t = p.age / p.life;
      if (p.mode === PATH) {
        e = t * (0.55 + 0.45 * t); u = 1 - e;
        p.x = u * u * p.x0 + 2 * u * e * p.cx + e * e * p.tx;
        p.y = u * u * p.y0 + 2 * u * e * p.cy + e * e * p.ty;
        p.rot += p.vrot * d;
        if (p.trail > 0) {
          p.acc += d;
          k = 0;
          while (p.acc >= p.trail && k++ < 4) {
            p.acc -= p.trail;
            // (a rocket's trail may use most of the pool, a reel spark's trail is the first thing to go)
            q = twinkle(p.cls === PEAK ? MILESTONE : NOISE, p.spr === K.sparkG, p.x + rr(-0.05, 0.05), p.y + rr(-0.05, 0.05), 0, p.s0 * 0.6);
            if (q) q.life = 0.2;
          }
        }
      } else if (d > 0) {
        h = d / n;
        for (k = 0; k < n; k++) {
          if (p.g !== 0) p.vz -= p.g * h;
          if (p.drag !== 0) { f = 1 - p.drag * h; if (f < 0) f = 0; p.vx *= f; p.vy *= f; p.vz *= f; }
          p.x += (p.swayA !== 0 ? p.vx + p.swayA * Math.sin(p.phase) : p.vx) * h;
          p.y += p.vy * h; p.z += p.vz * h;
          p.phase += p.swayF * h;
          if (p.land !== LAND_NONE && p.z <= 0 && p.vz < 0) { landed(state, p); if (p.land === LAND_NONE) break; }
        }
        p.rot += p.vrot * d;
        if (p.flipF !== 0) p.flip += p.flipF * d;
      }
      // what draw() needs
      sc = p.s0 + (p.s1 - p.s0) * (p.ease ? 1 - (1 - t) * (1 - t) * (1 - t) : t);
      if (p.pop > 0 && p.age < p.pop) { u = p.age / p.pop - 1; sc *= 1 + 2.70158 * u * u * u + 1.70158 * u * u; }
      if (p.tw) sc *= Math.sin(Math.PI * t);
      al = p.a0;
      if (p.fin > 0 && p.age < p.fin) al *= p.age / p.fin;
      left = p.life - p.age;
      if (left < p.fout) al *= left / p.fout;
      p.sc = sc > 0 ? sc : 0; p.al = al;
      if (p.flipF !== 0) { f = Math.cos(p.flip); p.fx = f >= 0 ? (f < 0.16 ? 0.16 : f) : (f > -0.16 ? -0.16 : f); }
      else p.fx = 1;
    }
  }

  // ---- stress fill (performance test) -----------------------------------------------------------------------
  function fillStress(state) {
    var guard = 0, x, y, gy, r, p, a;
    visible(VW);
    while (live < capNow && guard++ < MAX) {
      x = rr(Math.max(-1, VW.x0), Math.min(C.world.w + 1, VW.x1));
      y = rr(Math.max(-1, VW.y0), Math.min(C.world.h, VW.y1));
      r = rnd();
      if (r < 0.42) {
        gy = Math.min(C.world.h, y + rr(2, 6));
        p = confetti(PEAK, Math.floor(rnd() * 6), x, gy, gy - y, rr(-1, 1), rr(-1, 2), LAND_REST);
        if (p) p.life = rr(2, 4);
      } else if (r < 0.58) {
        gy = Math.min(C.world.h, y + rr(2, 5));
        p = leaf(PEAK, rnd() < 0.3, x, gy, gy - y, rr(-0.6, 0.6), rr(-0.5, 1), LAND_REST);
        if (p) p.life = rr(2, 4);
      } else if (r < 0.72) {
        a = rnd() * TAU; p = star(PEAK, rnd() < 0.7, x, y, 0, a, rr(2, 5), rr(1.3, 2.2));
      } else if (r < 0.8) p = twinkle(PEAK, rnd() < 0.5, x, y, 0, rr(1.2, 2));
      else if (r < 0.88) p = dust(PEAK, GROUND, x, y, 0.03, rr(-1, 1), rr(-0.2, 0.2), 1);
      else if (r < 0.92) p = ring(PEAK, GROUND, x, y, 0, 0.4, 1.2, 0.5, 0.6, T.land.squash);
      else if (r < 0.96) p = glow(PEAK, rnd() < 0.5 ? K.glowG : K.glowW, x, y, 0, 0.5, 3, 0.6, 0.6);
      else p = heart(PEAK, x, y, 0, rr(-0.3, 0.3), 0);
      if (p) p.age = p.life * rnd() * 0.5;          // not all born at the same moment
      else break;
    }
    void state;
  }

  // ===========================================================================
  // Drawing
  // ===========================================================================
  function prepare(s, unit) {
    var e = SP.get(s.name, s.variant, s.level), d;
    s.stamp = drawStamp;
    if (!e || !(e.canvas.width > 0)) { s.ok = false; return; }
    d = e.def;
    s.cv = e.canvas; s.dw = e.cw * unit / e.s; s.dh = e.ch * unit / e.s;
    s.ox = (d.pad + d.ax * d.w) * unit; s.oy = (d.pad + d.ay * d.h) * unit; s.w = d.w;
    s.ok = true;
  }
  function drawPass(ctx, ord) {
    var V = FTS.View, dpr = V.dpr, ppu = V.cam.ppu, ox = V.ox, oy = V.oy, w = V.w, h = V.h;
    var i, p, s, X, Y, sx, sy, c, sn, m, any = false;
    for (i = 0; i < MAX; i++) {
      p = pool[i];
      if (!p.alive || p.ord !== ord || p.al <= 0.01 || p.sc <= 0.01) continue;
      X = ox + p.x * ppu; Y = oy + (p.y - p.z) * ppu;
      m = p.sc * ppu;                               // generous cull margin: no sprite is larger than 1 u
      if (X < -m || X > w + m || Y < -m || Y > h + m) continue;
      s = SPR[p.spr];
      // the cache may drop a canvas (width 0) between two draws of one frame, right after a resize
      if (s.stamp !== drawStamp || (s.ok && s.cv.width === 0)) prepare(s, ppu);
      if (!s.ok) { SP.draw(ctx, s.name, X, Y); continue; }   // unknown name: magenta marker + Sprites.missing
      any = true;
      ctx.globalAlpha = p.al > 1 ? 1 : p.al;
      sx = p.sc * p.fx * dpr; sy = p.sc * p.syk * dpr;
      if (p.rot !== 0 || p.wob !== 0) {
        c = p.rot + (p.wob !== 0 ? Math.sin(p.phase) * p.wob : 0);
        sn = Math.sin(c); c = Math.cos(c);
        ctx.setTransform(c * sx, sn * sx, -sn * sy, c * sy, X * dpr, Y * dpr);
      } else ctx.setTransform(sx, 0, 0, sy, X * dpr, Y * dpr);
      ctx.drawImage(s.cv, -s.ox, -s.oy, s.dw, s.dh);
    }
    if (any) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; }
  }

  // ===========================================================================
  // Colours other code may ask for in Fx.burst
  // ===========================================================================
  var REF = [[229, 72, 77], [255, 154, 31], [255, 216, 74], [88, 184, 79], [74, 144, 226], [155, 107, 214]];
  /** A colour option -> confetti colour index 0..5, or -1 for "mixed". Accepts a name, a rarity id or index, '#rrggbb'. */
  function confettiColor(color) {
    var i, r, g, b, best = -1, bd = 1e9, d;
    if (typeof color === 'number') return color >= 1 && color <= 4 ? PALETTE[color | 0][0] : -1;
    if (typeof color !== 'string') return -1;
    i = CONF_NAMES.indexOf(color);
    if (i >= 0) return i;
    if (color === 'gold') return 2;
    i = rarityIds.indexOf(color);
    if (i >= 1) return PALETTE[i][0];
    if (color.charAt(0) === '#' && color.length === 7) {
      r = parseInt(color.slice(1, 3), 16); g = parseInt(color.slice(3, 5), 16); b = parseInt(color.slice(5, 7), 16);
      if (r !== r || g !== g || b !== b) return -1;
      for (i = 0; i < REF.length; i++) {
        d = (r - REF[i][0]) * (r - REF[i][0]) + (g - REF[i][1]) * (g - REF[i][1]) + (b - REF[i][2]) * (b - REF[i][2]);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }
    return -1;
  }
  function isGold(color, fallback) {
    if (color === 'gold' || color === 'yellow' || color === 'legendary' || color === 4) return true;
    if (color === 'white' || color === 'common' || color === 0) return false;
    if (typeof color === 'string' && color.charAt(0) === '#') { var c = confettiColor(color); return c === 1 || c === 2; }
    return fallback;
  }

  // ===========================================================================
  // Public API (CONTRACT D.10)
  // ===========================================================================
  var Fx = {
    init: function () { refresh(); },

    resize: function (w, h) { void w; void h; },   // particles live in world units: nothing to re-lay out

    /** Drop every particle and running celebration (boot, restart, after advance / load). */
    reset: function (state) {
      var i;
      for (i = 0; i < MAX; i++) if (pool[i].alive) kill(pool[i]);
      for (i = 0; i < CUES; i++) cues[i].on = false;
      for (i = 0; i < pops.length; i++) pops[i].on = false;
      popQueued = 0; popSeq = 0; popsOn = 0;
      jack.on = false; fin.on = false; sun.on = false;
      stress = false;
      bootAcc = 0; goldAcc = 0; clock = 0;
      rng = RNG.create(T.seed);
      fillBuckets();
      refresh();
      // a game that is advanced or loaded into the middle of the finale keeps celebrating (no opening burst)
      if (state && state.finale && state.finale.started && !state.finale.card && state.finale.startStep >= 0) {
        startFinale(state, false);
        fin.t = Math.max(0, (state.step - state.finale.startStep) / C.sim.hz);
        if (state.finale.megaDone) { fin.tj = Math.max(0, fin.t - 1); fin.nextFw = fin.t + 0.2; fin.pulse = T.finale.coinPulses; }
        if (fin.t >= fin.end) fin.on = false;
        else if (fin.tj >= 0) startSun(state, 4, T.finale.sunMega.r, Math.max(1, fin.end - fin.t), T.finale.sunMega.alpha, T.finale.sunMega.fadeOut);
      }
    },

    /** Called once per sim step with that step's events. */
    onEvents: function (state, events) {
      var i, ev;
      if (!state || !events) return;
      refresh();
      for (i = 0; i < events.length; i++) {
        ev = events[i];
        if (!ev) continue;
        switch (ev.t) {
          case 'fruitLand':    onLand(state, ev); break;
          case 'fruitCollect': onCollect(state, ev); break;
          case 'fruitUnload':  onUnload(state, ev); break;
          case 'fruitDetach':  onDetach(state, ev); break;
          case 'sale':         onSale(state, ev); break;
          case 'coinMerge':    onMerge(state, ev); break;
          case 'coinsCollect': onCoins(state, ev); break;
          case 'spinResult':   onSpinResult(state, ev); break;
          case 'jackpot':      onJackpot(state, ev); break;
          case 'discovery':    onDiscovery(state, ev); break;
          case 'padOpen':      onPadOpen(state, ev); break;
          case 'purchase':     onPurchase(state, ev); break;
          case 'upgrade':      onUpgrade(state, ev); break;
          case 'catHired':     onCatHired(state, ev); break;
          case 'finaleStart':  startFinale(state, true); break;
          default: break;                           // every other event has no particle (CONTRACT C.2)
        }
      }
    },

    /** Called once per rendered frame; dt in game seconds. */
    update: function (state, dt) {
      if (!state) return;
      dt = num(dt, 0);
      if (dt < 0) dt = 0;
      refresh();
      while (live > capNow) kill(oldest());        // the cap just shrank (reduced motion switched on)
      if (dt > 0) {
        clock += dt;
        refillBuckets(dt);
        runCues(state);
        runSun(dt);
        runJackpot(state, dt);
        runFinale(state, dt);
        runPops(state, dt);
        runAmbient(state, dt);
      }
      stepParticles(state, dt);
      if (stress && live < capNow) fillStress(state);
    },

    /**
     * Called by Render.draw. layer: 'ground' (under shadows and bodies: dust, rings, whatever
     * has come to rest) or 'air' (over flying fruit, under pad labels and HUD: particles,
     * celebrations, the discovery pop). ctx is in CSS px.
     */
    draw: function (ctx, state, layer) {
      if (!FTS.View || !ctx) return;
      drawStamp++;
      if (layer === 'ground') { if (sun.on) drawSun(ctx); if (live) drawPass(ctx, GROUND); return; }
      if (layer !== 'air') return;
      if (state && popsOn) drawPops(ctx, state, true);     // discovery: the rays ...
      if (live) drawPass(ctx, UNDER);                      // ... glows, rings and the burst behind the copy ...
      if (state && popsOn) drawPops(ctx, state, false);    // ... the big fruit and its pips ...
      if (live) drawPass(ctx, OVER);                       // ... and everything that flies
    },

    /**
     * Cosmetic burst requested by other presentation code.
     * kind: 'dust' | 'pop' | 'sparkle' | 'leaves' | 'confetti' | 'coinGlint' | 'hearts'
     * x, y, z in u (world: ground point and height); opts: { n, color, power }.
     * color: 'gold' | 'white' | 'green', a confetti colour name, a rarity id or index, or '#rrggbb'.
     * Unknown kinds are ignored. Throttled and budgeted like every other effect.
     */
    burst: function (kind, x, y, z, opts) {
      var n, power, color, i, p, a, c, gold;
      x = num(x, NaN); y = num(y, NaN); z = num(z, 0);
      if (x !== x || y !== y) return;
      refresh();
      if (!take('ext')) return;
      n = opts && opts.n > 0 ? Math.min(Math.round(opts.n), T.burst.maxN) : 0;
      power = opts && opts.power > 0 ? U.clamp(opts.power, 0.2, 3) : 1;
      color = opts ? opts.color : null;
      switch (kind) {
        case 'dust':
          n = qty(n || 3, EVENT);
          if (z > 0.2) { for (i = 0; i < n; i++) dust(EVENT, OVER, x + rr(-0.1, 0.1), y, z, rr(-1, 1) * power, 0, power > 1.4 ? 1.25 : 1); }
          else dustPuff(EVENT, x, y, n, power);
          break;
        case 'pop':
          ring(EVENT, z > 0.2 ? UNDER : GROUND, x, y, z, 0.2, 0.75 * power, 0.22, 0.7, z > 0.2 ? 1 : T.land.squash);
          n = qty(n || 3, EVENT);
          for (i = 0; i < n; i++) {
            p = twinkle(EVENT, isGold(color, false), x + rr(-0.15, 0.15), y, z + rr(0, 0.2), rr(1, 1.4) * Math.sqrt(power));
            if (p) { p.vx = rr(-0.8, 0.8) * power; p.vz = rr(0.6, 1.6) * power; p.drag = 2; }
          }
          break;
        case 'sparkle':
          sparkles(EVENT, isGold(color, false), x, y, z, qty(n || 4, EVENT), 0.3 * power, 1.4);
          break;
        case 'coinGlint':
          twinkle(EVENT, isGold(color, true), x, y, z, 1.6 * Math.sqrt(power));
          starFan(EVENT, qty(n || 2, EVENT), x, y, z, 0.6, Math.PI - 0.6, 1.6 * power, 2.8 * power, 1.2, 0);
          break;
        case 'leaves':
          n = qty(n || 6, EVENT); gold = isGold(color, false);
          for (i = 0; i < n; i++) {
            a = rnd() * TAU;
            p = leaf(EVENT, gold, x + rr(-0.2, 0.2), y, z, Math.cos(a) * rr(0.6, 2) * power, rr(0.5, 2.2) * power, LAND_REST);
            if (p && z <= 0.05) { p.z = 0.05; }
          }
          break;
        case 'confetti':
          n = qty(n || 12, EVENT); c = confettiColor(color);
          for (i = 0; i < n; i++) {
            a = Math.PI * (0.15 + 0.7 * rnd());
            p = confetti(EVENT, c >= 0 && rnd() < 0.75 ? c : Math.floor(rnd() * 6), x + rr(-0.15, 0.15), y, z + 0.05,
                         Math.cos(a) * rr(1, 3) * power, Math.sin(a) * rr(2.2, 4.6) * power, LAND_REST);
          }
          break;
        case 'hearts':
          n = qty(n || 5, EVENT);
          for (i = 0; i < n; i++) { p = heart(EVENT, x + rr(-0.25, 0.25), y, z + rr(0, 0.3), rr(-0.8, 0.8) * power, rr(0, 0.8) * power); if (p) p.delay = i * 0.04; }
          break;
        default: break;                             // unknown kinds are ignored
      }
    },

    /** Number of live particles (never above perf.maxParticles; half of it with reduced motion). */
    count: function () { return live; },

    /** Fill the particle pool to the cap and keep it full until the next reset (performance test). */
    stressFill: function () {
      refresh();
      stress = true;
      fillStress(null);
    },

    /** Diagnostics for tuning and tests: { live, cap, peak, spawned, refused, recycled, byClass, cues, pops, jackpot, finale }. */
    stats: function () {
      var by = [0, 0, 0, 0, 0], i, c = 0, po = 0;
      for (i = 0; i < MAX; i++) if (pool[i].alive) by[pool[i].cls]++;
      for (i = 0; i < CUES; i++) if (cues[i].on) c++;
      for (i = 0; i < pops.length; i++) if (pops[i].on) po++;
      refresh();
      return { live: live, cap: capNow, peak: peakLive, spawned: spawned, refused: refused, recycled: recycled,
               byClass: by, cues: c, pops: po + popQueued, jackpot: jack.on, finale: fin.on, stress: stress, reduced: reduced };
    }
  };

  FTS.Fx = Fx;

})(FTS);

/* ==========================================================================
 * src/config.js  —  FTS.CONFIG: every number of the game, plus FTS.util.
 * Owner: architect.  Sim-side file (runs in the browser AND under Node).
 *
 * Rules
 *  - Every tunable number lives here. Other files never hard-code a GDD number.
 *  - Units are written next to every group:  u = world unit (1 u = player
 *    width), s = seconds, steps = simulation steps (60 per second), px = CSS px.
 *  - Times are stored in SECONDS. Convert with FTS.util.steps(seconds).
 *  - Tables indexed "by level" start at level 0 = nothing bought.
 *  - GDD section numbers are quoted as (§n).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var CONFIG = {

    // ------------------------------------------------------------------ sim
    sim: {
      hz: 60,                 // fixed simulation steps per second (§16)
      dt: 1 / 60,             // s per step
      maxStepsPerFrame: 5,    // accumulator cap; the rest of a backlog is dropped (§16)
      defaultSeed: 20260113,  // used when the URL has no ?seed=N
      testMinutes: 20,        // headless run length per seed (§17)
      testSeeds: 10           // number of seeds in the headless test (§17)
    },

    // ---------------------------------------------------------------- world
    // World rectangle in u. Origin = top-left corner, x right, y down (south).
    world: {
      w: 12, h: 14,           // yard 12 x 12 plus the road strip
      yardH: 12,              // yard is y 0..12
      roadH: 2                // road is y 12..14
    },

    // ------------------------------------------------------------- rarities
    // index = rarity id used everywhere (0 common .. 4 legendary) (§7)
    rarities: [
      { id: 'common',    name: 'Common',    color: '#9aa3ad', pips: 0, value: 1,  weight: 60 },
      { id: 'uncommon',  name: 'Uncommon',  color: '#4caf50', pips: 1, value: 3,  weight: 25 },
      { id: 'rare',      name: 'Rare',      color: '#3b82f6', pips: 2, value: 8,  weight: 12 },
      { id: 'epic',      name: 'Epic',      color: '#a855f7', pips: 3, value: 20, weight: 6 },
      { id: 'legendary', name: 'Legendary', color: '#f5b301', pips: 4, value: 50, weight: 3 }
    ],

    // --------------------------------------------------------------- fruits
    // index = fruit type id used everywhere (0..15), in roster order (§7).
    //   rarity : index into rarities
    //   size   : drawn diameter in u (Legendary are 1.3x larger)
    //   unlock : how the fruit becomes available
    //            {by:'start'} | {by:'spin', n} (joins when spin n starts)
    //            | {by:'newFruits', level} (New Fruits pad level 1..4)
    //   color  : main body colour (particles, placeholder art, sparks)
    //   look   : one-line art brief from the GDD
    fruits: [
      { id: 'apple',       name: 'Apple',       rarity: 0, size: 0.62, unlock: { by: 'start' },               color: '#e23d3d', look: 'red, rounded' },
      { id: 'pear',        name: 'Pear',        rarity: 0, size: 0.62, unlock: { by: 'start' },               color: '#b9d964', look: 'light green, teardrop-shaped' },
      { id: 'orange',      name: 'Orange',      rarity: 0, size: 0.62, unlock: { by: 'start' },               color: '#ff9a1f', look: 'bright orange, spherical' },
      { id: 'plum',        name: 'Plum',        rarity: 0, size: 0.62, unlock: { by: 'spin', n: 8 },          color: '#6b3fa0', look: 'deep purple, oval' },
      { id: 'lemon',       name: 'Lemon',       rarity: 0, size: 0.62, unlock: { by: 'spin', n: 20 },         color: '#ffe14a', look: 'bright yellow, pointed oval' },
      { id: 'peach',       name: 'Peach',       rarity: 1, size: 0.62, unlock: { by: 'newFruits', level: 1 }, color: '#ffab8a', look: 'pink-orange, visible crease' },
      { id: 'mango',       name: 'Mango',       rarity: 1, size: 0.62, unlock: { by: 'newFruits', level: 1 }, color: '#ffc233', look: 'golden yellow, asymmetrical' },
      { id: 'avocado',     name: 'Avocado',     rarity: 1, size: 0.62, unlock: { by: 'newFruits', level: 1 }, color: '#3f6b2f', look: 'dark green, textured' },
      { id: 'pomegranate', name: 'Pomegranate', rarity: 2, size: 0.62, unlock: { by: 'newFruits', level: 2 }, color: '#c81e45', look: 'crimson, distinctive crown' },
      { id: 'persimmon',   name: 'Persimmon',   rarity: 2, size: 0.62, unlock: { by: 'newFruits', level: 2 }, color: '#f27a1a', look: 'orange, large green calyx' },
      { id: 'fig',         name: 'Fig',         rarity: 2, size: 0.62, unlock: { by: 'newFruits', level: 2 }, color: '#7a3e7a', look: 'purple, bulb-shaped' },
      { id: 'starfruit',   name: 'Starfruit',   rarity: 3, size: 0.62, unlock: { by: 'newFruits', level: 3 }, color: '#f4e04d', look: 'yellow, angular ridges' },
      { id: 'mangosteen',  name: 'Mangosteen',  rarity: 3, size: 0.62, unlock: { by: 'newFruits', level: 3 }, color: '#4a2352', look: 'dark purple, green crown' },
      { id: 'sugarApple',  name: 'Sugar Apple', rarity: 3, size: 0.62, unlock: { by: 'newFruits', level: 3 }, color: '#a8d08d', look: 'light green, segmented surface' },
      { id: 'durian',      name: 'Durian',      rarity: 4, size: 0.80, unlock: { by: 'newFruits', level: 4 }, color: '#b5b84a', look: 'yellow-green, sharp spikes' },
      { id: 'jackfruit',   name: 'Jackfruit',   rarity: 4, size: 0.80, unlock: { by: 'newFruits', level: 4 }, color: '#8aa63c', look: 'green, large elongated body' }
    ],
    fruitSizeNormal: 0.62,    // u
    fruitSizeLegendary: 0.80, // u  (about 1.3 x normal)

    // ----------------------------------------------------------------- slot
    // Spin resolution and payout (§6). No upgrade changes more than one group.
    slot: {
      reels: 3,
      // outcome odds, indexed by Lucky Clover level (0 = not bought)
      oddsJackpot: [0.05, 0.12],
      oddsPair:    [0.30, 0.40],     // the remainder is Standard (0.65 / 0.48)
      // match multiplier per displayed symbol
      multSingle: 1, multPair: 2, multTriple: 4,
      // q = fruit per symbol before the match multiplier, by Bushier Tree level
      q: [1, 2, 3],
      // scripted moments (the only exceptions to the random roll)
      firstSpinIsPair: true,         // spin 1 is always a Pair
      pityJackpotSpin: 12,           // if no Jackpot happened yet, spin 12 is one
      newFruitsPair: true            // first spin after each New Fruits purchase:
                                     // a Pair of a fruit from the new rarity
      // Note: the tease (reels 1 and 2 equal) needs no number: a Pair puts its
      // odd fruit on a random reel, so 1/3 of Pairs and every Jackpot tease.
    },

    // ----------------------------------------------------------------- spin
    // Spin cycle and its beats (§6 Spin Cycle, §13 Timing Targets).
    // All beat times are seconds measured from the lever pull at the BASE
    // cycle of 3.0 s. Scale factor of a spin = (cycle / baseCycle) * stretch.
    spin: {
      baseCycle: 3.0,                 // s
      cycle: [3.0, 2.4, 1.9, 1.5],    // s, by Oiled Reels level
      catStretch: 1.5,                // every beat x1.5 when the Lever Cat pulls alone
      leverDelayMax: 0.1,             // s: lever begins within this of stepping on the spot
      leverDown: 0.3,                 // s (scaled): lever down and spring back
      reelStops: [0.9, 1.3, 1.7],     // s (scaled)
      minReelGap: 0.1,                // s (not scaled): reel stops never closer than this
      highlight: 0.2,                 // s (scaled): matched symbols pulse together
      grow: 0.6,                      // s (scaled): fruit grows, staggered, within this
      detachAt: 2.5,                  // s (scaled): first fruit detaches (untouched by a tease while room remains)
      detachSpread: 0.3,              // s (scaled): detaches are staggered within this
      minGrow: 0.12,                  // s (not scaled): a fruit always grows at least this long
      teaseExtra: 0.6,                // s (scaled): reel 3 spins this much longer on a tease
      teaseMin: 0.35,                 // s (not scaled): a tease is never shorter than this
      fall: 0.5,                      // s (NOT scaled): detach to first ground contact
      bounces: 2,                     // cosmetic bounces after landing
      bounceTime: 0.4,                // s, cosmetic: total time of the two bounces
      // ground cap by Bushier Tree level: no new spin while MORE than this lie out
      groundCap: [40, 70, 100],
      // Jackpot staging (§6)
      jackpotFreeze: 0.06,            // s, cosmetic freeze on the last reel stop
      jackpotShow: 3.0,               // s, length of the full celebration
      jackpotShortGap: 4.0,           // s: Jackpots closer than this play the short version
      jackpotShortShow: 0.6,          // s
      jackpotWaves: 3,                // fruit bursts out in this many waves
      jackpotWaveGap: 0.22,           // s between waves (not scaled)
      jackpotFall: 0.8                // s: fountain fall, higher and wider than normal
    },

    // --------------------------------------------------------------- player
    player: {
      radius: 0.35,                   // u, collision radius against solids
      walkTime: [2.5, 2.0],           // s for the reference walk, by Speedy Boots level
      speed: [2.8, 3.5],              // u/s = layout.walkRef / walkTime
      accelTime: 0.1,                 // s to full speed
      stopTime: 0.08,                 // s to a stop (no sliding)
      stackCap: [6, 12, 24],          // fruit, by Bigger Basket level
      pickupRadius: 1.2,              // u
      pickupInterval: 0.12,           // s between pickups (nearest first)
      unloadInterval: 0.10,           // s between unloads (from the top of the stack)
      streakReset: 0.6                // s without a pickup resets the pitch ladder
    },

    // ----------------------------------------------------------------- cats
    cats: {
      maxHaulers: 4,
      hauler: {
        stackCap: [4, 10],            // fruit, by Cat Backpacks level
        walkTime: [3.5, 2.8],         // s for the reference walk, by Cat Backpacks level
        speed: [2.0, 2.5],            // u/s = layout.walkRef / walkTime
        pickupInterval: 0.15,         // s per fruit picked up
        unloadInterval: 0.15,         // s per fruit unloaded
        reach: 0.45,                  // u: picks its claimed fruit when this close
        radius: 0.3                   // u, collision radius against solids
      },
      lever: {
        stretch: 1.5,                 // same number as spin.catStretch (kept in sync by the test)
        pullDelay: 0.0                // s after the tree is ready before the cat pulls. 0 = in the very step the
                                      // tree becomes ready. NOTE util.steps(0) is 1: the rule is
                                      // step - tree.lastSpinEndStep >= (pullDelay > 0 ? steps(pullDelay) : 0)
      },
      cashier: {
        interval: 3.0,                // s between sweeps of the coin mat
        sweepTime: 0.5                // s the 'sweep' state lasts (animation hold)
      },
      introSpeed: 2.2,                // u/s while walking out of the cat house
      // coat ids = sprite variants. Haulers take 0..3 in hire order.
      coats: ['ginger', 'grey', 'tux', 'cream', 'calico', 'siamese'],
      haulerCoats: [0, 1, 2, 3],
      leverCoat: 4,
      cashierCoat: 5
    },

    // ---------------------------------------------------------------- stand
    stand: {
      storage: [15, 40, 100],         // fruit, by Bigger Stand level (one shared stock)
      basket:  [4, 7, 10],            // fruit per customer, by Bigger Stand level
      serviceTime: 1.0,               // s per customer, whatever the basket size
      customerInterval: [2.8, 1.8],   // s between arrivals per counter, by Signboard level
      intervalJitter: 0.2,            // +-20 %
      queueMax: 4,                    // customers per counter (walking in counts)
      counters: [1, 2],               // by Second Counter level
      customerSpeed: 3.0,             // u/s
      customerLooks: 6,               // sprite variants a..f
      startWaiting: 1                 // customers already waiting at counter 0 on a new game
    },

    // ---------------------------------------------------------------- coins
    coins: {
      minPerSale: 1, maxPerSale: 5,   // coin objects popped per sale
      maxObjects: 60,                 // coin objects on the mat (§9, §16)
      stackAt: 10,                    // an object worth >= this is drawn as a coin stack
      sackAt: 100,                    // an object worth >= this is drawn as a coin sack
      collectTime: 0.8                // s, cosmetic: the whole mat streams in under 1 s
    },

    // ----------------------------------------------------------------- pads
    padRules: {
      radius: 0.6,                    // u: the player stands on a pad when this close to its centre
      dwell: 0.4,                     // s on an affordable pad before it pays
      payStream: 0.8,                 // s from payment to the upgrade (same for every price)
      openAtOnce: 3,                  // lowest-numbered unbought purchases open at once
      pulse: 3.0,                     // s a newly opened pad pulses its ground ring
      popTime: 0.25,                  // s, cosmetic pop
      transformTime: 0.6              // s, cosmetic transformation
    },

    // The 14 pads (§10). index = pad id used everywhere (0..13).
    //   zone   : 'player' | 'tree' | 'cats' | 'stand'
    //   levels : how many times it can be bought
    //   x, y   : slot centre in u (also in layout.pads for convenience)
    //   target : the scene object the upgrade visibly transforms (pop + transformation
    //            land on it): 'player' | 'tree' | 'machine' | 'catHouse' | 'stand'
    //   major  : true = a major upgrade (camera shake allowed, bigger celebration)
    //   drives : which CONFIG table(s) the pad's level indexes (informative)
    pads: [
      { id: 'biggerBasket',  name: 'Bigger Basket',  zone: 'player', levels: 2, x: 11.1, y: 6.9,  target: 'player', major: false, drives: 'player.stackCap' },
      { id: 'speedyBoots',   name: 'Speedy Boots',   zone: 'player', levels: 1, x: 11.1, y: 8.5,  target: 'player', major: false, drives: 'player.speed' },
      { id: 'oiledReels',    name: 'Oiled Reels',    zone: 'tree',   levels: 3, x: 2.6,  y: 5.0,  target: 'machine', major: false, drives: 'spin.cycle' },
      { id: 'newFruits',     name: 'New Fruits',     zone: 'tree',   levels: 4, x: 2.6,  y: 6.6,  target: 'tree', major: true, drives: 'fruits[].unlock (rarity 1..4)' },
      { id: 'bushierTree',   name: 'Bushier Tree',   zone: 'tree',   levels: 2, x: 1.1,  y: 5.0,  target: 'tree', major: true, drives: 'slot.q, spin.groundCap, layout.drop' },
      { id: 'luckyClover',   name: 'Lucky Clover',   zone: 'tree',   levels: 1, x: 11.1, y: 5.3,  target: 'machine', major: false, drives: 'slot.oddsJackpot, slot.oddsPair' },
      { id: 'leverCat',      name: 'Lever Cat',      zone: 'tree',   levels: 1, x: 11.1, y: 3.7,  target: 'machine', major: true, drives: 'cats.lever' },
      { id: 'goldenTree',    name: 'Golden Tree',    zone: 'tree',   levels: 1, x: 1.1,  y: 6.6,  target: 'tree', major: true, drives: 'finale' },
      { id: 'haulerCat',     name: 'Hauler Cat',     zone: 'cats',   levels: 4, x: 2.6,  y: 3.4,  target: 'catHouse', major: true, drives: 'number of haulers' },
      { id: 'catBackpacks',  name: 'Cat Backpacks',  zone: 'cats',   levels: 1, x: 1.1,  y: 3.4,  target: 'catHouse', major: false, drives: 'cats.hauler.stackCap, cats.hauler.speed' },
      { id: 'signboard',     name: 'Signboard',      zone: 'stand',  levels: 1, x: 2.6,  y: 8.9,  target: 'stand', major: false, drives: 'stand.customerInterval' },
      { id: 'biggerStand',   name: 'Bigger Stand',   zone: 'stand',  levels: 2, x: 2.6,  y: 10.5, target: 'stand', major: true, drives: 'stand.storage, stand.basket' },
      { id: 'cashierCat',    name: 'Cashier Cat',    zone: 'stand',  levels: 1, x: 11.1, y: 10.2, target: 'stand', major: true, drives: 'cats.cashier' },
      { id: 'secondCounter', name: 'Second Counter', zone: 'stand',  levels: 1, x: 1.1,  y: 8.9,  target: 'stand', major: true, drives: 'stand.counters' }
    ],

    // The 25 purchases in order (§10). index 0..24 = GDD # minus 1.
    //   pad   : pad id string (resolved to padIndex below)
    //   level : the level of that pad this purchase buys (1-based)
    //   cost  : coins
    purchases: [
      { pad: 'biggerBasket',  level: 1, cost: 15 },    //  1
      { pad: 'oiledReels',    level: 1, cost: 18 },    //  2
      { pad: 'newFruits',     level: 1, cost: 25 },    //  3
      { pad: 'haulerCat',     level: 1, cost: 50 },    //  4
      { pad: 'bushierTree',   level: 1, cost: 50 },    //  5
      { pad: 'signboard',     level: 1, cost: 70 },    //  6
      { pad: 'speedyBoots',   level: 1, cost: 75 },    //  7
      { pad: 'leverCat',      level: 1, cost: 100 },   //  8
      { pad: 'haulerCat',     level: 2, cost: 100 },   //  9
      { pad: 'biggerStand',   level: 1, cost: 100 },   // 10
      { pad: 'newFruits',     level: 2, cost: 110 },   // 11
      { pad: 'biggerBasket',  level: 2, cost: 130 },   // 12
      { pad: 'oiledReels',    level: 2, cost: 150 },   // 13
      { pad: 'haulerCat',     level: 3, cost: 175 },   // 14
      { pad: 'cashierCat',    level: 1, cost: 190 },   // 15
      { pad: 'newFruits',     level: 3, cost: 210 },   // 16
      { pad: 'catBackpacks',  level: 1, cost: 250 },   // 17
      { pad: 'biggerStand',   level: 2, cost: 300 },   // 18
      { pad: 'luckyClover',   level: 1, cost: 340 },   // 19
      { pad: 'bushierTree',   level: 2, cost: 380 },   // 20
      { pad: 'newFruits',     level: 4, cost: 440 },   // 21
      { pad: 'haulerCat',     level: 4, cost: 500 },   // 22
      { pad: 'secondCounter', level: 1, cost: 560 },   // 23
      { pad: 'oiledReels',    level: 3, cost: 600 },   // 24
      { pad: 'goldenTree',    level: 1, cost: 1200 }   // 25
    ],
    costFactor: 1.0,       // §17 tuning: every cost is multiplied by this and rounded
    totalCost: 6138,       // checksum of the table above at costFactor 1 (asserted by the test)

    // ------------------------------------------------------------ onboarding
    guide: {
      idleReturn: 8.0,     // s without pickup/delivery/coin collection/purchase before the marker returns
      hintDelay: 2.0,      // s without input before the move hint (ghost thumb) shows
      hintLeave: 0.5       // s of movement after which the move hint leaves
    },

    // ---------------------------------------------------------------- finale
    finale: {
      show: 10.0,          // s of celebration before the end card slides in
      megaMult: 2,         // the mega Jackpot drops megaMult x a normal Jackpot harvest
      megaWaves: 5,        // fountain waves of the mega Jackpot (used INSTEAD of spin.jackpotWaves)
      megaWaveGap: 0.3,    // s between its waves (used INSTEAD of spin.jackpotWaveGap; not scaled)
      coinFountain: 40     // cosmetic coins fountaining from the stand
    },

    // ------------------------------------------------------------ discovery
    discovery: {
      show: 1.2,           // s the large copy pops above the tree
      scale: 3.0           // size of the copy relative to the fruit
    },

    // ----------------------------------------------------------- performance
    perf: {
      maxParticles: 250,   // at the cap reuse the oldest (§16); halved with reduced motion
      maxCoinObjects: 60,  // same number as coins.maxObjects
      maxVoices: 16,       // same number as audio.maxVoices
      landThudsPerHarvest: 3,
      stressDraws: 4,      // stress(true) draws the scene this many times per frame
      targetFrameMs: 17    // acceptance test 7
    },

    // ----------------------------------------------------------------- audio
    audio: {
      maxVoices: 16,
      minGap: 0.04,        // s: each sound type at most once per 40 ms; extras are dropped
      pitchJitter: 0.03,   // +-3 % random pitch on every repeated sound
      othersVolume: 0.45,  // volume factor for sounds caused by cats and customers
      masterVolume: 0.8,
      duckTo: 0.35,        // everything else ducks to this while the Jackpot fanfare plays
      jackpotLength: 1.2,  // s, arpeggio + held chord
      ladderReset: 0.6,    // s without a pickup resets the collect ladder
      // C major pentatonic, MIDI notes of one octave starting at C4
      scale: [60, 62, 64, 67, 69],
      collectBase: 60,     // MIDI: collect ladder starts at C4
      unloadBase: 55,      // MIDI: unload ladder (woodblock) starts lower
      coinBase: 72,        // MIDI: coin bell ladder starts at C5
      ladderSteps: 15      // ladder length before it holds at the top
    },

    // ---------------------------------------------------------------- camera
    camera: {
      fitW: 12, fitH: 14,  // u: this rectangle (the world) fits the screen
      minPpu: 26,          // px per u; below this hold 26 and follow the player
      thumbZone: 0.2,      // portrait: bottom 20 % of the screen stays plain ground
      hudBand: 56,         // px reserved at the top in portrait for the HUD row
      followLerp: 8,       // 1/s, smoothing of the follow camera
      shakeMaxPx: 6, shakeMaxTime: 0.3, shakeMinGap: 3.0,   // px, s, s (§13 Comfort)
      maxDpr: 2            // backing store = CSS size x min(devicePixelRatio, 2)
    },

    // ----------------------------------------------------------------- input
    input: {
      deadZone: 8,         // px
      fullSpeed: 56,       // px: full speed at this drag distance
      keys: {
        up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
        left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'],
        mute: ['KeyM']
      }
    },

    // ------------------------------------------------------------------- hud
    hud: {
      margin: 12,          // px from the screen edges (plus safe-area insets)
      button: 44,          // px, minimum size of a HUD button
      restartHold: 1.2,    // s hold with a filling ring
      minNumberPx: 13,     // px, smallest number text
      font: '700 16px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    },

    // ------------------------------------------------------------------ save
    save: {
      key: 'fruitTreeSlots.save.v1',
      interval: 10.0       // s between autosaves
    },

    // ------------------------------------------------------------------ look
    // Presentation constants shared by render, fx, hud and the artists.
    look: {
      stack: {
        spacing: 0.40,     // u between stacked fruit centres while the stack is short
        maxHeight: 4.0,    // u: spacing tightens so the stack is never taller
        followLag: 0.06,   // s of delay per link of the chain (lean back / whip)
        hopTime: 0.16,     // s, ground -> stack hop
        unloadArc: 0.28,   // s, stack -> box arc
        saleHop: 0.2       // s, box -> customer basket hop
      },
      // attachment points in u, measured from a character's anchor (its feet):
      // x to the character's right when it faces right (mirror x when flipped),
      // z upward.
      attach: {
        player:   { stackBase: { x: 0, z: 1.38 }, basketH: [0.22, 0.30, 0.38] },
        cat:      { stackBase: { x: 0, z: 1.02 } },
        // the Lever Cat sits WEST of the lever and faces right (east), so cat_pull is drawn unflipped
        // and the paw is up-forward on its right. Inside the cat_pull box (0.9 x 1.0 u).
        leverCat: { paw: { x: 0.25, z: 0.88 } },
        // the stool sprite's seat top is this far above its anchor; a cat sitting on it is drawn at z = seat
        stool:    { seat: 0.45 },
        customer: { basket: { x: 0.36, z: 0.50 }, bubble: { x: 0.30, z: 1.45 } }
      },
      // The face of an upgrade pad (plate radius padRules.radius = 0.6 u), shared by the world
      // artist (plate), render (plate + icon) and hud (price + rings). Offsets in u from the pad
      // centre, +y = toward the camera. Ring colours and width: FTS.Sprites.STYLE.ring.
      pad: {
        iconDy: -0.2,      // padicon_* centre: upper part of the plate ...
        iconScale: 0.8,    // ... drawn at this scale (0.7 u box -> 0.56 u)
        priceDy: 0.33,     // price number centre: the plate's lower third (kept plain by the artist)
        ringR: 0.66,       // balance / price ring radius, just outside the plate
        dwellR: 0.5        // dwell ring radius, inside the plate
      },
      capRing: { r: 0.5 }, // capacity ring at the player's feet (render, layer 1), colours STYLE.ring
      // machine lights (layout.tree.lightPos), drawn by view / render only
      lights: {
        step: 0.12,        // s: steady chase while eff.clover, ONE lit bulb advancing one position
        fastStep: 0.06,    // s: Jackpot chase, fastLit bulbs evenly apart advancing one position
        fastLit: 2         //    (each bulb then blinks 2.4 times per second: under the 3 / s comfort limit)
      },
      walkFrame: 0.14,     // s per walk frame (walk1 <-> walk2)
      fadeEdge: 1.5,       // u: customers fade in/out over this distance beyond x<0 / x>12
      groundColor: '#8fd070',
      roadColor: '#dcc9a2',
      skyColor: '#8fd070'  // the canvas is cleared to ground colour; there is no sky
    },

    // ---------------------------------------------------------------- layout
    // Every world feature, in u. "Ground" positions are (x, y) on the ground.
    // "Draw" positions are where something appears on screen in world units:
    // drawY = groundY - height. Marked (draw) below.
    layout: {
      walkRef: 7.0,        // u: the reference "tree to stand" walk that walkTime refers to

      // where the player, cats and their targets may be (centre of the character)
      walk: { x0: 0.4, y0: 3.0, x1: 11.6, y1: 11.55 },

      playerStart: { x: 6.3, y: 8.4, faceX: 0, faceY: -1 },   // between tree and stand, facing the tree

      tree: {
        x: 6.4, y: 4.0,                      // trunk base centre (ground). The tree composite's DEPTH KEY is walk.y0
                                             // (3.0), not this y: it is drawn before every character (CONTRACT F.1)
        solid: { x: 5.0, y: 3.25, w: 2.8, h: 0.75 },   // the trunk footprint (solid)
        trunk: { w: 3.4, h: 2.4 },           // trunk sprite, anchored bottom-centre at (x, y)
        // canopy sprite per tree stage (0, 1, 2 = Bushier Tree level; 3 = golden),
        // anchored bottom-centre at canopyAnchor (draw)
        canopyAnchor: { x: 6.4, y: 2.6 },
        canopy: [ { w: 5.2, h: 2.4 }, { w: 5.8, h: 2.5 }, { w: 6.4, h: 2.6 }, { w: 7.0, h: 2.7 } ],
        // ellipse (draw) inside which fruit grows on the branches, per stage
        fruitZone: [
          { cx: 6.4, cy: 1.45, rx: 2.1, ry: 0.85 },
          { cx: 6.4, cy: 1.40, rx: 2.4, ry: 0.90 },
          { cx: 6.4, cy: 1.35, rx: 2.7, ry: 0.95 },
          { cx: 6.4, cy: 1.30, rx: 3.0, ry: 1.00 }
        ],
        // blossoming branch added by New Fruits level 1..4 (draw, centre of the sprite)
        blossoms: [ { x: 4.5, y: 1.75 }, { x: 8.3, y: 1.7 }, { x: 5.4, y: 0.8 }, { x: 7.5, y: 0.75 } ],
        // the slot machine in the trunk
        reelWindow: { x: 5.05, y: 2.45, w: 2.7, h: 1.0 },     // (draw) the opening that shows the reels
        reelCell: { w: 0.84, h: 1.0 },                        // one reel cell
        reels: [ { x: 5.47, y: 2.95 }, { x: 6.40, y: 2.95 }, { x: 7.33, y: 2.95 } ],   // (draw) cell centres
        machine: { x: 6.4, y: 2.95, w: 3.0, h: 1.3 },         // (draw) frame sprite centre and size
        lights: 14,                                           // bulbs on the machine frame's rim
        lightInset: 0.08,                                     // u: bulb centres sit this far inside the frame's outer edge
        // (draw) the 14 bulb centres, clockwise from the top-left corner: 5 along the top, 2 down the
        // right side, 5 along the bottom (right to left), 2 up the left side. Filled in below from
        // machine and lightInset. The machine sprite keeps these points free of detail.
        lightPos: [],
        clover: { x: 6.4, y: 2.0 },                           // (draw) Lucky Clover emblem, a crest above the top-middle bulb
        lever: {
          pivot: { x: 8.0, y: 3.45 },        // (draw) rotation centre, on the trunk's east side
          length: 0.9,                       // u, pivot to knob
          // angles in rad, clockwise from straight up on screen (positive = knob leans east,
          // away from the trunk). knob = pivot + length * (sin a, -cos a)
          angleUp: 0.3,                      // resting, ready to be pulled
          angleDown: 1.5,                    // fully pulled
          angleDroop: 0.95                   // drooping while the ground cap blocks the tree
        }
      },

      // the marked ring that pulls the lever. On it when dist(player, centre) <= r.
      spinSpot: { x: 9.4, y: 4.3, r: 0.7 },

      // where fruit lands, by Bushier Tree level (ground rectangle, fruit centres)
      drop: [
        { x0: 4.0, y0: 4.5, x1: 9.9,  y1: 7.3 },
        { x0: 3.8, y0: 4.5, x1: 10.0, y1: 7.7 },
        { x0: 3.6, y0: 4.5, x1: 10.1, y1: 8.1 }
      ],
      dropFinaleExtra: 0.0,   // u: the finale burst uses the level-2 rectangle unchanged

      stand: {
        x: 5.9, y: 11.9,                     // south (front) edge centre. Depth-sort key y = 11.9
        // by Bigger Stand level: body width, sprite size, the solid footprint, and
        // the crates (draw offsets from (x, y); cap = fruit shown per crate)
        sizes: [
          { w: 3.4, spriteH: 1.5, solid: { x: 4.2, y: 11.0, w: 3.4, h: 0.9 },
            crateCap: 5,  crates: [ { dx: -1.05, dy: -0.75 }, { dx: 0, dy: -0.75 }, { dx: 1.05, dy: -0.75 } ] },
          { w: 4.2, spriteH: 1.5, solid: { x: 3.8, y: 11.0, w: 4.2, h: 0.9 },
            crateCap: 8,  crates: [ { dx: -1.64, dy: -0.75 }, { dx: -0.82, dy: -0.75 }, { dx: 0, dy: -0.75 }, { dx: 0.82, dy: -0.75 }, { dx: 1.64, dy: -0.75 } ] },
          { w: 5.0, spriteH: 1.8, solid: { x: 3.4, y: 11.0, w: 5.0, h: 0.9 },
            crateCap: 10, crates: [
              { dx: -1.96, dy: -1.15 }, { dx: -0.98, dy: -1.15 }, { dx: 0, dy: -1.15 }, { dx: 0.98, dy: -1.15 }, { dx: 1.96, dy: -1.15 },
              { dx: -1.96, dy: -0.6 },  { dx: -0.98, dy: -0.6 },  { dx: 0, dy: -0.6 },  { dx: 0.98, dy: -0.6 },  { dx: 1.96, dy: -0.6 } ] }
        ],
        // delivery zone: the PLAYER unloads anywhere inside this ground rectangle. It is only 1 u
        // deep on purpose (GDD §12, §17 step 2): spin spot -> zone must take about 2.5 s at 2.8 u/s
        // (5.89 u to its nearest corner, 6.55 u on the straight line to deliveryPoint, 7.12 u to the point).
        delivery: { x0: 3.9, y0: 10.0, x1: 7.9, y1: 11.0 },
        deliveryPoint: { x: 5.9, y: 10.5 },  // where the bot aims and the guide marker stands
        // where hauler n (cat.n = 0..3) stands to unload or to wait at a full stand: side by side,
        // never on top of each other. A hauler unloads once it is inside the zone AND within
        // cats.hauler.reach of its slot.
        deliverySlots: [ { x: 5.0, y: 10.5 }, { x: 5.6, y: 10.5 }, { x: 6.2, y: 10.5 }, { x: 6.8, y: 10.5 } ],
        // coin mat, beside the stand on the player's side (ground rectangle)
        mat: { x0: 8.65, y0: 9.5, x1: 10.15, y1: 10.9 },
        matPoint: { x: 9.4, y: 10.2 },
        // counters on the south face; customers queue on the road
        counters: [
          { x: 5.0, y: 11.9,
            slots: [ { x: 5.0, y: 12.55 }, { x: 4.1, y: 13.05 }, { x: 3.2, y: 13.1 }, { x: 2.3, y: 13.1 } ],
            spawn: { x: -2.5, y: 13.1 },             // customers appear here and walk east
            exitVia: { x: 4.3, y: 13.75 },           // after paying they step down to the lower lane
            exit: { x: -2.5, y: 13.75 } },           // and walk off to the west
          { x: 6.8, y: 11.9,
            slots: [ { x: 6.8, y: 12.55 }, { x: 7.7, y: 13.05 }, { x: 8.6, y: 13.1 }, { x: 9.5, y: 13.1 } ],
            spawn: { x: 14.5, y: 13.1 },
            exitVia: { x: 7.5, y: 13.75 },
            exit: { x: 14.5, y: 13.75 } }
        ],
        counterSprite: { dy: 0.3 },          // the counter desk is drawn anchored at (counter.x, counter.y + dy)
        signboard: { x: 1.0, y: 11.85 },     // roadside sign (Signboard upgrade), anchored bottom-centre
        buntingY: 11.95, buntingZ: 0.95      // bunting hangs along the yard's south edge at this height
      },

      catHouse: { x: 1.7, y: 2.2, w: 2.2, h: 1.9, door: { x: 1.7, y: 2.35 } },   // anchored bottom-centre

      cats: {
        introVia: { x: 3.3, y: 4.45 },       // every cat walks door -> introVia -> (its post / the yard)
        leverVia: { x: 8.3, y: 4.7 },        // the Lever Cat also passes here (south of the trunk)
        cashierVia: { x: 9.4, y: 9.0 },      // the Cashier Cat also passes here
        // stool at the lever: south-west of the pivot, so the seated cat (box x 7.8..8.6, head top at
        // draw y 3.1) hides none of the three knob positions (up 8.27, 2.59 / droop 8.73, 2.93 / pulled 8.90, 3.39)
        leverPost: { x: 8.2, y: 4.4 },
        cashierPost: { x: 9.45, y: 11.4 },   // at the till, south edge of the coin mat
        till: { x: 10.0, y: 11.4 },          // the 'till' sprite beside the Cashier Cat (drawn once eff.cashierCat)
        // where idle haulers nap, by hauler number (near the tree, outside the drop area)
        napSlots: [ { x: 4.55, y: 4.2 }, { x: 3.8, y: 4.25 }, { x: 4.4, y: 3.55 }, { x: 3.65, y: 3.6 } ]
      },

      // pad slot centres by pad index (same numbers as CONFIG.pads[i].x / .y)
      pads: [],            // filled in below

      // decoration hints for the world artist / renderer (no gameplay meaning)
      scenery: {
        fenceY: 12.0,      // low fence between yard and road, open in front of the stand
        roadY0: 12.0, roadY1: 14.0
      }
    }
  };

  // ---- derived tables (pure functions of the data above) -------------------
  (function derive(C) {
    var i, padIndex = {};
    for (i = 0; i < C.pads.length; i++) {
      C.pads[i].index = i;
      padIndex[C.pads[i].id] = i;
      C.layout.pads.push({ x: C.pads[i].x, y: C.pads[i].y });
    }
    C.padIndex = padIndex;                      // 'biggerBasket' -> 0 ...
    for (i = 0; i < C.purchases.length; i++) {
      var p = C.purchases[i];
      p.index = i;                              // 0..24
      p.number = i + 1;                         // GDD #
      p.padIndex = padIndex[p.pad];
      p.baseCost = p.cost;
    }
    var fruitIndex = {};
    for (i = 0; i < C.fruits.length; i++) {
      C.fruits[i].index = i;
      C.fruits[i].value = C.rarities[C.fruits[i].rarity].value;
      fruitIndex[C.fruits[i].id] = i;
    }
    C.fruitIndex = fruitIndex;                  // 'apple' -> 0 ...
    C.fruitsByRarity = [[], [], [], [], []];
    for (i = 0; i < C.fruits.length; i++) C.fruitsByRarity[C.fruits[i].rarity].push(i);
    // machine lights: 5 top, 2 right, 5 bottom, 2 left, clockwise from the top-left corner
    var T = C.layout.tree, m = T.machine, ins = T.lightInset;
    var lx0 = m.x - m.w / 2 + ins, lx1 = m.x + m.w / 2 - ins, ly0 = m.y - m.h / 2 + ins, ly1 = m.y + m.h / 2 - ins;
    function bulb(x, y) { T.lightPos.push({ x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }); }
    for (i = 0; i < 5; i++) bulb(lx0 + (lx1 - lx0) * i / 4, ly0);
    for (i = 1; i <= 2; i++) bulb(lx1, ly0 + (ly1 - ly0) * i / 3);
    for (i = 0; i < 5; i++) bulb(lx1 - (lx1 - lx0) * i / 4, ly1);
    for (i = 1; i <= 2; i++) bulb(lx0, ly1 - (ly1 - ly0) * i / 3);
  })(CONFIG);

  // Applies costFactor to every purchase (rounded to an integer, never below 1).
  // Call again after changing CONFIG.costFactor.
  CONFIG.applyCostFactor = function () {
    for (var i = 0; i < CONFIG.purchases.length; i++) {
      var p = CONFIG.purchases[i];
      p.cost = Math.max(1, Math.round(p.baseCost * CONFIG.costFactor));
    }
  };
  CONFIG.applyCostFactor();

  FTS.CONFIG = CONFIG;

  // ==========================================================================
  // FTS.util — tiny pure helpers shared by every file (sim side and browser).
  // ==========================================================================
  FTS.util = {
    /** seconds -> whole simulation steps (rounded, AT LEAST 1: steps(0) is 1, so a "0 s delay" needs its own test). */
    steps: function (seconds) { return Math.max(1, Math.round(seconds * CONFIG.sim.hz)); },
    /** steps -> seconds. */
    secs: function (steps) { return steps / CONFIG.sim.hz; },
    clamp: function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    dist: function (ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); },
    dist2: function (ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; },
    inRect: function (x, y, r) { return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; },
    /** Number text for the HUD and pads: 0..999 as is, then 1.2K, 12K, 1.2M (§13). */
    fmt: function (n) {
      n = Math.floor(n);
      if (n < 1000) return String(n);
      var units = ['K', 'M', 'B', 'T'], u = -1, v = n;
      while (v >= 1000 && u < units.length - 1) { v /= 1000; u++; }
      var s = v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v));
      if (s.slice(-2) === '.0') s = s.slice(0, -2);
      return s + units[u];
    },
    /** m:ss from seconds (end card, test output). */
    clock: function (seconds) {
      seconds = Math.max(0, Math.floor(seconds));
      var m = Math.floor(seconds / 60), s = seconds % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
  };

})(FTS);

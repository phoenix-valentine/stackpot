/* ==========================================================================
 * tools/econ-v2/config.js — every number of the Stackpot v2 economy model.
 *
 *   gdd()    the first guesses written in GDD-v2.md (2.3, 2.8, 2.9)
 *   tuned()  the numbers this tool proposes instead (see run.js)
 *   nomove() tuned prices for the GDD's pad groups left exactly as they are
 *   v1()     the rules and prices of the FIRST prototype, used only to check
 *            that this simple model moves fruit and coins at a realistic rate
 *
 * Calibration (22 Dec 2026): with v1() the model's bot finishes at 11:45; the
 * real first prototype's bot finishes at 10:57 (NOTES.md). So the model runs
 * about 7 % slow, evenly over the game. Read every time it prints with that in
 * mind. The pick-up, hauler and tray numbers below were set by this comparison.
 *
 * Times are seconds. The model steps 15 times a second: one step is half a
 * GDD tick (GDD 3.3: tick = 133 ms, beat = 4 ticks = 0.533 s).
 * ========================================================================== */
'use strict';

const DT = 1 / 15;
const BEAT = 8 * DT;

/** One pad level. group: when it appears. up: what it raises. needs: id of the level before. */
function pad(id, group, up, level, price, at, needs) {
  return { id, group, up, level, price, at, needs: needs || null, cat: up === 'hauler' || up === 'lever' || up === 'cashier' };
}

function gdd() {
  return {
    name: 'GDD-v2 first guesses',
    mode: 'groups',                    // pads appear in groups, revealed by house parts

    // ---- fruit (2.4)
    value:  [1, 3, 8, 20, 50],         // coins per fruit, by rarity
    weight: [60, 25, 12, 6, 3],        // rarity weights among the unlocked rarities

    // ---- slot machine (2.3). Two numbers each: before / after Lucky Clover.
    // The GDD gives no Lucky Clover numbers: the second values are this tool's proposal.
    pPair:    [0.27, 0.34],
    pJackpot: [0.03, 0.05],
    fruit: { std: 3, pair: 7, jackpot: 18 },          // times q
    sticky: { on: true, lock: [0.35, 0.50], hit: [0.30, 0.40] },
    giant:  { on: true, worth: 12 },                  // coins = worth x q x value of its kind
    pot:    { on: true, perSpin: 1, full: 30, tipAfter: 2 },   // perSpin and full are times q
    drama:  { on: true, extra: 2 * BEAT },            // player's own pull, reels 1 and 2 match: longer spin
    firstSpinPair: true, pityJackpotSpin: 12, newFruitsPair: true,
    spinTime: [6 * BEAT, 5 * BEAT, 4 * BEAT, 3 * BEAT],   // by Oiled Reels level
    q: [1, 2, 3], groundCap: [40, 70, 100],               // by Bushier Tree level
    nearSpotShare: 0.10,               // share of fallen fruit within reach of the spin spot

    // ---- player (2.5)
    walk: [2.5, 2.0],                  // s, spin spot to stand, by Speedy Boots level
    stackCap: [6, 12, 24],
    pickTick: 2 * DT,                  // one fruit per tick onto the head ...
    roam: 0.10, roamK: 6,              // ... plus walking between fruit: roam / (1 + ground / roamK) s
    unload: 0.10,                      // s per fruit into the boxes
    padDwell: 0.4,                     // s on a pad before coins flow
    pour: { base: 0.6, perSqrt: 0.03, max: 3.0 },     // s for the coins to flow into a pad
    collect: { base: 0.3, perCoin: 0.04, max: 2.5 },  // s to take the whole tray

    // ---- kittens (2.10)
    rooms: 6,
    // walk = s for the tree-to-stand walk, before / with Cat Backpacks (the GDD only says "slower than the
    // player"; these are the first prototype's numbers). tripShare: its real trip is shorter than that walk.
    hauler: { cap: [4, 10], walk: [3.5, 2.8], pick: 0.15, seek: 0.05, unload: 0.15, tripShare: 0.67 },
    catStretch: 1.5,                   // Lever Cat's pull: every beat this much longer
    call: { on: true, wait: 10 },      // Lever Cat waits this long for the player on a locked pair
    cashierEvery: 3.0,
    sleepy: { on: true, after: 60 },

    // ---- stand and customers (2.6)
    storage: [15, 40, 100], basket: [4, 7, 10],       // by Bigger Stand level
    customerEvery: [2.8, 1.8], jitter: 0.2,           // by Signboard level, per counter
    queueMax: 4, serviceTime: 1.0, counters: [1, 2],

    // ---- the special customer (2.12)
    // staysUntilFull: it waits at its own place until all its baskets are full (false: it takes what
    // is in the boxes when it arrives and leaves; the boxes are empty most of the time, so that is little)
    special: { on: true, firstAfter: 120, every: [60, 120], baskets: 3, pay: 2, staysUntilFull: true },

    // ---- the house (2.8): price of each part. Part k gives room k and reveals the group below.
    house: [60, 250, 600, 1400, 2800, 5000, 9000],
    groupAt: { A: 0, B: 1, C: 2, D: 3, E: 4, F: 5 },  // house parts built when the group appears (A: first coins)

    // ---- pads (2.9)
    pads: [
      pad('basket1',  'A', 'basket',    1, 15,   'P_PLAYER'),
      pad('reels1',   'A', 'reels',     1, 18,   'P_TREE'),
      pad('fruits1',  'A', 'newFruits', 1, 25,   'P_TREE'),
      pad('hauler1',  'B', 'hauler',    1, 50,   'HOUSE'),
      pad('bush1',    'B', 'bush',      1, 60,   'P_TREE'),
      pad('sign',     'B', 'sign',      1, 80,   'P_STAND'),
      pad('boots',    'B', 'boots',     1, 90,   'P_PLAYER'),
      pad('lever',    'C', 'lever',     1, 150,  'HOUSE'),
      pad('stand1',   'C', 'stand',     1, 160,  'P_STAND'),
      pad('fruits2',  'C', 'newFruits', 2, 180,  'P_TREE', 'fruits1'),
      pad('basket2',  'C', 'basket',    2, 200,  'P_PLAYER', 'basket1'),
      pad('cashier',  'D', 'cashier',   1, 320,  'HOUSE'),
      pad('reels2',   'D', 'reels',     2, 350,  'P_TREE', 'reels1'),
      pad('fruits3',  'D', 'newFruits', 3, 400,  'P_TREE', 'fruits2'),
      pad('backpacks','D', 'backpacks', 1, 450,  'HOUSE'),
      pad('stand2',   'E', 'stand',     2, 700,  'P_STAND', 'stand1'),
      pad('clover',   'E', 'clover',    1, 800,  'P_TREE'),
      pad('bush2',    'E', 'bush',      2, 900,  'P_TREE', 'bush1'),
      pad('fruits4',  'F', 'newFruits', 4, 1300, 'P_TREE', 'fruits3'),
      pad('counter2', 'F', 'counter',   1, 1500, 'P_STAND'),
      pad('reels3',   'F', 'reels',     3, 1800, 'P_TREE', 'reels2'),
      pad('hauler2',  'B', 'hauler',    2, 200,  'HOUSE', 'hauler1'),
      pad('hauler3',  'B', 'hauler',    3, 500,  'HOUSE', 'hauler2'),
      pad('hauler4',  'B', 'hauler',    4, 1100, 'HOUSE', 'hauler3')
    ]
  };
}

/** The first prototype: its odds, payouts, spin times and its 25 purchases in a fixed order, 3 open at once. */
function v1() {
  const c = gdd();
  c.name = 'first prototype (calibration)';
  c.mode = 'list'; c.openAtOnce = 3;
  c.pPair = [0.30, 0.40]; c.pJackpot = [0.05, 0.12];
  c.fruit = { std: 3, pair: 5, jackpot: 12 };
  c.sticky.on = false; c.giant.on = false; c.pot.on = false; c.drama.on = false; c.call.on = false;
  c.special.on = false; c.sleepy.on = false;
  c.spinTime = [3.0, 2.4, 1.9, 1.5];
  c.pour = { base: 1.2, perSqrt: 0, max: 1.2 };       // v1: dwell 0.4 s + 0.8 s stream, any price
  c.house = [];
  const list = [
    ['basket', 15, 'P_PLAYER'], ['reels', 18, 'P_TREE'], ['newFruits', 25, 'P_TREE'], ['hauler', 50, 'HOUSE'],
    ['bush', 50, 'P_TREE'], ['sign', 70, 'P_STAND'], ['boots', 75, 'P_PLAYER'], ['lever', 100, 'HOUSE'],
    ['hauler', 100, 'HOUSE'], ['stand', 100, 'P_STAND'], ['newFruits', 110, 'P_TREE'], ['basket', 130, 'P_PLAYER'],
    ['reels', 150, 'P_TREE'], ['hauler', 175, 'HOUSE'], ['cashier', 190, 'HOUSE'], ['newFruits', 210, 'P_TREE'],
    ['backpacks', 250, 'HOUSE'], ['stand', 300, 'P_STAND'], ['clover', 340, 'P_TREE'], ['bush', 380, 'P_TREE'],
    ['newFruits', 440, 'P_TREE'], ['hauler', 500, 'HOUSE'], ['counter', 560, 'P_STAND'], ['reels', 600, 'P_TREE'],
    ['golden', 1200, 'P_TREE']
  ];
  // the first prototype's yard (its config.js), so that pad trips cost what they cost there
  c.places = { SPOT: [9.4, 4.3], DROP: [8.6, 5.2], STAND: [7.6, 10.2], TRAY: [9.4, 10.2], MID: [6.3, 8.4],
               P_PLAYER: [11.1, 7.7], P_TREE: [1.9, 5.8], P_STAND: [1.9, 9.7], HOUSE: [1.9, 3.4], P_LEVER: [11.1, 3.7], P_TILL: [11.1, 10.2] };
  list[7][2] = 'P_LEVER'; list[14][2] = 'P_TILL'; list[18][2] = 'P_LEVER';
  const lvl = {};
  c.pads = list.map((r, i) => { lvl[r[0]] = (lvl[r[0]] || 0) + 1; const p = pad(r[0] + lvl[r[0]], 'A', r[0], lvl[r[0]], r[1], r[2]); p.cat = false; p.order = i; return p; });
  return c;
}

/**
 * The proposal. Same rules as the GDD except where a line below says so.
 * Every change is explained in the review; run.js prints what it does.
 */
// The proposed prices. Inside a group the weak pads are cheap and the strong ones dear (New Fruits
// is always the strongest), so "the cheap ones first, or save for the big one?" is a real choice.
const TUNED_PRICES = {
  basket1: 12, reels1: 14, fruits1: 30, house1: 50,                          // group A, Foundation
  hauler1: 40, sign: 55, boots: 65, bush1: 80, house2: 150,                  // group B, Ground floor
  lever: 100, stand1: 110, basket2: 130, fruits2: 180, house3: 380,          // group C, Windows and porch
  reels2: 200, hauler2: 230, backpacks: 300, fruits3: 400, house4: 850,      // group D, Upper floor
  stand2: 450, cashier: 480, clover: 550, bush2: 700, house5: 1100,          // group E, Upper walls
  counter2: 700, hauler3: 900, fruits4: 1200, house6: 2200,                  // group F, Roof
  hauler4: 1400, reels3: 1600, house7: 3000                                  // group G, Home
};

/**
 * The proposal. Same rules as the GDD's first guesses except:
 *   - new prices (above): everything together costs 17,656 instead of 30,458;
 *   - a jackpot by spin 8 at the latest (was 12);
 *   - Oiled Reels 3 moves from group F to a new group G that the Roof reveals,
 *     so that the last three minutes have three things to buy and no long wait.
 */
function tuned() {
  const c = gdd();
  c.name = 'tuned proposal';
  c.pityJackpotSpin = 8;             // was 12: with 3.2 s spins the first jackpot came after 1:15 in many games
  c.groupAt.G = 6;
  c.pads.forEach(p => { p.price = TUNED_PRICES[p.id]; if (p.id === 'reels3') p.group = 'G'; });
  c.house = c.house.map((p, i) => TUNED_PRICES['house' + (i + 1)]);
  return c;
}

/** The fallback: the GDD's groups untouched (Oiled Reels 3 stays in F, the Roof reveals no pad). */
function nomove() {
  const c = tuned();
  c.name = 'tuned prices, groups as in the GDD';
  const price = { house4: 900, house5: 1200, counter2: 800, reels3: 850, hauler3: 1000, fruits4: 1300, house6: 2800, hauler4: 1200, house7: 3000,
                  stand2: 500, cashier: 520, clover: 600, bush2: 750 };
  c.pads.forEach(p => { if (price[p.id]) p.price = price[p.id]; if (p.id === 'reels3') p.group = 'F'; });
  c.house = c.house.map((p, i) => price['house' + (i + 1)] || p);
  return c;
}


/**
 * "heart": the grouping the lead designer chose after the review (22 Dec 2026).
 * Differences from tuned(): the Lever Cat and the Cashier Cat appear together in group D, with one free
 * room (a real choice, and the player keeps the lever for the first third of the game); Lucky Clover
 * comes in D too, while the player still pulls; the Signboard moves to E; every house part except the
 * last reveals something; the pot is full at 12 x q, so it tips by itself about every second time.
 * Prices come from tune.js with SCHEDULE_HEART (bot finishes near 18:00; a person is slower).
 */
const HEART_GROUPS = { basket1: 'A', reels1: 'A', fruits1: 'A',
  hauler1: 'B', bush1: 'B', boots: 'B',
  fruits2: 'C', basket2: 'C', stand1: 'C', reels2: 'C',
  lever: 'D', cashier: 'D', fruits3: 'D', clover: 'D',
  sign: 'E', backpacks: 'E', bush2: 'E',
  stand2: 'F', fruits4: 'F', counter2: 'F',
  reels3: 'G' };
const HEART_PRICES = {
  basket1: 10, reels1: 15, fruits1: 30, house1: 45,                               // group A, Foundation
  hauler1: 35, boots: 55, bush1: 80, house2: 130,                                 // group B, Ground floor
  stand1: 80, hauler2: 95, basket2: 100, fruits2: 130, reels2: 240, house3: 320,  // group C, Windows and porch
  lever: 220, clover: 230, fruits3: 320, cashier: 350, house4: 760,               // group D, Upper floor
  sign: 340, backpacks: 560, bush2: 560, house5: 1150,                            // group E, Upper walls
  stand2: 430, hauler3: 540, counter2: 660, fruits4: 1300, house6: 2650,          // group F, Roof
  reels3: 1150, hauler4: 1550, house7: 3300                                       // group G, Home
};
function heart() {
  const c = tuned();
  c.name = 'heart (lead designer grouping)';
  c.pot.full = 12;
  c.pads.forEach(p => { if (HEART_GROUPS[p.id]) p.group = HEART_GROUPS[p.id]; if (HEART_PRICES[p.id]) p.price = HEART_PRICES[p.id]; });
  c.house = c.house.map((p, i) => HEART_PRICES['house' + (i + 1)] || p);
  return c;
}
/**
 * "wild": heart() with bigger end sizes, the answer to "progression is not crazy enough":
 * carry 6 -> 14 -> 36, backpacks 4 -> 14, storage 15 -> 50 -> 150, customer basket 4 -> 8 -> 14,
 * tree size 1 -> 2 -> 4, ground limit 40 -> 80 -> 150. Prices from tune.js wild.
 */
const WILD_PRICES = {
  basket1: 10, reels1: 15, fruits1: 30, house1: 45,                               // group A, Foundation
  hauler1: 35, boots: 60, bush1: 90, house2: 130,                                 // group B, Ground floor
  stand1: 70, hauler2: 90, fruits2: 110, basket2: 120, reels2: 200, house3: 340,  // group C, Windows and porch
  lever: 220, clover: 240, fruits3: 280, cashier: 450, house4: 850,               // group D, Upper floor
  sign: 450, backpacks: 650, bush2: 900, house5: 1200,                            // group E, Upper walls
  stand2: 450, hauler3: 650, counter2: 800, fruits4: 1400, house6: 3000,          // group F, Roof
  reels3: 1500, hauler4: 1800, house7: 3200                                       // group G, Home
};
function wild() {
  const c = heart();
  c.name = 'wild (heart grouping, bigger end sizes)';
  c.stackCap = [6, 14, 36]; c.hauler.cap = [4, 14];
  c.storage = [15, 50, 150]; c.basket = [4, 8, 14];
  c.q = [1, 2, 4]; c.groundCap = [40, 80, 150];
  c.pads.forEach(p => { if (WILD_PRICES[p.id]) p.price = WILD_PRICES[p.id]; });
  c.house = c.house.map((p, i) => WILD_PRICES['house' + (i + 1)] || p);
  return c;
}
const SCHEDULE_HEART = [
  ['basket1', '0:25'], ['reels1', '0:50'], ['fruits1', '1:15'], ['house1', '1:45'],
  ['hauler1', '2:10'], ['boots', '2:40'], ['bush1', '3:15'], ['house2', '4:05'],
  ['hauler2', '4:35'], ['stand1', '5:05'], ['basket2', '5:35'], ['fruits2', '6:10'], ['reels2', '6:40'], ['house3', '7:25'],
  ['lever', '7:55'], ['clover', '8:30'], ['fruits3', '9:10'], ['house4', '10:05'],
  ['cashier', '10:35'], ['sign', '11:00'], ['backpacks', '11:35'], ['bush2', '12:15'], ['house5', '13:05'],
  ['hauler3', '13:35'], ['stand2', '14:05'], ['counter2', '14:35'], ['fruits4', '15:15'], ['house6', '15:55'],
  ['hauler4', '16:25'], ['reels3', '16:55'], ['house7', '18:00']
];

/** When the sensible bot should buy each thing (the input of tune.js). */
const SCHEDULE = [
  ['basket1', '0:28'], ['reels1', '0:55'], ['fruits1', '1:20'], ['house1', '1:53'],
  ['hauler1', '2:20'], ['sign', '2:47'], ['boots', '3:19'], ['bush1', '3:58'], ['house2', '4:50'],
  ['lever', '5:25'], ['stand1', '5:59'], ['basket2', '6:37'], ['fruits2', '7:18'], ['house3', '8:13'],
  ['reels2', '8:43'], ['hauler2', '9:22'], ['backpacks', '10:02'], ['fruits3', '10:45'], ['house4', '11:22'],
  ['stand2', '11:55'], ['cashier', '12:28'], ['clover', '13:00'], ['bush2', '13:45'], ['house5', '14:46'],
  ['counter2', '15:22'], ['hauler3', '16:05'], ['fruits4', '17:00'], ['house6', '17:24'],
  ['hauler4', '17:55'], ['reels3', '18:35'], ['house7', '20:00']
];

module.exports = { DT, BEAT, gdd, v1, tuned, nomove, heart, wild, pad, SCHEDULE, SCHEDULE_HEART, HEART_PRICES, WILD_PRICES };

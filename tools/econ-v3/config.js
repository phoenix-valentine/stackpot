/* ==========================================================================
 * tools/econ-v3/config.js — every number of the Stackpot v3 economy model
 * (GDD-v3.md). Built on tools/econ-v2; what is new:
 *   - flatter fruit values; a jackpot's shower is golden fruit (worth double)
 *   - customers follow the stand: they come slowly at first, and nobody sets
 *     off for a stand whose fruit is already spoken for
 *   - ten unique kittens; two apply for every bed and one is hired
 *   - special pads in groups of three, of which two can be bought
 *   - the Lever Cat pulls at full speed; Oiled Reels has two levels
 * Times are seconds; the model steps 15 times a second (half a GDD tick).
 * ========================================================================== */
'use strict';

const DT = 1 / 15;
const BEAT = 8 * DT;

function v3() {
  return {
    name: 'GDD-v3',
    // ---- fruit (2.4)
    value:  [1, 3, 6, 12, 25],
    weight: [60, 25, 12, 6, 3],
    gold: 2,                           // a golden fruit is worth this many times its kind

    // ---- slot machine (2.3). Two numbers each: without / with Lucky (the kitten).
    pPair:    [0.27, 0.34],
    pJackpot: [0.03, 0.05],
    fruit: { std: 3, pair: 7, jackpot: 18 },
    goldenJackpot: true,
    sticky: { on: true, lock: [0.35, 0.50], hit: [0.30, 0.40] },
    giant:  { on: true, worth: 12 },
    pot:    { on: true, perSpin: 1, full: 12, tipAfter: 2 },
    drama:  { on: true, extra: 2 * BEAT },
    firstSpinPair: true, pityJackpotSpin: 8, newFruitsPair: true,
    spinTime: [6 * BEAT, 4 * BEAT, 3 * BEAT],          // by Oiled Reels level
    q: [1, 2, 4], groundCap: [40, 80, 150],
    nearSpotShare: 0.10,

    // ---- player (2.5)
    walk: [2.5, 1.8],
    stackCap: [6, 14, 36],
    pickTick: 2 * DT, roam: 0.10, roamK: 6, unload: 0.10,
    padDwell: 0.4,
    pour: { base: 0.6, perSqrt: 0.03, max: 3.0 },
    collect: { base: 0.3, perCoin: 0.04, max: 2.5 },

    // ---- kittens (2.10): ten in the bank, five beds, two apply for each bed
    beds: 5,
    cats: {
      biscuit: { job: 'carry', cap: 8, walk: 4.4 },                 // strong and slow
      pepper:  { job: 'carry', cap: 3, walk: 2.4 },                 // small and quick
      mochi:   { job: 'carry', cap: 5, walk: 3.5, picky: true },    // takes the best fruit first
      pip:     { job: 'follow', share: 1, hands: 0.5 },             // follows the player: picks up and unloads beside them, with a second stack as tall as theirs
      pounce:  { job: 'throw', every: 1.0 },                        // throws fruit from under the tree straight into the boxes
      gizmo:   { job: 'lever' },
      penny:   { job: 'cashier' },
      lucky:   { job: 'lucky' },                                    // more pairs, jackpots and vines
      honey:   { job: 'honey', tip: 0.25 },                         // every customer leaves a tip: a quarter on top
      sprout:  { job: 'sprout' }                                    // the best fruit (x q) of every spin grows golden
    },
    carrier: { pick: 0.15, seek: 0.05, unload: 0.15, tripShare: 0.67 },
    backpack: 3, backpackThrow: 2, backpackPip: 2,   // Cat Backpacks: carriers carry 3 times as much (Pounce throws 2, Pip's stack doubles)
    treats: 0.6,                      // Fish Snacks: every kitten's times x this
    cashierEvery: 3.0,
    call: { on: true, wait: 10 },
    sleepy: { on: true, after: 60 },

    // ---- stand and customers (2.6)
    storage: [15, 50, 150], basket: [3, 5, 10],
    customerEvery: [4.0, 3.4, 2.4], signFactor: 0.6, jitter: 0.2,   // by Bigger Stand level; the Signboard multiplies
    follow: true,                      // nobody sets off for fruit that is already spoken for
    queueMax: 4, serveBase: 0.4, serveTick: 2 * DT, counters: [1, 2],
    special: { on: true, firstAfter: 120, every: [60, 120], baskets: 3, pay: 2, staysUntilFull: true },

    // ---- special pads (2.9): three groups of three, two of each group can be bought
    pickTwo: true,
    specials: [['boots', 'magnet', 'pairs'], ['backpacks', 'sign', 'hands'], ['bell', 'carts', 'treats']],   // the groups of the first game
    shuffleSpecials: true,
    magnet: { nearShare: 0.70, roam: 0.2 },    // Fruit Magnet: more fruit within reach, shorter hops between fruit
    hands: 0.5,                                // Quick Hands: pick-up and unload times x this
    bellMore: 0.04, carts: 1.5,     // Golden Pairs: a pair's matching fruit is golden. Jackpot Bell: this much more jackpot chance

    houseNeeds: 1,                     // the next house part opens after this many things of the newest group are bought (2.8)
    // ---- the house and every purchase. at: where the player stands to pay. group: house parts needed.
    house: [55, 135, 350, 560, 1000, 1750, 3000],
    items: [
      // id, group (house parts built; 0 = first coins), up, level, price, place, needs
      ['basket1', 0, 'basket', 1, 8, 'P_PLAYER'], ['fruits1', 0, 'newFruits', 1, 20, 'P_TREE'],
      ['bed1', 1, 'bed', 1, 45, 'HOUSE'], ['stand1', 1, 'stand', 1, 60, 'P_STAND'], ['reels1', 1, 'reels', 1, 70, 'P_TREE'],
      ['bed2', 2, 'bed', 2, 100, 'HOUSE'], ['sp1a', 2, 'special', 0, 115, 'P_PLAYER'], ['sp1b', 2, 'special', 0, 115, 'P_PLAYER'],
      ['bush1', 2, 'bush', 1, 130, 'P_TREE'], ['fruits2', 2, 'newFruits', 2, 165, 'P_TREE', 'fruits1'],
      ['bed3', 3, 'bed', 3, 195, 'HOUSE'], ['basket2', 3, 'basket', 2, 215, 'P_PLAYER', 'basket1'], ['fruits3', 3, 'newFruits', 3, 265, 'P_TREE', 'fruits2'],
      ['counter2', 3, 'counter', 1, 345, 'P_STAND'], ['reels2', 3, 'reels', 2, 450, 'P_TREE', 'reels1'],
      ['bed4', 4, 'bed', 4, 370, 'HOUSE'], ['sp2a', 4, 'special', 1, 465, 'P_STAND'], ['sp2b', 4, 'special', 1, 465, 'P_STAND'],
      ['bush2', 4, 'bush', 2, 615, 'P_TREE', 'bush1'],
      ['bed5', 5, 'bed', 5, 725, 'HOUSE'], ['stand2', 5, 'stand', 2, 760, 'P_STAND', 'stand1'],
      ['sp3a', 6, 'special', 2, 1020, 'P_PLAYER'], ['sp3b', 6, 'special', 2, 1020, 'P_PLAYER'], ['fruits4', 6, 'newFruits', 4, 980, 'P_TREE', 'fruits3']
    ]
  };
}

/** The very first game: fixed pairs of kittens and fixed groups of special pads (GDD-v3 2.9, 2.10). */
function firstGame() {
  const c = v3();
  c.name = 'GDD-v3, the fixed first game';
  c.fixedDraw = [['biscuit', 'pepper'], ['gizmo', 'pounce'], ['penny', 'honey'], ['lucky', 'mochi'], ['sprout', 'pip']];
  return c;
}

/** When the sensible bot should buy each thing (the input of tune.js). */
const SCHEDULE = [
  ['basket1', '0:25'], ['fruits1', '0:55'], ['house1', '1:35'],
  ['bed1', '2:05'], ['stand1', '2:40'], ['reels1', '3:15'], ['house2', '4:05'],
  ['bed2', '4:35'], ['sp1a', '5:05'], ['bush1', '5:40'], ['sp1b', '6:10'], ['fruits2', '6:45'], ['house3', '7:35'],
  ['bed3', '8:05'], ['basket2', '8:35'], ['fruits3', '9:10'], ['counter2', '9:45'], ['reels2', '10:15'], ['house4', '11:05'],
  ['bed4', '11:35'], ['sp2a', '12:05'], ['sp2b', '12:35'], ['bush2', '13:10'], ['house5', '14:00'],
  ['bed5', '14:30'], ['stand2', '15:00'], ['house6', '16:00'],
  ['sp3a', '16:25'], ['fruits4', '16:55'], ['sp3b', '17:20'], ['house7', '18:20']
];

module.exports = { DT, BEAT, v3, firstGame, SCHEDULE };

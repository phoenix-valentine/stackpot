/* ==========================================================================
 * tools/econ-v5/config.js — the numbers of GDD-v5.md (the simple core loop).
 * Compared with tools/econ-v3: no golden fruit, sticky reels, Giant Fruit, pot,
 * special customer or special pads. Eight kittens, none of them chosen: five
 * helpers arrive with the first five house parts; the Lever Cat, the Cashier
 * Cat and the Lucky Cat are pads. Speedy Boots, Signboard and Cat Backpacks
 * are ordinary pads again. The ground limit starts at 60.
 * ========================================================================== */
'use strict';
const V3 = require('../econ-v3/config.js');
const DT = V3.DT, BEAT = V3.BEAT;

function v5() {
  const c = V3.v3();
  c.name = 'GDD-v5';
  c.goldenJackpot = false; c.sticky.on = false; c.giant.on = false; c.pot.on = false; c.special.on = false; c.call.on = false;
  c.drama.on = true;
  c.groundCap = [60, 120, 240];
  c.pickTwo = false; c.specials = []; c.shuffleSpecials = false; c.fixedDraw = [];
  c.helpers = ['biscuit', 'pepper', 'mochi', 'pounce', 'pip'];   // arrive with house parts 1 to 5
  c.beds = 0; c.houseNeeds = 1;   // "new pads first" (GDD-v5 2.8)
  c.house = [35, 100, 200, 750, 750, 1950, 2700];
  c.basket = [3, 5, 10]; c.customerEvery = [4.0, 3.4, 2.4];
  c.items = [
    // id, group (house parts built; 0 = first coins), up, level, price, place, needs
    ['basket1', 0, 'basket', 1, 8, 'P_PLAYER'], ['fruits1', 0, 'newFruits', 1, 20, 'P_TREE'],
    ['stand1', 1, 'stand', 1, 40, 'P_STAND'], ['reels1', 1, 'reels', 1, 55, 'P_TREE'],
    ['bush1', 2, 'bush', 1, 65, 'P_TREE'], ['fruits2', 2, 'newFruits', 2, 85, 'P_TREE', 'fruits1'],
    ['lever', 3, 'lever', 1, 90, 'P_TREE'], ['counter2', 3, 'counter', 1, 105, 'P_STAND'], ['sign', 3, 'sign', 1, 265, 'P_STAND'], ['fruits3', 3, 'newFruits', 3, 365, 'P_TREE', 'fruits2'],
    ['stand2', 4, 'stand', 2, 435, 'P_STAND', 'stand1'], ['boots', 4, 'boots', 1, 325, 'P_PLAYER'], ['basket2', 4, 'basket', 2, 440, 'P_PLAYER', 'basket1'], ['cashier', 4, 'cashier', 1, 450, 'P_STAND'],
    ['bush2', 5, 'bush', 2, 340, 'P_TREE', 'bush1'], ['reels2', 5, 'reels', 2, 505, 'P_TREE', 'reels1'], ['backpacks', 5, 'backpacks', 1, 930, 'HOUSE'],
    ['fruits4', 6, 'newFruits', 4, 1150, 'P_TREE', 'fruits3'], ['lucky', 6, 'clover', 1, 1500, 'P_TREE']
  ];
  return c;
}

const SCHEDULE = [
  ['basket1', '0:25'], ['fruits1', '0:55'], ['house1', '1:35'],
  ['stand1', '2:10'], ['reels1', '2:45'], ['house2', '3:40'],
  ['bush1', '4:15'], ['fruits2', '4:55'], ['house3', '5:55'],
  ['lever', '6:25'], ['counter2', '7:00'], ['sign', '7:40'], ['fruits3', '8:20'], ['house4', '9:25'],
  ['stand2', '10:00'], ['boots', '10:30'], ['cashier', '11:05'], ['basket2', '11:40'], ['house5', '12:45'],
  ['bush2', '13:20'], ['reels2', '13:55'], ['backpacks', '14:35'], ['house6', '15:50'],
  ['fruits4', '16:25'], ['lucky', '17:00'], ['house7', '18:20']
];
module.exports = { DT, BEAT, v3: v5, v5, SCHEDULE };

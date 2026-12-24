/* tools/econ-v3/tune.js — finds prices that put every purchase at a wanted time (see tools/econ-v2/tune.js).
 *   node tools/econ-v3/tune.js            prints a price for every pad, bed and house part  */
'use strict';
const CFG = require('./config.js');
const { run } = require('./sim.js');
const sec = s => { const p = s.split(':'); return +p[0] * 60 + +p[1]; };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const med = a => { const s = a.filter(x => x >= 0).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : -1; };

function tune(base, schedule, rounds, seeds) {
  const order = schedule.map(r => r[0]), want = schedule.map(r => sec(r[1]));
  const cfg = base(), price = {};
  cfg.items.forEach(r => { price[r[0]] = r[4] * 0.5; });
  cfg.house.forEach((p, i) => { price['house' + (i + 1)] = p * 0.5; });
  let times = [];
  for (let r = 0; r < rounds; r++) {
    cfg.items.forEach(it => { it[4] = Math.max(1, Math.round(price[it[0]])); });
    cfg.house = cfg.house.map((p, i) => Math.max(1, Math.round(price['house' + (i + 1)])));
    const R = []; for (let s = 0; s < seeds; s++) R.push(run(cfg, 5000 + s * 31, { prefer: order }, 60));
    times = order.map(id => med(R.map(m => m.bought[id] == null ? -1 : m.bought[id])));
    for (let i = 0; i < order.length; i++) {
      if (times[i] < 0) { price[order[i]] *= 0.7; continue; }
      const got = times[i] - (i ? times[i - 1] : 0), aim = want[i] - (i ? want[i - 1] : 0);
      const k = Math.pow(aim / Math.max(1, got), 0.6) * Math.pow(want[i] / Math.max(1, times[i]), 0.6);
      price[order[i]] *= Math.min(1.5, Math.max(0.67, k));
    }
  }
  return { order, want, times, price };
}
if (require.main === module) {
  const out = tune(CFG.v3, CFG.SCHEDULE, 40, 40);
  let sum = 0, house = 0;
  out.order.forEach((id, i) => { const p = Math.round(out.price[id]); sum += p; if (/^house/.test(id)) house += p;
    console.log(id.padEnd(10), clock(out.want[i]).padStart(6), clock(out.times[i]).padStart(6), String(p).padStart(7)); });
  console.log('total ' + sum + ', house ' + house + ' (' + Math.round(100 * house / sum) + '%)');
}
module.exports = { tune };

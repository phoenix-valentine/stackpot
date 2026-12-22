/* ==========================================================================
 * tools/econ-v2/tune.js — finds prices that put every purchase at a wanted time.
 *
 *   node tools/econ-v2/tune.js            prints a price for every pad and house part
 *
 * How: SCHEDULE below says when the sensible bot should buy each thing. The bot
 * is made to buy in exactly that order; after each batch of games every price
 * is moved by (wanted wait / measured wait) until the times fit. The result is
 * rounded by hand and written into tuned() in config.js; run.js then checks it
 * with the plain "cheapest first" bot.
 * ========================================================================== */
'use strict';

const CFG = require('./config.js');
const { run } = require('./sim.js');

// id, wanted time (m:ss). Order = the order of the list.
const SCHEDULE = CFG.SCHEDULE;

const sec = s => { const p = s.split(':'); return +p[0] * 60 + +p[1]; };
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const med = a => { const s = a.filter(x => x >= 0).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : -1; };

function tune(base, schedule, rounds, seeds) {
  const order = schedule.map(r => r[0]), want = schedule.map(r => sec(r[1]));
  const cfg = base();
  const price = {};
  cfg.pads.forEach(p => { price[p.id] = p.price * 0.5; });
  cfg.house.forEach((p, i) => { price['house' + (i + 1)] = p * 0.5; });
  let times = [];
  for (let r = 0; r < rounds; r++) {
    cfg.pads.forEach(p => { p.price = Math.max(1, Math.round(price[p.id])); });
    cfg.house = cfg.house.map((p, i) => Math.max(1, Math.round(price['house' + (i + 1)])));
    const R = []; for (let s = 0; s < seeds; s++) R.push(run(cfg, 5000 + s * 31, { prefer: order }, 60));
    times = order.map(id => med(R.map(m => m.bought[id] == null ? -1 : m.bought[id])));
    for (let i = 0; i < order.length; i++) {
      if (times[i] < 0) { price[order[i]] *= 0.7; continue; }
      const got = times[i] - (i ? times[i - 1] : 0), aim = want[i] - (i ? want[i - 1] : 0);
      // the wait for one thing also carries the error of everything before it: correct both gently
      const k = Math.pow(aim / Math.max(1, got), 0.6) * Math.pow(want[i] / Math.max(1, times[i]), 0.6);
      price[order[i]] *= Math.min(1.5, Math.max(0.67, k));
    }
  }
  return { order, want, times, price, cfg };
}

if (require.main === module) {
  const heart = process.argv.includes('heart');
  const wild = process.argv.includes('wild');
  const out = tune(wild ? CFG.wild : heart ? CFG.heart : CFG.tuned, (heart || wild) ? CFG.SCHEDULE_HEART : SCHEDULE, 40, 30);
  let sum = 0, house = 0;
  console.log('id          wanted  got    price');
  out.order.forEach((id, i) => { const p = Math.round(out.price[id]); sum += p; if (/^house/.test(id)) house += p;
    console.log(id.padEnd(11), clock(out.want[i]).padStart(6), clock(out.times[i]).padStart(6), String(p).padStart(7)); });
  console.log('total ' + sum + ', house ' + house + ' (' + Math.round(100 * house / sum) + '%)');
}

module.exports = { tune };

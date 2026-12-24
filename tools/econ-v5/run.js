/* tools/econ-v5/run.js — plays many seeds of the v5 model and prints the tables.
 *   node tools/econ-v5/run.js [seeds=200]            timeline, stand, limits, growth, each pad, other ways to play */
'use strict';
const CFG = require('./config.js');
const { run, createState, step, check } = require('./sim.js');
const args = process.argv.slice(2);
const SEEDS = +((args.find(a => a.startsWith('seeds=')) || 'seeds=200').slice(6));
const clock = s => s < 0 || s == null || isNaN(s) ? '  --' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const pct = (a, p) => { const s = a.filter(x => x != null && x >= 0).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -1; };
const med = a => pct(a, 0.5), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const play = (cfg, bot, seeds, maxMin) => { const out = []; for (let i = 0; i < (seeds || SEEDS); i++) out.push(run(cfg, 1000 + i * 37, bot, maxMin || 60)); return out; };
const fin = R => clock(med(R.map(m => m.finish))) + '  (' + clock(pct(R.map(m => m.finish), 0.1)) + ' to ' + clock(pct(R.map(m => m.finish), 0.9)) + (R.some(m => m.finish < 0) ? ', unfinished ' + R.filter(m => m.finish < 0).length : '') + ')';

const cfg = CFG.v5(), R = play(cfg, {}), C = play(cfg, { careless: true });
console.log('=== ' + cfg.name + '  (' + SEEDS + ' seeds; median, 10th to 90th percentile)');
const row = (name, get) => { const a = R.map(get); console.log('  ' + name.padEnd(24) + clock(med(a)).padStart(6) + '   ' + clock(pct(a, 0.1)).padStart(6) + ' to ' + clock(pct(a, 0.9)).padStart(6)); };
row('first sale', m => m.firstSale); row('first upgrade', m => m.firstUpgrade); row('first jackpot', m => m.firstJackpot);
['Foundation', 'Ground floor', 'Windows and porch', 'Upper floor', 'Upper walls', 'Roof', 'Home (finished)'].forEach((n, k) => row('part ' + (k + 1) + ' ' + n, m => m.parts[k]));
row('Lever Cat', m => m.bought.lever); row('Cashier Cat', m => m.bought.cashier); row('Lucky Cat', m => m.bought.lucky);
row('longest wait', m => m.maxGap);
console.log('  careless bot finishes ' + fin(C));
const first = med(R.map(m => m.perMin[0] || 0)), last = med(R.map(m => m.perMin[Math.floor(m.minutes) - 1] || 0));
console.log('  coins per minute: first minute ' + first + ', last whole minute ' + last + '  = x' + (last / Math.max(1, first)).toFixed(0));
const f = g => mean(R.map(g)), share = g => Math.round(100 * f(m => g(m) / (m.minutes * 60))) + '%';
console.log('  stand empty ' + share(m => m.standEmpty) + ' (with a customer waiting ' + share(m => m.waiting) + '), full ' + share(m => m.standFull) + '; tree paused ' + share(m => m.paused) +
  '; fruit carried by the player ' + Math.round(100 * f(m => m.carried.player / (m.carried.player + m.carried.cat))) + '%');
console.log('  what holds income back: grow ' + share(m => m.limit.grow) + ', carry ' + share(m => m.limit.carry) + ', sell ' + share(m => m.limit.sell));
let line = '    by 3 minutes: ';
for (let b = 0; b < 12; b++) { const g = k => R.reduce((s, m) => s + ((m.limitMin[b] || {})[k] || 0), 0), t = g('grow') + g('carry') + g('sell'); if (t < 60 * R.length) break; line += (b * 3) + '\': ' + Math.round(100 * g('grow') / t) + '/' + Math.round(100 * g('carry') / t) + '/' + Math.round(100 * g('sell') / t) + '  '; }
console.log(line + '(grow/carry/sell)');
console.log('  per game: ' + f(m => m.spins).toFixed(0) + ' spins, ' + f(m => m.jackpots).toFixed(1) + ' jackpots, coins earned ' + f(m => m.earned).toFixed(0));
let pm = '  coins per minute (median): '; for (let k = 0; k < 40; k++) { const a = R.filter(m => m.minutes > k + 1).map(m => m.perMin[k] || 0); if (a.length < R.length / 2) break; pm += med(a) + ' '; } console.log(pm);
const ids = Object.keys(R[0].bought), order = ids.map(id => [id, med(R.map(m => m.bought[id] == null ? -1 : m.bought[id]))]).sort((a, b) => a[1] - b[1]);
console.log('  bought (median): ' + order.map(o => o[0] + ' ' + clock(o[1])).join(', '));

console.log('\n=== what each pad changes at once (the yard frozen as it is when the bot buys the pad; coins per minute over 6 minutes)');
const ord = order.map(o => o[0]), income = start => mean(play(CFG.v5(), { start, frozen: true }, 80, 7).map(m => mean(m.perMin.slice(1, 7))));
for (let k = 0; k < ord.length; k++) {
  if (/^house/.test(ord[k])) continue;
  const prefix = ord.slice(0, k), inc0 = income(prefix), d = income(prefix.concat([ord[k]])) - inc0;
  console.log('  ' + ord[k].padEnd(11) + (inc0.toFixed(0) + ' coins/min').padStart(16) + '   ' + ((d >= 0 ? '+' : '') + (100 * d / inc0).toFixed(0) + '%').padStart(5));
}
console.log('\n=== other ways to play');
const show = (label, bot, edit, seeds, maxMin) => { const c = CFG.v5(); if (edit) edit(c); const Q = play(c, bot, seeds || 80, maxMin || 150); console.log('  ' + label.padEnd(48) + fin(Q) + '  longest wait ' + clock(med(Q.map(m => m.maxGap)))); };
show('cheapest first (the bot)', {}); show('random open pad or part', { strategy: 'random' }); show('most expensive it can pay', { strategy: 'priciest' });
show('reads the yard', { strategy: 'smart' }); show('always the house part first', { strategy: 'houseFirst' }, null, 30);
show('house first, with the rule "one new thing first"', { strategy: 'houseFirst' }, c => { c.houseNeeds = 1; }, 30);
show('never buys the Lever Cat', { never: { lever: true } }); show('never buys the Cashier Cat', { never: { cashier: true } }); show('never buys the Lucky Cat', { never: { lucky: true } });
show('never buys Boots, Signboard, Backpacks', { never: { boots: true, sign: true, backpacks: true } });
show('ground limit 40/80/150 as before', {}, c => { c.groundCap = [40, 80, 150]; });
show('customers do not follow the stand', {}, c => { c.follow = false; });
let bad = [];
for (let s = 0; s < 20; s++) { const S = createState(CFG.v5(), 77 + s, { careless: s % 2 === 1 }); while (!S.done && S.t < 3600) { step(S); if (S.n % 150 === 0) bad = bad.concat(check(S)); } bad = bad.concat(check(S)); }
if (JSON.stringify(run(CFG.v5(), 5, {}, 60)) !== JSON.stringify(run(CFG.v5(), 5, {}, 60))) bad.push('same seed gave two different games');
console.log('  self-check: ' + (bad.length ? bad.length + ' problems, first: ' + bad[0] : 'same seed same game; no fruit lost or doubled in 20 games'));

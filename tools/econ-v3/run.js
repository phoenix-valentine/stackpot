/* ==========================================================================
 * tools/econ-v3/run.js — plays many seeds of the v3 model and prints the tables.
 *   node tools/econ-v3/run.js                  timeline, which stage limits income, growth
 *   node tools/econ-v3/run.js worth            what every pad, kitten and special pad is worth
 *   node tools/econ-v3/run.js traps            other ways to play, luck, each switch off
 *   node tools/econ-v3/run.js first            the fixed first game
 *   node tools/econ-v3/run.js all seeds=200
 * ========================================================================== */
'use strict';
const CFG = require('./config.js');
const { run, createState, step, check } = require('./sim.js');
const args = process.argv.slice(2);
const want = k => args.includes(k) || args.includes('all');
const SEEDS = +((args.find(a => a.startsWith('seeds=')) || 'seeds=100').slice(6));
const clock = s => s < 0 || s == null || isNaN(s) ? '  --' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const pct = (a, p) => { const s = a.filter(x => x != null && x >= 0).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -1; };
const med = a => pct(a, 0.5), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const play = (cfg, bot, seeds, maxMin) => { const out = []; for (let i = 0; i < (seeds || SEEDS); i++) out.push(run(cfg, 1000 + i * 37, bot, maxMin || 60)); return out; };
const fin = R => clock(med(R.map(m => m.finish))) + '  (' + clock(pct(R.map(m => m.finish), 0.1)) + ' to ' + clock(pct(R.map(m => m.finish), 0.9)) + (R.some(m => m.finish < 0) ? ', unfinished ' + R.filter(m => m.finish < 0).length : '') + ')';
const signed = d => (d >= 0 ? '+' : '-') + clock(Math.abs(d));

function timeline(cfg) {
  const R = play(cfg, {}), C = play(cfg, { careless: true });
  console.log('=== ' + cfg.name + '  (' + SEEDS + ' seeds; median, 10th to 90th percentile)');
  const row = (name, get) => { const a = R.map(get); console.log('  ' + name.padEnd(22) + clock(med(a)).padStart(6) + '   ' + clock(pct(a, 0.1)).padStart(6) + ' to ' + clock(pct(a, 0.9)).padStart(6)); };
  row('first sale', m => m.firstSale); row('first upgrade', m => m.firstUpgrade); row('first jackpot', m => m.firstJackpot);
  ['Foundation', 'Ground floor', 'Windows and porch', 'Upper floor', 'Upper walls', 'Roof', 'Home (finished)'].forEach((n, k) => row('part ' + (k + 1) + ' ' + n, m => m.parts[k]));
  for (let k = 0; k < cfg.beds; k++) row('kitten ' + (k + 1), m => m.kittens[k]);
  row('longest wait', m => m.maxGap);
  console.log('  careless bot finishes ' + fin(C));
  const first = med(R.map(m => m.perMin[0] || 0)), last = med(R.map(m => m.perMin[Math.floor(m.minutes) - 1] || 0));
  console.log('  coins per minute: first minute ' + first + ', last whole minute ' + last + '  = x' + (last / Math.max(1, first)).toFixed(0));
  const f = g => mean(R.map(g)), share = g => Math.round(100 * f(m => g(m) / (m.minutes * 60))) + '%';
  console.log('  stand empty ' + share(m => m.standEmpty) + ' of the time (with a customer waiting ' + share(m => m.waiting) + '), full ' + share(m => m.standFull) + '; tree paused ' + share(m => m.paused) +
    '; fruit carried by the player ' + Math.round(100 * f(m => m.carried.player / (m.carried.player + m.carried.cat))) + '%');
  console.log('  what holds income back: grow ' + share(m => m.limit.grow) + ', carry ' + share(m => m.limit.carry) + ', sell ' + share(m => m.limit.sell));
  let line = '    by 3 minutes: ';
  for (let b = 0; b < 12; b++) { const g = k => R.reduce((s, m) => s + ((m.limitMin[b] || {})[k] || 0), 0), t = g('grow') + g('carry') + g('sell'); if (t < 60 * R.length) break;
    line += (b * 3) + '\': ' + Math.round(100 * g('grow') / t) + '/' + Math.round(100 * g('carry') / t) + '/' + Math.round(100 * g('sell') / t) + '  '; }
  console.log(line + '(grow/carry/sell)');
  console.log('  per game: ' + f(m => m.spins).toFixed(0) + ' spins, ' + f(m => m.jackpots).toFixed(1) + ' jackpots, coins earned ' + f(m => m.earned).toFixed(0) + ', left over ' + f(m => m.leftover).toFixed(0) +
    '; coins from: sales ' + Math.round(100 * f(m => m.bySource.sales) / f(m => m.earned)) + '%, Giant Fruit ' + Math.round(100 * f(m => m.bySource.giant) / f(m => m.earned)) + '%, special customer ' + Math.round(100 * f(m => m.bySource.special) / f(m => m.earned)) + '%');
  let pm = '  coins per minute (median): '; for (let k = 0; k < 40; k++) { const a = R.filter(m => m.minutes > k + 1).map(m => m.perMin[k] || 0); if (a.length < R.length / 2) break; pm += med(a) + ' '; }
  console.log(pm);
  const ids = Object.keys(R[0].bought);
  console.log('  bought (median): ' + ids.map(id => [id, med(R.map(m => m.bought[id] == null ? -1 : m.bought[id]))]).sort((a, b) => a[1] - b[1]).map(o => o[0] + ' ' + clock(o[1])).join(', '));
  return R;
}

function worth(base) {
  const n = Math.max(SEEDS, 2000);
  const R = play(base(), {}, n), ref = med(R.map(m => m.finish));
  console.log('\n=== what each thing is worth (' + n + ' games; the house is finished this much later without it)');
  console.log('  core pads, never bought:');
  const lines = { 'New Fruits 1-4': /^fruits/, 'Bigger Basket 1-2': /^basket/, 'Bushier Tree 1-2': /^bush/, 'Bigger Stand 1-2': /^stand/, 'Oiled Reels 1-2': /^reels/, 'Second Counter': /^counter/,
    'New Fruits 4': /^fruits4/, 'Bigger Basket 2': /^basket2/, 'Bushier Tree 2': /^bush2/, 'Bigger Stand 2': /^stand2/, 'Oiled Reels 2': /^reels2/, 'all five kittens': /^bed/, 'kittens 4 and 5': /^bed[45]/, 'all six special pads': /^sp/ };
  const rows = [];
  for (const k in lines) { const never = {}; base().items.forEach(r => { if (lines[k].test(r[0])) never[r[0]] = true; }); const Q = play(base(), { never }, 60, 120); rows.push([k, med(Q.map(m => m.finish)) - ref]); }
  rows.sort((a, b) => b[1] - a[1]).forEach(r => console.log('    ' + r[0].padEnd(22) + signed(r[1])));
  const by = (label, list, has) => {
    console.log('  ' + label);
    const out = list.map(id => { const a = R.filter(m => has(m, id)).map(m => m.finish), b = R.filter(m => !has(m, id)).map(m => m.finish); return [id, mean(b) - mean(a), a.length]; });
    out.sort((x, y) => y[1] - x[1]).forEach(r => console.log('    ' + r[0].padEnd(22) + signed(r[1]) + '   (in ' + r[2] + ' games)'));
  };
  by('kittens (games without it minus games with it, the bot hires by chance):', Object.keys(base().cats), (m, id) => m.hired.indexOf(id) >= 0);
  by('special pads (same):', [].concat.apply([], base().specials), (m, id) => m.took.indexOf(id) >= 0);
}

function felt(base) {
  console.log('\n=== what each pad changes at once (the yard frozen as it is when the pad appears; coins per minute over 6 minutes, 80 games)');
  const R = play(base(), {}, 40);
  const order = Object.keys(R[0].bought).map(id => [id, med(R.map(m => m.bought[id] == null ? -1 : m.bought[id]))]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
  const price = {}; base().items.forEach(r => { price[r[0]] = r[4]; });
  const income = (start, bot) => mean(play(base(), Object.assign({ start, frozen: true }, bot || {}), 80, 7).map(m => mean(m.perMin.slice(1, 7))));
  let from = 0;
  for (let k = 0; k <= order.length; k++) {
    if (k < order.length && !/^house/.test(order[k])) continue;
    const prefix = order.slice(0, from), group = order.slice(from, k), inc0 = income(prefix);
    if (group.length) console.log('  after ' + (prefix.length ? prefix[prefix.length - 1] : 'the start') + ': ' + inc0.toFixed(0) + ' coins/min');
    const line = (label, d) => console.log('    ' + label.padEnd(12) + ((d >= 0 ? '+' : '') + (100 * d / inc0).toFixed(0)).padStart(4) + '%');
    for (const id of group) {
      if (/^sp.b$/.test(id)) continue;
      if (/^sp.a$/.test(id)) { for (const sid of base().specials[+id[2] - 1]) line(sid, income(prefix.concat([id]), { specials: [sid] }) - inc0); continue; }
      if (/^bed/.test(id)) continue;
      line(id, income(prefix.concat([id])) - inc0);
    }
    from = k + 1;
  }
}

function traps(base) {
  console.log('\n=== other ways to play');
  const show = (label, bot, edit, seeds) => { const c = base(); if (edit) edit(c); const R = play(c, bot, seeds || 80, 120); console.log('  ' + label.padEnd(46) + fin(R) + '  longest wait ' + clock(med(R.map(m => m.maxGap)))); return R; };
  show('cheapest first (the bot of 5.5)', {});
  show('random open pad or part', { strategy: 'random' });
  show('most expensive it can pay', { strategy: 'priciest' });
  show('reads the yard: buys for the stage that is stuck', { strategy: 'smart' });
  show('always the house part first', { strategy: 'houseFirst' }, null, 30);
  show('hires carriers whenever it can', { kittens: 'carriers' });
  show('hires specialists whenever it can', { kittens: 'specialists' });
  show('never hires the Lever Cat', { kittens: ['biscuit', 'pepper', 'mochi', 'pip', 'pounce', 'penny', 'lucky', 'honey', 'sprout', 'gizmo'] });
  show('never answers the Lever Cat call', { answerCalls: false });
  show('never fetches the Giant Fruit', { fetchGiant: false });
  console.log('  switches:');
  show('  all three special pads of a group can be bought', {}, c => { c.pickTwo = false; c.items.push(['sp1c', 2, 'special', 0, c.items.find(r => r[0] === 'sp1b')[4], 'P_PLAYER'], ['sp2c', 4, 'special', 1, c.items.find(r => r[0] === 'sp2b')[4], 'P_STAND'], ['sp3c', 6, 'special', 2, c.items.find(r => r[0] === 'sp3b')[4], 'P_PLAYER']); });
  show('  customers do not follow the stand', {}, c => { c.follow = false; });
  show('  golden jackpots off', {}, c => { c.goldenJackpot = false; });
  show('  sticky reels off', {}, c => { c.sticky.on = false; });
  show('  Giant Fruit off', {}, c => { c.giant.on = false; });
  show('  pot off', {}, c => { c.pot.on = false; });
  show('  special customer off', {}, c => { c.special.on = false; });
  show('  all five off', {}, c => { c.goldenJackpot = c.sticky.on = c.giant.on = c.pot.on = c.special.on = false; });
  const R = play(base(), {}, 400), f = R.map(m => m.finish);
  console.log('  luck and draw over 400 games: fastest ' + clock(pct(f, 0)) + ', 10% ' + clock(pct(f, 0.1)) + ', median ' + clock(med(f)) + ', 90% ' + clock(pct(f, 0.9)) + ', slowest ' + clock(pct(f, 0.999)));
  let bad = [];
  for (let s = 0; s < 20; s++) { const S = createState(base(), 77 + s, { careless: s % 2 === 1 }); while (!S.done && S.t < 3600) { step(S); if (S.n % 150 === 0) bad = bad.concat(check(S)); } bad = bad.concat(check(S)); }
  if (JSON.stringify(run(base(), 5, {}, 60)) !== JSON.stringify(run(base(), 5, {}, 60))) bad.push('same seed gave two different games');
  console.log('  self-check: ' + (bad.length ? bad.length + ' problems, first: ' + bad[0] : 'same seed same game; no fruit lost or doubled in 20 games'));
}

if (require.main === module) {
  if (args.includes('first')) { timeline(CFG.firstGame()); return; }
  timeline(CFG.v3());
  if (want('worth')) worth(CFG.v3);
  if (want('felt')) felt(CFG.v3);
  if (want('traps')) traps(CFG.v3);
}
module.exports = { play, timeline, worth, traps };

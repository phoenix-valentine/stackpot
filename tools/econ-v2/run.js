/* ==========================================================================
 * tools/econ-v2/run.js — plays many seeds and prints the tables.
 *
 *   node tools/econ-v2/run.js                 the tuned proposal: timeline, growth, checks
 *   node tools/econ-v2/run.js gdd             the same for the GDD's first guesses
 *   node tools/econ-v2/run.js v1              the first prototype's rules (calibration)
 *   node tools/econ-v2/run.js nomove          tuned prices with the GDD's pad groups unchanged
 *   node tools/econ-v2/run.js tuned switches  each TRY feature off: how much it changes
 *   node tools/econ-v2/run.js tuned traps     other buying orders, luck, what each pad is worth
 *   node tools/econ-v2/run.js tuned worth     what each pad adds at the moment it is offered
 *   node tools/econ-v2/run.js tuned check     the model's self-test (same seed same game, nothing lost)
 *   node tools/econ-v2/run.js tuned all       everything
 *   ... seeds=200                             number of seeds (default 100)
 * ========================================================================== */
'use strict';

const CFG = require('./config.js');
const { run } = require('./sim.js');

const args = process.argv.slice(2);
const preset = ['gdd', 'v1', 'nomove', 'heart', 'wild', 'tuned'].find(a => args.includes(a)) || 'tuned';
const want = k => args.includes(k) || args.includes('all');
const SEEDS = +((args.find(a => a.startsWith('seeds=')) || 'seeds=100').slice(6));

// ------------------------------------------------------------------ helpers
const clock = s => s < 0 || s == null || isNaN(s) ? '  --' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const sorted = a => a.slice().sort((x, y) => x - y);
const pct = (a, p) => { const s = sorted(a.filter(x => x != null && x >= 0)); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : -1; };
const med = a => pct(a, 0.5);
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pad = (s, n) => String(s).padStart(n);

function play(cfg, bot, seeds, maxMin) {
  const out = [];
  for (let i = 0; i < (seeds || SEEDS); i++) out.push(run(cfg, 1000 + i * 37, bot, maxMin || 60));
  return out;
}
/** Median coins per minute in the first minute and in the last whole minute before the end. */
function growth(R) {
  const first = med(R.map(m => m.perMin[0] || 0));
  const last = med(R.map(m => { const k = Math.floor(m.minutes) - 1; return m.perMin[k] || 0; }));
  return { first, last, x: last / Math.max(1, first) };
}
const finishLine = R => clock(med(R.map(m => m.finish))) + '  (' + clock(pct(R.map(m => m.finish), 0.1)) + ' to ' + clock(pct(R.map(m => m.finish), 0.9)) +
  ', unfinished ' + R.filter(m => m.finish < 0).length + ')';

function timeline(cfg, label) {
  const R = play(cfg, {}), C = play(cfg, { careless: true });
  console.log('\n=== ' + cfg.name + (label ? ' — ' + label : '') + '  (' + SEEDS + ' seeds; median, and 10th to 90th percentile)');
  const row = (name, get, target) => { const a = R.map(get); console.log('  ' + name.padEnd(22) + pad(clock(med(a)), 6) + '   ' + pad(clock(pct(a, 0.1)), 6) + ' to ' + pad(clock(pct(a, 0.9)), 6) + (target ? '    target ' + target : '')); };
  row('first sale', m => m.firstSale, 'by 0:20');
  row('first upgrade', m => m.firstUpgrade, 'by 0:45');
  row('first jackpot', m => m.firstJackpot, 'by 1:15');
  const names = ['Foundation', 'Ground floor', 'Windows and porch', 'Upper floor', 'Upper walls', 'Roof', 'Home (finished)'];
  const targets = ['about 1:45', 'about 4:30', '', 'about 10:30', '', 'about 16:30', '17:00 to 23:00'];
  for (let k = 0; k < cfg.house.length; k++) row('part ' + (k + 1) + ' ' + names[k], m => m.parts[k], targets[k]);
  if (!cfg.house.length) row('Golden Tree', m => m.finish, 'real v1 bot: 10:57');
  for (let k = 0; k < 6; k++) row('kitten ' + (k + 1), m => m.kittens[k], k === 0 ? '2:00 to 3:30' : k === 1 ? 'by 6:30' : '');
  row('longest wait', m => m.maxGap, 'at most 1:30');
  console.log('  careless bot finishes ' + finishLine(C) + '    target by 30:00');
  const g = growth(R);
  console.log('  coins per minute: first minute ' + g.first + ', last minute ' + g.last + '  = x' + g.x.toFixed(1) + '    target x40');
  // what the yard looked like
  const f = get => mean(R.map(get));
  console.log('  per game: ' + f(m => m.spins).toFixed(0) + ' spins (' + (100 * f(m => m.spinsBy.cat / m.spins)).toFixed(0) + '% by the cat), ' +
    f(m => m.jackpots).toFixed(1) + ' jackpots, coins earned ' + f(m => m.earned).toFixed(0) + ', left over ' + f(m => m.leftover).toFixed(0));
  console.log('  tree paused by the ground limit ' + (100 * f(m => m.paused / (m.minutes * 60))).toFixed(0) + '% of the time; stand full ' +
    (100 * f(m => m.standFull / (m.minutes * 60))).toFixed(0) + '%, empty ' + (100 * f(m => m.standEmpty / (m.minutes * 60))).toFixed(0) +
    '%; fruit carried by the player ' + (100 * f(m => m.carried.player / (m.carried.player + m.carried.cat))).toFixed(0) + '%');
  console.log('  Lever Cat calls per game ' + f(m => m.calls).toFixed(1) + ', answered ' + f(m => m.callsAnswered).toFixed(1) + ', tree time spent waiting on calls ' + f(m => m.callWait).toFixed(0) + ' s');
  const src = ['std', 'pair', 'sticky', 'jackpot', 'pot', 'giant'], tot = f(m => src.reduce((s, k) => s + m.made[k], 0));
  console.log('  value made by the tree: ' + src.map(k => k + ' ' + (100 * f(m => m.made[k]) / tot).toFixed(0) + '%').join(', '));
  console.log('  coins by source: ' + ['sales', 'giant', 'special'].map(k => k + ' ' + (100 * f(m => m.bySource[k]) / f(m => m.earned)).toFixed(0) + '%').join(', '));
  let line = '  coins per minute (median): ';
  for (let k = 0; k < 40; k++) { const a = R.filter(m => m.minutes > k + 1).map(m => m.perMin[k] || 0); if (a.length < R.length / 2) break; line += med(a) + ' '; }
  console.log(line);
  // buying order of the median game
  const ids = Object.keys(R[0].bought);
  const order = ids.map(id => [id, med(R.map(m => m.bought[id] == null ? -1 : m.bought[id]))]).sort((a, b) => a[1] - b[1]);
  console.log('  bought (median time): ' + order.map(o => o[0] + ' ' + clock(o[1])).join(', '));
  return R;
}

function switches(base) {
  console.log('\n=== each TRY feature switched off (' + base().name + ', same prices; sensible bot)');
  const ref = play(base(), {}), refT = med(ref.map(m => m.finish)), refE = mean(ref.map(m => m.earned / m.minutes));
  console.log('  ' + 'all on'.padEnd(30) + 'finished ' + finishLine(ref) + '   coins/min over the game ' + refE.toFixed(0));
  const offs = {
    'sticky reels off': c => { c.sticky.on = false; },
    'Giant Fruit off': c => { c.giant.on = false; },
    'pot off': c => { c.pot.on = false; },
    'special customer off': c => { c.special.on = false; },
    'dramatic third reel off': c => { c.drama.on = false; },
    'Lever Cat call off': c => { c.call.on = false; },
    'all six off': c => { c.sticky.on = c.giant.on = c.pot.on = c.special.on = c.drama.on = c.call.on = false; }
  };
  for (const k in offs) {
    const c = base(); offs[k](c);
    const R = play(c, {}), t = med(R.map(m => m.finish));
    // income effect measured where it is not blurred by buying later: coins earned up to the reference finish time
    const upTo = Math.floor(refT / 60), sum = m => m.perMin.slice(0, upTo).reduce((x, y) => x + y, 0);
    const d = mean(R.map(sum)) / mean(ref.map(sum)) - 1;
    console.log('  ' + k.padEnd(30) + 'finished ' + finishLine(R) + '   coins in the first ' + upTo + ' min ' + (d >= 0 ? '+' : '') + (100 * d).toFixed(0) + '%');
  }
}

function traps(base) {
  console.log('\n=== looking for traps (' + base().name + ')');
  const show = (label, bot, cfgEdit) => { const c = base(); if (cfgEdit) cfgEdit(c); const R = play(c, bot, Math.min(SEEDS, 60), 90); console.log('  ' + label.padEnd(44) + finishLine(R) + '  longest wait ' + clock(med(R.map(m => m.maxGap)))); return R; };
  const ref = show('cheapest first (the GDD bot)', {});
  show('random open pad or part, any order', { strategy: 'random' });
  show('most expensive it can pay', { strategy: 'priciest' });
  show('always saves for the house part first', { strategy: 'houseFirst' });
  show('room 2: Hauler 2 before Lever Cat', { prefer: ['hauler2'] });
  show('rooms: every hauler before Lever/Cashier', { prefer: ['hauler2', 'hauler3', 'hauler4'] });
  show('rooms: Lever, Cashier, then haulers', { prefer: ['lever', 'cashier'] });
  show('never answers the Lever Cat call', { answerCalls: false });
  show('never fetches the Giant Fruit', { fetchGiant: false });
  show('special customer takes only what is there', {}, c => { c.special.staysUntilFull = false; });
  console.log('\n  what one pad is worth: the house is finished this much later if the pad is never bought');
  const refT = med(ref.map(m => m.finish));
  const ids = base().pads.map(p => p.id).filter(id => !/^hauler[123]$|^fruits[123]$|^reels[12]$|^stand1$|^bush1$|^basket1$/.test(id));
  const rows = [];
  for (const id of ids) { const R = play(base(), { never: { [id]: true } }, Math.min(SEEDS, 40), 90); rows.push([id, med(R.map(m => m.finish)) - refT]); }
  // pads with later levels: skip the whole line from that level on
  const lines = { 'all haulers': /^hauler/, 'haulers 2-4': /^hauler[234]/, 'New Fruits 1-4': /^fruits/, 'Oiled Reels 1-3': /^reels/, 'Bigger Stand 1-2': /^stand/, 'Bushier Tree 1-2': /^bush/, 'Bigger Basket 1-2': /^basket/ };
  for (const k in lines) { const never = {}; base().pads.forEach(p => { if (lines[k].test(p.id)) never[p.id] = true; }); const R = play(base(), { never }, Math.min(SEEDS, 40), 90); rows.push([k, med(R.map(m => m.finish)) - refT]); }
  rows.sort((a, b) => b[1] - a[1]);
  for (const r of rows) console.log('    ' + r[0].padEnd(20) + (r[1] >= 0 ? '+' : '-') + clock(Math.abs(r[1])));
  // luck
  const R = play(base(), {}, Math.max(SEEDS, 300));
  const fin = R.map(m => m.finish), share = m => (m.made.jackpot + m.made.sticky * 0 + m.made.giant) / (m.made.std + m.made.pair + m.made.sticky + m.made.jackpot + m.made.pot + m.made.giant);
  console.log('\n  luck over ' + R.length + ' seeds: finished fastest ' + clock(pct(fin, 0)) + ', 10% ' + clock(pct(fin, 0.1)) + ', median ' + clock(med(fin)) + ', 90% ' + clock(pct(fin, 0.9)) + ', slowest ' + clock(pct(fin, 0.999)));
  console.log('  jackpots per game: ' + pct(R.map(m => m.jackpots), 0.1) + ' to ' + pct(R.map(m => m.jackpots), 0.9) + ' (10% to 90%); epic or legendary jackpots per game: mean ' + mean(R.map(m => m.jackpotsByRarity[3] + m.jackpotsByRarity[4])).toFixed(2));
  console.log('  share of the tree\'s value that comes from jackpot showers and giants: mean ' + (100 * mean(R.map(share))).toFixed(0) + '%, 10% to 90% of seeds ' + (100 * pct(R.map(share), 0.1)).toFixed(0) + '% to ' + (100 * pct(R.map(share), 0.9)).toFixed(0) + '%');
}

/**
 * What each pad adds at the moment it is offered. The yard is frozen in the state the cheapest-first
 * bot has when a group appears (nothing more is bought), plays 8 minutes, and coins per minute are
 * compared with and without one more pad. Payback = price / extra coins per minute.
 */
function worth(base) {
  console.log('\n=== what each pad adds when it is offered (' + base().name + '; frozen yard, 8 minutes, 120 seeds)');
  const R = play(base(), {}, 30), cfg0 = base();
  const order = Object.keys(R[0].bought).map(id => [id, med(R.map(m => m.bought[id] == null ? -1 : m.bought[id]))]).sort((a, b) => a[1] - b[1]).map(o => o[0]);
  const price = {}; cfg0.pads.forEach(p => { price[p.id] = p.price; });
  const income = start => mean(play(base(), { start, frozen: true }, 120, 8).map(m => mean(m.perMin.slice(1, 8))));
  let from = 0;
  for (let k = 0; k <= order.length; k++) {
    if (k < order.length && !/^house/.test(order[k])) continue;
    const prefix = order.slice(0, from), group = order.slice(from, k), inc0 = income(prefix);
    if (group.length) console.log('  after ' + (prefix.length ? prefix[prefix.length - 1] : 'the start') + ': ' + inc0.toFixed(0) + ' coins/min');
    for (const id of group) {
      const d = income(prefix.concat([id])) - inc0;
      console.log('    ' + id.padEnd(11) + pad(price[id], 6) + ' coins   ' + (d >= 0 ? '+' : '') + (100 * d / inc0).toFixed(0).padStart(3) + '%   pays back in ' + (d > 0.5 ? clock(price[id] / d * 60) : 'never'));
    }
    from = k + 1;
  }
}

// --------------------------------------------------------------------- main
/** The model's own honesty test: same seed same game, and no fruit or coin lost or doubled. */
function selfCheck(base) {
  const { createState, step, check } = require('./sim.js');
  let bad = [];
  for (let s = 0; s < 20; s++) {
    const S = createState(base(), 77 + s, { careless: s % 2 === 1 });
    while (!S.done && S.t < 3600) { step(S); if (S.n % 150 === 0) bad = bad.concat(check(S)); }
    bad = bad.concat(check(S));
  }
  const a = JSON.stringify(run(base(), 5, {}, 60)), b = JSON.stringify(run(base(), 5, {}, 60));
  if (a !== b) bad.push('same seed gave two different games');
  console.log('\n=== self-check: ' + (bad.length ? bad.length + ' problems, first: ' + bad[0] : 'same seed same game; no fruit or coin lost or doubled in 20 games'));
}

if (require.main === module) {
  const t0 = Date.now();
  const base = CFG[preset];
  timeline(base());
  if (want('switches')) switches(base);
  if (want('traps')) traps(base);
  if (want('worth')) worth(base);
  if (want('check')) selfCheck(base);
  console.log('\n(' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
}

module.exports = { play, timeline, switches, traps, worth, growth, med, pct, mean, clock };

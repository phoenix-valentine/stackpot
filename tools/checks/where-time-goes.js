// What does a bot game of the FIRST prototype really look like, minute by minute?
const FTS = require(process.argv[2] + '/test/load.js')();
const C = FTS.CONFIG;
const seeds = [1037, 1111, 1222, 1333, 1444];
const acc = { steps: 0, stockEmpty: 0, standFull: 0, paused: 0, onSpot: 0, still: 0, emptyWalk: 0, custWait: 0, custN: 0 };
const per3 = [];   // per 3-minute block
const jack = [];   // seconds until the ground is back to its pre-jackpot level
let spins = { std: 0, pair: 0, jackpot: 0 }, byPlayer = 0, byCat = 0;
for (const seed of seeds) {
  const s = FTS.Sim.create({ seed }), b = FTS.Bot.create({ seed }), v = { x: 0, y: 0 };
  let pend = [];
  for (let i = 0; i < 60 * 60 * 11 && !s.finale.started; i++) {
    FTS.Bot.move(b, s, v);
    const before = s.tree.out;
    const evs = FTS.Sim.step(s, v);
    const blk = Math.floor(s.step / (60 * 180));
    const P = per3[blk] || (per3[blk] = { steps: 0, stockEmpty: 0, paused: 0, onSpot: 0, still: 0, emptyWalk: 0, waiting: 0, sales: 0, coins: 0 });
    P.steps++; acc.steps++;
    if (s.stand.stock.length === 0) { P.stockEmpty++; acc.stockEmpty++; }
    if (s.stand.stock.length >= s.eff.storageCap) acc.standFull++;
    if (s.tree.paused) { P.paused++; acc.paused++; }
    if (s.player.onSpot) { P.onSpot++; acc.onSpot++; }
    if (!s.player.moving) { P.still++; acc.still++; }
    if (s.player.moving && s.player.stack.length === 0) { P.emptyWalk++; acc.emptyWalk++; }
    const q = s.counters[0].queue.length + s.counters[1].queue.length;
    P.waiting += q;
    for (const ev of evs) {
      if (ev.t === 'spinResult') { spins[ev.outcome]++; }
      if (ev.t === 'spinStart') { if (ev.by === 'player') byPlayer++; else byCat++; }
      if (ev.t === 'sale') { P.sales++; P.coins += ev.value; }
      if (ev.t === 'jackpot') pend.push({ step: s.step, level: before });
    }
    pend = pend.filter(j => { if (s.step - j.step > 60 && s.tree.out <= j.level) { jack.push((s.step - j.step) / 60); return false; } return s.step - j.step < 60 * 120; });
  }
}
const pc = (a, b) => (100 * a / b).toFixed(0) + '%';
console.log('whole game:  stand empty ' + pc(acc.stockEmpty, acc.steps) + ' · stand full ' + pc(acc.standFull, acc.steps) + ' · tree paused ' + pc(acc.paused, acc.steps) +
  ' · player on the spin spot ' + pc(acc.onSpot, acc.steps) + ' · player standing still ' + pc(acc.still, acc.steps) + ' · walking with an empty head ' + pc(acc.emptyWalk, acc.steps));
per3.forEach((P, i) => console.log('min ' + (i * 3) + '-' + (i * 3 + 3) + ':  stand empty ' + pc(P.stockEmpty, P.steps) + ' · tree paused ' + pc(P.paused, P.steps) + ' · on spot ' + pc(P.onSpot, P.steps) +
  ' · still ' + pc(P.still, P.steps) + ' · empty walk ' + pc(P.emptyWalk, P.steps) + ' · customers waiting (avg) ' + (P.waiting / P.steps).toFixed(1) + ' · coins/min ' + Math.round(P.coins / (P.steps / 3600))));
const tot = spins.standard + spins.pair + spins.jackpot;
console.log('spins: ' + JSON.stringify(spins) + '  by player ' + byPlayer + ', by cat ' + byCat);
jack.sort((a, b) => a - b);
console.log('after a jackpot the extra fruit is cleared in: median ' + (jack[jack.length >> 1] || 0).toFixed(0) + ' s, slow quarter ' + (jack[Math.floor(jack.length * 0.75)] || 0).toFixed(0) + ' s  (' + jack.length + ' jackpots)');

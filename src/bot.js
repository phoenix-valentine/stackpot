/* ==========================================================================
 * src/bot.js  —  FTS.Bot: the test player of GDD §16.
 * Owner: sim agent.   Sim-side file (runs in the browser AND under Node).
 *
 * >>> STUB written by the architect: the API is final, the brain is missing. <<<
 *
 * The bot plays with the same input a person has: one movement vector per
 * step. It READS the state and never changes it. It heads for the first of
 * these that applies (§16):
 *   1 the cheapest open pad, when the balance covers it
 *   2 the coin mat, when coins lie there and would make that pad affordable,
 *     or no pad has opened yet
 *   3 the delivery zone, when the stack is full
 *   4 the spin spot, when the tree is ready for a pull
 *   5 otherwise the nearest ground fruit (if there is none: the spin spot)
 * Careless bot (§14, §17): idles 35 % of the time and buys whatever is cheapest.
 *
 * API
 *   FTS.Bot.create(opts) -> bot          opts: { careless: bool, seed: number }
 *   FTS.Bot.move(bot, state, out) -> out  writes out.x, out.y (length 0..1)
 * The bot object is plain data: { careless, rng, target:{kind,x,y,pad}, idleUntil, ... }.
 * It keeps its OWN generator (bot.rng); it never draws from state.rng.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, RNG = FTS.RNG;

  var Bot = {
    STUB: true,

    create: function (opts) {
      opts = opts || {};
      return {
        careless: !!opts.careless,
        rng: RNG.create(opts.seed != null ? opts.seed : 1),
        target: { kind: 'none', x: 0, y: 0, pad: -1 },   // what it is heading for (shown by ?debug=1)
        idleUntil: 0                                     // careless bot: stands still until this step
      };
    },

    /** Movement vector for this step. Never mutates state. */
    move: function (bot, state, out) {
      out = out || { x: 0, y: 0 };
      // STUB: walk to the spin spot and stay there.
      var s = C.layout.spinSpot, p = state.player;
      bot.target.kind = 'spin'; bot.target.x = s.x; bot.target.y = s.y; bot.target.pad = -1;
      var dx = s.x - p.x, dy = s.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.15) { out.x = 0; out.y = 0; }
      else { out.x = dx / d; out.y = dy / d; }
      void U;
      return out;
    }
  };

  FTS.Bot = Bot;

})(FTS);

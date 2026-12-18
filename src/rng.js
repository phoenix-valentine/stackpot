/* ==========================================================================
 * src/rng.js  —  FTS.RNG: seeded random generator (mulberry32).
 * Owner: architect.  Sim-side file (runs in the browser AND under Node).
 *
 * The generator state is PLAIN DATA: { s: <uint32> }. The simulation keeps its
 * generator in state.rng, so a state is fully described by its own fields and
 * the same seed always gives the same game.
 *
 * Rules
 *  - Only sim.js may draw from state.rng. Never anybody else (the headless
 *    test does not run presentation, so one extra draw would fork the game).
 *  - Presentation code that wants randomness creates its OWN generator with
 *    FTS.RNG.create(seed) or uses Math.random (cosmetic only).
 *  - bot.js keeps its own generator inside the bot object.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var RNG = {
    /** New generator. seed: any number (hashed to a uint32). */
    create: function (seed) {
      var s = (Number(seed) || 0) >>> 0;
      // scramble so that small neighbouring seeds give unrelated streams
      s = (s ^ 0x9e3779b9) >>> 0;
      s = Math.imul(s ^ (s >>> 16), 0x85ebca6b) >>> 0;
      s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35) >>> 0;
      s = (s ^ (s >>> 16)) >>> 0;
      return { s: s };
    },

    /** Float in [0, 1). Advances the generator. */
    next: function (r) {
      var t = (r.s = (r.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },

    /** Integer in [0, n). */
    int: function (r, n) { return Math.floor(RNG.next(r) * n); },

    /** Float in [a, b). */
    range: function (r, a, b) { return a + (b - a) * RNG.next(r); },

    /** true with probability p. */
    chance: function (r, p) { return RNG.next(r) < p; },

    /** Random element of a non-empty array. */
    pick: function (r, arr) { return arr[Math.floor(RNG.next(r) * arr.length)]; },

    /** Index chosen by weight; weights: array of numbers >= 0 (not all 0). */
    weighted: function (r, weights) {
      var total = 0, i;
      for (i = 0; i < weights.length; i++) total += weights[i];
      var x = RNG.next(r) * total;
      for (i = 0; i < weights.length; i++) {
        x -= weights[i];
        if (x < 0) return i;
      }
      return weights.length - 1;
    },

    /** In-place Fisher-Yates shuffle; returns the array. */
    shuffle: function (r, arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(RNG.next(r) * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    },

    /** value * (1 +- frac), e.g. jitter(r, 2.8, 0.2) in [2.24, 3.36). */
    jitter: function (r, value, frac) { return value * (1 + (RNG.next(r) * 2 - 1) * frac); }
  };

  FTS.RNG = RNG;

})(FTS);

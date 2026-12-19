/* ==========================================================================
 * src/audio.js  —  FTS.Audio: all sound, synthesised with the Web Audio API.
 * Owner: audio agent.   Browser-only.
 *
 * audio.js OWNS the event -> sound mapping (CONTRACT G), the pitch ladders,
 * the voice limit and the 40 ms per-name throttle. Other code only
 *   - forwards the sim events:  Audio.onEvents(state, events)   (main.js)
 *   - plays the few presentation-timed sounds: Audio.play(name, opts)
 *
 * How it is built
 *   ENGINE   One "engine" = the node graph on ONE context plus the voice
 *            bookkeeping:   voices -> instance gain -> duck bus | fanfare bus
 *            -> master gain -> DynamicsCompressor -> destination  (GDD §16).
 *            The game has one engine on the real AudioContext. selfTest() and
 *            analyze() build throw-away engines on OfflineAudioContexts and run
 *            the SAME trigger / allocator / recipe code on them.
 *   SOUND    A recipe schedules a few source nodes (oscillators, noise) with
 *            ramped envelopes on the context clock. Nothing uses timers.
 *            Runs of notes (coins, pay, fanfares) are "lines": ONE oscillator
 *            whose pitch and envelope are automated note by note, so a run of
 *            eight bells costs two voices, not sixteen.
 *   VOICE    One scheduled source node, counted from the call that schedules
 *            it until its stop time (CONTRACT D.6). At most audio.maxVoices.
 *   LIMITS   trigger(): mute / hidden / not running -> nothing. Then the
 *            per-name throttle (dropped, never queued), then the voice budget
 *            by priority (frequent sounds are dropped early, rewards and
 *            fanfares may take voices from lesser sounds).
 *
 * Everything is in C major pentatonic (CONFIG.audio.scale), so any overlap is
 * consonant. The Jackpot / finale fanfares are the only sawtooth ("brass")
 * sounds; while one plays, every other sound is ducked to audio.duckTo.
 *
 * Nothing here may throw when Web Audio is missing or blocked: the game then
 * simply runs silent.
 *
 * The builder cannot hear, so the file measures itself (debug helpers at the
 * end of the public API): Audio.analyze(name, opts) renders one sound offline
 * and returns duration, peak, RMS, click levels, spectral centroid, strongest
 * frequency and a phone-speaker estimate; analyzeAll() the whole table;
 * ladderCheck() the pitch of every ladder step; storm() the voice storm;
 * dryRun() / dryRunStep() the real game's sounds on a silent virtual engine.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, A = C.audio;

  // --------------------------------------------------------------------------
  // Cosmetic tunables of this module (CONTRACT A.6). Game numbers stay in config.js.
  // --------------------------------------------------------------------------
  var T = C.audioTune = {
    lead: 0.012,            // s: every sound starts this far after "now", so an attack ramp is never cut short
    stealFade: 0.009,       // s: fade of a voice that is taken away (ends before the new sound's first sample)
    cutFade: 0.03,          // s: fade of a sound that is cut on purpose (tease at the stop, dwell on cancel)
    muteFade: 0.004,        // s: time constant of the master gain on mute / hide
    melodicJitter: 0.004,   // +-0.4 % pitch on repeated MELODIC notes (see notes: 3 % would be a quarter tone)
    levelJitter: 0.07,      // +-7 % level on every repeated sound
    othersGap: 0.06,        // s: throttle of the quiet (cat / customer) version of a sound
    // voice budget by priority: 0 = frequent or quiet, 1 = the player's own frequent sounds,
    // 2 = rewards, 3 = fanfares. A sound is dropped when it would lift the count above its limit;
    // priorities 2 and 3 take voices from lower priorities first.
    limit: [10, 16, 16, 16],
    comp: { threshold: -12, knee: 10, ratio: 6, attack: 0.004, release: 0.22 },   // a safety limiter, not an effect
    duck: { attack: 0.02, release: 0.14, tail: 0.18 },                             // s
    // per-sound level (peak before the master gain, roughly). THE MIX: frequent = quiet, rare rewards = rich.
    mix: {
      reelTick: 0.085, grow: 0.075, land: 0.11, collect: 0.16, unload: 0.13, lever: 0.13, reelStop: 0.14,
      stackFull: 0.16, unloadDone: 0.17, sale: 0.17, coins: 0.17, pair: 0.15, teaseRise: 0.13, teaseMiss: 0.11,
      padOpen: 0.18, dwell: 0.11, pay: 0.14, upgrade: 0.30, meow: 0.30, discovery: 0.22, droop: 0.08,
      card: 0.20, uiTap: 0.10, jackpot: 0.42, jackpot2: 0.42, jackpotShort: 0.38, finale: 0.44, _accent: 0.24
    },
    bellPartial: 2.756,     // the detuned second partial that makes a sine a bell (a struck bar)
    meowCoat: [1, 0.9, 1.1, 1.18, 0.84, 1.26],   // pitch of the meow by coat: every cat has its own voice
    coinNotes: [1, 2, 3, 4, 6, 10, 20, 40],      // coin objects needed for 1, 2, 3 ... 8 bells of the run
    fanfareGap: 1.105       // s: where the second Jackpot phrase starts inside the combined fanfare
  };

  // --------------------------------------------------------------------------
  // notes
  // --------------------------------------------------------------------------
  var PENTA = [];           // every MIDI note of the scale, low to high
  (function () {
    var pcs = {}, i, m;
    for (i = 0; i < A.scale.length; i++) pcs[((A.scale[i] % 12) + 12) % 12] = true;
    for (m = 24; m <= 120; m++) if (pcs[m % 12]) PENTA.push(m);
  })();

  /** MIDI note of ladder position k (0-based) of the ladder that starts at `base`; holds at the top. */
  function ladder(base, k) {
    var i = 0;
    while (i < PENTA.length - 1 && PENTA[i] < base) i++;
    k = k > 0 ? Math.floor(k) : 0;
    if (k > A.ladderSteps - 1) k = A.ladderSteps - 1;
    i += k;
    return PENTA[i < PENTA.length ? i : PENTA.length - 1];
  }
  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
  function rnd(a) { return (Math.random() * 2 - 1) * a; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function noop() {}

  // --------------------------------------------------------------------------
  // module state (the one real context)
  // --------------------------------------------------------------------------
  var ctx = null;           // the real AudioContext (created by the first unlock)
  var main = null;          // its engine
  var dead = false;         // Web Audio missing or broken: stay silent for good
  var fails = 0;            // failed attempts to create the context (three, then give up)
  var muted = false, hidden = false;
  var lastError = null;
  var cap = null;           // debug: a silent virtual engine that takes the game's sounds (Audio.dryRun)

  // --------------------------------------------------------------------------
  // engine
  // --------------------------------------------------------------------------
  function makeEngine(context, o) {
    o = o || {};
    var E = {
      ctx: context,
      virtual: !!o.virtual,   // true: time is E.vt (an OfflineAudioContext does not advance while it is being filled)
      vt: 0,
      jitter: o.jitter !== false,
      insts: [],              // sound instances that still hold voices
      last: {},               // name -> { t, quiet, inst }: the throttle
      peak: 0,                // highest voice count so far
      fan: null,              // { inst, rank }: the fanfare that is playing
      duckUntil: 0,
      tease: null, dwell: null,
      waves: {},
      errors: 0,
      plays: 0, drops: 0, steals: 0,
      stat: {}                // name -> [played, dropped]: for the storm report and the console
    };
    E.master = context.createGain();
    E.master.gain.value = A.masterVolume;
    E.duck = context.createGain();          // everything except the fanfares
    E.fanBus = context.createGain();        // the fanfares
    E.duck.connect(E.master);
    E.fanBus.connect(E.master);
    var comp = null;
    try {
      comp = context.createDynamicsCompressor();
      comp.threshold.value = T.comp.threshold; comp.knee.value = T.comp.knee; comp.ratio.value = T.comp.ratio;
      comp.attack.value = T.comp.attack; comp.release.value = T.comp.release;
    } catch (err) { comp = null; }
    var out = o.out || context.destination, outIn = o.outIn || 0;
    if (comp) { E.master.connect(comp); comp.connect(out, 0, outIn); } else E.master.connect(out, 0, outIn);
    if (o.dry) E.master.connect(o.dry, 0, o.dryIn || 0);          // analysis tap in front of the compressor
    // one second of white noise, the same on every engine (a fixed generator: renders are repeatable)
    var n = Math.floor(context.sampleRate), buf = context.createBuffer(1, n, context.sampleRate);
    var d = buf.getChannelData(0), s = 0x2F6E2B1, i;
    for (i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = (s >>> 8) / 8388608 - 1; }
    E.noise = buf;
    return E;
  }

  function now(E) { return E.virtual ? E.vt : E.ctx.currentTime; }

  /** Voices sounding (or scheduled) at time t. */
  function countVoices(E, t) {
    var n = 0, i, k, inst;
    for (i = 0; i < E.insts.length; i++) {
      inst = E.insts[i];
      if (inst.released) continue;
      for (k = 0; k < inst.v.length; k++) if (inst.v[k] > t) n++;
    }
    return n;
  }

  /** Forget instances that are over; unhook their output. */
  function prune(E, t) {
    var i, inst, w = 0;
    for (i = 0; i < E.insts.length; i++) {
      inst = E.insts[i];
      if (inst.end + 0.1 <= t) { try { inst.out.disconnect(); } catch (err) { /* already gone */ } continue; }
      E.insts[w++] = inst;
    }
    E.insts.length = w;
  }

  /**
   * End an instance early with a short fade. counted = false: its voices leave the bookkeeping at
   * once (they are silent before any sound scheduled now reaches its first sample: stealFade < lead).
   * counted = true: they stay counted until the fade is over (a sound cut on purpose).
   */
  function release(E, inst, t, fade, counted) {
    var i, stop;
    if (!inst || inst.released) return;
    fade = fade || T.stealFade;
    stop = t + fade + 0.001;
    if (inst.end <= t) return;
    try {
      inst.out.gain.cancelScheduledValues(t);
      inst.out.gain.setValueAtTime(inst.vol, t);
      inst.out.gain.linearRampToValueAtTime(0, t + fade);
    } catch (err) { try { inst.out.gain.value = 0; } catch (e2) { /* nothing left to do */ } }
    for (i = 0; i < inst.srcs.length; i++) { try { inst.srcs[i].stop(stop); } catch (err) { /* stopped already */ } }
    for (i = 0; i < inst.v.length; i++) if (inst.v[i] > stop) inst.v[i] = stop;
    if (inst.end > stop) inst.end = stop;
    if (!counted) inst.released = true;
  }

  function releaseAll(E, t) {
    for (var i = 0; i < E.insts.length; i++) release(E, E.insts[i], t, T.stealFade, false);
    E.fan = null; E.tease = null; E.dwell = null;
    for (var key in E.last) E.last[key].t = -1e9;
    E.duckUntil = 0;
    try { E.duck.gain.cancelScheduledValues(t); E.duck.gain.setTargetAtTime(1, t, 0.01); } catch (err) { /* silent */ }
  }

  /** Take `needFree` voices away from instances of a lower priority. false = not possible (nothing is touched). */
  function steal(E, t, prio, needFree) {
    var cand = [], i, k, inst, n, sum = 0;
    for (i = 0; i < E.insts.length; i++) {
      inst = E.insts[i];
      if (inst.released || inst.prio >= prio) continue;
      n = 0;
      for (k = 0; k < inst.v.length; k++) if (inst.v[k] > t) n++;
      if (n > 0) { inst.live = n; cand.push(inst); sum += n; }
    }
    if (sum < needFree) return false;
    cand.sort(function (a, b) { return (a.prio - b.prio) || (a.end - b.end); });
    for (i = 0; i < cand.length && needFree > 0; i++) {
      needFree -= cand[i].live;
      release(E, cand[i], t, T.stealFade, false);
      E.steals++;
    }
    return true;
  }

  /** Everything else ducks while a fanfare plays (GDD §13). */
  function duckFor(E, t, t0, end) {
    var until = end - T.duck.tail;
    if (until <= E.duckUntil) return;
    try {
      E.duck.gain.cancelScheduledValues(t);
      E.duck.gain.setTargetAtTime(A.duckTo, t0, T.duck.attack);
      E.duck.gain.setTargetAtTime(1, until, T.duck.release);
      E.duckUntil = until;
    } catch (err) { /* no ducking then */ }
  }

  function dropped(E, name) {
    E.drops++;
    (E.stat[name] || (E.stat[name] = [0, 0]))[1]++;
    return null;
  }

  var NO_OPTS = {};
  var B = {};               // scratch "builder": what a recipe gets (rewritten by every trigger)

  /**
   * THE allocator: every sound of the game and of the self-test goes through here.
   * Returns the instance, or null when the sound was dropped.
   */
  function trigger(E, name, opts) {
    var S = SOUNDS[name];
    if (!S) return null;
    opts = opts || NO_OPTS;
    var t = now(E), quiet = !!opts.quiet || !!S.others, cur, L, gap, lite, need, prio, count, inst, vol;

    // one fanfare at a time: a bigger one replaces, a lesser one becomes a bell accent on top
    if (S.rank) {
      cur = E.fan;
      if (cur && !cur.inst.released && cur.inst.end - t > 0.1) {
        if (S.rank > cur.rank) release(E, cur.inst, t, T.stealFade, false);
        else { name = '_accent'; S = SOUNDS._accent; }
      }
    }

    // throttle: each name at most once per gap; extra requests are dropped, never queued. The
    // player's own sound replaces a quiet one of the same name that has only just started.
    gap = S.gap || A.minGap;
    if (quiet && gap < T.othersGap) gap = T.othersGap;
    L = E.last[name];
    if (L && t - L.t < (L.quiet && !quiet ? A.minGap : gap) - 1e-6) {
      if (!quiet && L.quiet && L.inst && !L.inst.released) release(E, L.inst, t, T.stealFade, false);
      else return dropped(E, name);
    }

    // voice budget
    prune(E, t);
    lite = quiet || !!opts.lite;
    need = lite ? S.lite : S.v;
    prio = S.rank || S.bus ? 3 : (quiet ? 0 : S.prio);
    count = countVoices(E, t);
    if (count + need > T.limit[prio]) {
      if (prio < 2) {
        if (!lite && S.lite < S.v && count + S.lite <= T.limit[prio]) { lite = true; need = S.lite; }
        else return dropped(E, name);
      } else if (!steal(E, t, prio, count + need - A.maxVoices)) {
        if (S.lite < S.v && steal(E, t, prio, count + S.lite - A.maxVoices)) { lite = true; need = S.lite; }
        else return dropped(E, name);
      }
    }

    // build
    vol = (T.mix[name] || 0.1) * (quiet ? A.othersVolume : 1);
    if (opts.vol !== undefined) vol *= clamp(+opts.vol || 0, 0, 1);
    if (E.jitter && S.rep) vol *= 1 + rnd(T.levelJitter);
    if (!(vol > 0)) return null;
    inst = { name: name, prio: prio, quiet: quiet, v: [], srcs: [], end: 0, released: false, live: 0,
             vol: vol, out: E.ctx.createGain() };
    inst.out.gain.value = vol;
    inst.out.connect(S.rank || S.bus ? E.fanBus : E.duck);
    B.E = E; B.ctx = E.ctx; B.inst = inst; B.out = inst.out; B.need = need;
    B.t = t + T.lead + (opts.delay > 0 ? +opts.delay : 0);
    B.pf = opts.pitch ? Math.pow(2, opts.pitch / 12) : 1;                       // caller's transposition
    B.j = E.jitter && S.rep ? 1 + rnd(A.pitchJitter) : 1;                        // unpitched sounds: the full +-3 %
    B.m = B.pf * (E.jitter && S.rep ? 1 + rnd(T.melodicJitter) : 1);             // melodic notes: stay in tune
    B.quiet = quiet; B.lite = lite; B.step = opts.step > 0 ? Math.floor(opts.step) : 0;
    B.dur = opts.dur > 0 ? +opts.dur : 0; B.n = opts.n > 0 ? +opts.n : 0; B.phrase2 = !!opts.phrase2;
    try {
      S.make(B);
    } catch (err) {
      lastError = err; E.errors++;
      inst.end = Math.max(inst.end, t + 0.02);
      release(E, inst, t, 0.005, false);
      E.insts.push(inst);                                                       // pruned (disconnected) later
      return null;
    }
    if (!inst.v.length) { try { inst.out.disconnect(); } catch (e2) { /* fine */ } return null; }
    E.insts.push(inst);
    if (!L) L = E.last[name] = { t: 0, quiet: false, inst: null };
    L.t = t; L.quiet = quiet; L.inst = inst;
    E.plays++;
    (E.stat[name] || (E.stat[name] = [0, 0]))[0]++;
    count = countVoices(E, t);
    if (count > E.peak) E.peak = count;
    if (S.rank) { E.fan = { inst: inst, rank: S.rank }; duckFor(E, t, B.t, inst.end); }
    else if (S.bus) duckFor(E, t, B.t, inst.end);
    return inst;
  }

  // --------------------------------------------------------------------------
  // building blocks (every source goes through voice(): that is where voices are counted)
  // --------------------------------------------------------------------------
  function room(n) { return B.inst.v.length + (n || 1) <= B.need; }

  function voice(src, t, stop, offset) {
    var inst = B.inst;
    if (offset !== undefined) src.start(t, offset); else src.start(t);
    src.stop(stop);
    inst.srcs.push(src); inst.v.push(stop);
    if (stop > inst.end) inst.end = stop;
  }

  function wave(E, name) {
    var w = E.waves[name], h, n, real, imag, i;
    if (w) return w;
    h = WAVES[name]; n = h.length + 1;
    real = new Float32Array(n); imag = new Float32Array(n);
    for (i = 0; i < h.length; i++) imag[i + 1] = h[i];
    w = E.waves[name] = E.ctx.createPeriodicWave(real, imag);
    return w;
  }
  // soft additive timbres (harmonic 1, 2, 3 ...): never a square, never a raw saw
  var WAVES = {
    pluck: [1, 0.5, 0.2, 0.09, 0.04],                       // kalimba-like: audible on a phone speaker even at C4
    wood:  [1, 0.3, 0.5, 0.1, 0.18, 0.04, 0.06],            // hollow, wooden: strong third harmonic
    voice: [1, 0.62, 0.42, 0.33, 0.26, 0.2, 0.16, 0.13, 0.1, 0.08, 0.06, 0.05]   // source of the meow's formants
  };
  function setType(E, o, type) { if (WAVES[type]) o.setPeriodicWave(wave(E, type)); else o.type = type; }

  /** 0 -> peak in `a` s, exponential fall, exactly 0 at t + dur. Never a step: no clicks. */
  function envPerc(p, t, a, peak, dur, floor) {
    var end = t + dur, rel = Math.min(0.006, dur * 0.25);
    if (a > dur * 0.3) a = dur * 0.3;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    p.exponentialRampToValueAtTime(Math.max(1e-4, peak * (floor || 0.012)), end - rel);
    p.linearRampToValueAtTime(0, end);
  }

  /** One struck note: oscillator -> envelope. f2 / glide: pitch slides to f2 within `glide` s. */
  function tone(type, f, t, dur, a, peak, f2, glide, dest, floor) {
    if (!room()) return null;
    var c = B.ctx, o = c.createOscillator(), g = c.createGain();
    setType(B.E, o, type);
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + glide);
    envPerc(g.gain, t, a, peak, dur, floor);
    o.connect(g); g.connect(dest || B.out);
    voice(o, t, t + dur + 0.002);
    return o;
  }

  /** A filtered noise burst: clicks, thuds, puffs, swooshes. */
  function noise(t, dur, a, peak, ftype, freq, q, freq2, dest) {
    if (!room()) return null;
    var c = B.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = B.E.noise; s.loop = true;
    f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    envPerc(g.gain, t, a, peak, dur, 0.02);
    s.connect(f); f.connect(g); g.connect(dest || B.out);
    voice(s, t, t + dur + 0.002, B.E.jitter ? Math.random() * 0.9 : 0.25);
    return s;
  }

  /**
   * A run of notes on ONE oscillator. notes: [{ t, f, p (peak 0..1), f2, gl (glide to f2), v (level left
   * at the next note, as a fraction) }]. o: { ratio, level, a (attack), valley, tail (ring of the last note), dest }.
   */
  function line(type, notes, o) {
    if (!room() || !notes.length) return null;
    var c = B.ctx, osc = c.createOscillator(), g = c.createGain(), p = g.gain, i, n, nx, pk, end = 0;
    var ratio = o.ratio || 1, level = o.level === undefined ? 1 : o.level, a = o.a || 0.004, valley = o.valley || 0.25;
    setType(B.E, osc, type);
    p.setValueAtTime(0, notes[0].t);
    for (i = 0; i < notes.length; i++) {
      n = notes[i]; nx = notes[i + 1];
      osc.frequency.setValueAtTime(n.f * ratio, n.t);
      if (n.f2) osc.frequency.exponentialRampToValueAtTime(n.f2 * ratio, n.t + n.gl);
      pk = Math.max(1e-4, n.p * level);
      p.linearRampToValueAtTime(pk, n.t + (nx ? Math.min(a, (nx.t - n.t) * 0.4) : a));
      if (nx) p.exponentialRampToValueAtTime(Math.max(1e-4, pk * (n.v || valley)), nx.t);
      else {
        end = n.t + Math.max(0.03, o.tail || 0.2);
        p.exponentialRampToValueAtTime(Math.max(1e-4, pk * 0.012), end - 0.006);
        p.linearRampToValueAtTime(0, end);
      }
    }
    osc.connect(g); g.connect(o.dest || B.out);
    voice(osc, notes[0].t, end + 0.002);
    return osc;
  }

  /**
   * Several soft noise splashes on ONE looping noise source (the "tss" under a fanfare chord).
   * hitsAt: [[t, peak, decay s] ...]. One voice however many hits.
   */
  function splashes(hitsAt, freq, level) {
    if (!room() || !hitsAt.length) return null;
    var c = B.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = g.gain, i, h, nx, pk, end = 0;
    src.buffer = B.E.noise; src.loop = true;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;     // airy, not hissy
    p.setValueAtTime(0, hitsAt[0][0]);
    for (i = 0; i < hitsAt.length; i++) {
      h = hitsAt[i]; nx = hitsAt[i + 1]; pk = Math.max(1e-4, h[1] * level);
      end = h[0] + h[2];
      if (nx && nx[0] < end) end = nx[0];
      p.linearRampToValueAtTime(pk, h[0] + 0.005);
      p.exponentialRampToValueAtTime(Math.max(1e-4, pk * 0.02), end - 0.006);
      if (nx) { p.linearRampToValueAtTime(1e-4, end); p.setValueAtTime(1e-4, nx[0]); }
      else p.linearRampToValueAtTime(0, end);
    }
    src.connect(f); f.connect(g); g.connect(B.out);
    voice(src, hitsAt[0][0], end + 0.002, 0.1);
    return src;
  }

  /** A low-pass in front of the instance output (softens a triangle). */
  function lowpass(freq, q) {
    var f = B.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7;
    f.connect(B.out);
    return f;
  }

  /**
   * The brass section: `fs.length`-many sawtooth oscillators through ONE low-pass whose cutoff opens
   * with every attack, and one envelope. notes: [{ t, d, p, f: [Hz per oscillator] }], legato when the
   * next note starts where this one ends. o: { level, mixes (level per oscillator), bright, att, rel, q, vib }.
   */
  function brass(notes, o) {
    var nv = notes[0].f.length;
    if (!room(nv)) return;
    var c = B.ctx, filt = c.createBiquadFilter(), g = c.createGain(), gp = g.gain, fp = filt.frequency;
    var oscs = [], i, k, n, nx, pk, cut, top, last = notes[notes.length - 1], end = last.t + last.d + o.rel, att, curve, N, x, osc;
    filt.type = 'lowpass'; filt.Q.value = o.q || 0.9;
    for (k = 0; k < nv; k++) {
      osc = c.createOscillator(); osc.type = 'sawtooth'; oscs.push(osc);
      if (o.mixes && o.mixes[k] !== undefined && o.mixes[k] !== 1) { n = c.createGain(); n.gain.value = o.mixes[k]; osc.connect(n); n.connect(filt); }
      else osc.connect(filt);
    }
    gp.setValueAtTime(0, notes[0].t);
    for (i = 0; i < notes.length; i++) {
      n = notes[i]; nx = notes[i + 1];
      top = 0;
      for (k = 0; k < nv; k++) { oscs[k].frequency.setValueAtTime(n.f[k], n.t); if (n.f[k] > top) top = n.f[k]; }
      cut = clamp(top * o.bright, 700, 7000);
      att = Math.min(o.att, n.d * 0.3);
      pk = Math.max(1e-4, n.p * o.level);
      // the filter opens with the attack and relaxes: that is what makes a saw sound like brass
      if (i) fp.linearRampToValueAtTime(cut * 0.4, n.t); else fp.setValueAtTime(cut * 0.4, n.t);   // glides shut: never a step
      fp.linearRampToValueAtTime(cut, n.t + att + 0.02 < n.t + n.d * 0.6 ? n.t + att + 0.02 : n.t + n.d * 0.6);
      fp.linearRampToValueAtTime(cut * 0.72, n.t + Math.min(n.d * 0.9, 0.26));
      gp.linearRampToValueAtTime(pk, n.t + att);
      if (n.d > 0.3) {                                   // a held note: settle, then swell to its end
        gp.linearRampToValueAtTime(pk * 0.78, n.t + 0.13);
        gp.linearRampToValueAtTime(pk, n.t + n.d);
        fp.linearRampToValueAtTime(cut * 0.95, n.t + n.d);
      } else gp.setValueAtTime(pk, n.t + n.d * 0.72);
      if (nx && nx.t - (n.t + n.d) < 0.02) gp.linearRampToValueAtTime(pk * 0.42, nx.t);       // tongued legato
      else if (nx) { gp.linearRampToValueAtTime(0, Math.min(n.t + n.d + 0.045, nx.t)); gp.setValueAtTime(0, nx.t); }
      else {
        gp.linearRampToValueAtTime(pk * 0.3, n.t + n.d + o.rel * 0.35);
        gp.linearRampToValueAtTime(0, end);
        fp.linearRampToValueAtTime(cut * 0.35, end);
      }
    }
    // a little vibrato on the long last note (a curve on detune: no extra oscillator)
    if (o.vib && last.d > 0.45) {
      N = Math.ceil((last.d - 0.2) * 120); curve = new Float32Array(N);
      for (i = 0; i < N; i++) { x = i / (N - 1); curve[i] = Math.sin(6.2832 * 5.6 * x * (last.d - 0.2)) * o.vib * Math.min(1, x * 2.5) * (i === N - 1 ? 0 : 1); }
      for (k = 0; k < nv; k++) { try { oscs[k].detune.setValueCurveAtTime(curve, last.t + 0.2, last.d - 0.2); } catch (err) { /* no vibrato */ } }
    }
    filt.connect(g); g.connect(B.out);
    for (k = 0; k < nv; k++) voice(oscs[k], notes[0].t, end + 0.002);
  }

  var CENT2 = Math.pow(2, 2 / 1200);

  /**
   * A fanfare from a score (times in s from the start, notes in MIDI):
   *   lead  [[t, midi, d, p] ...]            the melody: a saw and a softer one an octave below (trumpets over
   *                                          trombones; two saws in unison would beat the fundamental away)
   *   chord [[t, [midi ...], d, p] ...]      one saw per chord note, under the melody
   *   body  [[t, midi, d, p] ...]            a triangle an octave or two below: the "boom" of the finale chords
   *   perc  [[t, p, decay] ...]              soft noise splashes on the chord hits (one voice)
   *   bells [[t, midi, p] ...]               sparkle on top (a sine line, plus its bell partial when `bell2`)
   */
  function fanfare(sc, t0, ts) {
    var i, k, e, notes, fs;
    notes = [];
    for (i = 0; i < sc.lead.length; i++) {
      e = sc.lead[i];
      notes.push({ t: t0 + e[0] * ts, d: e[2] * ts, p: e[3], f: [hz(e[1]), hz(e[1]) * 0.5 * CENT2] });
    }
    brass(notes, { level: 0.5, mixes: [1, 0.5], bright: 4.2, att: 0.018, rel: sc.rel || 0.17, q: 0.8, vib: 8 });
    if (sc.chord && sc.chord.length) {
      notes = [];
      for (i = 0; i < sc.chord.length; i++) {
        e = sc.chord[i]; fs = [];
        for (k = 0; k < e[1].length; k++) fs.push(hz(e[1][k]) * (k % 2 ? 1.0018 : 0.9985));
        notes.push({ t: t0 + e[0] * ts, d: e[2] * ts, p: e[3], f: fs });
      }
      brass(notes, { level: 0.6 / Math.sqrt(notes[0].f.length) * 0.55, bright: 3.4, att: 0.022, rel: sc.rel || 0.17, q: 0.8, vib: 0 });
    }
    if (sc.body && sc.body.length) {
      notes = [];
      for (i = 0; i < sc.body.length; i++) {
        e = sc.body[i];
        notes.push({ t: t0 + e[0] * ts, f: hz(e[1]) * 1.25, f2: hz(e[1]), gl: 0.04, p: e[3], v: 0.02, d: e[2] * ts });
      }
      line('triangle', notes, { level: 0.32, a: 0.008, valley: 0.05, tail: notes[notes.length - 1].d + 0.15 });
    }
    if (sc.perc && sc.perc.length) {
      notes = [];
      for (i = 0; i < sc.perc.length; i++) { e = sc.perc[i]; notes.push([t0 + e[0] * ts, e[1], e[2]]); }
      splashes(notes, 6200, 0.1);
    }
    if (sc.bells && sc.bells.length) {
      notes = [];
      for (i = 0; i < sc.bells.length; i++) { e = sc.bells[i]; notes.push({ t: t0 + e[0] * ts, f: hz(e[1]), p: e[2] }); }
      line('sine', notes, { level: 0.2, a: 0.003, valley: 0.3, tail: 0.5 });
      if (sc.bell2) line('sine', notes, { ratio: T.bellPartial, level: 0.055, a: 0.002, valley: 0.1, tail: 0.2 });
    }
  }

  /** [t, midi, p] bells: `n` notes, `step` s apart, walking up and down the pentatonic ladder from `base`. */
  function glitter(t, base, n, step, span) {
    var out = [], i, k;
    for (i = 0; i < n; i++) {
      k = i % (2 * span);
      if (k > span) k = 2 * span - k;
      out.push([t + i * step, ladder(base, k), 0.55 + 0.45 * (i / Math.max(1, n - 1))]);
    }
    return out;
  }

  // The scores. Phrase A: "da da da DA da DAAA" up the C major triad, chord under the long note.
  function scoreA(r) {
    return {
      lead: [[0, 72, 0.08, 0.8], [0.085, 76, 0.08, 0.85], [0.17, 79, 0.08, 0.9], [0.255, 84, 0.16, 1],
             [0.425, 79, 0.08, 0.85], [0.51, 84, 0.55, 1]],
      chord: [[0.255, [67, 72, 76], 0.15, 0.8], [0.51, [67, 72, 76], 0.55, 1]],
      body: [[0.255, 60, 0.2, 0.8], [0.51, 60, 0.5, 1]],
      perc: [[0.255, 0.6, 0.16], [0.51, 1, 0.42]],
      bells: glitter(0.53, 88, 4 + r, 0.05, 4)
    };
  }
  // Phrase B, the answer for rare fruit and better: climbs to E6 over a lifting sus chord, ends on C with the third on top.
  function scoreB(r, at) {
    return {
      lead: [[at, 79, 0.08, 0.85], [at + 0.085, 81, 0.08, 0.9], [at + 0.17, 84, 0.08, 0.95], [at + 0.255, 86, 0.16, 1],
             [at + 0.425, 84, 0.08, 0.9], [at + 0.51, 88, 0.62, 1]],
      chord: [[at + 0.255, [69, 74, 79], 0.15, 0.85], [at + 0.51, [67, 72, 79], 0.62, 1]],
      body: [[at + 0.255, 62, 0.2, 0.8], [at + 0.51, 60, 0.6, 1]],
      perc: [[at + 0.255, 0.6, 0.16], [at + 0.51, 1, 0.5]],
      bells: glitter(at + 0.53, 91, r >= 4 ? 12 : (r >= 3 ? 9 : 6), 0.05, 4),
      rel: 0.22
    };
  }
  function joinScores(a, b) {
    return { lead: a.lead.concat(b.lead), chord: a.chord.concat(b.chord), body: a.body.concat(b.body),
             perc: a.perc.concat(b.perc), bells: a.bells.concat(b.bells), rel: b.rel || a.rel, bell2: a.bell2 || b.bell2 };
  }
  // The finale: phrase A, phrase B, a run up the scale, then "sol - la - DO" in three big chords with bells all over.
  function scoreFinale() {
    var s = joinScores(scoreA(2), scoreB(4, 1.19)), at = 2.5, i, run = [72, 74, 76, 79, 81, 84, 86, 88];
    for (i = 0; i < s.chord.length; i++) s.chord[i][1] = s.chord[i][1].concat([s.chord[i][1][0] + 12]);   // four-part chords
    for (i = 0; i < run.length; i++) s.lead.push([at + i * 0.075, run[i], 0.07, 0.7 + 0.04 * i]);
    s.chord.push([at, [64, 67, 72, 76], 0.56, 0.7]);
    s.body.push([at, 60, 0.5, 0.7]);
    at += 0.66;
    s.lead.push([at, 79, 0.24, 1], [at + 0.3, 81, 0.24, 1], [at + 0.6, 84, 1.2, 1]);
    s.chord.push([at, [64, 67, 72, 76], 0.24, 0.95], [at + 0.3, [64, 69, 72, 76], 0.24, 0.95], [at + 0.6, [67, 72, 76, 79], 1.2, 1]);
    s.body.push([at, 60, 0.25, 1], [at + 0.3, 57, 0.25, 1], [at + 0.6, 60, 1.1, 1]);
    s.perc.push([at, 0.8, 0.22], [at + 0.3, 0.8, 0.22], [at + 0.6, 1.2, 0.9]);
    s.bells = s.bells.concat(glitter(at + 0.62, 84, 20, 0.055, 6));
    s.bells.push([at + 0.62 + 20 * 0.055 + 0.02, 96, 1]);
    s.rel = 0.4; s.bell2 = true;
    return s;
  }

  /** A ladder that holds at its top repeats one note: every repeat is a little softer, so it recedes instead of nagging. */
  function held(step) {
    var over = step - (A.ladderSteps - 1);
    return over > 0 ? Math.max(0.6, 1 - 0.05 * over) : 1;
  }

  // --------------------------------------------------------------------------
  // THE SOUNDS  (CONTRACT G.2).  v = voices of the full version, lite = of the quiet / crowded version,
  // prio (see T.limit), rep = heard again and again (gets the random pitch and level), gap = own throttle.
  // --------------------------------------------------------------------------
  var SOUNDS = {

    // mechanical click of the lever, a low thunk, and the tick of the spring coming back
    lever: { v: 3, lite: 2, prio: 1, rep: true, make: function (b) {
      var t = b.t, j = b.j;
      noise(t, 0.024, 0.001, 0.8, 'bandpass', 2100 * j, 1.4);
      tone('triangle', 430 * j, t + 0.004, 0.1, 0.003, 1, 185 * j, 0.07);
      if (!b.lite) noise(t + clamp(b.dur ? b.dur * 0.6 : 0.18, 0.07, 0.45), 0.02, 0.001, 0.38, 'bandpass', 2900 * j, 2);
    } },

    // a very quiet tick per passing symbol
    reelTick: { v: 1, lite: 1, prio: 0, rep: true, gap: 0.055, make: function (b) {
      noise(b.t, 0.016, 0.001, 1, 'bandpass', 2600 * b.j, 2.5);
    } },

    // clunk; reel 0, 1, 2 = C, E, G: the three stops spell the chord the win sounds resolve into
    reelStop: { v: 2, lite: 2, prio: 1, rep: true, make: function (b) {
      var r = b.step > 2 ? 2 : b.step, f = hz([A.scale[0], A.scale[2], A.scale[3]][r]) * b.m;
      tone('pluck', f * 1.55, b.t, 0.15, 0.002, 0.9 + 0.08 * r, f, 0.035);
      noise(b.t, 0.03, 0.001, 0.5, 'bandpass', (1500 + 380 * r) * b.j, 1.2);
    } },

    // held rising tone, G4 -> G5, swelling, with a tremble that speeds up. dur = the length of the tease
    teaseRise: { v: 2, lite: 2, prio: 2, make: function (b) {
      var c = b.ctx, t = b.t, dur = clamp(b.dur || 1, 0.2, 2.5), f0 = hz(67) * b.pf, f1 = hz(79) * b.pf;
      if (!room(2)) return;
      var o1 = c.createOscillator(), o2 = c.createOscillator(), m1 = c.createGain(), m2 = c.createGain(), g = c.createGain();
      var N = Math.max(24, Math.ceil(dur * 240)), curve = new Float32Array(N), i, x, v;
      for (i = 0; i < N; i++) {
        x = i / (N - 1);
        v = (0.3 + 0.7 * Math.pow(x, 1.5)) * (1 - 0.2 * (0.5 - 0.5 * Math.cos(6.2832 * dur * (7 * x + 5 * x * x))));
        curve[i] = v * Math.min(1, x * dur / 0.03) * Math.min(1, (1 - x) * dur / 0.025);
      }
      curve[0] = 0; curve[N - 1] = 0;
      o1.type = 'triangle'; o2.type = 'sine';
      o1.frequency.setValueAtTime(f0, t); o1.frequency.exponentialRampToValueAtTime(f1, t + dur);
      o2.frequency.setValueAtTime(f0 * 2, t); o2.frequency.exponentialRampToValueAtTime(f1 * 2, t + dur);
      m1.gain.value = 0.8; m2.gain.value = 0.28;
      g.gain.setValueAtTime(0, t);
      g.gain.setValueCurveAtTime(curve, t, dur);
      o1.connect(m1); o2.connect(m2); m1.connect(g); m2.connect(g); g.connect(b.out);
      voice(o1, t, t + dur + 0.004); voice(o2, t, t + dur + 0.004);
    } },

    // the miss: a soft slide back down from where the rise ended. Never a buzzer.
    teaseMiss: { v: 1, lite: 1, prio: 2, make: function (b) {
      tone('triangle', hz(79) * b.pf * 0.985, b.t, 0.4, 0.02, 1, hz(67) * b.pf, 0.3, lowpass(1700), 0.03);
    } },

    // two-note chime, C6 -> E6: two bells that ring into each other
    pair: { v: 3, lite: 2, prio: 2, rep: true, make: function (b) {
      var t = b.t, f1 = hz(84) * b.m, f2 = hz(88) * b.m;
      tone('sine', f1, t, 0.42, 0.004, 0.8);
      tone('sine', f2, t + 0.11, 0.52, 0.004, 0.9);
      line('sine', [{ t: t, f: f1, p: 0.8 }, { t: t + 0.11, f: f2, p: 1 }], { ratio: T.bellPartial, level: 0.26, a: 0.002, valley: 0.08, tail: 0.16 });
    } },

    // soft pop of a fruit growing: a tiny upward chirp on a random scale note; rarer fruit pop a little higher
    grow: { v: 1, lite: 1, prio: 0, rep: true, gap: 0.045, make: function (b) {
      var f = hz(ladder(72, Math.floor(Math.random() * 5) + b.step)) * b.j;
      tone('sine', f, b.t, 0.075, 0.004, 1, f * 1.85, 0.05);
    } },

    // soft thud of the first fruit touching the ground
    land: { v: 2, lite: 1, prio: 0, rep: true, make: function (b) {
      tone('wood', 310 * b.j, b.t, 0.09, 0.003, 1, 140 * b.j, 0.055);         // the third harmonic carries it on a phone
      if (!b.lite) noise(b.t, 0.045, 0.002, 0.55, 'lowpass', 1000, 0.7);
    } },

    // THE pick-up ladder: a soft 60-90 ms pluck, one scale step higher per fruit of the streak
    collect: { v: 2, lite: 1, prio: 1, rep: true, make: function (b) {
      var f = hz(ladder(A.collectBase, b.step)) * b.m, lv = clamp(Math.pow(523 / f, 0.22), 0.72, 1.15) * held(b.step);
      tone('pluck', f, b.t, 0.095, 0.003, lv);
      if (!b.lite) tone('sine', f * 2, b.t, 0.06, 0.002, clamp(0.3 * 523 / f, 0.2, 0.55) * lv);   // low notes lean on their octave
    } },

    // short low bump right after the pluck that filled the stack
    stackFull: { v: 2, lite: 2, prio: 2, rep: true, make: function (b) {
      var t = b.t + 0.06;
      tone('pluck', hz(67) * b.pf, t, 0.17, 0.004, 1, hz(60) * b.pf, 0.075);            // G sinks home to C: the run is complete
      noise(t, 0.05, 0.002, 0.42, 'lowpass', 900, 0.7);
    } },

    // woodblock blip on the same ladder (position = fruit unloaded so far in this visit)
    unload: { v: 2, lite: 1, prio: 1, rep: true, make: function (b) {
      var f = hz(ladder(A.unloadBase, b.step)) * b.m, lv = clamp(Math.pow(392 / f, 0.2), 0.75, 1.15) * held(b.step);
      tone('wood', f * 1.35, b.t, 0.07, 0.0015, lv, f, 0.012);
      if (!b.lite) noise(b.t, 0.022, 0.001, 0.45, 'bandpass', Math.min(f * 3.5, 5200), 5);
    } },

    // two-note "done": G then the C above the last blip of the run (n = fruit unloaded)
    unloadDone: { v: 2, lite: 2, prio: 2, rep: true, make: function (b) {
      var top = ladder(A.unloadBase, (b.n || 6) - 1), c = 72, t = b.t + 0.08;
      while (c <= top && c < 84) c += 12;
      tone('pluck', hz(c - 5) * b.m, t, 0.17, 0.004, 0.8);
      tone('pluck', hz(c) * b.m, t + 0.095, 0.36, 0.004, 1);
    } },

    // metallic chime of a sale; one bell for small change, "cha-ching" for a good basket (n = coins paid)
    sale: { v: 2, lite: 2, prio: 0, others: true, rep: true, make: function (b) {
      var v = b.n || 1, cls = v < 5 ? 0 : (v < 20 ? 1 : (v < 80 ? 2 : 3)), t = b.t, notes;
      if (cls === 0) notes = [{ t: t, f: hz(ladder(84, Math.floor(Math.random() * 3))) * b.m, p: 1 }];
      else notes = [{ t: t, f: hz(ladder(84, cls - 1)) * b.m, p: 0.8 }, { t: t + 0.075, f: hz(ladder(84, cls + 1)) * b.m, p: 1 }];
      line('sine', notes, { a: 0.003, valley: 0.3, tail: 0.3 });
      line('sine', notes, { ratio: T.bellPartial, level: 0.3, a: 0.002, valley: 0.1, tail: 0.12 });
    } },

    // bright bells running up the coin ladder: the more coin objects (n), the longer the run
    coins: { v: 3, lite: 2, prio: 2, rep: true, make: function (b) {
      var n = 1, i, notes = [], iv;
      while (n < T.coinNotes.length && (b.n || 1) >= T.coinNotes[n]) n++;
      iv = Math.min(0.068, C.coins.collectTime * 0.62 / n);
      for (i = 0; i < n; i++) notes.push({ t: b.t + i * iv, f: hz(ladder(A.coinBase, i)) * b.m, p: n > 1 ? 0.62 + 0.38 * i / (n - 1) : 1 });
      line('sine', notes, { a: 0.003, valley: 0.22, tail: 0.42 });
      line('sine', notes, { ratio: T.bellPartial, level: 0.3, a: 0.002, valley: 0.1, tail: 0.18 });
      if (!b.lite) line('sine', notes, { ratio: 2, level: 0.2, a: 0.003, valley: 0.3, tail: 0.3 });
    } },

    // bouncy pop of a pad coming out of the ground: three smaller and smaller "boing"s
    padOpen: { v: 2, lite: 2, prio: 2, make: function (b) {
      var t = b.t, m = b.m;
      line('sine', [{ t: t, f: hz(67) * m, f2: hz(79) * m, gl: 0.07, p: 1, v: 0.04 },
                    { t: t + 0.13, f: hz(69) * m, f2: hz(81) * m, gl: 0.06, p: 0.6, v: 0.04 },
                    { t: t + 0.23, f: hz(72) * m, f2: hz(84) * m, gl: 0.05, p: 0.36 }], { a: 0.005, tail: 0.13 });
      noise(t, 0.06, 0.003, 0.4, 'lowpass', 900, 0.7);
    } },

    // five soft rising ticks while the dwell ring fills (dur = its length)
    dwell: { v: 1, lite: 1, prio: 2, make: function (b) {
      var d = clamp(b.dur || C.padRules.dwell, 0.12, 1.2), i, notes = [];
      for (i = 0; i < 5; i++) notes.push({ t: b.t + i * d / 5, f: hz(ladder(72, i)) * b.pf, p: 0.5 + 0.125 * i });
      line('pluck', notes, { a: 0.003, valley: 0.1, tail: d / 5 });
    } },

    // coin absorption: a quick trickle of bells DOWN the coin ladder while the coins stream into the pad
    pay: { v: 2, lite: 2, prio: 2, make: function (b) {
      var d = clamp(b.dur || C.padRules.payStream, 0.2, 1.6), i, notes = [], n = 8;
      for (i = 0; i < n; i++) notes.push({ t: b.t + i * d * 0.84 / n, f: hz(ladder(A.coinBase, n - 1 - i)) * b.pf, p: 0.95 - 0.05 * i });
      line('sine', notes, { a: 0.003, valley: 0.2, tail: 0.2 });
      line('sine', notes, { ratio: T.bellPartial, level: 0.26, a: 0.002, valley: 0.1, tail: 0.1 });
    } },

    // upward sweep into a chord. step 1 = a major upgrade: the chord is rolled and rings longer
    upgrade: { v: 5, lite: 4, prio: 2, make: function (b) {
      var t = b.t, pf = b.pf, big = b.step > 0, tc = t + 0.15, roll = big ? 0.035 : 0.012, ring = big ? 1.05 : 0.75;
      line('triangle', [{ t: t, f: hz(72) * pf, f2: hz(84) * pf, gl: 0.15, p: 0.34, v: 0.9 }, { t: tc, f: hz(84) * pf, p: 0.62 }],
           { a: 0.02, tail: ring });
      if (!b.lite) noise(t, 0.2, 0.09, 0.3, 'bandpass', 900, 1.2, 5200);
      tone('pluck', hz(72) * pf, tc, ring * 0.9, 0.006, 0.5);
      tone('triangle', hz(79) * pf, tc + roll, ring * 0.9, 0.006, 0.42);
      tone('sine', hz(88) * pf, tc + 2 * roll, ring, 0.006, 0.36);
    } },

    // "me-ow": one soft voice through two moving formants, pitch up then down. step = coat: each cat its own pitch
    meow: { v: 1, lite: 1, prio: 2, make: function (b) {
      if (!room()) return;
      var c = b.ctx, t = b.t, f0 = 540 * (T.meowCoat[b.step % T.meowCoat.length] || 1) * b.pf * (b.E.jitter ? 1 + rnd(0.03) : 1);
      var o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g2 = c.createGain(), g = c.createGain();
      setType(b.E, o, 'voice');
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * 1.4, t + 0.11);
      o.frequency.linearRampToValueAtTime(f0 * 1.5, t + 0.19);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + 0.52);
      f1.type = 'bandpass'; f1.Q.value = 3;
      f1.frequency.setValueAtTime(950, t); f1.frequency.linearRampToValueAtTime(1350, t + 0.14); f1.frequency.exponentialRampToValueAtTime(720, t + 0.52);
      f2.type = 'bandpass'; f2.Q.value = 5;
      f2.frequency.setValueAtTime(2700, t); f2.frequency.linearRampToValueAtTime(2200, t + 0.14); f2.frequency.exponentialRampToValueAtTime(1300, t + 0.52);
      g2.gain.value = 0.5;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.6, t + 0.04);
      g.gain.linearRampToValueAtTime(1, t + 0.16);
      g.gain.linearRampToValueAtTime(0.7, t + 0.32);
      g.gain.linearRampToValueAtTime(0, t + 0.54);
      o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g2); g2.connect(g); g.connect(b.out);
      voice(o, t, t + 0.545);
    } },

    // sparkling chime of a new fruit: bells up the triad over a soft glow. step = rarity: more, higher, longer
    discovery: { v: 4, lite: 3, prio: 2, make: function (b) {
      var t = b.t, r = b.step > 4 ? 4 : b.step, ms = [79, 84, 88, 91, 96, 100], n = 4 + (r >= 1 ? 1 : 0) + (r >= 3 ? 1 : 0), i, notes = [];
      for (i = 0; i < n; i++) notes.push({ t: t + i * 0.065, f: hz(ms[i]) * b.pf, p: 0.6 + 0.4 * i / (n - 1) });
      line('sine', notes, { a: 0.003, valley: 0.32, tail: 0.7 + 0.08 * r });
      line('sine', notes, { ratio: T.bellPartial, level: 0.22, a: 0.002, valley: 0.1, tail: 0.22 });
      tone('triangle', hz(84) * b.pf, t + 0.02, 1.0 + 0.06 * r, 0.3, 0.3, 0, 0, null, 0.05);
      if (!b.lite) tone('sine', hz(91) * b.pf, t + 0.2, 0.75 + 0.08 * r, 0.01, 0.3);
    } },

    // THE Jackpot fanfare, about audio.jackpotLength. phrase2 = the second phrase follows on the same voices
    jackpot: { v: 7, lite: 5, prio: 3, rank: 2, make: function (b) {
      var ts = A.jackpotLength / 1.2, sc = scoreA(b.step);
      if (b.phrase2) sc = joinScores(sc, scoreB(b.step, T.fanfareGap));
      sc.body = null;                                   // the lead's lower octave is its body; the triangle is the finale's
      if (b.lite) { sc.perc = null; sc.bells = null; }
      fanfare(sc, b.t, ts);
    } },
    // the second phrase on its own (the game plays it as part of `jackpot`: see onEvents)
    jackpot2: { v: 7, lite: 5, prio: 3, rank: 2, make: function (b) {
      var sc = scoreB(b.step || 2, 0);
      sc.body = null;
      if (b.lite) { sc.perc = null; sc.bells = null; }
      fanfare(sc, b.t, A.jackpotLength / 1.2);
    } },
    // 0.6 s: two notes and a short chord
    jackpotShort: { v: 5, lite: 4, prio: 3, rank: 1, make: function (b) {
      var ts = C.spin.jackpotShortShow / 0.6;
      fanfare({ lead: [[0, 79, 0.07, 0.9], [0.08, 84, 0.3, 1]], chord: [[0.08, [72, 76], 0.3, 1]],
                bells: b.lite ? null : [[0.09, 88, 0.7], [0.135, 91, 0.85], [0.18, 96, 1]], rel: 0.17 }, b.t, ts);
    } },
    // a bell cascade: what a Jackpot adds while a bigger fanfare is still playing
    _accent: { v: 2, lite: 2, prio: 3, bus: true, make: function (b) {
      var t = b.t, ms = [84, 88, 91, 96, 100, 103], i, notes = [];
      for (i = 0; i < ms.length; i++) notes.push({ t: t + i * 0.05, f: hz(ms[i]), p: 0.6 + 0.08 * i });
      line('sine', notes, { a: 0.003, valley: 0.3, tail: 0.6 });
      line('sine', notes, { ratio: T.bellPartial, level: 0.2, a: 0.002, valley: 0.1, tail: 0.2 });
    } },

    // soft descending "aww" of the drooping lever: G5 sinks to E5
    droop: { v: 1, lite: 1, prio: 2, make: function (b) {
      if (!room()) return;
      var c = b.ctx, t = b.t, o = c.createOscillator(), g = c.createGain(), pf = b.pf;
      o.type = 'triangle';
      o.frequency.setValueAtTime(hz(79) * pf, t);
      o.frequency.setValueAtTime(hz(79) * pf, t + 0.08);
      o.frequency.exponentialRampToValueAtTime(hz(76) * pf, t + 0.24);
      o.frequency.exponentialRampToValueAtTime(hz(76) * pf * 0.97, t + 0.5);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.035);
      g.gain.setValueAtTime(1, t + 0.2);
      g.gain.linearRampToValueAtTime(0.45, t + 0.34);
      g.gain.linearRampToValueAtTime(0, t + 0.5);
      o.connect(g); g.connect(lowpass(1500));
      voice(o, t, t + 0.505);
    } },

    // THE finale: the biggest fanfare of the game
    finale: { v: 10, lite: 7, prio: 3, rank: 3, make: function (b) {
      var sc = scoreFinale();
      if (b.lite) { sc.bells = null; sc.perc = null; }
      fanfare(sc, b.t, 1);
    } },

    // the end card slides in: a soft breath of air and three bells
    card: { v: 3, lite: 2, prio: 2, make: function (b) {
      var t = b.t, notes = [{ t: t + 0.2, f: hz(79), p: 0.7 }, { t: t + 0.32, f: hz(84), p: 0.85 }, { t: t + 0.44, f: hz(88), p: 1 }];
      line('sine', notes, { a: 0.004, valley: 0.4, tail: 0.6 });
      line('sine', notes, { ratio: T.bellPartial, level: 0.2, a: 0.002, valley: 0.1, tail: 0.2 });
      if (!b.lite) noise(t, 0.36, 0.2, 0.3, 'bandpass', 500, 1, 2600);
    } },

    // tiny click of a HUD button
    uiTap: { v: 1, lite: 1, prio: 2, rep: true, make: function (b) {
      tone('sine', 1500 * b.j, b.t, 0.045, 0.0015, 1, 950 * b.j, 0.03);
    } }
  };

  // --------------------------------------------------------------------------
  // events -> sounds  (CONTRACT C.2, G.2)
  // --------------------------------------------------------------------------
  var O = { quiet: false, step: 0, dur: 0, n: 0, delay: 0, phrase2: false };
  function opt(quiet, step, dur, n) {
    O.quiet = !!quiet; O.step = step || 0; O.dur = dur || 0; O.n = n || 0; O.delay = 0; O.phrase2 = false;
    return O;
  }
  /** Scheduled runs follow the game clock: at ?speed=N they are N times shorter. */
  function timeScale() {
    var s = FTS.App && FTS.App.speed;
    return s > 1 ? Math.max(0.2, 1 / s) : 1;
  }

  function handleEvents(E, state, events) {
    var i, ev, ts = 0, upgraded = false, missed = false, o, pad;
    for (i = 0; i < events.length; i++) {
      ev = events[i];
      switch (ev.t) {
        case 'leverPull':
          if (!ts) ts = timeScale();
          trigger(E, 'lever', opt(ev.by === 'cat', 0, ev.downSteps / C.sim.hz * ts));
          break;
        case 'reelStop':
          trigger(E, 'reelStop', opt(ev.by === 'cat', ev.reel));
          break;
        case 'teaseStart':
          if (!ts) ts = timeScale();
          E.tease = trigger(E, 'teaseRise', opt(ev.by === 'cat', 0, ev.steps / C.sim.hz * ts));
          break;
        case 'teaseEnd':
          if (E.tease) { release(E, E.tease, now(E), T.cutFade, true); E.tease = null; }
          if (!ev.hit) { trigger(E, 'teaseMiss', opt(ev.by === 'cat')); missed = true; }
          break;
        case 'spinResult':
          if (ev.outcome === 'pair') {
            o = opt(ev.by === 'cat');
            if (missed) o.delay = 0.16;                    // a missed tease is still a Pair: first the slide, then the chime
            trigger(E, 'pair', o);
          }
          break;
        case 'jackpot':                                   // always at full volume, whoever pulled
          if (ev.short) trigger(E, 'jackpotShort', opt(false));
          else {
            o = opt(false, ev.rarity);
            o.phrase2 = ev.rarity >= 2;                    // `jackpot2` rides on the voices of `jackpot`
            trigger(E, 'jackpot', o);
          }
          break;
        case 'fruitGrow':
          trigger(E, 'grow', opt(ev.pulledBy === 'cat', C.fruits[ev.type] ? C.fruits[ev.type].rarity : 0));
          break;
        case 'fruitLand':
          if (ev.i < C.perf.landThudsPerHarvest) trigger(E, 'land', opt(ev.pulledBy === 'cat'));
          break;
        case 'discovery':
          trigger(E, 'discovery', opt(false, ev.rarity));
          break;
        case 'treePause':
          trigger(E, 'droop', opt(false));
          break;
        case 'fruitCollect':
          // the player: the streak ladder. A cat has no streak (always 1): its ladder is its own stack,
          // so four haulers twinkle up their little runs instead of repeating one note all game long
          trigger(E, 'collect', opt(ev.who > 0, ev.who > 0 ? ev.index : (ev.streak || 1) - 1));
          break;
        case 'stackFull':
          if (ev.who === 0) trigger(E, 'stackFull', opt(false));
          break;
        case 'fruitUnload':
          trigger(E, 'unload', opt(ev.who > 0, ev.k));
          break;
        case 'unloadDone':
          if (ev.who === 0) trigger(E, 'unloadDone', opt(false, 0, 0, ev.n));
          break;
        case 'sale':
          trigger(E, 'sale', opt(true, 0, 0, ev.value));
          break;
        case 'coinsCollect':
          trigger(E, 'coins', opt(ev.who > 0, 0, 0, ev.coins ? ev.coins.length : 1));
          break;
        case 'padOpen':
          trigger(E, 'padOpen', opt(false));
          break;
        case 'padDwellStart':
          if (!ts) ts = timeScale();
          E.dwell = trigger(E, 'dwell', opt(false, 0, C.padRules.dwell * ts));
          break;
        case 'padDwellCancel':
          if (E.dwell) { release(E, E.dwell, now(E), T.cutFade, true); E.dwell = null; }
          break;
        case 'padPay':
          if (!ts) ts = timeScale();
          E.dwell = null;
          trigger(E, 'pay', opt(false, 0, ev.streamSteps / C.sim.hz * ts));
          break;
        case 'upgrade':
          pad = C.pads[ev.pad];
          upgraded = true;
          if (pad && pad.id === 'goldenTree') break;        // the finale fanfare is its sound
          trigger(E, 'upgrade', opt(false, pad && pad.major ? 1 : 0));
          break;
        case 'catHired':
          o = opt(false, ev.coat);
          if (upgraded) o.delay = 0.32;                     // after the upgrade sweep, not under it
          trigger(E, 'meow', o);
          break;
        case 'finaleStart':
          trigger(E, 'finale', opt(false));
          break;
        case 'finaleCard':
          trigger(E, 'card', opt(false));
          break;
        default:
          break;                                           // every other event is silent (G.2)
      }
    }
  }

  // --------------------------------------------------------------------------
  // the real context
  // --------------------------------------------------------------------------
  function live() {
    return !!main && !muted && !hidden && !dead && ctx.state === 'running';
  }
  function applyMaster() {
    if (!main) return;
    var v = muted || hidden ? 0 : A.masterVolume, t = ctx.currentTime;
    try { main.master.gain.cancelScheduledValues(t); main.master.gain.setTargetAtTime(v, t, T.muteFade); }
    catch (err) { try { main.master.gain.value = v; } catch (e2) { /* silent */ } }
  }
  function silence() {
    if (!main) return;
    try { releaseAll(main, ctx.currentTime); } catch (err) { lastError = err; }
  }

  // --------------------------------------------------------------------------
  // offline rendering: self-test and analysis
  // --------------------------------------------------------------------------
  var SR = 44100;
  // Chrome's compressor fades its gain in during the first 0.15 s of a context: measure after that
  var PRE = 0.25;
  function offlineCtx(channels, seconds) {
    var OC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
    if (!OC) return null;
    try { return new OC(channels, Math.max(1, Math.ceil(seconds * SR)), SR); } catch (err) { return null; }
  }
  function renderCtx(oc) {
    return new Promise(function (resolve, reject) {
      var done = false;
      function ok(buf) { if (!done) { done = true; resolve(buf); } }
      oc.oncomplete = function (e) { ok(e.renderedBuffer); };
      try { var p = oc.startRendering(); if (p && p.then) p.then(ok, reject); } catch (err) { reject(err); }
    });
  }

  function fft(re, im) {
    var n = re.length, i, j = 0, k, len, half, ang, wr, wi, cr, ci, tr, ti, a, b2;
    for (i = 1; i < n; i++) {
      k = n >> 1;
      for (; j & k; k >>= 1) j ^= k;
      j ^= k;
      if (i < j) { tr = re[i]; re[i] = re[j]; re[j] = tr; ti = im[i]; im[i] = im[j]; im[j] = ti; }
    }
    for (len = 2; len <= n; len <<= 1) {
      half = len >> 1; ang = -2 * Math.PI / len; wr = Math.cos(ang); wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        cr = 1; ci = 0;
        for (k = 0; k < half; k++) {
          a = i + k; b2 = a + half;
          tr = re[b2] * cr - im[b2] * ci; ti = re[b2] * ci + im[b2] * cr;
          re[b2] = re[a] - tr; im[b2] = im[a] - ti; re[a] += tr; im[a] += ti;
          tr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = tr;
        }
      }
    }
  }

  /** Numbers of one rendered sound: wet = after the compressor (what the speaker gets), dry = in front of it. */
  function measure(wet, dry, startAt, endAt) {
    var n = wet.length, i, peak = 0, dpeak = 0, sum = 0, first = -1, lastI = -1, th, a;
    for (i = 0; i < n; i++) { a = Math.abs(wet[i]); if (a > peak) peak = a; a = Math.abs(dry[i]); if (a > dpeak) dpeak = a; }
    th = Math.max(1e-4, peak * 0.001);
    for (i = 0; i < n; i++) if (Math.abs(wet[i]) > th) { if (first < 0) first = i; lastI = i; }
    for (i = Math.max(0, first); i <= lastI; i++) sum += wet[i] * wet[i];
    // clicks: the level of the first samples after the start, and of the last samples before the stop time
    var s0 = Math.round(startAt * SR), s1 = Math.min(n, Math.round(endAt * SR)), head = 0, tail = 0;
    for (i = s0; i < s0 + 8 && i < n; i++) { a = Math.abs(dry[i]); if (a > head) head = a; }
    for (i = Math.max(0, s1 - 8); i < s1; i++) { a = Math.abs(dry[i]); if (a > tail) tail = a; }
    // spectrum of the dry signal (Hann window, zero-padded)
    var len = Math.max(1, s1 - s0), size = 1024;
    while (size < len * 2 && size < 262144) size <<= 1;
    if (len > size) len = size;
    var re = new Float64Array(size), im = new Float64Array(size), mag, num = 0, den = 0, best = 0, bi = 0, f0 = 0;
    for (i = 0; i < len; i++) re[i] = dry[s0 + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (len - 1 || 1)));
    fft(re, im);
    var mags = new Float64Array(size >> 1);
    for (i = 1; i < size >> 1; i++) {
      mag = Math.sqrt(re[i] * re[i] + im[i] * im[i]); mags[i] = mag;
      num += mag * i; den += mag;
      if (i * SR / size > 60 && mag > best) { best = mag; bi = i; }
    }
    if (bi > 1 && bi < (size >> 1) - 1) {
      var al = mags[bi - 1], be = mags[bi], ga = mags[bi + 1], dd = al - 2 * be + ga;
      f0 = (bi + (dd ? 0.5 * (al - ga) / dd : 0)) * SR / size;
    }
    // what a phone speaker keeps: the dry signal through a 24 dB / octave high-pass at 450 Hz, as dB of its level
    var w0 = 2 * Math.PI * 450 / SR, cw = Math.cos(w0), alpha = Math.sin(w0) / (2 * 0.707), a0 = 1 + alpha;
    var hb0 = (1 + cw) / 2 / a0, hb1 = -(1 + cw) / a0, ha1 = -2 * cw / a0, ha2 = (1 - alpha) / a0;
    var x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, v1 = 0, v2 = 0, x, y, v, full = 0, kept = 0;
    for (i = s0; i < s1; i++) {
      x = dry[i];
      y = hb0 * x + hb1 * x1 + hb0 * x2 - ha1 * y1 - ha2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y;
      v = hb0 * y + hb1 * u1 + hb0 * u2 - ha1 * v1 - ha2 * v2; u2 = u1; u1 = y; v2 = v1; v1 = v;
      full += x * x; kept += v * v;
    }
    return {
      dur: lastI >= 0 ? (lastI - first) / SR : 0,
      peak: peak, rms: lastI >= 0 ? Math.sqrt(sum / (lastI - first + 1)) : 0,
      dryPeak: dpeak, head: head, tail: tail,
      centroid: den ? num / den * SR / size : 0, f0: f0,
      phone: full > 0 && kept > 0 ? Math.round(100 * Math.log(kept / full) / Math.LN10) / 10 : -99
    };
  }
  function r4(x) { return Math.round(x * 10000) / 10000; }

  /** Level and strongest frequency of every `win` seconds of a rendered sound: reads a melody back as numbers. */
  function profile(d, startAt, endAt, win) {
    var out = [], s0 = Math.round(startAt * SR), s1 = Math.min(d.length, Math.round(endAt * SR)), w = Math.max(64, Math.round(win * SR));
    var size = 1024, i, k, re, im, sum, best, bi, mag;
    while (size < w * 4) size <<= 1;
    for (k = s0; k < s1; k += w) {
      re = new Float64Array(size); im = new Float64Array(size); sum = 0; best = 0; bi = 0;
      for (i = 0; i < w && k + i < d.length; i++) { re[i] = d[k + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (w - 1))); sum += d[k + i] * d[k + i]; }
      fft(re, im);
      for (i = 1; i < size >> 1; i++) { mag = re[i] * re[i] + im[i] * im[i]; if (mag > best) { best = mag; bi = i; } }
      out.push([Math.round((k - s0) / SR * 1000) / 1000, r4(Math.sqrt(sum / w)), Math.round(bi * SR / size)]);
    }
    return out;
  }

  /** Render ONE sound through the real allocator on an OfflineAudioContext and measure it. */
  function analyze(name, opts) {
    var probe = offlineCtx(1, 0.01), E, inst, len, oc, mg;
    if (!probe) return Promise.resolve({ name: name, ok: false, unsupported: true, peak: 0, rms: 0 });
    try {
      E = makeEngine(probe, { virtual: true, jitter: false });        // pass 1: how long is it?
      E.vt = PRE;
      inst = trigger(E, name, opts);
      if (!inst) return Promise.resolve({ name: name, ok: false, dropped: true, peak: 0, rms: 0 });
      len = inst.end + 0.3;
      oc = offlineCtx(2, len);
      mg = oc.createChannelMerger(2); mg.connect(oc.destination);
      E = makeEngine(oc, { virtual: true, jitter: false, out: mg, outIn: 0, dry: mg, dryIn: 1 });
      E.vt = PRE;
      inst = trigger(E, name, opts);
    } catch (err) {
      lastError = err;
      return Promise.resolve({ name: name, ok: false, error: String(err), peak: 0, rms: 0 });
    }
    var voices = inst.v.length, end = inst.end, declared = SOUNDS[name].v;
    return renderCtx(oc).then(function (buf) {
      var m = measure(buf.getChannelData(0), buf.getChannelData(1), PRE + T.lead + (opts && opts.delay > 0 ? +opts.delay : 0), end);
      if (opts && opts.profile) m.profile = profile(buf.getChannelData(1), PRE + T.lead, end, opts.profile);
      return {
        name: name, peak: r4(m.peak), rms: r4(m.rms), ok: m.rms > 1e-4 && m.peak > 1e-3 && m.peak < 1 && voices <= declared,
        dur: Math.round(m.dur * 1000) / 1000, len: Math.round((end - PRE - T.lead) * 1000) / 1000, voices: voices,
        dryPeak: r4(m.dryPeak), head: r4(m.head), tail: r4(m.tail), centroid: Math.round(m.centroid), f0: Math.round(m.f0 * 10) / 10,
        phone: m.phone, profile: m.profile,
        raw: opts && opts.raw ? { sr: SR, start: PRE + T.lead, end: end, dry: buf.getChannelData(1), wet: buf.getChannelData(0) } : undefined
      };
    }, function (err) { return { name: name, ok: false, error: String(err), peak: 0, rms: 0 }; });
  }

  /** The representative options each name is rendered with in the self-test. */
  var TEST_OPTS = {
    teaseRise: { dur: 1 }, coins: { n: 12 }, sale: { n: 24 }, unloadDone: { n: 6 }, collect: { step: 4 }, unload: { step: 4 },
    jackpot2: { step: 3 }, discovery: { step: 2 }, upgrade: { step: 1 }, reelStop: { step: 1 }
  };

  function sequence(list, fn) {
    var out = [], p = Promise.resolve();
    list.forEach(function (item) { p = p.then(function () { return fn(item); }).then(function (r) { out.push(r); }); });
    return p.then(function () { return out; });
  }

  /** The voice storm of CONTRACT D.6: one Jackpot at full caps inside 0.5 s, through the real allocator. */
  function storm() {
    var oc = offlineCtx(1, PRE + 3.6), E, state, s, i, evs, mk, peakAt = [];
    if (!oc) return Promise.resolve({ stormPeak: 0, unsupported: true });
    E = makeEngine(oc, { virtual: true });
    state = (FTS.App && FTS.App.state) || FTS.Sim.create({ seed: 1 });
    mk = function (name, f) { return FTS.Demo.event(name, state, f); };
    var coins = [];
    for (i = 0; i < 60; i++) coins.push({ id: 9000 + i, x: 9.4, y: 10.2, value: 5, kind: 0 });
    var grown = 0, landed = 0, picked = 0, unloaded = 0;
    for (s = 0; s < 30; s++) {
      E.vt = PRE + s / C.sim.hz;
      evs = [];
      if (s === 0) evs.push(mk('jackpot', { rarity: 4, count: 36, short: false, mega: false }), mk('upgrade'));
      if (s >= 1 && s <= 12) for (i = 0; i < 3; i++) evs.push(mk('fruitGrow', { i: grown++, n: 36 }));
      if (s >= 13 && s <= 24) for (i = 0; i < 3; i++) evs.push(mk('fruitLand', { i: landed++, n: 36 }));
      if (s >= 3 && s <= 26) evs.push(mk('fruitCollect', { streak: ++picked }));
      if (s >= 8 && s <= 26 && s % 2 === 0) evs.push(mk('fruitUnload', { k: unloaded++ }));
      if (s === 5 || s === 20) evs.push(mk('sale'));
      if (s === 12) evs.push(mk('coinsCollect', { coins: coins, amount: 300 }));
      handleEvents(E, state, evs);
      peakAt.push(countVoices(E, E.vt));
    }
    var res = { stormPeak: E.peak, plays: E.plays, drops: E.drops, steals: E.steals, errors: E.errors,
                sent: { fruitGrow: grown, fruitLand: landed, fruitCollect: picked, fruitUnload: unloaded },
                played: E.stat, voicesByStep: peakAt };
    return renderCtx(oc).then(function (buf) {
      var d = buf.getChannelData(0), i2, a, pk = 0, sum = 0;
      for (i2 = 0; i2 < d.length; i2++) { a = Math.abs(d[i2]); if (a > pk) pk = a; sum += a * a; }
      res.stormLevel = r4(pk); res.stormRms = r4(Math.sqrt(sum / d.length));
      return res;
    }, function () { return res; });
  }

  // --------------------------------------------------------------------------
  // public API (CONTRACT D.6)
  // --------------------------------------------------------------------------
  var Audio = {
    /** Every sound name (CONTRACT G). selfTest renders each of them. */
    NAMES: ['lever', 'reelTick', 'reelStop', 'teaseRise', 'teaseMiss', 'pair', 'grow', 'land',
            'collect', 'stackFull', 'unload', 'unloadDone', 'sale', 'coins', 'padOpen', 'dwell',
            'pay', 'upgrade', 'meow', 'discovery', 'jackpot', 'jackpot2', 'jackpotShort',
            'droop', 'finale', 'card', 'uiTap'],

    peakVoices: 0,        // highest number of simultaneous voices since the last stopAll (test 11)

    /** Prepare tables. Does NOT create the AudioContext (no user gesture yet). */
    init: function () {
      if (typeof window === 'undefined' || !(window.AudioContext || window.webkitAudioContext)) dead = true;
    },

    /** Call from every pointerup / touchend / click / keydown: create or resume the context. */
    unlock: function () {
      if (dead) return;
      try {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) { dead = true; return; }
          try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e1) { ctx = new AC(); }
          main = makeEngine(ctx, {});
          main.master.gain.value = muted || hidden ? 0 : A.masterVolume;
          // old iOS: a source has to start inside the gesture (one silent sample; not a voice)
          var s = ctx.createBufferSource();
          s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          s.connect(ctx.destination); s.start(0);
        }
        if (!hidden && ctx.state !== 'running' && ctx.resume) {
          var p = ctx.resume();
          if (p && p.then) p.then(noop, noop);
        }
      } catch (err) {
        lastError = err;
        if (!main) { ctx = null; if (++fails >= 3) dead = true; }
      }
    },

    /** 'none' (no context yet or unsupported) | 'suspended' | 'running' */
    contextState: function () {
      if (!ctx) return 'none';
      return ctx.state === 'running' ? 'running' : 'suspended';
    },

    /** Once per sim step: turn that step's events into sound. */
    onEvents: function (state, events) {
      if (!events || !events.length) return;
      if (cap) { handleEvents(cap, state, events); return; }
      if (!live()) return;
      try { handleEvents(main, state, events); } catch (err) { lastError = err; }
      if (main.peak > Audio.peakVoices) Audio.peakVoices = main.peak;
    },

    /**
     * Presentation-timed sound. name: one of NAMES (others are ignored).
     * opts: { pitch (semitones), step (ladder position), vol (0..1), quiet (true = cat / customer volume) }
     */
    play: function (name, opts) {
      if (!SOUNDS[name]) return;
      if (cap) { trigger(cap, name, opts); return; }
      if (!live()) return;
      try { trigger(main, name, opts); } catch (err) { lastError = err; }
      if (main.peak > Audio.peakVoices) Audio.peakVoices = main.peak;
    },

    setMuted: function (m) {
      m = !!m;
      if (m === muted) return;
      muted = m;
      try { if (muted) silence(); applyMaster(); } catch (err) { lastError = err; }
    },
    toggleMute: function () { Audio.setMuted(!muted); return muted; },
    isMuted: function () { return muted; },

    /** Tab hidden: silence at once. */
    suspend: function () {
      hidden = true;
      try {
        silence(); applyMaster();
        if (ctx && ctx.suspend && ctx.state === 'running') { var p = ctx.suspend(); if (p && p.then) p.then(noop, noop); }
      } catch (err) { lastError = err; }
    },
    /** Tab shown again: come back without a burst (nothing was queued, every voice was let go). */
    resume: function () {
      hidden = false;
      try {
        if (ctx && ctx.resume && ctx.state !== 'running') { var p = ctx.resume(); if (p && p.then) p.then(noop, noop); }
        applyMaster();
      } catch (err) { lastError = err; }
    },

    /** Stop every voice and clear ladders, throttle and ducking (restart). */
    stopAll: function () {
      try { silence(); } catch (err) { lastError = err; }
      if (main) main.peak = 0;
      Audio.peakVoices = 0;
    },

    /** Voices sounding right now. */
    voiceCount: function () {
      if (!main) return 0;
      try { return countVoices(main, ctx.currentTime); } catch (err) { return 0; }
    },

    /**
     * Render every sound through an OfflineAudioContext, then the voice storm through the real
     * allocator (CONTRACT D.6). -> Promise<{ ok, results: [{ name, peak, rms, ok, ... }], stormPeak, ... }>
     * ok = every sound is non-silent and peaks below 1.0, and stormPeak <= audio.maxVoices.
     * Works before any user gesture and in a hidden tab. Never rejects.
     */
    selfTest: function () {
      var out = { ok: false, results: [], stormPeak: 0 };
      try {
        if (!offlineCtx(1, 0.01)) { out.unsupported = true; return Promise.resolve(out); }
        return sequence(Audio.NAMES, function (name) { return analyze(name, TEST_OPTS[name]); }).then(function (rows) {
          out.results = rows;
          return storm();
        }).then(function (st) {
          var ok = true, i;
          for (i = 0; i < out.results.length; i++) if (!out.results[i].ok) ok = false;
          for (var key in st) out[key] = st[key];
          out.ok = ok && out.results.length === Audio.NAMES.length && st.stormPeak > 0 && st.stormPeak <= A.maxVoices &&
                   !(st.stormLevel >= 1) && !st.errors;
          return out;
        }).then(null, function (err) { out.error = String(err); out.ok = false; return out; });
      } catch (err) { out.error = String(err); return Promise.resolve(out); }
    },

    // ---- debug helpers (not part of the contract; harmless) -------------------------------------
    /** Promise<row>: one sound rendered offline and measured (duration, peak, rms, head, tail, centroid, f0). */
    analyze: function (name, opts) { return analyze(name, opts || TEST_OPTS[name]); },
    /** Promise<rows>: every name (plus the internal accent). */
    analyzeAll: function () {
      return sequence(Audio.NAMES.concat(['_accent']), function (name) { return analyze(name, TEST_OPTS[name]); });
    },
    /** Promise<[{ ladder, k, midi, want, got, cents }]>: the rendered fundamental of every ladder step. */
    ladderCheck: function () {
      var jobs = [], k;
      for (k = 0; k < A.ladderSteps + 2; k++) jobs.push({ ladder: 'collect', base: A.collectBase, k: k });
      for (k = 0; k < A.ladderSteps + 2; k++) jobs.push({ ladder: 'unload', base: A.unloadBase, k: k });
      return sequence(jobs, function (j) {
        return analyze(j.ladder, { step: j.k }).then(function (r) {
          var midi = ladder(j.base, j.k), want = hz(midi);
          return { ladder: j.ladder, k: j.k, midi: midi, want: Math.round(want * 10) / 10, got: r.f0,
                   cents: Math.round(1200 * Math.log(r.f0 / want) / Math.LN2) };
        });
      });
    },
    storm: storm,
    ladderNote: ladder,
    /**
     * Measure the REAL game without making a sound and without a running context: dryRun(true) sends
     * everything onEvents / play receive into a virtual engine (the real allocator) whose clock only
     * moves with dryRunStep(seconds); dryRun(false) ends it and returns what happened:
     * { seconds, plays, drops, steals, peak, played: { name: [played, dropped] }, voices: [time share by voice count] }.
     * Drive it with:  for (...) { __game.frame(1 / 60); Audio.dryRunStep(1 / 60); }
     */
    dryRun: function (on) {
      var r = null, oc;
      if (cap) {
        r = { seconds: Math.round(cap.vt * 100) / 100, plays: cap.plays, drops: cap.drops, steals: cap.steals, errors: cap.errors,
              peak: cap.peak, played: cap.stat, voices: cap.hist };
        cap = null;
      }
      if (on) {
        oc = offlineCtx(1, 1);
        if (!oc) return null;
        cap = makeEngine(oc, { virtual: true });
        cap.hist = [];
        return true;
      }
      return r;
    },
    dryRunStep: function (dt) {
      if (!cap) return 0;
      var n = countVoices(cap, cap.vt);
      cap.hist[n] = (cap.hist[n] || 0) + 1;
      cap.vt += dt > 0 ? dt : 1 / C.sim.hz;
      return n;
    },
    /** What the engine is doing: for the console. */
    debug: function () {
      return { state: Audio.contextState(), raw: ctx ? ctx.state : 'none', live: live(), muted: muted, hidden: hidden, dead: dead,
               voices: Audio.voiceCount(), peak: Audio.peakVoices, plays: main ? main.plays : 0, drops: main ? main.drops : 0,
               steals: main ? main.steals : 0, errors: main ? main.errors : 0, lastError: lastError ? String(lastError) : null,
               sampleRate: ctx ? ctx.sampleRate : 0 };
    }
  };

  FTS.Audio = Audio;

})(FTS);

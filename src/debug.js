/* ==========================================================================
 * src/debug.js  —  FTS.Debug: window.__game hooks, URL flags, error banner,
 *                  debug overlay.
 * Owner: shell agent.   Browser-only.
 * The hook names of CONTRACT H.2 are frozen; additions are allowed.
 *
 * URL flags (GDD §16, CONTRACT H.1):  ?seed=N  ?speed=N  ?bot=1  ?bot=careless  ?debug=1
 * ?demo=1 (the architect's fixture scene, src/demo.js). Any flag makes the run a "debug
 * run": it neither loads nor saves nor wipes. ?seed=N&bot=1 (or bot=careless) replays seed
 * N of the headless test exactly: the bot is created with the game's seed and plays from
 * step 0. Calling setSpeed, advance, bot, grant, stress or demo also makes the run a debug run.
 *
 * The error banner (#fts-error, styled in shell.html): every uncaught error, every
 * unhandled promise rejection, every load-time error of a source file (the build wrapper
 * writes those) and every error main.js catches around a module call (Debug.report).
 * The game never fails silently (GDD §16).
 *
 * The ?debug=1 overlay: frame interval, object counts, sprite cache, missing sprites,
 * in the bottom-left corner (portrait: inside the thumb zone; landscape: beside the yard),
 * never over the HUD row. Its text is rebuilt four times a second into a small offscreen
 * canvas; a frame costs one drawImage.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG;
  var App = null;                 // set by init

  // frame interval statistics: a ring of the last RING intervals (ms)
  var RING = 240;
  var ring = new Float64Array(RING), ringN = 0, ringAt = 0, lastFrameT = 0;

  var counts = {};                // banner message -> how many times it was reported
  var checkProblems = [];         // first failures of Sim.check / event validation during steps (debug runs)

  // overlay cache
  var ov = { canvas: null, ctx: null, w: 0, h: 0, at: -1e9, state: null, vw: 0, vh: 0, dirty: true };
  var OV_EVERY = 250;             // ms between rebuilds of the overlay text
  var OV_FONT = '600 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  var OV_LINE = 13, OV_PAD = 5, OV_MAXCH = 46;

  var Debug = {
    flags: parseFlags(),
    errors: [],                   // distinct messages shown in the banner, in order of first appearance

    /** Called first thing in boot: error banner + window.__game. */
    init: function (app) {
      App = app;
      window.addEventListener('error', function (e) {
        var msg = e && e.message ? String(e.message) : 'error';
        if (msg.indexOf('ResizeObserver loop') === 0) return;      // a browser notice, not an error of the game
        if (e && e.filename) msg += ' @' + String(e.filename).split('/').pop().split('?')[0] + ':' + e.lineno;
        Debug.showError(msg);
      });
      window.addEventListener('unhandledrejection', function (e) {
        var r = e && e.reason;
        Debug.showError('unhandled rejection: ' + (r && r.message ? r.message : String(r)));
      });
      window.__game = makeHooks();
      if ((FTS.loadErrors || []).length) paintBanner();            // the wrapper's text, in our layout
    },

    /**
     * An error that was CAUGHT so that the rest of the game keeps running (main.js guards
     * every module call): it still goes to the banner and, with its stack, to the console.
     */
    report: function (err, where) {
      var msg = (where ? where + ': ' : '') + (err && err.message ? err.message : String(err));
      if (!counts[msg] && window.console && console.error) console.error('[FTS] ' + (where || 'error'), err);
      Debug.showError(msg);
    },

    /** Red on-screen banner; the game never fails silently (GDD §16). */
    showError: function (message) {
      message = String(message);
      var n = counts[message] = (counts[message] || 0) + 1;
      if (n === 1) {
        if (Debug.errors.length >= 50) return;                     // a runaway: the first fifty tell the story
        Debug.errors.push(message);
      }
      // an error that repeats every frame must not rewrite the DOM every frame
      if (n === 1 || n === 2 || n === 10 || n === 100 || n === 1000) paintBanner();
    },

    /**
     * Once per sim step (main.js). With ?debug=1: Sim.check and the event catalogue after
     * every step; the first failures go to the banner and to __game.check().
     */
    onStep: function (state, events) {
      if (!Debug.flags.debug || checkProblems.length >= 5) return;
      var i, bad;
      for (i = 0; i < events.length; i++) {
        bad = FTS.Events.validate(events[i]);
        if (bad) { noteProblem('step ' + state.step + ': ' + bad); break; }
      }
      bad = FTS.Sim.check(state);
      if (bad.length) noteProblem('step ' + state.step + ': ' + bad[0]);
    },

    /** Once per animation frame with the rAF timestamp (ms): frame interval statistics. */
    frameTick: function (tMs) {
      if (lastFrameT && tMs > lastFrameT) {
        ring[ringAt] = tMs - lastFrameT;
        ringAt = (ringAt + 1) % RING;
        if (ringN < RING) ringN++;
      }
      lastFrameT = tMs;
    },

    /** Forget the running interval (after a pause: the gap is not a frame). */
    frameReset: function () { lastFrameT = 0; },

    /** Average / max frame interval over the last n animation frames (ms). */
    frameStats: function (n) {
      n = Math.min(ringN, n > 0 ? n : 120);
      var sum = 0, max = 0;
      for (var i = 1; i <= n; i++) {
        var v = ring[(ringAt - i + RING * 2) % RING];
        sum += v; if (v > max) max = v;
      }
      return { frames: n, avg: n ? sum / n : 0, max: max };
    },

    /** Last layer of Render.draw: on-screen frame interval and object counts (?debug=1). */
    draw: function (ctx, state) {
      if (!Debug.flags.debug || !state) return;
      var V = FTS.View, t = now();
      if (ov.dirty || t - ov.at >= OV_EVERY || ov.state !== state || ov.vw !== V.w || ov.vh !== V.h) buildOverlay(state, t);
      if (!ov.canvas || !ov.w) return;
      var x = 4 + V.safe.left, y = V.h - V.safe.bottom - 4 - ov.h;
      // The joystick is the one HUD element that can appear anywhere, also in this corner:
      // while its ring overlaps the read-out, the read-out turns faint and the stick shows through.
      var J = FTS.Input && FTS.Input.joystick, r = C.input.fullSpeed * 1.4, faint = false;
      if (J && J.active) faint = J.baseX + r > x && J.baseX - r < x + ov.w && J.baseY + r > y && J.baseY - r < y + ov.h;
      if (faint) ctx.globalAlpha = 0.25;
      ctx.drawImage(ov.canvas, x, y, ov.w, ov.h);
      if (faint) ctx.globalAlpha = 1;
    }
  };

  // ==========================================================================
  // banner
  // ==========================================================================
  function noteProblem(text) {
    checkProblems.push(text);
    Debug.showError('check() failed at ' + text);
  }

  function paintBanner() {
    try {
      var el = document.getElementById('fts-error');
      if (!el) {                                                   // a shell without the element (tests)
        el = document.createElement('div');
        el.id = 'fts-error';
        el.setAttribute('style', 'position:fixed;left:0;right:0;top:0;z-index:99999;background:#c62828;color:#fff;' +
          'font:600 13px/1.35 system-ui,sans-serif;padding:8px 12px;white-space:pre-wrap;pointer-events:none');
        (document.body || document.documentElement).appendChild(el);
      }
      var lines = [], load = FTS.loadErrors || [], i, MAX = 6;
      for (i = 0; i < load.length && lines.length < 3; i++) lines.push('failed to load ' + load[i]);
      // the newest runtime errors: they are the ones somebody is looking for
      var first = Math.max(0, Debug.errors.length - (MAX - lines.length));
      for (i = first; i < Debug.errors.length; i++) {
        var m = Debug.errors[i], n = counts[m] || 1;
        lines.push(m + (n > 1 ? '  (x' + (n >= 1000 ? '1000+' : n >= 100 ? '100+' : n >= 10 ? '10+' : n) + ')' : ''));
      }
      var hiddenCount = load.length + Debug.errors.length - lines.length;
      if (hiddenCount > 0) lines.push('... and ' + hiddenCount + ' more: see __game.errors');
      el.textContent = lines.join('\n');
    } catch (e) { /* nothing more we can do */ }
  }

  // ==========================================================================
  // overlay
  // ==========================================================================
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }
  function clip(s) { return s.length > OV_MAXCH ? s.slice(0, OV_MAXCH - 1) + '…' : s; }

  function overlayLines(state) {
    var V = FTS.View, fs = Debug.frameStats(60), e = state.eff, lines = [], i;
    var grow = 0, air = 0, ground = 0, carried = state.player.stack.length;
    for (i = 0; i < state.fruits.length; i++) {
      var f = state.fruits[i];
      if (!f.alive) continue;
      if (f.state === 'grow') grow++; else if (f.state === 'fall') air++; else ground++;
    }
    for (i = 0; i < state.cats.length; i++) carried += state.cats[i].stack ? state.cats[i].stack.length : 0;
    var cs = { entries: 0, pixels: 0 }, fx = 0, voices = 0;
    try { cs = FTS.Sprites.cacheStats(); } catch (err) { /* counts only */ }
    try { fx = FTS.Fx.count(); } catch (err) { /* counts only */ }
    try { voices = FTS.Audio.voiceCount(); } catch (err) { /* counts only */ }

    lines.push(fs.frames
      ? fs.avg.toFixed(1) + 'ms max ' + fs.max.toFixed(1) + '  ' + (fs.avg > 0 ? Math.round(1000 / fs.avg) : 0) + 'fps'
      : 'no animation frames yet');
    lines.push(V.w + 'x' + V.h + ' @' + (Math.round(V.dpr * 100) / 100) + '  ' + V.cam.ppu.toFixed(1) + 'px/u' + (V.cam.follow ? ' follow' : ''));
    lines.push(FTS.util.clock(state.step / C.sim.hz) + ' #' + state.step + ' x' + App.speed + (App.botOn ? ' bot' : '') +
      (App.frozen ? ' FROZEN' : '') + (App.hidden ? ' HIDDEN' : '') + ' seed ' + App.seed);
    lines.push('fruit grow ' + grow + ' air ' + air + ' gnd ' + ground + ' out ' + state.tree.out + '/' + e.groundCap);
    lines.push('carry ' + carried + ' stock ' + state.stand.stock.length + '/' + e.storageCap + ' cust ' + state.customersAlive + ' cats ' + state.cats.length);
    lines.push('coins ' + state.coinsAlive + ' mat ' + state.matValue + ' bal ' + state.balance + ' buy ' + state.boughtCount + '/' + C.purchases.length);
    lines.push('fx ' + fx + ' voices ' + voices + ' sprites ' + cs.entries + ' ' + (cs.pixels / 1e6).toFixed(1) + 'Mpx');
    lines.push('guide ' + state.guide.kind + (state.guide.on ? '' : ' (off)') + '  spin ' + state.spin.n + (state.tree.paused ? ' PAUSED' : ''));

    var missing = Object.keys(FTS.Sprites.missing || {});
    if (missing.length) lines.push('MISSING ' + missing.length + ': ' + missing.join(' '));
    var ph = 0;
    for (var k in (FTS.Sprites.placeholders || {})) if (FTS.Sprites.placeholders[k]) ph++;
    if (ph) lines.push('placeholder sprites ' + ph);
    var B = FTS.BUILD;
    if (B && B.substituted && B.substituted.length) lines.push('OLD FILES ' + B.substituted.join(' '));
    if (B && B.skipped && B.skipped.length) lines.push('LEFT OUT ' + B.skipped.join(' '));
    if (FTS.Sim.STUB) lines.push('SIM STUB');
    if (checkProblems.length) lines.push('CHECK ' + checkProblems[0]);
    for (i = 0; i < lines.length; i++) lines[i] = clip(lines[i]);
    return lines;
  }

  function buildOverlay(state, t) {
    var V = FTS.View, lines, i;
    try { lines = overlayLines(state); } catch (err) { lines = ['overlay: ' + (err && err.message ? err.message : err)]; }
    if (!ov.canvas) { ov.canvas = document.createElement('canvas'); ov.ctx = ov.canvas.getContext('2d'); }
    var g = ov.ctx, dpr = V.dpr || 1, wide = 0;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.font = OV_FONT;
    for (i = 0; i < lines.length; i++) { var lw = g.measureText(lines[i]).width; if (lw > wide) wide = lw; }
    var w = Math.max(40, Math.min(Math.ceil(wide) + OV_PAD * 2, V.w - 8 - V.safe.left - V.safe.right));
    var h = lines.length * OV_LINE + OV_PAD * 2;
    var bw = Math.ceil(w * dpr), bh = Math.ceil(h * dpr);
    if (ov.canvas.width !== bw) ov.canvas.width = bw;
    if (ov.canvas.height !== bh) ov.canvas.height = bh;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,16,12,0.62)';
    g.fillRect(0, 0, w, h);
    g.font = OV_FONT; g.textAlign = 'left'; g.textBaseline = 'top';
    for (i = 0; i < lines.length; i++) {
      var warnLine = /^(MISSING|OLD FILES|LEFT OUT|SIM STUB|CHECK|placeholder)/.test(lines[i]);
      g.fillStyle = warnLine ? '#ffd27a' : '#fff';
      g.fillText(lines[i], OV_PAD, OV_PAD + i * OV_LINE + 1);
    }
    ov.w = w; ov.h = h; ov.at = t; ov.state = state; ov.vw = V.w; ov.vh = V.h; ov.dirty = false;
  }

  // ==========================================================================
  // URL flags
  // ==========================================================================
  function parseFlags() {
    var f = { seed: null, speed: 1, bot: false, careless: false, debug: false, demo: false, any: false };
    try {
      var q = new URLSearchParams(window.location.search);
      var on = function (name) { var v = q.get(name); return v === '1' || v === 'true' || (v === '' && q.has(name)); };
      if (q.has('seed') && q.get('seed') !== '') {
        var sd = Number(q.get('seed'));
        if (sd === sd && sd !== Infinity && sd !== -Infinity) f.seed = sd >>> 0;
      }
      if (q.has('speed')) { var s = Number(q.get('speed')); if (s > 0 && s <= 64) f.speed = s; }
      if (on('bot') || q.get('bot') === 'careless') { f.bot = true; f.careless = q.get('bot') === 'careless'; }
      if (on('debug')) f.debug = true;
      if (on('demo')) f.demo = true;
      // ANY of the flag names in the address makes the run a debug run (no load, no save), also
      // with a value that switches nothing on (?debug=0, ?speed=999): whoever typed it is testing,
      // and a test must never overwrite or load a player's save by accident.
      var names = ['seed', 'speed', 'bot', 'debug', 'demo'];
      for (var i = 0; i < names.length; i++) if (q.has(names[i])) f.any = true;
    } catch (e) { /* no URL (tests) */ }
    return f;
  }

  // ==========================================================================
  // window.__game
  // ==========================================================================
  function makeHooks() {
    function touched() { ov.dirty = true; }        // a debug-driven change: the overlay shows it at once
    var hooks = {
      /** The live simulation state (a new object after reset()). */
      get state() { return App.state; },
      config: C,
      /** The whole namespace, for poking around in the console. Debug only. */
      fts: FTS,
      /** Every message the red banner has shown: load-time errors of source files first. */
      get errors() { return (FTS.loadErrors || []).concat(Debug.errors); },

      /** Game speed multiplier (0 < n <= 64; anything else keeps the old one). Returns the speed. Makes the run a debug run. */
      setSpeed: function (n) { App.debugRun = true; touched(); return App.setSpeed(n); },
      /**
       * Run `seconds` of game time: sim + bot only, no presentation, no drawing, as fast as
       * possible; then presentation is re-synced and drawn once. Returns the step count.
       */
      advance: function (seconds) { App.debugRun = true; touched(); return App.advance(seconds); },
      /** Bot on / off. opts: { careless: true }. */
      bot: function (on, opts) { App.debugRun = true; touched(); return App.setBot(on !== false, opts); },
      /** Add coins to the balance (Sim.grant). Returns the balance. */
      grant: function (coins) { App.debugRun = true; touched(); return FTS.Sim.grant(App.state, coins); },
      /** true: fill every cap and draw the scene CONFIG.perf.stressDraws times per frame; false: draw once again. */
      stress: function (on) { App.debugRun = true; touched(); return App.setStress(on !== false); },
      /** Milestone and purchase times, coins per minute, peaks, escalation ratios, plus presentation extras. */
      stats: function () {
        var s = FTS.Sim.stats(App.state);
        try { s.particles = FTS.Fx.count(); } catch (e) { s.particles = 0; }
        try { s.peakVoices = FTS.Audio.peakVoices || 0; } catch (e) { s.peakVoices = 0; }
        s.frame = Debug.frameStats(120);
        try { s.spriteCache = FTS.Sprites.cacheStats(); } catch (e) { s.spriteCache = { entries: 0, pixels: 0 }; }
        return s;
      },
      /** Conservation and sanity rules now, missing sprites, banner errors: { ok, problems: [...] }. */
      check: function () {
        var problems = FTS.Sim.check(App.state).concat(checkProblems);
        var missing = Object.keys(FTS.Sprites.missing || {});
        if (missing.length) problems.push('missing sprites: ' + missing.join(', '));
        var errors = (FTS.loadErrors || []).concat(Debug.errors);
        if (errors.length) problems.push('errors: ' + errors.join(' | '));
        return { ok: problems.length === 0, problems: problems };
      },
      /** Promise<{ ok, results, stormPeak }> — every sound rendered offline (CONTRACT D.6). */
      audioSelfTest: function () { return FTS.Audio.selfTest(); },
      /** Clean restart (wipes the save, except in a debug run), drawn once. */
      reset: function () { var r = App.restart(); touched(); App.render(); return r; },
      /**
       * Drive the whole pipeline by hand, without requestAnimationFrame: run `seconds` of
       * game time WITH presentation (input or bot -> Sim.step -> events to audio, view, fx,
       * hud -> their update, in 1/60 s slices), then render exactly once. frame() or frame(0)
       * only updates with dt 0 and re-renders. Applies a pending resize first. Works while
       * the page is hidden. Returns the step count.
       */
      frame: function (seconds) { touched(); return App.frame(seconds || 0); },
      /**
       * Promise<{ frames, avg, max, throttled }>: intervals of the next n (default 120)
       * animation frames in ms (acceptance test 7). Never hangs: when the frames have not
       * arrived after 10 s (a hidden pane throttles requestAnimationFrame) it resolves with
       * what it has and throttled: true. Such a result says nothing about performance.
       * Extras: min, p95, over (intervals above CONFIG.perf.targetFrameMs), hidden.
       */
      measure: function (n) {
        n = n > 0 ? Math.floor(n) : 120;
        return new Promise(function (resolve) {
          var times = [], last = 0, done = false, timer = 0;
          function finish(throttled) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            var sum = 0, max = 0, min = times.length ? Infinity : 0, over = 0, i;
            for (i = 0; i < times.length; i++) {
              sum += times[i];
              if (times[i] > max) max = times[i];
              if (times[i] < min) min = times[i];
              if (times[i] > C.perf.targetFrameMs) over++;
            }
            var sorted = times.slice().sort(function (a, b) { return a - b; });
            resolve({
              frames: times.length, avg: times.length ? sum / times.length : 0, max: max, throttled: throttled,
              min: min, p95: sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0,
              over: over, hidden: document.visibilityState === 'hidden' || App.hidden
            });
          }
          function f(t) {
            if (done) return;
            if (last) times.push(t - last);
            last = t;
            if (times.length < n) requestAnimationFrame(f); else finish(false);
          }
          requestAnimationFrame(f);
          timer = setTimeout(function () { finish(true); }, 10000);      // a debug hook, not a game rule
        });
      },
      /**
       * hide(true) pauses and silences the game exactly as a hidden tab does (and saves, outside
       * debug runs); hide(false) continues it: no catch-up, nothing lost (acceptance test 8).
       * A real visibilitychange afterwards takes over again. Returns the hidden state.
       */
      hide: function (on) { touched(); return App.setHidden(on !== false); },
      /**
       * One animation frame of the REAL loop as if `ms` milliseconds had passed (default 16.7):
       * hidden check, stall clamp, step cap and backlog drop included. Returns the step count.
       * Use it with hide() for acceptance test 8; use frame(seconds) to move game time on.
       */
      tick: function (ms) { touched(); return App.tickBy(ms == null ? 1000 / 60 : ms); },
      /** Architect's fixture: freeze the sim on a busy made-up mid-game scene (src/demo.js). */
      demo: function () { App.debugRun = true; touched(); return App.setDemo(true); },
      /** Push a sample event (src/demo.js) through audio, view, fx and hud. fields override the sample. Returns the event. */
      emit: function (name, fields) { touched(); return App.emit(name, fields); }
    };
    return hooks;
  }

  FTS.Debug = Debug;

})(FTS);

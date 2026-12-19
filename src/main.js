/* ==========================================================================
 * src/main.js  —  FTS.App: boot, fixed-step loop, resize, visibility pause.
 * Owner: shell agent.   Browser-only. Last file of the build.
 * The frame pseudocode of CONTRACT D.1 and the hook names of H.2 are frozen;
 * additions are allowed.
 *
 * The loop (GDD §16 "Game loop", CONTRACT D.1):
 *   - requestAnimationFrame drives it; the simulation advances in fixed steps of 1/60 s from
 *     an accumulator, at most maxStepsPerFrame x max(1, speed) steps per frame; the rest of a
 *     backlog is dropped. A frame interval is clamped to 0.25 s first.
 *   - after every step that step's events go to Audio, View, Fx, Hud, Debug (fixed order).
 *   - then presentation is updated once and the scene is drawn with the interpolation
 *     factor alpha = accumulator / step, so the game has the same speed on any refresh rate.
 *   - hidden tab: nothing runs, audio is silent, the game is saved; on return exactly one
 *     step runs in the first frame: no catch-up.
 *   - the canvas is re-laid out whenever its CSS box, the device pixel ratio or the
 *     safe-area insets change: backing store = CSS size x min(devicePixelRatio, camera.maxDpr).
 *
 * Additions to D.1 (each one is listed in docs/notes/shell.md):
 *   - every call into another module is guarded: an error in one module is shown in the red
 *     banner (FTS.Debug.report) and the other modules and the next frame still run.
 *   - frame intervals within shellTune.snap of 1/60 s or 1/120 s count as exactly that, and
 *     the accumulator starts half a step in (shellTune.phase): on a 60 Hz or 120 Hz screen the
 *     step cadence is then perfectly regular instead of flipping between 0, 1 and 2 steps per
 *     frame whenever timer noise crosses a step boundary.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG;
  var STEP = C.sim.dt;

  // ---- tunables of the shell (CONTRACT A.6) -----------------------------------------
  var TUNE = C.shellTune = {
    phase: 0.5,           // steps: where the accumulator starts after boot, restart, a pause or a dropped backlog.
                          //   Half a step = the widest margin against timer noise on a 60 Hz screen, and the
                          //   picture is half a step behind the simulation instead of a whole one
    snap: 0.0002,         // s: a frame interval this close to 1/60 s (half of it: to 1/120 s) is taken as exact
    stall: 0.25,          // s: a longer frame interval is cut to this (D.1), then the step cap drops the rest
    prewarmMs: 4,         // ms per frame spent pre-baking sprites after a resize
    safePoll: 30,         // frames between two looks at the safe-area insets (they have no change event)
    maxPixels: 16e6       // backing-store budget in pixels. Only a window larger than about 2800 x 1400 CSS px
                          //   at 2x reaches it; the backing scale is then lowered so that the canvas stays
                          //   inside it (iOS refuses canvases above 16.7 million pixels)
  };

  var vec = { x: 0, y: 0 };
  var acc = 0;            // s of game time not yet simulated
  var lastT = 0;          // ms timestamp of the last frame; 0 = the next frame is the first after a pause
  var rafId = 0;
  var warm = false;       // sprites are still being pre-baked after a resize (FTS.Sprites.prewarm)
  // what the current layout was made for (see App.resize)
  var cur = { w: 0, h: 0, dpr: 0, top: -1, right: -1, bottom: -1, left: -1 };
  var seenW = -1, seenH = -1, seenDpr = -1;       // raw values at the last look (the per-frame poll)
  var pollN = 0;                                  // frames since the safe-area insets were last read
  var scratchSafe = { top: 0, right: 0, bottom: 0, left: 0 };

  var App = {
    canvas: null, ctx: null,
    state: null,          // the simulation state (replaced by restart)
    bot: null,            // FTS.Bot object while the bot plays
    botOn: false,
    speed: 1,             // game speed multiplier
    alpha: 1,             // interpolation factor of the last frame
    hidden: false,        // tab hidden: paused and silent
    frozen: false,        // demo mode: the sim is not stepped
    drawRepeat: 1,        // stress(true): draw the scene this many times per frame
    debugRun: false,      // true: no load, no save
    seed: 0,
    loadedSave: false,    // this session started from a save
    saveProblem: '',      // why a stored save was not used ('' = none was dropped). Diagnosis only: the player sees nothing

    // ---- boot -------------------------------------------------------------------
    boot: function () {
      try { FTS.Debug.init(App); } catch (e) { fail(e, 'Debug.init'); }      // error banner + __game first
      var flags = FTS.Debug.flags;
      App.debugRun = flags.any;
      App.speed = flags.speed;
      App.canvas = document.getElementById('game');
      App.ctx = App.canvas.getContext('2d', { alpha: false });
      try { FTS.Audio.init(); } catch (e) { fail(e, 'Audio.init'); }
      try { FTS.Input.init(App.canvas); } catch (e) { fail(e, 'Input.init'); }
      try { FTS.View.init(App.canvas); } catch (e) { fail(e, 'View.init'); }
      try { FTS.Render.init(App.canvas, App.ctx); } catch (e) { fail(e, 'Render.init'); }
      try { FTS.Fx.init(); } catch (e) { fail(e, 'Fx.init'); }
      try { FTS.Hud.init(App.canvas); } catch (e) { fail(e, 'Hud.init'); }
      App.resize(true);

      var save = null;
      if (!App.debugRun) { try { save = FTS.Save.load(); } catch (e) { save = null; } }
      if (save && save.mute) { try { FTS.Audio.setMuted(true); } catch (e) { fail(e, 'Audio.setMuted'); } }
      App.newGame({ seed: flags.seed, save: save });
      if (flags.bot) App.setBot(true, { careless: flags.careless });
      if (flags.demo) App.setDemo(true);

      window.addEventListener('resize', onResize);
      window.addEventListener('orientationchange', onResize);
      if (window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', onResize);
      if (typeof ResizeObserver === 'function') { try { new ResizeObserver(onResize).observe(App.canvas); } catch (e) { /* the poll covers it */ } }
      watchDpr();
      document.addEventListener('visibilitychange', App.onVisibility);
      window.addEventListener('pagehide', function () { saveNow(); });
      window.addEventListener('pageshow', function (e) { if (e && e.persisted) { App.onVisibility(); onResize(); } });
      App.onVisibility();

      // keyboard control straight away when the game is the page itself; inside a frame the
      // first click gives it (input.js) and the host page keeps its own keys until then
      try { if (window.self === window.top) App.canvas.focus({ preventScroll: true }); } catch (e) { /* cross-origin frame */ }

      lastT = 0;
      rafId = requestAnimationFrame(rafTick);
      App.alpha = 1;
      try { FTS.View.update(App.state, 0, App.alpha); } catch (e) { fail(e, 'View.update'); }
      App.render();                              // first picture even if rAF is throttled
    },

    /**
     * Start a game. opts: { seed, save }. A save the rules cannot rebuild into a state that
     * passes Sim.check is dropped without a word and a new game starts (GDD §16 Should).
     */
    newGame: function (opts) {
      opts = opts || {};
      var seed = opts.seed != null ? opts.seed : randomSeed();
      var state = null;
      App.loadedSave = false;
      App.saveProblem = '';
      if (opts.save) {
        try {
          state = FTS.Sim.create({ seed: seed, save: opts.save });
          var bad = state ? FTS.Sim.check(state) : ['Sim.create returned nothing'];
          if (bad.length && state) { settleLoadedPads(state); bad = FTS.Sim.check(state); }
          if (bad.length) { App.saveProblem = String(bad[0]); state = null; }
        } catch (e) { App.saveProblem = String(e && e.message ? e.message : e); state = null; }
        App.loadedSave = !!state;
      }
      if (!state) state = FTS.Sim.create({ seed: seed, save: null });
      App.seed = seed;
      App.state = state;
      // the bot is a test tool: a game must start without it
      try { App.bot = FTS.Bot.create({ seed: seed }); } catch (e) { App.bot = null; fail(e, 'Bot.create'); }
      App.frozen = false;
      resetClock();
      App.syncPresentation();
    },

    /** Hard sync of every presentation module to the current state (no animations). */
    syncPresentation: function () {
      var state = App.state;
      try { FTS.Input.clear(); } catch (e) { fail(e, 'Input.clear'); }
      try { FTS.Audio.stopAll(); } catch (e) { fail(e, 'Audio.stopAll'); }
      try { FTS.View.reset(state); } catch (e) { fail(e, 'View.reset'); }
      try { FTS.Render.reset(state); } catch (e) { fail(e, 'Render.reset'); }
      try { FTS.Fx.reset(state); } catch (e) { fail(e, 'Fx.reset'); }
      try { FTS.Hud.reset(state); } catch (e) { fail(e, 'Hud.reset'); }
    },

    /**
     * Clean restart: wipes the save, new game (a new random seed unless ?seed=N is given).
     * A bot that was on keeps playing with a new bot object made from the new seed.
     */
    restart: function () {
      var careless = !!(App.bot && App.bot.careless);
      try { FTS.Save.wipe(); } catch (e) { /* storage is never a reason to fail */ }
      App.drawRepeat = 1;
      App.newGame({ seed: FTS.Debug.flags.seed });
      if (careless) App.bot = FTS.Bot.create({ seed: App.seed, careless: true });
      return true;
    },

    // ---- one simulation step with its presentation fan-out -----------------------
    stepOnce: function () {
      var state = App.state, input, events;
      if (App.frozen || !state) return;
      if (App.botOn) {
        try { input = FTS.Bot.move(App.bot, state, vec); }
        catch (e) { fail(e, 'Bot.move'); vec.x = vec.y = 0; input = vec; }
        FTS.Input.botMoving = input.x !== 0 || input.y !== 0;
      } else {
        input = FTS.Input.vector(vec);
      }
      try { events = FTS.Sim.step(state, input); } catch (e) { fail(e, 'Sim.step'); return; }
      App.dispatch(events);
    },

    /** Hand one step's events to every listener, in the fixed order (D.1). */
    dispatch: function (events) {
      var state = App.state;
      try { FTS.Audio.onEvents(state, events); } catch (e) { fail(e, 'Audio.onEvents'); }
      try { FTS.View.onEvents(state, events); } catch (e) { fail(e, 'View.onEvents'); }
      try { FTS.Fx.onEvents(state, events); } catch (e) { fail(e, 'Fx.onEvents'); }
      try { FTS.Hud.onEvents(state, events); } catch (e) { fail(e, 'Hud.onEvents'); }
      try { FTS.Debug.onStep(state, events); } catch (e) { fail(e, 'Debug.onStep'); }
    },

    /** Presentation update for one frame. realDt: real seconds; gameDt: realDt x speed. */
    updatePresentation: function (realDt, gameDt) {
      var state = App.state;
      try { FTS.Input.update(realDt); } catch (e) { fail(e, 'Input.update'); }
      try { FTS.View.update(state, gameDt, App.alpha); } catch (e) { fail(e, 'View.update'); }
      try { FTS.Fx.update(state, gameDt); } catch (e) { fail(e, 'Fx.update'); }
      try { FTS.Hud.update(state, realDt); } catch (e) { fail(e, 'Hud.update'); }
      if (!App.debugRun) { try { FTS.Save.update(App.state, realDt); } catch (e) { /* storage is never a reason to fail */ } }
    },

    render: function () {
      var ctx = App.ctx, state = App.state;
      if (!ctx || !state) return;
      try {
        for (var i = 0; i < App.drawRepeat; i++) FTS.Render.draw(ctx, state, App.alpha);
      } catch (e) {
        fail(e, 'Render.draw');
        // a draw that threw may have left saves, a clip or a transform behind: start clean next frame
        try { if (ctx.reset) ctx.reset(); else App.canvas.width = App.canvas.width; } catch (e2) { /* nothing more to do */ }
      }
    },

    // ---- the animation frame --------------------------------------------------------
    /** One animation frame at timestamp t (ms): called by requestAnimationFrame. Returns the steps it ran. */
    tick: function (t) {
      if (App.hidden || !App.state) { lastT = 0; return 0; }
      // first frame, first frame after a pause, or a timestamp that is not later than the last
      // one (a real frame right after the debug driver tickBy): exactly one step, never a catch-up
      var dt = (lastT && t > lastT) ? (t - lastT) / 1000 : STEP;
      lastT = t;
      return App.runFrame(dt);
    },

    /** The frame of D.1 for an interval of dt seconds. Returns the number of steps it ran. */
    runFrame: function (dt) {
      if (!(dt >= 0)) dt = STEP;                 // NaN or negative: treat like a first frame
      if (dt > TUNE.stall) dt = TUNE.stall;      // long stall: never a catch-up burst
      else dt = snap(dt);
      pollResize();                              // rotation, toolbars, a resized frame: whatever events did not tell
      acc += dt * App.speed;
      var maxSteps = Math.ceil(C.sim.maxStepsPerFrame * Math.max(1, App.speed)), n = 0;
      while (acc >= STEP && n < maxSteps) { acc -= STEP; n++; App.stepOnce(); }
      if (acc >= STEP) acc = TUNE.phase * STEP;  // drop the rest of the backlog
      App.alpha = App.frozen ? 1 : acc / STEP;
      App.updatePresentation(dt, dt * App.speed);
      // after a resize: pre-bake the sprite cache a few ms per frame so nothing hitches later
      if (warm) { try { warm = FTS.Sprites.prewarm(TUNE.prewarmMs) > 0; } catch (e) { warm = false; fail(e, 'Sprites.prewarm'); } }
      App.render();
      return n;
    },

    /**
     * Debug driver: one animation frame as if `ms` milliseconds had passed since the last one.
     * It runs the REAL frame function (hidden check, first-frame rule, 0.25 s stall clamp, at
     * most maxStepsPerFrame x speed steps, backlog dropped), so acceptance test 8 can be
     * checked in a pane whose requestAnimationFrame is throttled. Returns the step count.
     */
    tickBy: function (ms) {
      if (App.hidden || !App.state) { lastT = 0; return App.state ? App.state.step : 0; }
      ms = Math.max(0, Number(ms) || 0);
      var first = !lastT;
      lastT = now() || 1;                        // a real frame that follows measures from here
      App.runFrame(first ? STEP : ms / 1000);
      return App.state.step;
    },

    // ---- debug drivers (used by FTS.Debug hooks) --------------------------------------
    /**
     * Run `seconds` of game time through the FULL pipeline in 1/60 s slices
     * (events dispatched, presentation updated), then render once. No rAF needed.
     */
    frame: function (seconds) {
      App.resize(false);                         // a hidden pane may deliver resize events late: catch up before drawing
      var n = Math.max(0, Math.round((Number(seconds) || 0) / STEP));
      App.alpha = 1;
      for (var i = 0; i < n; i++) {
        App.stepOnce();
        App.updatePresentation(STEP, STEP);
      }
      if (n === 0) App.updatePresentation(0, 0);
      App.render();
      return App.state.step;
    },

    /** Sim + bot only, no presentation, no drawing; presentation is re-synced at the end. */
    advance: function (seconds) {
      var n = Math.max(0, Math.round((Number(seconds) || 0) / STEP)), state = App.state;
      var bot = App.bot || (App.bot = FTS.Bot.create({ seed: App.seed }));
      if (App.frozen) return state.step;
      for (var i = 0; i < n; i++) {
        var ev = FTS.Sim.step(state, FTS.Bot.move(bot, state, vec));
        FTS.Debug.onStep(state, ev);
      }
      resetClock();
      App.syncPresentation();
      App.alpha = 1;
      try { FTS.View.update(state, 0, App.alpha); } catch (e) { fail(e, 'View.update'); }
      App.render();
      return state.step;
    },

    setSpeed: function (n) { n = Number(n); if (n > 0 && n <= 64) App.speed = n; return App.speed; },

    setBot: function (on, opts) {
      App.botOn = !!on;
      if (on) App.bot = FTS.Bot.create({ seed: App.seed, careless: !!(opts && opts.careless) });
      FTS.Input.clear();
      return App.botOn;
    },

    setStress: function (on) {
      if (on) {
        FTS.Sim.stress(App.state);
        App.syncPresentation();
        try { FTS.Fx.stressFill(); } catch (e) { fail(e, 'Fx.stressFill'); }
        App.drawRepeat = C.perf.stressDraws;
      } else {
        App.drawRepeat = 1;
      }
      return !!on;
    },

    /** Demo fixture: a busy made-up scene, sim frozen (src/demo.js). */
    setDemo: function (on) {
      if (!on) { App.restart(); return false; }
      App.state = FTS.Sim.create({ seed: App.seed });
      FTS.Demo.fill(App.state);
      App.frozen = true;
      App.alpha = 1;
      App.syncPresentation();
      try { FTS.View.update(App.state, 0, App.alpha); } catch (e) { fail(e, 'View.update'); }
      App.render();
      return true;
    },

    /** Push one sample event through the presentation (works frozen or live). */
    emit: function (name, fields) {
      var ev = FTS.Demo.event(name, App.state, fields);
      if (!ev) return null;
      App.dispatch([ev]);
      return ev;
    },

    // ---- window -------------------------------------------------------------------------
    /**
     * Fit everything to the canvas box. Does nothing when neither the CSS size, the backing
     * scale nor the safe-area insets changed (several events report one resize), unless
     * force === true. Returns true when a new layout was made.
     */
    resize: function (force) {
      var canvas = App.canvas;
      if (!canvas) return false;
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!(w > 0) || !(h > 0)) { w = window.innerWidth; h = window.innerHeight; }   // not laid out (display: none)
      w = Math.max(1, Math.round(w) || 1); h = Math.max(1, Math.round(h) || 1);
      var raw = window.devicePixelRatio || 1;
      seenW = canvas.clientWidth; seenH = canvas.clientHeight; seenDpr = raw;
      var dpr = Math.min(raw, C.camera.maxDpr);
      if (w * h * dpr * dpr > TUNE.maxPixels) dpr = Math.floor(Math.sqrt(TUNE.maxPixels / (w * h)) * 1000) / 1000;
      var s = readSafeArea(scratchSafe);
      if (force !== true && w === cur.w && h === cur.h && dpr === cur.dpr &&
          s.top === cur.top && s.right === cur.right && s.bottom === cur.bottom && s.left === cur.left) return false;
      cur.w = w; cur.h = h; cur.dpr = dpr;
      cur.top = s.top; cur.right = s.right; cur.bottom = s.bottom; cur.left = s.left;
      var bw = Math.max(1, Math.round(w * dpr)), bh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      var safe = { top: s.top, right: s.right, bottom: s.bottom, left: s.left };   // a new object: View keeps it
      try { FTS.View.resize(w, h, dpr, safe); } catch (e) { fail(e, 'View.resize'); }
      try { FTS.Render.invalidate(); } catch (e) { fail(e, 'Render.invalidate'); }
      try { FTS.Fx.resize(w, h); } catch (e) { fail(e, 'Fx.resize'); }
      try { FTS.Hud.resize(w, h, safe); } catch (e) { fail(e, 'Hud.resize'); }
      warm = true;
      if (App.state) {                           // setting the size cleared the canvas: draw at once
        try { FTS.View.update(App.state, 0, App.alpha); } catch (e) { fail(e, 'View.update'); }
        App.render();
      }
      return true;
    },

    onVisibility: function () { App.setHidden(document.visibilityState === 'hidden'); },

    /**
     * Pause (true) or continue (false) exactly as a hidden / shown tab does. Called by
     * onVisibility and by the debug hook __game.hide(on) (document.visibilityState is read-only).
     */
    setHidden: function (hidden) {
      hidden = !!hidden;
      if (hidden === App.hidden) return hidden;
      App.hidden = hidden;
      if (hidden) {
        try { FTS.Input.clear(); } catch (e) { fail(e, 'Input.clear'); }
        try { FTS.Audio.suspend(); } catch (e) { fail(e, 'Audio.suspend'); }
        saveNow();
      } else {
        resetClock();                            // continue where it stopped: no catch-up
        try { FTS.Debug.frameReset(); } catch (e) { /* statistics only */ }
        try { FTS.Audio.resume(); } catch (e) { fail(e, 'Audio.resume'); }
      }
      return hidden;
    }
  };

  // ---- helpers ---------------------------------------------------------------------------
  function rafTick(t) {
    rafId = requestAnimationFrame(rafTick);      // first: an error below must not end the loop
    FTS.Debug.frameTick(t);
    App.tick(t);
  }
  void rafId;

  /** An error inside another module: red banner, keep going. */
  function fail(err, where) {
    if (FTS.Debug && FTS.Debug.report) FTS.Debug.report(err, where);
    else if (window.console && console.error) console.error(where, err);
  }

  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

  /** Accumulator and clock as after a pause: the next frame runs exactly one step. */
  function resetClock() { acc = TUNE.phase * STEP; lastT = 0; }

  /** A frame interval that is 1/60 s or 1/120 s within timer noise is taken as exactly that. */
  function snap(dt) {
    var d = dt - STEP;
    if (d < TUNE.snap && d > -TUNE.snap) return STEP;
    d = dt - STEP / 2;
    if (d < TUNE.snap / 2 && d > -TUNE.snap / 2) return STEP / 2;
    return dt;
  }

  function randomSeed() { return ((Date.now() % 0x7fffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0; }

  /**
   * WORKAROUND for a gap in Sim.create({ save }) (logged as a request in docs/notes/shell.md):
   * a pad that has bought levels and is not on offer comes back in the state 'hidden' instead
   * of 'sunk' / 'done', Sim.check then reports "pad ... is hidden at level N", and every save
   * with at least one such pad (that is: nearly every save) would be dropped. This puts those
   * pads into the state CONTRACT B.1 defines for them. It runs only for a freshly rebuilt
   * state that fails Sim.check, and does nothing once the rebuild sets the states itself.
   */
  function settleLoadedPads(state) {
    var pads = state.pads || [];
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (p && p.state === 'hidden' && p.level > 0) p.state = p.level >= p.maxLevel ? 'done' : 'sunk';
    }
  }

  function saveNow() {
    if (!App.state || App.debugRun) return;
    try { FTS.Save.save(App.state); } catch (e) { /* storage is never a reason to fail */ }
  }

  function onResize() { App.resize(false); }

  /**
   * Once per frame: three property reads tell whether the canvas box or the pixel ratio changed.
   * The safe-area insets have no event and no cheap test (a phone turned from one landscape to
   * the other keeps its size and swaps them), so they are read again twice a second.
   */
  function pollResize() {
    var canvas = App.canvas;
    if (canvas.clientWidth !== seenW || canvas.clientHeight !== seenH || (window.devicePixelRatio || 1) !== seenDpr ||
        ++pollN >= TUNE.safePoll) { pollN = 0; App.resize(false); }
  }

  /** devicePixelRatio has no event of its own: a one-shot media query, armed again after each change. */
  function watchDpr() {
    try {
      var mq = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
      if (!mq || !mq.addEventListener) return;
      var fn = function () { mq.removeEventListener('change', fn); onResize(); watchDpr(); };
      mq.addEventListener('change', fn);
    } catch (e) { /* the per-frame poll covers it */ }
  }

  /**
   * Safe-area insets in CSS px. shell.html has a probe element whose padding is the four
   * env(safe-area-inset-*) values (a computed padding is always in px); the custom
   * properties on :root are the fallback.
   */
  function readSafeArea(out) {
    out.top = out.right = out.bottom = out.left = 0;
    try {
      var probe = document.getElementById('fts-safe'), cs;
      if (probe) {
        cs = getComputedStyle(probe);
        out.top = px(cs.paddingTop); out.right = px(cs.paddingRight);
        out.bottom = px(cs.paddingBottom); out.left = px(cs.paddingLeft);
      } else {
        cs = getComputedStyle(document.documentElement);
        out.top = px(cs.getPropertyValue('--sat')); out.right = px(cs.getPropertyValue('--sar'));
        out.bottom = px(cs.getPropertyValue('--sab')); out.left = px(cs.getPropertyValue('--sal'));
      }
    } catch (e) { out.top = out.right = out.bottom = out.left = 0; }
    return out;
  }
  function px(v) { var n = parseFloat(v); return n > 0 && n < 1e4 ? Math.round(n * 100) / 100 : 0; }

  FTS.App = App;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', App.boot);
  else App.boot();

})(FTS);

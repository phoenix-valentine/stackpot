/* ==========================================================================
 * src/input.js  —  FTS.Input: floating joystick + keyboard -> one movement vector.
 * Owner: shell agent.   Browser-only.
 *
 * The only gameplay input is one movement vector (GDD §15 Controls, CONTRACT D.7).
 *
 * Pointer (touch, mouse, pen: one code path, no device detection)
 *   - pointerdown on the canvas: FTS.Hud.pointerDown(x, y, id) is asked FIRST. If it returns
 *     true the pointer belongs to the HUD: its move / up / cancel are forwarded to FTS.Hud and
 *     it never steers. Otherwise, if no pointer steers yet, it becomes the joystick: the base
 *     appears under the finger. Every further pointer is ignored for its whole life (it does
 *     not take over when the first finger lifts: a thumb resting on the glass must not steer).
 *   - vector: 0 inside CONFIG.input.deadZone px, 1 at CONFIG.input.fullSpeed px, linear
 *     between (so it starts from 0 at the dead-zone edge: no jump). Release stops.
 *   - the base TRAILS the finger once it is dragged past inputTune.leash x fullSpeed, so the
 *     thumb is never more than that from the base, however far it has wandered (reason below).
 *   - pointer capture on the canvas for the steering and the HUD pointers. setPointerCapture /
 *     releasePointerCapture each sit in their own try / catch (NotFoundError for a synthetic
 *     pointer id). NOTHING depends on gotpointercapture, lostpointercapture ARRIVING,
 *     isTrusted, isPrimary, pointerType or buttons: a synthetic PointerEvent dispatched on
 *     the canvas steers exactly like a real one (acceptance test 5).
 *   - positions: clientX / clientY minus the canvas rectangle.
 *
 * Keyboard (on window): CONFIG.input.keys (arrows + WASD by physical position), diagonals
 *   normalised, the key pressed LAST wins against its opposite (no dead stop while rolling
 *   from A to D). KeyM toggles mute. Keys pressed together with Ctrl / Alt / Cmd belong to
 *   the browser and are left alone.
 *
 * Movement can never stick. Everything held is dropped on: window blur, tab hidden, pagehide,
 *   pointercancel, lostpointercapture, the last finger leaving the glass (touchend with no
 *   touches left: a net under a lost pointerup), a pointerdown of an id we still think is
 *   down, the Cmd key (macOS sends no keyup for keys released while Cmd is held), restart,
 *   and whenever main.js calls Input.clear().
 *
 * The page never scrolls, zooms, selects or opens a menu: preventDefault on the game keys
 *   (arrows, WASD, Space), contextmenu, touchstart / touchmove / touchend, Safari's gesture
 *   events, Ctrl + wheel (pinch on a trackpad), double click, selectstart, dragstart; the CSS
 *   side (touch-action, overscroll-behavior, user-select) is in shell.html.
 *
 * FTS.Audio.unlock() on every pointerup, touchend, click and keydown (GDD §16 Audio), and
 *   additionally on a pointerdown that the browser itself counts as a user gesture
 *   (navigator.userActivation.isActive): for a mouse the PRESS is the gesture, and a mouse
 *   player holds the button down while steering, so without it the whole first walk to the
 *   tree is silent. A finger touching the glass is no gesture: nothing is called then, and
 *   the release unlocks the sound exactly as the audio module expects.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG;
  var K = C.input.keys;

  // ---- feel tunables of this module (CONTRACT A.6: cosmetic tunables live with their module) ----
  var TUNE = C.inputTune = {
    // The joystick base follows the finger once the finger is further than leash x
    // CONFIG.input.fullSpeed from it (56 px x 1.15 = 64.4 px).
    //
    // Why it trails at all: with a fixed base a thumb that has drifted 150 px away must come
    // 150 px back before the player even starts to turn round, and a quarter turn needs a
    // sweep of 210 px. A phone thumb reaches about 60 px comfortably. With the leash the
    // costs are fixed, wherever the thumb has wandered:
    //     slow down        after  leash - fullSpeed          =   8 px back
    //     stop             after  leash - deadZone           =  56 px back
    //     full reverse     after  leash + fullSpeed          = 120 px
    //     quarter turn     after  leash x 1.41               =  91 px
    // Why not 1.0 (the base dragged at the full-speed ring itself): the 8 px in between let a
    // thumb at full speed tremble or relax a little without losing speed.
    // Why not more (it was 1.3 at first): every extra px of leash is paid on each turn, and
    // turning is what the player does all game long; slack beyond a tremor buys nothing.
    // A huge number gives a fixed base. Values below 1 are treated as 1.
    leash: 1.15
  };

  var canvas = null;

  // ---- keyboard state ------------------------------------------------------------
  var MOVE = {};          // code -> true for the eight movement keys
  var SCROLLS = {};       // code -> true for keys whose default action must never reach the page
  var MUTE = {};          // code -> true
  var held = {};          // code -> press number (0 / undefined = not held); larger = pressed later
  var pressN = 0;
  var DIAG = Math.SQRT1_2;

  // ---- pointer state ---------------------------------------------------------------
  var steerId = null;     // pointerId of the joystick pointer, null = nobody steers
  var stickX = 0, stickY = 0;   // the joystick's part of the vector
  var hudIds = {};        // pointerId -> true for pointers the HUD took
  var px = 0, py = 0;     // scratch: canvas-relative position of the event being handled
  var tmp = { x: 0, y: 0 };

  var Input = {
    /** Joystick state for drawing (canvas-relative CSS px). hud.js draws it. */
    joystick: { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 },
    idleTime: 0,          // s since the last non-zero movement vector (move hint shows at guide.hintDelay)
    moveTime: 0,          // s of continuous movement (move hint leaves at guide.hintLeave)
    everMoved: false,     // the player has moved at least once
    finePointer: false,   // matchMedia('(pointer: fine)') — show arrow-key glyphs beside the hint
    botMoving: false,     // set by main.js while the bot steers: its movement counts for the three fields above

    init: function (cv) {
      canvas = Input.canvas = cv;
      var i, dirs = [K.up, K.down, K.left, K.right];
      for (i = 0; i < dirs.length; i++) for (var j = 0; j < dirs[i].length; j++) { MOVE[dirs[i][j]] = true; SCROLLS[dirs[i][j]] = true; }
      SCROLLS.Space = true;
      for (i = 0; i < K.mute.length; i++) MUTE[K.mute[i]] = true;

      try {
        var mq = window.matchMedia && window.matchMedia('(pointer: fine)');
        Input.finePointer = !!(mq && mq.matches);
        if (mq && mq.addEventListener) mq.addEventListener('change', function (e) { Input.finePointer = !!e.matches; });
      } catch (e) { Input.finePointer = false; }

      // pointers: everything on the canvas ...
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerCancel);
      canvas.addEventListener('lostpointercapture', onPointerCancel);
      canvas.addEventListener('click', unlockAudio);
      // ... plus a net for a release that is delivered somewhere else (capture refused, an
      // element on top of the canvas). The handlers are idempotent: the second call finds nothing.
      window.addEventListener('pointerup', onPointerUp, true);
      window.addEventListener('pointercancel', onPointerCancel, true);

      // keyboard on window: works for real keys (they bubble) and for synthetic events on window
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // nothing may stay held when the page loses the user's attention
      window.addEventListener('blur', Input.clear);
      window.addEventListener('pagehide', Input.clear);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Input.clear(); });

      // the page never scrolls, zooms, selects text or opens a menu
      var active = { passive: false };
      document.addEventListener('touchstart', stopDefault, active);
      document.addEventListener('touchmove', stopDefault, active);
      document.addEventListener('touchend', onTouchEnd, active);
      document.addEventListener('touchcancel', onTouchEnd, active);
      document.addEventListener('gesturestart', stopDefault, active);     // Safari pinch
      document.addEventListener('gesturechange', stopDefault, active);
      document.addEventListener('gestureend', stopDefault, active);
      document.addEventListener('wheel', onWheel, active);
      document.addEventListener('contextmenu', stopDefault);
      document.addEventListener('selectstart', stopDefault);
      document.addEventListener('dragstart', stopDefault);
      document.addEventListener('dblclick', stopDefault);
      canvas.addEventListener('mousedown', stopDefault);                  // no middle-click autoscroll, no drag select
    },

    /**
     * The movement vector right now: out {x, y}, length 0..1, y down. Joystick and keyboard
     * add, then the sum is clamped to length 1. Nothing ever disables it.
     */
    vector: function (out) {
      out = out || { x: 0, y: 0 };
      var l = newest(K.left), r = newest(K.right), u = newest(K.up), d = newest(K.down);
      var x = r > l ? 1 : (l > r ? -1 : 0), y = d > u ? 1 : (u > d ? -1 : 0);
      if (x !== 0 && y !== 0) { x *= DIAG; y *= DIAG; }
      x += stickX; y += stickY;
      var len2 = x * x + y * y;
      if (len2 > 1) { var len = Math.sqrt(len2); x /= len; y /= len; }
      out.x = x; out.y = y;
      return out;
    },

    /** Once per frame (real seconds): keeps idleTime / moveTime / everMoved. */
    update: function (dt) {
      var v = Input.vector(tmp);
      if (v.x !== 0 || v.y !== 0 || Input.botMoving) { Input.idleTime = 0; Input.moveTime += dt; Input.everMoved = true; }
      else { Input.idleTime += dt; Input.moveTime = 0; }
    },

    /**
     * Drop every held key and every pointer (blur, tab hidden, restart, bot on / off).
     * A finger that is still on the glass afterwards does nothing until it is lifted and
     * pressed again; a HUD button that was being held is cancelled.
     */
    clear: function () {
      held = {};
      Input.botMoving = false;
      endSteer();
      for (var id in hudIds) {
        delete hudIds[id];
        release(+id);
        hudCall('pointerCancel', 0, 0, +id);
      }
    },

    /** For tests and the debug overlay: what is held right now. */
    debugState: function () {
      var keys = [], hud = [];
      for (var c in held) if (held[c]) keys.push(c);
      for (var id in hudIds) hud.push(+id);
      return { steerId: steerId, hud: hud, keys: keys, stickX: stickX, stickY: stickY };
    }
  };

  // ==========================================================================
  // pointers
  // ==========================================================================
  /** Canvas-relative CSS px of a pointer event into px, py (in View units if the canvas is CSS-stretched). */
  function locate(e) {
    var r = canvas.getBoundingClientRect(), V = FTS.View;
    px = e.clientX - r.left; py = e.clientY - r.top;
    if (V && r.width > 0 && r.height > 0 && (Math.abs(r.width - V.w) > 1 || Math.abs(r.height - V.h) > 1)) {
      px *= V.w / r.width; py *= V.h / r.height;     // between a window resize and our re-layout
    }
  }

  function onPointerDown(e) {
    if (e.cancelable) e.preventDefault();
    if (e.button > 0) return;                 // middle / right / back: not a press of ours (synthetic events: 0)
    takeFocus();
    if (gestureNow()) unlockAudio();          // a mouse press is a user gesture (see the file header)
    var id = e.pointerId;
    // this id is pressing again, so its release was lost: forget the stale press first
    if (id === steerId) endSteer();
    if (hudIds[id]) { delete hudIds[id]; hudCall('pointerCancel', 0, 0, id); }
    locate(e);
    if (hudCall('pointerDown', px, py, id) === true) {
      hudIds[id] = true;
      capture(id);
    } else if (steerId === null) {
      steerId = id;
      stickX = stickY = 0;
      var J = Input.joystick;
      J.active = true;
      J.baseX = J.knobX = px; J.baseY = J.knobY = py;
      capture(id);
    }
    // else: a second finger while one steers. Ignored until it lifts.
  }

  function onPointerMove(e) {
    var id = e.pointerId;
    if (id === steerId) { locate(e); steerTo(px, py); }
    else if (hudIds[id]) { locate(e); hudCall('pointerMove', px, py, id); }
  }

  function onPointerUp(e) {
    unlockAudio();
    var id = e.pointerId;
    if (id === steerId) endSteer();
    else if (hudIds[id]) {
      delete hudIds[id];
      release(id);
      locate(e);
      hudCall('pointerUp', px, py, id);
    }
    takeFocus();                              // touch and pen only become a user activation here
  }

  /** pointercancel and lostpointercapture: the pointer is gone without a release. */
  function onPointerCancel(e) {
    var id = e.pointerId;
    if (id === steerId) endSteer();
    else if (hudIds[id]) {
      delete hudIds[id];
      release(id);
      hudCall('pointerCancel', 0, 0, id);
    }
  }

  /** The joystick finger is at (x, y): move the knob, trail the base, compute the vector. */
  function steerTo(x, y) {
    var J = Input.joystick, I = C.input;
    var dead = I.deadZone, full = Math.max(dead + 1, I.fullSpeed), leash = full * Math.max(1, TUNE.leash);
    var dx = x - J.baseX, dy = y - J.baseY, len = Math.sqrt(dx * dx + dy * dy);
    if (len > leash) {                        // the base trails the finger on its leash
      var k = (len - leash) / len;
      J.baseX += dx * k; J.baseY += dy * k;
      dx = x - J.baseX; dy = y - J.baseY; len = leash;
    }
    if (len <= dead || !(len > 0)) {          // (!(len > 0) also catches NaN from a broken event)
      stickX = stickY = 0;
    } else {
      var m = (len - dead) / (full - dead);
      if (m > 1) m = 1;
      stickX = dx / len * m; stickY = dy / len * m;
    }
    var kl = len > full ? full / len : 1;     // the drawn knob stays on the full-speed ring
    J.knobX = J.baseX + dx * kl; J.knobY = J.baseY + dy * kl;
    if (J.knobX !== J.knobX || J.knobY !== J.knobY) { J.knobX = J.baseX; J.knobY = J.baseY; }
  }

  function endSteer() {
    var id = steerId;
    steerId = null;
    stickX = stickY = 0;
    Input.joystick.active = false;
    if (id !== null) release(id);
  }

  function capture(id) {
    try { canvas.setPointerCapture(id); } catch (err) { /* synthetic pointer id, or the pointer is already gone */ }
  }
  function release(id) {
    var has = false;
    try { has = !!(canvas.hasPointerCapture && canvas.hasPointerCapture(id)); } catch (err) { has = false; }
    if (!has) return;
    try { canvas.releasePointerCapture(id); } catch (err) { /* gone already */ }
  }

  /**
   * A call into the HUD. A bug in the HUD must never cost the player the joystick: an error
   * is shown in the red banner and the press simply falls through to steering.
   */
  function hudCall(fn, x, y, id) {
    try {
      var H = FTS.Hud;
      if (fn === 'pointerDown') return H.pointerDown(x, y, id);
      if (fn === 'pointerMove') return H.pointerMove(x, y, id);
      if (fn === 'pointerUp') return H.pointerUp(x, y, id);
      return H.pointerCancel(id);
    } catch (err) {
      if (FTS.Debug && FTS.Debug.report) FTS.Debug.report(err, 'Hud.' + fn);
      return false;
    }
  }

  /** Keyboard control after one click, also inside an iframe (acceptance test 10). */
  function takeFocus() {
    try {
      if (document.activeElement !== canvas || (document.hasFocus && !document.hasFocus())) {
        window.focus();
        canvas.focus({ preventScroll: true });
      }
    } catch (err) { /* focus is a convenience */ }
  }

  // ==========================================================================
  // touch, wheel, menus
  // ==========================================================================
  function stopDefault(e) { if (e.cancelable) e.preventDefault(); }

  function onTouchEnd(e) {
    stopDefault(e);
    unlockAudio();
    // No finger is left on the glass, so no touch pointer can still be down. Pointer events
    // come before their touch events, so in the normal case everything is released already.
    if (e.touches && e.touches.length === 0) {
      endSteer();
      for (var id in hudIds) { delete hudIds[id]; release(+id); hudCall('pointerCancel', 0, 0, +id); }
    }
  }

  function onWheel(e) { if (e.ctrlKey) stopDefault(e); }      // pinch on a trackpad = Ctrl + wheel = page zoom

  /** True while the browser regards the running event as a user gesture (false when it cannot tell). */
  function gestureNow() {
    try { var ua = navigator.userActivation; return !!(ua && ua.isActive); } catch (err) { return false; }
  }

  function unlockAudio() {
    try { FTS.Audio.unlock(); } catch (err) { if (FTS.Debug && FTS.Debug.report) FTS.Debug.report(err, 'Audio.unlock'); }
  }

  // ==========================================================================
  // keyboard
  // ==========================================================================
  /** Physical key code; falls back to the key value for events that carry no code. */
  function codeOf(e) {
    if (e.code) return e.code;
    var k = e.key;
    if (!k) return '';
    if (k === ' ' || k === 'Spacebar') return 'Space';
    if (k.length === 1) {
      var u = k.toUpperCase();
      return (u >= 'A' && u <= 'Z') ? 'Key' + u : '';
    }
    return k;                                 // 'ArrowUp' ... are the same in both
  }
  function isMeta(code) { return code === 'MetaLeft' || code === 'MetaRight' || code === 'OSLeft' || code === 'OSRight' || code === 'Meta'; }

  function onKeyDown(e) {
    unlockAudio();
    var code = codeOf(e);
    if (isMeta(code)) { held = {}; return; }  // while Cmd is down macOS swallows the keyup of other keys
    if (e.ctrlKey || e.metaKey || e.altKey) return;          // a browser or system shortcut: not ours
    if (SCROLLS[code]) e.preventDefault();    // arrows, WASD, Space never scroll the page or a host page
    if (MOVE[code]) {
      if (!held[code]) held[code] = ++pressN; // auto-repeat keeps its place in the order
    } else if (MUTE[code] && !e.repeat) {
      try { FTS.Audio.toggleMute(); } catch (err) { if (FTS.Debug && FTS.Debug.report) FTS.Debug.report(err, 'Audio.toggleMute'); }
    }
  }

  function onKeyUp(e) {
    var code = codeOf(e);
    if (isMeta(code)) { held = {}; return; }
    if (held[code]) held[code] = 0;           // whatever modifiers are down: a release is a release
    if (SCROLLS[code] && !(e.ctrlKey || e.metaKey || e.altKey)) e.preventDefault();
  }

  /** The latest press number among the held keys of one direction (0 = none held). */
  function newest(codes) {
    var best = 0;
    for (var i = 0; i < codes.length; i++) { var n = held[codes[i]]; if (n > best) best = n; }
    return best;
  }

  FTS.Input = Input;

})(FTS);

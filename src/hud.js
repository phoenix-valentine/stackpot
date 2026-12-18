/* ==========================================================================
 * src/hud.js  —  FTS.Hud: everything drawn for the player that is not the world.
 * Owner: hud agent.   Browser-only.
 *
 * Drawn on the game canvas (no DOM), in three passes called by Render.draw:
 *   drawGround  layer 1a  guide ground ring, pulse rings of a newly opened pad, the soft
 *                         "call" wave of an affordable pad                (under everything)
 *   drawWorld   layer 8   pad face: balance / price ring, dwell ring, price tag;
 *                         guide arrow (over its target, or at the screen edge)   (over particles)
 *   drawScreen  layer 9   move hint, end card, joystick, balance, mute and restart buttons
 *
 * What it reads: the sim state (never written), FTS.View (transforms, padVis), FTS.Input
 * (joystick, idle / move time), FTS.Audio.isMuted(). What it calls: Audio.toggleMute(),
 * Audio.play('uiTap'), App.restart().
 *
 * Rules kept here
 *   - Text is numbers only (FTS.util.fmt / clock), never below CONFIG.hud.minNumberPx CSS px.
 *     World-space numbers (pad prices) are clamped to that size whatever the world scale is,
 *     and sit on their own opaque tag, so they stay legible on any ground at any zoom.
 *   - Every progress ring (balance / price, dwell, restart hold) is drawn by ring() with
 *     FTS.Sprites.STYLE.ring: one design for the whole game.
 *   - Buttons are at least CONFIG.hud.button px, CONFIG.hud.margin from the edges, inside
 *     View.safe. A press on a button is taken (pointerDown returns true) and never steers.
 *   - The end card opens ONLY on the finaleCard event, reset() always closes it, and it never
 *     takes a press outside its two buttons: the joystick keeps working under it.
 *   - Cheap: no allocation per frame (scratch objects, cached strings and widths; numbers are
 *     formatted and measured only when they change), no shadowBlur, one font per text group.
 *   - Animation state advances only in update(); the draw hooks are pure (Render may call
 *     them several times per frame).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, U = FTS.util, View = FTS.View, SP = FTS.Sprites;
  var ST = SP.STYLE, PAL = SP.PAL, RING = ST.ring, A = SP.art;
  var TAU = Math.PI * 2, TOP = -Math.PI / 2, HZ = C.sim.hz;

  // --------------------------------------------------------------------------
  // Cosmetic tunables of the HUD (gameplay numbers stay in CONFIG.hud / guide / padRules).
  // px = CSS px at HUD scale 1; u = world units; s = seconds.
  // --------------------------------------------------------------------------
  var LOOK = C.hudLook = {
    // HUD scale = clamp(min(w, h) / uiRef, 1, uiMax); the top row keeps scale 1 in portrait
    // because the camera reserves exactly camera.hudBand px for it
    uiRef: 420, uiMax: 1.35,

    // ---- balance --------------------------------------------------------------
    balanceH: 40,            // px, plate height
    balanceFont: 22,         // px
    balanceIcon: 34,         // px per u of icon_coin (its box is 1 u)
    balancePadL: 3, balanceGap: 3, balancePadR: 15,   // px
    balanceMinText: '00',    // the plate is never narrower than this text needs
    countUp: C.coins.collectTime,   // s: the number counts up while the coins stream in
    countDown: 0.3,          // s: a payment leaves the balance this fast
    bumpEvery: 0.1,          // s: at most one bump per this while counting up
    bumpAmt: 0.16,           // scale added to icon and number at the top of a bump
    bumpTime: 0.22,          // s a bump lasts
    dipPx: 5,                // px the plate dips when a pad is paid
    dipTime: 0.45,           // s
    deltaFont: 14,           // px, the "+24" / "-15" chip under the plate
    deltaTime: 1.15,         // s it lives
    deltaRise: 12,           // px it travels

    // ---- buttons --------------------------------------------------------------
    buttonGap: 8,            // px between mute and restart
    iconScale: 0.62,         // icon size relative to its button
    pressScale: 0.92,        // a pressed button shrinks to this
    holdRingGap: 3.5,        // px between button edge and hold ring
    holdRingW: 4,            // px
    holdDrain: 4,            // 1/s: a released hold empties this fast (x restartHold)
    tapNudge: 0.3,           // s: a press shorter than this is a tap -> the ring nudges "hold me"

    // ---- pad face -------------------------------------------------------------
    priceFont: 0.36,         // u: price text height; never below CONFIG.hud.minNumberPx
    tagPadX: 4, tagPadY: 2,  // px around the price inside its tag
    tagCoin: 0.9,            // coin glyph size relative to the price font
    ringMinW: 2.5,           // px: world rings are never thinner
    ringRim: 0.7,            // alpha of the dark rim under every ring (legible on grass, dirt and road)
    ringRimPx: 1,            // px the rim shows on each side
    fullBreath: 0.3,         // a complete (affordable) ring breathes this much wider, once per bobPeriod
    ringEase: 9,             // 1/s: the balance / price arc follows the balance this fast
    dwellW: 1.35,            // dwell ring width relative to STYLE.ring.w
    callPeriod: 1.6,         // s between "call" waves of an affordable pad
    callGrow: 0.42,          // u a call wave travels outward
    callAlpha: 0.6,
    openWaves: 1.0,          // s between pulse waves of a newly opened pad (padRules.pulse s long)
    openGrow: 0.85,          // u a pulse wave travels outward
    bobPx: 1.6,              // px the price tag of an affordable pad bobs
    bobPeriod: 1.15,         // s

    // ---- guide marker ---------------------------------------------------------
    // ground ring scale (guide_ring is 1.7 u wide) and arrow tip height (u) per target kind
    guideRing: { spin: 1.0, drop: 1.6, delivery: 1.15, mat: 1.0, pad: 0.98, none: 1.0 },
    guideZ:    { spin: 1.15, drop: 0.95, delivery: 1.05, mat: 0.95, pad: 0.95, none: 1.0 },
    arrowScale: 1.25,        // guide_arrow is drawn this much larger than world scale ...
    arrowMinPx: 38,          // ... and never smaller than this many px per u
    arrowBounce: 0.34,       // u
    arrowPeriod: 0.62,       // s per bounce (1.6 bounces a second)
    guideSlide: 9,           // 1/s: the marker glides to a new target this fast
    guideFade: 5,            // 1/s
    guideNear: 0.85,         // u: the arrow hides while the player is this close (it is in the way there)
    ringPulse: 0.07,         // +- scale of the ground ring
    ringPeriod: 1.24,        // s (two arrow bounces)
    edgeInset: 34,           // px from the screen edge to the edge arrow
    edgeBob: 5,              // px

    // ---- move hint ------------------------------------------------------------
    hintReturn: 20,          // s without movement before the hint comes back (only until the first cat)
    hintLoop: 2.3,           // s, one ghost drag
    hintRing: 27,            // px, radius of the ghost joystick ring
    hintThumb: 46,           // px per u of icon_thumb
    hintKeys: 40,            // px per u of icon_keys
    hintAlpha: 0.78,
    hintDy: 0.55,            // u below the player's feet where the hint begins
    thumbTip: { x: 0.5, y: 0.2 },   // the touching fingertip inside the icon_thumb box (fraction)

    // ---- joystick -------------------------------------------------------------
    joyBaseAlpha: 0.62, joyKnobAlpha: 0.9,
    joyIn: 0.07, joyOut: 0.18,      // s fade in / out

    // ---- end card -------------------------------------------------------------
    cardIn: 0.55, cardOut: 0.28,    // s slide in / out
    cardCount: 0.9,                 // s the totals count up
    cardFont: 19,                   // px
    cardIcon: 30                    // px per u
  };

  var COL = {
    panel: PAL.ui.panel,
    panelShade: A.shade(PAL.ui.panel, 0.2),
    panelDim: A.mix(PAL.ui.panel, '#a9a493', 0.42),
    ink: PAL.ink,
    inkDim: A.alpha(PAL.ink, 0.72),
    rim: A.alpha(ST.outline, LOOK.ringRim),
    gain: '#2c8a3a',
    loss: '#c4403a',
    wave: '#fff8e0',
    gold: PAL.gold, goldDark: PAL.goldDark, goldLight: PAL.goldLight,
    cardShadow: 'rgba(46,36,22,0.22)'
  };

  // --------------------------------------------------------------------------
  // private state
  // --------------------------------------------------------------------------
  var T = 0;                                    // HUD clock, real seconds
  var P = { x: 0, y: 0 }, Q = { x: 0, y: 0 };   // scratch points
  var PV = { shown: 0, scale: 1, lift: 0 };     // scratch padVis
  var O = { variant: undefined, unit: 0, scale: 1, sx: 1, sy: 1, rot: 0, flip: false, alpha: 1, hq: true };   // scratch sprite options

  // layout, recomputed by layout() on every resize
  var Lay = {
    ok: false, w: 0, h: 0, ppu: 0, portrait: false,
    s: 1, rs: 1,             // HUD scale, top-row scale
    btn: 44, rowY: 34,       // top-row button size and centre line
    plateH: 40,
    pricePx: 13, tagH: 19
  };
  var F = { balance: '', delta: '', price: '', card: '' };   // font strings (built in layout)
  var FPX = { balance: 22, delta: 14, card: 19 };

  // text measuring without touching the game canvas
  var mctx = null, mfont = '';
  function measure(text, font) {
    if (!mctx) return text.length * 8;
    if (mfont !== font) { mctx.font = font; mfont = font; }
    return mctx.measureText(text).width;
  }

  // ---- buttons ---------------------------------------------------------------
  function makeButton(holds) {
    return { x: 0, y: 0, r: 22, hx0: 0, hy0: 0, hx1: 0, hy1: 0,
             pid: -1, inside: false, press: 0, pop: 0,
             holds: holds, hold: 0, fired: false, nudge: 0, flash: 0 };
  }
  var bMute = makeButton(false), bRestart = makeButton(true);     // top right
  var bKeep = makeButton(false), bAgain = makeButton(true);       // end card
  var BUTTONS = [bKeep, bAgain, bMute, bRestart];                 // hit-test order: the card first

  // ---- balance ---------------------------------------------------------------
  var bal = {
    target: 0, from: 0, shown: 0, t: 1, dur: 0.3, rising: false,
    n: 0, text: '0', textW: 0, minW: 0,
    plateW: 80, plateTo: 80,
    bump: 0, bumpCd: 0, dip: 0, red: 0,
    dOn: false, dV: 0, dT: 0, dText: '', dW: 0
  };

  // ---- pads (index = pad index) ------------------------------------------------
  var pads = [];
  (function () {
    for (var i = 0; i < C.pads.length; i++) {
      pads.push({ cost: -1, text: '', w: 0, a: 0, frac: 0, aff: 0, dwell: 0, pop: 0 });
    }
  })();
  var DWELL_STEPS = U.steps(C.padRules.dwell);

  // ---- guide marker ------------------------------------------------------------
  var G = { a: 0, x: 0, y: 0, k: 1, z: 1, pop: 0, kind: '', pad: -1, near: 0, edge: 0, ex: 0, ey: 0, er: 0, edx: 0, edy: 1 };

  // ---- move hint ---------------------------------------------------------------
  var H = { on: false, a: 0, t: 0, idle: 0, move: 0, learned: false, dx: 0.6, dy: -0.8 };

  // ---- joystick ----------------------------------------------------------------
  var J = { a: 0, bx: 0, by: 0, kx: 0, ky: 0 };

  // ---- end card ----------------------------------------------------------------
  var card = {
    anim: 0, t: 0, shown: false,
    vertical: false, x: 0, y: 0, w: 0, h: 0, sx: 0, sy: 0,     // rectangle and the slide-in offset direction
    val: [0, 0, 0], cur: [-1, -1, -1], text: ['', '', ''], tw: [0, 0, 0], twFinal: [0, 0, 0],
    ix: [0, 0, 0], iy: [0, 0, 0], tx: [0, 0, 0],               // icon centres, text left edges (card-relative)
    medalX: 0, medalY: 0
  };
  var CARD_ICONS = ['icon_clock', 'icon_basket', 'icon_coin'];

  // --------------------------------------------------------------------------
  // small helpers
  // --------------------------------------------------------------------------
  function toward(v, target, step) { return v < target ? Math.min(target, v + step) : Math.max(target, v - step); }
  function ease(v, target, rate, dt) { return v + (target - v) * (1 - Math.exp(-rate * dt)); }
  function outCubic(t) { t = 1 - t; return 1 - t * t * t; }
  function outBack(t) { var c = 1.4; t = t - 1; return 1 + (c + 1) * t * t * t + c * t * t; }
  function hump(t) { return Math.sin(Math.PI * U.clamp(t, 0, 1)); }       // 0 -> 1 -> 0

  /** Stamp a sprite with every option set explicitly (one shared options object, no allocation). */
  function stamp(ctx, name, x, y, unit, alpha, scale, rot, variant) {
    O.unit = unit; O.alpha = alpha == null ? 1 : alpha; O.scale = scale == null ? 1 : scale;
    O.rot = rot || 0; O.variant = variant; O.sx = 1; O.sy = 1;
    SP.draw(ctx, name, x, y, O);
  }
  /** The same with squash and stretch. */
  function stampSq(ctx, name, x, y, unit, alpha, sx, sy) {
    O.unit = unit; O.alpha = alpha; O.scale = 1; O.rot = 0; O.variant = undefined; O.sx = sx; O.sy = sy;
    SP.draw(ctx, name, x, y, O);
  }

  /**
   * THE progress ring of the game (STYLE.ring): a dark rim, the track, and the arc.
   * frac 0..1 clockwise from the top; full = the complete ring in STYLE.ring.full.
   */
  function ring(ctx, cx, cy, r, w, frac, full, alpha) {
    if (alpha <= 0.01 || r <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
    ctx.lineWidth = w + LOOK.ringRimPx * 2; ctx.strokeStyle = COL.rim; ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = RING.track; ctx.stroke();
    if (full) { ctx.strokeStyle = RING.full; ctx.stroke(); }
    else if (frac > 0.004) {
      if (frac < 0.999) { ctx.beginPath(); ctx.arc(cx, cy, r, TOP, TOP + frac * TAU); ctx.lineCap = 'round'; }
      ctx.strokeStyle = RING.fill; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** A plain expanding ground wave (cream, soft). */
  function wave(ctx, cx, cy, r, w, alpha) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
    ctx.lineWidth = w; ctx.strokeStyle = COL.wave; ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Opaque pill plate with the house outline and one shade tone along its lower edge. */
  function plate(ctx, x, y, w, h, o, shadeH, fill) {
    A.rrect(ctx, x - o, y - o, w + o * 2, h + o * 2, (h + o * 2) / 2); ctx.fillStyle = ST.outline; ctx.fill();
    if (shadeH > 0) { A.rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = COL.panelShade; ctx.fill(); }
    A.rrect(ctx, x, y, w, h - shadeH, (h - shadeH) / 2); ctx.fillStyle = fill; ctx.fill();
  }

  // --------------------------------------------------------------------------
  // layout
  // --------------------------------------------------------------------------
  function setHit(b, x0, y0, x1, y1) { b.hx0 = x0; b.hy0 = y0; b.hx1 = x1; b.hy1 = y1; }

  function layout() {
    var w = View.w, h = View.h, sf = View.safe, m = C.hud.margin, ppu = View.cam.ppu;
    var s = U.clamp(Math.min(w, h) / LOOK.uiRef, 1, LOOK.uiMax);
    var rs = View.portrait ? 1 : s;
    Lay.ok = true; Lay.w = w; Lay.h = h; Lay.ppu = ppu; Lay.portrait = View.portrait;
    Lay.s = s; Lay.rs = rs;

    // top row: restart in the corner, mute beside it
    var B = Math.max(C.hud.button, Math.round(C.hud.button * rs)), gap = LOOK.buttonGap * rs;
    Lay.btn = B;
    Lay.rowY = sf.top + m + B / 2;
    bRestart.x = w - sf.right - m - B / 2; bRestart.y = Lay.rowY; bRestart.r = B / 2;
    bMute.x = bRestart.x - B - gap; bMute.y = Lay.rowY; bMute.r = B / 2;
    // hit areas: the button plus half the gap, out to the screen edges; they never overlap
    setHit(bRestart, bRestart.x - B / 2 - gap / 2, 0, w, Lay.rowY + B / 2 + gap / 2);
    setHit(bMute, bMute.x - B / 2 - gap / 2, 0, bMute.x + B / 2 + gap / 2, Lay.rowY + B / 2 + gap / 2);

    // fonts
    FPX.balance = Math.round(LOOK.balanceFont * rs);
    FPX.delta = Math.max(C.hud.minNumberPx, Math.round(LOOK.deltaFont * rs));
    FPX.card = Math.max(C.hud.minNumberPx, Math.round(LOOK.cardFont * s));
    Lay.pricePx = Math.max(C.hud.minNumberPx, Math.round(ppu * LOOK.priceFont));
    Lay.tagH = Lay.pricePx + LOOK.tagPadY * 2;
    F.balance = '800 ' + FPX.balance + 'px ' + ST.font;
    F.delta = '800 ' + FPX.delta + 'px ' + ST.font;
    F.card = '800 ' + FPX.card + 'px ' + ST.font;
    F.price = '800 ' + Lay.pricePx + 'px ' + ST.font;

    // balance plate
    Lay.plateH = Math.round(LOOK.balanceH * rs);
    bal.minW = measure(LOOK.balanceMinText, F.balance);
    bal.textW = measure(bal.text, F.balance);
    bal.plateTo = plateWidth();
    bal.plateW = bal.plateTo;
    if (bal.dOn) bal.dW = measure(bal.dText, F.delta);

    // pad price widths
    for (var i = 0; i < pads.length; i++) if (pads[i].cost >= 0) pads[i].w = measure(pads[i].text, F.price);

    layoutCard();
  }

  function plateWidth() {
    var rs = Lay.rs;
    return Math.round((LOOK.balancePadL + LOOK.balanceIcon + LOOK.balanceGap + LOOK.balancePadR) * rs + Math.max(bal.textW, bal.minW));
  }
  /** Left edge of the balance plate: top centre in portrait, top left in landscape. */
  function plateLeft(W) {
    var sf = View.safe, m = C.hud.margin, left = sf.left + m;
    if (!Lay.portrait) return left;
    var x = (Lay.w - W) / 2, maxX = bMute.x - bMute.r - LOOK.buttonGap * Lay.rs - 2 - W;   // never under the mute button
    if (x > maxX) x = maxX;
    return x < left ? left : x;
  }
  function iconCx(W) { return plateLeft(W) + (LOOK.balancePadL + LOOK.balanceIcon / 2) * Lay.rs; }

  function layoutCard() {
    var w = Lay.w, h = Lay.h, sf = View.safe, m = C.hud.margin, s = Lay.s, i;
    var keepR = 26 * s, againR = 22 * s, padX = 14 * s;
    var numW = Math.max(card.twFinal[0], card.twFinal[1], card.twFinal[2], FPX.card * 2.4);
    card.vertical = !Lay.portrait;
    if (!card.vertical) {
      // portrait: a low wide card in the thumb zone; three totals in a row, the buttons under them
      var padTop = 26 * s, statH = 30 * s, gapP = 10 * s, padBot = 12 * s;
      card.w = Math.min(w - sf.left - sf.right - m * 2, 344 * s);
      card.h = padTop + statH + gapP + keepR * 2 + padBot;
      card.x = sf.left + (w - sf.left - sf.right - card.w) / 2;
      card.y = h - sf.bottom - m - card.h;
      card.sx = 0; card.sy = card.h + m + sf.bottom + 40 * s;
      var cell = (card.w - padX * 2) / 3;
      for (i = 0; i < 3; i++) {
        var gw = LOOK.cardIcon * s + 3 * s + Math.max(card.twFinal[i], FPX.card * 1.2);
        var gx = padX + cell * (i + 0.5) - gw / 2;
        card.ix[i] = gx + LOOK.cardIcon * s / 2; card.iy[i] = padTop + statH / 2;
        card.tx[i] = gx + LOOK.cardIcon * s + 3 * s;
      }
      bAgain.x = card.x + card.w / 2 - 42 * s; bKeep.x = card.x + card.w / 2 + 38 * s;
      bAgain.y = bKeep.y = card.y + padTop + statH + gapP + keepR;
    } else {
      // landscape: a narrow tall card in the left gutter, under the balance
      var gutter = Math.max(0, (w - C.camera.fitW * Lay.ppu) / 2) - sf.left;
      var padTopL = 30 * s, rowH = 33 * s, gapL = 8 * s, padBotL = 12 * s;
      card.w = U.clamp(gutter - m - 8, Math.max(148 * s, padX * 2 + LOOK.cardIcon * s + 4 * s + numW), 196 * s);
      card.h = padTopL + rowH * 3 + gapL + keepR * 2 + padBotL;
      card.x = sf.left + m;
      var top = Lay.rowY + Lay.plateH / 2 + 36 * s;
      card.y = U.clamp((h - card.h) / 2 + 14 * s, top, Math.max(top, h - sf.bottom - m - card.h));
      card.sx = -(card.w + m + sf.left + 40 * s); card.sy = 0;
      var groupW = LOOK.cardIcon * s + 5 * s + numW, gx0 = (card.w - groupW) / 2;
      for (i = 0; i < 3; i++) {
        card.ix[i] = gx0 + LOOK.cardIcon * s / 2; card.iy[i] = padTopL + rowH * (i + 0.5);
        card.tx[i] = gx0 + LOOK.cardIcon * s + 5 * s;
      }
      bAgain.x = card.x + card.w / 2 - 36 * s; bKeep.x = card.x + card.w / 2 + 30 * s;
      bAgain.y = bKeep.y = card.y + padTopL + rowH * 3 + gapL + keepR;
    }
    bKeep.r = keepR; bAgain.r = againR;
    card.medalX = card.w / 2; card.medalY = -1 * s;
    var e = 5 * s;
    setHit(bKeep, bKeep.x - keepR - e, bKeep.y - keepR - e, bKeep.x + keepR + e, bKeep.y + keepR + e);
    setHit(bAgain, bAgain.x - againR - e, bAgain.y - againR - e, bAgain.x + againR + e, bKeep.y + keepR + e);
    if (bAgain.hx1 > bKeep.hx0) bAgain.hx1 = bKeep.hx0 = (bAgain.x + againR + bKeep.x - keepR) / 2;   // never overlapping
  }

  // --------------------------------------------------------------------------
  // pointer routing
  // --------------------------------------------------------------------------
  function buttonLive(b) {
    if (b === bKeep || b === bAgain) return Hud.cardOpen && card.anim > 0.7;
    return true;
  }
  function inHit(b, x, y) { return x >= b.hx0 && x <= b.hx1 && y >= b.hy0 && y <= b.hy1; }
  function buttonAt(x, y) {
    for (var i = 0; i < BUTTONS.length; i++) { var b = BUTTONS[i]; if (buttonLive(b) && inHit(b, x, y)) return b; }
    return null;
  }
  function buttonOf(id) {
    for (var i = 0; i < BUTTONS.length; i++) if (BUTTONS[i].pid === id) return BUTTONS[i];
    return null;
  }
  function release(b) { b.pid = -1; b.inside = false; b.fired = false; }
  function releaseAll() { for (var i = 0; i < BUTTONS.length; i++) release(BUTTONS[i]); }
  function tap() { try { FTS.Audio.play('uiTap'); } catch (e) { /* audio must never break the HUD */ } }

  function closeCard() { Hud.cardOpen = false; }
  function openCard(state) {
    Hud.cardOpen = true;
    card.shown = true; card.anim = 0; card.t = 0;
    var endStep = state.finale && state.finale.startStep >= 0 ? state.finale.startStep : state.step;
    card.val[0] = Math.floor(endStep / HZ);          // time played until the Golden Tree
    card.val[1] = state.tally.fruitSold;             // fruit sold
    card.val[2] = state.tally.coinsEarned;           // coins earned
    for (var i = 0; i < 3; i++) {
      card.cur[i] = -1; card.text[i] = '';
      card.twFinal[i] = measure(i === 0 ? U.clock(card.val[0]) : U.fmt(card.val[i]), F.card);
    }
    release(bKeep); release(bAgain);
    bKeep.press = bAgain.press = 0; bAgain.hold = 0;
    layoutCard();
  }

  function fireRestart(b) {
    releaseAll();
    var app = FTS.App;
    if (app && app.restart) app.restart();           // -> Hud.reset(newState)
    b.flash = 1;
  }

  // --------------------------------------------------------------------------
  // update pieces
  // --------------------------------------------------------------------------
  /** Returns true when a restart happened (the caller's state is stale then). */
  function updateButtons(dt) {
    for (var i = 0; i < BUTTONS.length; i++) {
      var b = BUTTONS[i], down = b.pid >= 0 && b.inside;
      b.press = toward(b.press, down ? 1 : 0, dt / 0.07);
      if (b.pop > 0) b.pop = Math.max(0, b.pop - dt / 0.25);
      if (!b.holds) continue;
      if (b.nudge > 0) b.nudge = Math.max(0, b.nudge - dt / 0.5);
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt / 0.6);
      if (down && !b.fired) {
        b.hold += dt;
        if (b.hold >= C.hud.restartHold) { b.fired = true; fireRestart(b); return true; }
      } else if (b.hold > 0) {
        b.hold = Math.max(0, b.hold - dt * LOOK.holdDrain * C.hud.restartHold);
      }
    }
    return false;
  }

  function setBalanceText(n) {
    bal.n = n; bal.text = U.fmt(n);
    bal.textW = measure(bal.text, F.balance);
    bal.plateTo = plateWidth();
  }
  function addDelta(v) {
    if (!v) return;
    if (bal.dOn && bal.dT < LOOK.deltaTime * 0.7 && (bal.dV > 0) === (v > 0)) bal.dV += v; else bal.dV = v;
    bal.dOn = true; bal.dT = 0;
    bal.dText = (bal.dV > 0 ? '+' : '−') + U.fmt(Math.abs(bal.dV));
    bal.dW = measure(bal.dText, F.delta);
  }

  function updateBalance(state, dt) {
    var b = state.balance;
    if (b !== bal.target) {
      bal.rising = b > bal.shown;
      bal.from = bal.shown; bal.target = b; bal.t = 0;
      // a small change is quick; a pile of coins counts for as long as it streams in
      var span = Math.abs(b - bal.shown);
      bal.dur = bal.rising ? LOOK.countUp * U.clamp(span / 6, 0.35, 1) : LOOK.countDown;
    }
    if (bal.t < 1) {
      bal.t = Math.min(1, bal.t + dt / bal.dur);
      bal.shown = bal.t >= 1 ? bal.target : bal.from + (bal.target - bal.from) * (bal.rising ? bal.t : outCubic(bal.t));
      if (bal.t >= 1 && bal.rising) { bal.bump = 1.5; bal.bumpCd = LOOK.bumpEvery; }      // the last coin lands
    }
    if (bal.bumpCd > 0) bal.bumpCd -= dt;
    var n = Math.round(bal.shown);
    if (n !== bal.n) {
      var before = bal.text;
      setBalanceText(n);
      if (bal.rising && bal.bumpCd <= 0 && before !== bal.text) { bal.bump = Math.max(bal.bump, 1); bal.bumpCd = LOOK.bumpEvery; }
    }
    if (bal.bump > 0) bal.bump = Math.max(0, bal.bump - dt / LOOK.bumpTime);
    if (bal.dip > 0) bal.dip = Math.max(0, bal.dip - dt / LOOK.dipTime);
    if (bal.red > 0) bal.red = Math.max(0, bal.red - dt / 0.5);
    bal.plateW = Math.abs(bal.plateTo - bal.plateW) < 0.5 ? bal.plateTo : ease(bal.plateW, bal.plateTo, 16, dt);
    if (bal.dOn) { bal.dT += dt; if (bal.dT >= LOOK.deltaTime) bal.dOn = false; }
  }

  function padUp(p) { return p.state === 'open' || p.state === 'paying'; }

  function syncPad(h, p, state, snap) {
    var up = padUp(p);
    if (up && p.cost > 0 && p.cost !== h.cost) {
      h.cost = p.cost; h.text = U.fmt(p.cost); h.w = measure(h.text, F.price);
      if (!snap) h.pop = 1;
    }
    var can = up && (p.state === 'paying' || state.balance >= h.cost);
    var frac = !up ? h.frac : (p.state === 'paying' ? 1 : Math.min(1, state.balance / Math.max(1, h.cost)));
    var dwell = !up ? 0 : (p.state === 'paying' ? 1 : U.clamp(p.dwell / DWELL_STEPS, 0, 1));
    if (snap) { h.a = up ? 1 : 0; h.frac = up ? frac : 0; h.aff = can ? 1 : 0; h.dwell = dwell; h.pop = 0; }
    return up ? (can ? 2 : 1) : 0;
  }

  function updatePads(state, dt) {
    for (var i = 0; i < pads.length; i++) {
      var h = pads[i], p = state.pads[i];
      var st = syncPad(h, p, state, false);
      if (st === 0 && h.a <= 0) continue;
      h.a = toward(h.a, st ? 1 : 0, dt / (st ? 0.16 : 0.12));
      if (st) {
        var frac = p.state === 'paying' ? 1 : Math.min(1, state.balance / Math.max(1, h.cost));
        h.frac = Math.abs(frac - h.frac) < 0.003 ? frac : ease(h.frac, frac, LOOK.ringEase, dt);
        var d = p.state === 'paying' ? 1 : U.clamp(p.dwell / DWELL_STEPS, 0, 1);
        h.dwell = d >= h.dwell ? d : Math.max(d, h.dwell - dt * 5);
      } else {
        h.dwell = Math.max(0, h.dwell - dt * 5);
      }
      h.aff = toward(h.aff, st === 2 ? 1 : 0, dt / 0.2);
      if (h.pop > 0) h.pop = Math.max(0, h.pop - dt / 0.32);
    }
  }

  function guideOn(state) { var g = state.guide; return !!(g && g.on && g.kind && g.kind !== 'none'); }

  function updateGuide(state, dt) {
    var g = state.guide, on = guideOn(state);
    if (on) {
      var k = LOOK.guideRing[g.kind] || 1, z = LOOK.guideZ[g.kind] || 1;
      if (G.a <= 0.02) { G.x = g.x; G.y = g.y; G.k = k; G.z = z; G.pop = 1; }      // appears in place
      else {
        if (g.kind !== G.kind || g.pad !== G.pad) G.pop = 1;                        // glides to the new target
        G.x = ease(G.x, g.x, LOOK.guideSlide, dt); G.y = ease(G.y, g.y, LOOK.guideSlide, dt);
        G.k = ease(G.k, k, LOOK.guideSlide, dt); G.z = ease(G.z, z, LOOK.guideSlide, dt);
      }
      G.kind = g.kind; G.pad = g.pad;
    }
    G.a = toward(G.a, on ? 1 : 0, dt * LOOK.guideFade);
    if (G.pop > 0) G.pop = Math.max(0, G.pop - dt / 0.35);
    if (G.a <= 0) { G.kind = ''; G.near = 0; G.edge = 0; return; }

    // the arrow steps aside while the player stands at the target
    View.actorPos(state, 0, P);
    var d = U.dist(P.x, P.y, G.x, G.y);
    G.near = toward(G.near, d < LOOK.guideNear ? 1 : 0, dt / 0.18);

    // target outside the screen (follow camera): an arrow at the screen edge points toward it
    var sf = View.safe, e = LOOK.edgeInset;
    View.toScreen(G.x, G.y, 0, Q);
    var x0 = sf.left + e, x1 = View.w - sf.right - e, y1 = View.h - sf.bottom - e;
    var y0 = sf.top + e + (View.cam.follow ? C.hud.margin + Lay.btn : 0);
    var out = Q.x < sf.left + 8 || Q.x > View.w - sf.right - 8 || Q.y < sf.top + 8 || Q.y > View.h - sf.bottom - 8;
    G.edge = toward(G.edge, out ? 1 : 0, dt / 0.2);
    if (out || G.edge > 0) {
      var cx = U.clamp(Q.x, x0, Math.max(x0, x1)), cy = U.clamp(Q.y, y0, Math.max(y0, y1));
      var dx = Q.x - cx, dy = Q.y - cy, len = Math.sqrt(dx * dx + dy * dy);
      if (len > 0.5) { G.edx = dx / len; G.edy = dy / len; G.er = Math.atan2(dy, dx) - Math.PI / 2; }
      G.ex = cx; G.ey = cy;
    }
  }

  function updateHint(state, dt) {
    var inp = FTS.Input, moving = !!state.player.moving || (inp && inp.moveTime > 0);
    if (moving) { H.move += dt; H.idle = 0; } else { H.move = 0; H.idle += dt; }
    if (H.move >= C.guide.hintLeave) H.learned = true;
    var idle = inp ? Math.min(H.idle, inp.idleTime) : H.idle;
    if (!H.on) {
      var due = !H.learned ? idle >= C.guide.hintDelay
                           : (idle >= LOOK.hintReturn && !state.flags.firstCat);
      if (due && !Hud.cardOpen && !(inp && inp.joystick && inp.joystick.active)) { H.on = true; H.t = 0; }
    } else if (H.move >= C.guide.hintLeave || Hud.cardOpen) {
      H.on = false;
    }
    H.a = toward(H.a, H.on && !moving ? 1 : (H.on ? 0.45 : 0), dt / 0.3);      // fades as soon as the player moves
    if (H.a > 0) {
      H.t += dt;
      // the ghost drags toward the guide target when there is one (first of all: the spin spot)
      var tx = 0.6, ty = -0.8;
      if (guideOn(state)) {
        View.actorPos(state, 0, P);
        var dx = state.guide.x - P.x, dy = state.guide.y - P.y, len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0.6) { tx = dx / len; ty = dy / len; }
      }
      H.dx = ease(H.dx, tx, 6, dt); H.dy = ease(H.dy, ty, 6, dt);
    }
  }

  function updateJoystick(dt) {
    var j = FTS.Input && FTS.Input.joystick;
    if (j && j.active) {
      var full = C.input.fullSpeed, dx = j.knobX - j.baseX, dy = j.knobY - j.baseY, len = Math.sqrt(dx * dx + dy * dy);
      if (len > full) { dx *= full / len; dy *= full / len; }       // the knob never leaves the ring
      J.bx = j.baseX; J.by = j.baseY; J.kx = j.baseX + dx; J.ky = j.baseY + dy;
      J.a = toward(J.a, 1, dt / LOOK.joyIn);
    } else if (J.a > 0) {
      J.a = toward(J.a, 0, dt / LOOK.joyOut);
      J.kx = ease(J.kx, J.bx, 30, dt); J.ky = ease(J.ky, J.by, 30, dt);   // the knob springs home as it fades
    }
  }

  function updateCard(dt) {
    if (!card.shown) return;
    card.anim = toward(card.anim, Hud.cardOpen ? 1 : 0, dt / (Hud.cardOpen ? LOOK.cardIn : LOOK.cardOut));
    if (!Hud.cardOpen && card.anim <= 0) { card.shown = false; return; }
    card.t += dt;
    // the totals count up once the card is in
    var k = outCubic(U.clamp((card.t - LOOK.cardIn * 0.6) / LOOK.cardCount, 0, 1));
    for (var i = 0; i < 3; i++) {
      var v = Math.round(card.val[i] * k);
      if (v !== card.cur[i]) {
        card.cur[i] = v;
        card.text[i] = i === 0 ? U.clock(v) : U.fmt(v);
      }
    }
  }

  // --------------------------------------------------------------------------
  // draw pieces
  // --------------------------------------------------------------------------
  function drawButton(ctx, b, iconName, alpha) {
    var s = 1 - (1 - LOOK.pressScale) * b.press + 0.12 * hump(b.pop);
    var unit = b.r * 2;
    stamp(ctx, 'hud_button', b.x, b.y, unit, alpha, s, 0, b.press > 0.5 ? 'pressed' : 'normal');
    var rot = 0;
    if (b.holds) {
      var p = U.clamp(b.hold / C.hud.restartHold, 0, 1);
      rot = -TAU * (p * p * 0.75 + 0.06 * hump(b.nudge) + b.flash);          // the arrow winds up while held
    }
    stamp(ctx, iconName, b.x, b.y + b.press * 1, unit * LOOK.iconScale, alpha, s, rot);
    if (b.holds) {
      var frac = Math.max(U.clamp(b.hold / C.hud.restartHold, 0, 1), 0.16 * hump(b.nudge));
      var a = b.flash > 0 ? b.flash : Math.min(1, frac * 12);
      var rk = b.r * 2 / C.hud.button;                                        // ring scales with its button
      if (a > 0.01) ring(ctx, b.x, b.y, b.r + (LOOK.holdRingGap + LOOK.holdRingW / 2) * rk, LOOK.holdRingW * rk, b.flash > 0 ? 1 : frac, b.flash > 0, a * alpha);
    }
  }

  function drawBalance(ctx) {
    var rs = Lay.rs, Hh = Lay.plateH, W = bal.plateW;
    var x0 = plateLeft(W), y0 = Lay.rowY - Hh / 2 + LOOK.dipPx * rs * hump(bal.dip);
    var cy = y0 + Hh / 2 - 1 * rs;
    plate(ctx, x0, y0, W, Hh, 2 * rs, 3 * rs, COL.panel);
    var bump = hump(Math.min(1, bal.bump)) * (bal.bump > 1 ? 1.5 : 1);
    stamp(ctx, 'icon_coin', x0 + (LOOK.balancePadL + LOOK.balanceIcon / 2) * rs, cy, LOOK.balanceIcon * rs, 1, 1 + LOOK.bumpAmt * 1.2 * bump);
    // the number
    var tx = x0 + (LOOK.balancePadL + LOOK.balanceIcon + LOOK.balanceGap) * rs, ty = cy + FPX.balance * 0.36;
    ctx.font = F.balance; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = bal.red > 0.35 ? COL.loss : COL.ink;
    if (bump > 0.01) {
      var k = 1 + LOOK.bumpAmt * bump, mx = tx + bal.textW / 2;
      ctx.save(); ctx.translate(mx, cy); ctx.scale(k, k); ctx.fillText(bal.text, tx - mx, ty - cy); ctx.restore();
    } else {
      ctx.fillText(bal.text, tx, ty);
    }
    // the change chip: "+24" rises into the plate, "-15" drops out of it
    if (bal.dOn) {
      var t = bal.dT / LOOK.deltaTime, gain = bal.dV > 0;
      var a = Math.min(1, t * 8) * (t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1);
      var dh = FPX.delta + 6 * rs, dw = bal.dW + 14 * rs;
      var dy = (gain ? 1 - outCubic(t) : outCubic(t)) * LOOK.deltaRise * rs;
      var dx = x0 + W / 2 - dw / 2, dyTop = y0 + Hh + 3 * rs + dy;
      ctx.globalAlpha = a;
      plate(ctx, dx, dyTop, dw, dh, 1.5 * rs, 0, COL.panel);
      ctx.font = F.delta; ctx.textAlign = 'center';
      ctx.fillStyle = gain ? COL.gain : COL.loss;
      ctx.fillText(bal.dText, dx + dw / 2, dyTop + dh / 2 + FPX.delta * 0.36);
      ctx.globalAlpha = 1;
    }
  }

  function drawPadFaces(ctx, state) {
    var ppu = View.cam.ppu, look = C.look.pad, i, fontSet = false;
    var rw = Math.max(LOOK.ringMinW, RING.w * ppu);
    var still = View.reducedMotion;
    for (i = 0; i < pads.length; i++) {
      var h = pads[i];
      if (h.a <= 0.01 || h.cost < 0) continue;
      View.padVis(state, i, PV);
      var a = h.a * U.clamp(PV.shown, 0, 1);
      if (a <= 0.01) continue;
      var p = state.pads[i], sc = PV.scale || 1;
      View.toScreen(p.x, p.y, PV.lift || 0, P);
      var full = h.aff > 0.5 && h.frac > 0.985;
      var breath = (full && !still) ? 1 + LOOK.fullBreath * (0.5 + 0.5 * Math.sin(T * TAU / LOOK.bobPeriod)) : 1;

      // balance / price ring, just outside the plate
      ring(ctx, P.x, P.y, look.ringR * ppu * sc, rw * breath, h.frac, full, a);
      // dwell ring, inside the plate
      if (h.dwell > 0.01) ring(ctx, P.x, P.y, look.dwellR * ppu * sc, rw * LOOK.dwellW, h.dwell, true, a * Math.min(1, h.dwell * 6));

      // price tag: the number on its own opaque pill in the plate's lower third
      var th = Lay.tagH, cu = Lay.pricePx * LOOK.tagCoin, tw = LOOK.tagPadX * 2 + cu + 1 + h.w;
      var iconBottom = (look.iconDy + 0.35 * look.iconScale) * ppu;     // the icon box is 0.7 u
      var off = Math.max(look.priceDy * ppu, iconBottom + th / 2) * sc; // never climbs into the icon at small scales
      var bob = (still || h.aff < 0.5) ? 0 : Math.sin(T * TAU / LOOK.bobPeriod) * LOOK.bobPx * h.aff;
      var cx = P.x, cy = P.y + off - bob;
      var k = sc * (1 + 0.3 * hump(h.pop));
      if (!fontSet) { ctx.font = F.price; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; fontSet = true; }
      ctx.globalAlpha = a;
      var scaled = Math.abs(k - 1) > 0.01;
      if (scaled) { ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); cx = 0; cy = 0; }
      plate(ctx, cx - tw / 2, cy - th / 2, tw, th, 1.5, 0, h.aff > 0.5 ? COL.panel : COL.panelDim);
      stamp(ctx, 'icon_coin', cx - tw / 2 + LOOK.tagPadX + cu / 2 - 1, cy, cu, h.aff > 0.5 ? 1 : 0.7);
      ctx.fillStyle = h.aff > 0.5 ? COL.ink : COL.inkDim;
      ctx.fillText(h.text, cx - tw / 2 + LOOK.tagPadX + cu + 1, cy + Lay.pricePx * 0.36);
      if (scaled) ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  function drawPadGround(ctx, state) {
    if (View.reducedMotion) return;                    // steady: no waves
    var ppu = View.cam.ppu, look = C.look.pad, clock = state.step + View.alpha, i;
    var pulseSteps = C.padRules.pulse * HZ;
    for (i = 0; i < pads.length; i++) {
      var h = pads[i];
      if (h.a <= 0.01) continue;
      var p = state.pads[i];
      View.padVis(state, i, PV);
      var a = h.a * U.clamp(PV.shown, 0, 1);
      if (a <= 0.01) continue;
      View.toScreen(p.x, p.y, 0, P);
      // a newly opened pad pulses its ground ring for padRules.pulse seconds
      var age = p.openedStep >= 0 ? clock - p.openedStep : pulseSteps;
      if (p.state === 'open' && age >= 0 && age < pulseSteps) {
        var fadeEnd = Math.min(1, (pulseSteps - age) / (HZ * 0.5));
        for (var n = 0; n < 2; n++) {
          var t = ((age / HZ) / LOOK.openWaves + n * 0.5) % 1;
          wave(ctx, P.x, P.y, (look.ringR + 0.04 + LOOK.openGrow * outCubic(t)) * ppu, Math.max(2, 0.11 * ppu * (1 - t * 0.6)), a * fadeEnd * (1 - t) * 0.85);
        }
      } else if (h.aff > 0.5 && p.state === 'open') {
        // an affordable pad calls the player: one slow soft wave
        var u = (T / LOOK.callPeriod + i * 0.37) % 1;
        wave(ctx, P.x, P.y, (look.ringR + 0.05 + LOOK.callGrow * outCubic(u)) * ppu, Math.max(1.5, 0.08 * ppu * (1 - u * 0.5)), a * h.aff * LOOK.callAlpha * (1 - u));
      }
    }
  }

  function drawGuideGround(ctx) {
    if (G.a <= 0.01) return;
    var ppu = View.cam.ppu;
    View.toScreen(G.x, G.y, 0, P);
    var phase = View.reducedMotion ? 0.25 : (T / LOOK.ringPeriod) % 1;
    var k = G.k * (1 + LOOK.ringPulse * Math.sin(phase * TAU)) * (1 + 0.25 * hump(G.pop));
    var a = G.a * (1 - 0.35 * G.near);
    stamp(ctx, 'guide_ring', P.x, P.y, ppu, a, k);
    if (!View.reducedMotion) stamp(ctx, 'guide_ring', P.x, P.y, ppu, a * 0.5 * (1 - phase), G.k * (1 + 0.32 * outCubic(phase)));   // echo
  }

  function drawGuideArrow(ctx) {
    if (G.a <= 0.01) return;
    var ppu = View.cam.ppu, unit = Math.max(ppu * LOOK.arrowScale, LOOK.arrowMinPx);
    var still = View.reducedMotion;
    var aOn = G.a * (1 - G.edge) * (1 - G.near);
    if (aOn > 0.01) {
      View.toScreen(G.x, G.y, 0, P);
      var b = still ? 0.4 : Math.abs(Math.sin(T * Math.PI / LOOK.arrowPeriod));
      var z = (G.z + LOOK.arrowBounce * b) * ppu;
      var sq = still ? 0 : Math.max(0, 1 - b / 0.3);            // a small squash at the bottom of each bounce
      var pop = 1 + 0.35 * hump(G.pop);
      stampSq(ctx, 'guide_arrow', P.x, P.y - z, unit, aOn, pop * (1 + 0.1 * sq), pop * (1 - 0.12 * sq));
    }
    var aEdge = G.a * G.edge;
    if (aEdge > 0.01) {
      var bob = still ? 0 : (0.5 + 0.5 * Math.sin(T * TAU / LOOK.arrowPeriod)) * LOOK.edgeBob;
      stamp(ctx, 'guide_arrow', G.ex - G.edx * bob, G.ey - G.edy * bob, unit, aEdge, 1, G.er);
    }
  }

  function drawHint(ctx, state) {
    if (H.a <= 0.01) return;
    var s = Lay.s, inp = FTS.Input, fine = !!(inp && inp.finePointer);
    var R = LOOK.hintRing * s, ku = LOOK.hintKeys * s, kw = 1.5 * ku, gap = 14 * s;
    View.actorPos(state, 0, P); View.toScreen(P.x, P.y, 0, P);
    var groupW = R * 2 + (fine ? gap + kw : 0);
    var cy = P.y + Math.max(LOOK.hintDy * View.cam.ppu, 16) + R;
    var m = C.hud.margin, sf = View.safe;
    // keep the whole hint on screen
    var gx = U.clamp(P.x - groupW / 2, sf.left + m, Math.max(sf.left + m, View.w - sf.right - m - groupW));
    cy = Math.min(cy, View.h - sf.bottom - m - R - LOOK.hintThumb * s * 0.8);
    var cx = gx + R;

    // one ghost drag: press, drag toward the target, hold, lift
    var t = (H.t % LOOK.hintLoop) / LOOK.hintLoop, still = View.reducedMotion;
    var appear = U.clamp(t / 0.1, 0, 1), drag = U.clamp((t - 0.14) / 0.26, 0, 1), lift = U.clamp((t - 0.72) / 0.12, 0, 1);
    if (still) { appear = 1; drag = 1; lift = 0; }
    drag = drag * drag * (3 - 2 * drag);
    var vis = appear * (1 - lift), a = H.a * LOOK.hintAlpha;
    var reach = R * 0.82, kx = cx + H.dx * reach * drag, ky = cy + H.dy * reach * drag;
    stamp(ctx, 'joy_base', cx, cy, R, a * (0.45 + 0.55 * vis));
    stamp(ctx, 'joy_knob', kx, ky, R, a * vis * 0.9);
    var tu = LOOK.hintThumb * s, press = 1 + 0.12 * (1 - appear) + 0.1 * lift;
    stamp(ctx, 'icon_thumb', kx + (0.5 - LOOK.thumbTip.x) * tu, ky + (0.5 - LOOK.thumbTip.y) * tu + 6 * s * lift, tu, a * vis, press);
    if (fine) {
      stamp(ctx, 'icon_keys', cx + R + gap + kw / 2, cy, ku, a, 1 + (still ? 0 : 0.04 * Math.sin(H.t * TAU / (LOOK.hintLoop / 2))));
    }
  }

  function drawJoystick(ctx) {
    if (J.a <= 0.01) return;
    var unit = C.input.fullSpeed;
    stamp(ctx, 'joy_base', J.bx, J.by, unit, J.a * LOOK.joyBaseAlpha, 0.9 + 0.1 * J.a);
    stamp(ctx, 'joy_knob', J.kx, J.ky, unit, J.a * LOOK.joyKnobAlpha, 0.9 + 0.1 * J.a);
  }

  function drawCard(ctx) {
    if (!card.shown || card.anim <= 0.001) return;
    var s = Lay.s, still = View.reducedMotion;
    var e = Hud.cardOpen ? outBack(card.anim) : card.anim * card.anim;
    var alpha = U.clamp(card.anim * 2.5, 0, 1);
    var ox = still ? 0 : card.sx * (1 - e), oy = still ? 0 : card.sy * (1 - e);
    var x = card.x + ox, y = card.y + oy, w = card.w, h = card.h, r = 16 * s, i;
    ctx.globalAlpha = alpha;

    // rays behind the medal: only the part above the card's top edge stays visible (a sunrise)
    var mx = x + card.medalX, my = y + card.medalY;
    stamp(ctx, 'rarity_rays', mx, my, 38 * s, 0.9, 1, still ? 0 : T * 0.25, 'legendary');

    // panel: soft flat shadow, outline, cream body, golden inner rim
    A.rrect(ctx, x - 1 * s, y + 5 * s, w + 2 * s, h, r); ctx.fillStyle = COL.cardShadow; ctx.fill();
    A.rrect(ctx, x - 2.5 * s, y - 2.5 * s, w + 5 * s, h + 5 * s, r + 2.5 * s); ctx.fillStyle = ST.outline; ctx.fill();
    A.rrect(ctx, x, y, w, h, r); ctx.fillStyle = COL.gold; ctx.fill();
    A.rrect(ctx, x, y, w, h - 4 * s, r); ctx.fillStyle = COL.goldLight; ctx.fill();
    A.rrect(ctx, x + 4 * s, y + 4 * s, w - 8 * s, h - 9 * s, r - 4 * s); ctx.fillStyle = COL.panel; ctx.fill();

    // medal: the golden tree on a gold disc, with two twinkling stars
    var mr = 23 * s, pulse = still ? 0 : Math.sin(card.t * 2.6);
    ctx.beginPath(); ctx.arc(mx, my, mr + 2.5 * s, 0, TAU); ctx.fillStyle = ST.outline; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fillStyle = COL.goldDark; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my - 1.5 * s, mr - 1.5 * s, 0, TAU); ctx.fillStyle = COL.gold; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my - 1.5 * s, mr - 5.5 * s, 0, TAU); ctx.fillStyle = COL.panel; ctx.fill();
    stamp(ctx, 'padicon_goldenTree', mx, my - 1.5 * s, 48 * s, 1, 1 + 0.04 * pulse);
    stamp(ctx, 'p_star', mx - mr - 15 * s, my - 4 * s, 62 * s, 1, 0.85 + 0.15 * pulse, still ? 0 : 0.3 * pulse, 'gold');
    stamp(ctx, 'p_star', mx + mr + 15 * s, my - 4 * s, 62 * s, 1, 0.85 - 0.15 * pulse, still ? 0 : -0.3 * pulse, 'gold');

    // totals: icon + number (time played, fruit sold, coins earned)
    ctx.font = F.card; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = COL.ink;
    for (i = 0; i < 3; i++) {
      var pop = hump(U.clamp((card.t - LOOK.cardIn * 0.5 - i * 0.12) / 0.3, 0, 1));
      stamp(ctx, CARD_ICONS[i], x + card.ix[i], y + card.iy[i], LOOK.cardIcon * s, 1, 1 + 0.18 * pop);
      ctx.fillText(card.text[i], x + card.tx[i], y + card.iy[i] + FPX.card * 0.36);
    }

    ctx.globalAlpha = 1;
    // buttons (their layout positions are the resting ones; they ride the slide)
    var kx = bKeep.x, ky = bKeep.y, ax = bAgain.x, ay = bAgain.y;
    bKeep.x += ox; bKeep.y += oy; bAgain.x += ox; bAgain.y += oy;
    // "keep playing" is the way on: a calm green ring marks it
    var kp = still ? 0.5 : 0.5 + 0.5 * Math.sin(card.t * 3.2);
    ring(ctx, bKeep.x, bKeep.y, bKeep.r + (2.5 + 1.5 * kp) * s, 3 * s, 1, true, alpha * (0.75 + 0.25 * kp));
    drawButton(ctx, bKeep, 'icon_play', alpha);
    drawButton(ctx, bAgain, 'icon_restart', alpha);
    bKeep.x = kx; bKeep.y = ky; bAgain.x = ax; bAgain.y = ay;
    ctx.globalAlpha = 1;
  }

  // --------------------------------------------------------------------------
  // public API (CONTRACT D.11)
  // --------------------------------------------------------------------------
  var Hud = {
    cardOpen: false,       // the end card is showing

    init: function (canvas) {
      Hud.canvas = canvas;
      try {
        var c = SP.makeCanvas ? SP.makeCanvas(4, 4) : document.createElement('canvas');
        mctx = c.getContext('2d');
      } catch (e) { mctx = null; }
      // a held button must never stay held when the window loses the pointer
      try {
        window.addEventListener('blur', releaseAll);
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') releaseAll(); });
      } catch (e2) { /* no window (tests) */ }
    },

    resize: function (w, h, safe) { void w; void h; void safe; layout(); },

    /** Hard sync without animations. Always closes the end card (it opens only on the finaleCard event). */
    reset: function (state) {
      var i;
      Hud.cardOpen = false;
      card.shown = false; card.anim = 0; card.t = 0;
      for (i = 0; i < BUTTONS.length; i++) {
        var b = BUTTONS[i];
        release(b); b.press = 0; b.pop = 0; b.hold = 0; b.nudge = 0; b.flash = 0;
      }
      if (!Lay.ok) layout();
      if (!state) return;
      // balance
      bal.target = bal.shown = bal.from = state.balance; bal.t = 1; bal.rising = false;
      bal.bump = 0; bal.bumpCd = 0; bal.dip = 0; bal.red = 0; bal.dOn = false;
      setBalanceText(state.balance);
      bal.plateW = bal.plateTo;
      // pads
      for (i = 0; i < pads.length; i++) { pads[i].cost = -1; syncPad(pads[i], state.pads[i], state, true); }
      // guide
      var g = state.guide, on = guideOn(state);
      G.a = on ? 1 : 0; G.pop = 0; G.near = 0; G.edge = 0;
      G.kind = on ? g.kind : ''; G.pad = on ? g.pad : -1;
      if (on) { G.x = g.x; G.y = g.y; G.k = LOOK.guideRing[g.kind] || 1; G.z = LOOK.guideZ[g.kind] || 1; }
      // move hint: a game in progress (advance, load) has a player who knows how to move
      H.on = false; H.a = 0; H.t = 0; H.idle = 0; H.move = 0;
      H.learned = state.step > HZ;
      // joystick
      J.a = 0;
    },

    onEvents: function (state, events) {
      for (var i = 0; i < events.length; i++) {
        var ev = events[i];
        switch (ev.t) {
          case 'coinsCollect':                  // balance counts up (update follows state.balance)
            addDelta(ev.amount);
            break;
          case 'padPay':                        // balance drops
            addDelta(-ev.cost);
            bal.dip = 1; bal.red = 1;
            break;
          case 'padOpen':                       // label appears with a pop (the pulse ring reads pad.openedStep)
            if (pads[ev.pad]) pads[ev.pad].pop = 1;
            break;
          case 'finaleCard':                    // end card slides in
            openCard(state);
            break;
          default: break;                       // padSink, padDwell*, guide: read from the state every frame
        }
      }
    },

    /** dt: real seconds. */
    update: function (state, dt) {
      if (!state) return;
      if (!Lay.ok || Lay.w !== View.w || Lay.h !== View.h || Lay.ppu !== View.cam.ppu || Lay.portrait !== View.portrait) layout();
      if (!(dt >= 0)) dt = 0;
      T += dt;
      if (updateButtons(dt)) return;            // restarted: this state is gone
      updateBalance(state, dt);
      updatePads(state, dt);
      updateGuide(state, dt);
      updateHint(state, dt);
      updateJoystick(dt);
      updateCard(dt);
    },

    // ---- layer 1a: on the ground, under everything that stands ------------------
    drawGround: function (ctx, state) {
      if (!state || !Lay.ok) return;
      drawPadGround(ctx, state);
      drawGuideGround(ctx);
    },

    // ---- layer 8: over particles -------------------------------------------------
    drawWorld: function (ctx, state) {
      if (!state || !Lay.ok) return;
      drawPadFaces(ctx, state);
      drawGuideArrow(ctx);
    },

    // ---- layer 9: screen space -----------------------------------------------------
    drawScreen: function (ctx, state) {
      if (!state || !Lay.ok) return;
      drawHint(ctx, state);
      drawCard(ctx);
      drawJoystick(ctx);
      drawBalance(ctx);
      drawButton(ctx, bMute, FTS.Audio.isMuted() ? 'icon_sound_off' : 'icon_sound_on', 1);
      drawButton(ctx, bRestart, 'icon_restart', 1);
    },

    /**
     * Pointer routing (called by FTS.Input, canvas-relative CSS px). pointerDown returns true
     * when the pointer hit a HUD button: the input then never steers with it and forwards its
     * move / up / cancel here. Card buttons are tested first; a press anywhere else is not taken.
     */
    pointerDown: function (x, y, id) {
      var b = buttonAt(x, y);
      if (!b) return false;
      if (b.pid >= 0 && b.pid !== id) return true;        // a second finger on a held button: taken, ignored
      b.pid = id; b.inside = true; b.fired = false;
      if (b.holds) { b.nudge = 0; b.flash = 0; }
      tap();
      return true;
    },
    pointerMove: function (x, y, id) {
      var b = buttonOf(id);
      if (b) b.inside = inHit(b, x, y);                    // sliding off cancels
    },
    pointerUp: function (x, y, id) {
      var b = buttonOf(id);
      if (!b) return;
      var hit = b.inside && inHit(b, x, y), fired = b.fired, held = b.hold;
      release(b);
      if (!hit || fired) return;
      if (b === bMute) {
        var muted = FTS.Audio.toggleMute();
        b.pop = 1;
        if (!muted) tap();                                 // the first thing heard after un-muting
      } else if (b === bKeep) {
        b.pop = 1;
        closeCard();
      } else if (b.holds && held < LOOK.tapNudge) {
        b.nudge = 1;                                       // a tap is not enough: the ring shows "hold me"
      }
    },
    pointerCancel: function (id) {
      var b = buttonOf(id);
      if (b) release(b);
    },

    /** Screen position of the balance read-out (its coin icon), CSS px: where flying coins land. */
    balancePos: function (out) {
      out = out || {};
      if (!Lay.ok) layout();
      out.x = iconCx(bal.plateW);
      out.y = Lay.rowY;
      return out;
    }
  };

  FTS.Hud = Hud;

})(FTS);

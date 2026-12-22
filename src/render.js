/* ==========================================================================
 * src/render.js  —  FTS.Render: draws one complete frame.
 * Owner: render agent (together with view.js).   Browser-only.
 *
 * view.js decides HOW THINGS MOVE (the view-model); this file only stamps what
 * the state and the view-model say, back to front, in the fixed layer order of
 * CONTRACT F.1:
 *
 *   0  ground + scenery (one cached offscreen canvas, rebuilt on invalidate())
 *   1  ground markings, pad plates + icons, capacity ring    [Hud.drawGround] [Fx.draw 'ground']
 *   2  shadows of everything that moves
 *   3  resting ground fruit, coins on the mat
 *   4  depth-sorted bodies (tree composite, cat house, stand composite, counters, props, characters)
 *   5  carried stacks (after ALL bodies: a stack is never hidden)
 *   6  falling / bouncing fruit and every flight of the view-model
 *   7  [Fx.draw 'air']     8  [Hud.drawWorld]     9  [Hud.drawScreen]     10  [Debug.draw]
 *
 * Render.draw is a pure function of (state, view-model, View.time): it never
 * advances an animation and may be called any number of times per frame.
 *
 * Performance rules kept here (GDD §16): every object is one drawImage of a
 * cached sprite; no shadowBlur, ctx.filter or gradient; no allocation in the
 * per-frame path (shared option objects, typed arrays, precomputed sprite
 * names); resting fruit are ONE stamp each (shadow and halo are baked into a
 * private composite sprite); only the handful of bodies is sorted.
 *
 * The ctx arrives with the transform (dpr, 0, 0, dpr, 0, 0): all coordinates
 * are CSS px.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, View = FTS.View, SP = FTS.Sprites;
  var LAY = C.layout, LOOK = C.look, TREE = LAY.tree, STAND = LAY.stand, HZ = C.sim.hz;
  var vm = View.vm, VT = View.tune;
  var PAL = SP.PAL, A = SP.art, RING = SP.STYLE.ring;

  // ---------------------------------------------------------------------------
  // Cosmetic tunables of the renderer (CONTRACT A.6). Lengths in u, times in s.
  // ---------------------------------------------------------------------------
  var RT = C.renderTune = {
    bgMargin: 8,              // px of background beyond the screen on every side (camera shake)
    bgSettle: 300,            // ms after a resize: the background is baked once more with the settled sprite cache
    shadow: {
      player: 0.92, cat: 0.74, cust: 0.82, nap: 0.9,      // widths in u
      fruit: 0.92, fruitAlpha: 0.8, fruitDy: 0.86,        // ground fruit: width x its size, alpha, centre at radius x this below the fruit centre
      heightFade: 0.16, heightShrink: 0.1,                // per u of height
      coin: 0.34
    },
    twinkle: { period: 2.3, on: 0.3, dx: -0.14, dy: -0.15 },   // Rare and better: a sparkle now and then
    mote: { rate: 2.1, rx: 0.44, ry: 0.2, n: 2 },              // Legendary: orbiting motes
    zzz: { dx: 0.3, z0: 0.5, rise: 0.55, drift: 0.16 },
    rope: { w: 0.045, color: '#8e5a34', dark: '#3b2a1e', sag: 0.16, sitPaw: { x: 0.17, z: 0.42 } },
    cheerBasket: { x: 0.4, z: 1.1 },   // a cheering customer swings the basket in the raised hand
    salePop: 0.28,            // s: the counter desk hops when a sale completes
    reelGlow: 0.85,           // p_glow under matched symbols: scale at full pulse
    spotPulse: 0.05,          // the spin spot breathes while it is active
    roadEnds: [ { x: -1.35, y: 14.9 }, { x: 13.35, y: 14.9 } ],   // foreground trees the road disappears behind
    buntingKey: 11.0,         // depth key of the bunting: BEHIND everybody who stands at the yard's south edge (the Cashier Cat)
    wireframe: false          // console aid: FTS.CONFIG.renderTune.wireframe = true draws CONFIG.layout over the ground
  };

  // ---------------------------------------------------------------------------
  // sprite names, built once (no string building per frame)
  // ---------------------------------------------------------------------------
  var POSES = ['idle', 'walk1', 'walk2', 'carry', 'cwalk1', 'cwalk2'];
  var N_PLAYER = [[], []], N_CAT = [[], []], N_CUST = [[], []];       // [facing f / b][pose]
  var FRUIT = [], SYM = [], GFRUIT = [], SFRUIT = [], RAR = [], RARN = [], FSIZE = [];
  var COIN = ['coin', 'coin_stack', 'coin_sack'];
  var CANOPY = ['canopy_0', 'canopy_1', 'canopy_2', 'canopy_gold'];
  var STANDS = ['stand_0', 'stand_1', 'stand_2'];
  var MACHINE_V = ['l0', 'l1', 'l2', 'l3'], BASKET_V = ['s', 'm', 'l'];
  var CBASKET_V = [['s', 's_full'], ['m', 'm_full'], ['l', 'l_full']];
  var BLOSSOM_V = ['uncommon', 'rare', 'epic', 'legendary'];
  var LOOK_V = ['a', 'b', 'c', 'd', 'e', 'f'];
  var COAT = [], COAT_PACK = [], PADICON = [];
  (function () {
    var i, f, p;
    for (f = 0; f < 2; f++) for (p = 0; p < POSES.length; p++) {
      var suf = '_' + POSES[p] + '_' + (f ? 'b' : 'f');
      N_PLAYER[f].push('player' + suf); N_CAT[f].push('cat' + suf);
      N_CUST[f].push('cust_' + POSES[p % 3] + '_' + (f ? 'b' : 'f'));
    }
    for (i = 0; i < C.fruits.length; i++) {
      var fr = C.fruits[i];
      FRUIT.push('fruit_' + fr.id); SYM.push('sym_' + fr.id);
      GFRUIT.push('r_gfruit_' + fr.id); SFRUIT.push('r_sfruit_' + fr.id);
      RAR.push(C.rarities[fr.rarity].id); RARN.push(fr.rarity); FSIZE.push(fr.size);
    }
    for (i = 0; i < C.cats.coats.length; i++) {
      COAT.push(C.cats.coats[i]);
      COAT_PACK.push(C.cats.haulerCoats.indexOf(i) >= 0 ? C.cats.coats[i] + '_pack' : C.cats.coats[i]);
    }
    for (i = 0; i < C.pads.length; i++) PADICON.push('padicon_' + C.pads[i].id);
  })();

  // ---------------------------------------------------------------------------
  // private composite sprites (CONTRACT E.3: names outside the manifest are allowed)
  //   r_gfruit_<id>  a fruit lying on the ground: [halo] + contact shadow + the fruit  -> ONE stamp per resting fruit
  //   r_sfruit_<id>  the fruit at crate size (pre-scaled once instead of resampled every frame)
  // Both stamp the fruit artist's finished sprite (E.1 rule 13), snapped to whole cache pixels.
  // ---------------------------------------------------------------------------
  function snapStamp(g, name, cx, cy, k) {
    var def = SP.info(name), m = g.getTransform ? g.getTransform() : null;
    if (def && m && k === 1) {                      // 1:1 copy: land exactly on the pixel grid of the bake canvas
      var ox = def.pad + def.ax * def.w, oy = def.pad + def.ay * def.h;
      cx = (Math.round((cx - ox) * m.a + m.e) - m.e) / m.a + ox;
      cy = (Math.round((cy - oy) * m.d + m.f) - m.f) / m.d + oy;
    }
    SP.draw(g, name, cx, cy, { unit: k });
  }
  function registerComposites() {
    for (var i = 0; i < C.fruits.length; i++) (function (t) {
      var size = FSIZE[t], rar = RARN[t], S = RT.shadow;
      var box = rar >= 3 ? 1.24 : size + 0.16;
      SP.register(GFRUIT[t], function (g, variant, def) {
        var c = def.w / 2;
        if (rar >= 3) SP.draw(g, 'rarity_halo', c, c, { unit: 1, variant: rar >= 4 ? 'legendary' : 'epic' });
        SP.draw(g, 'shadow', c, c + size / 2 * S.fruitDy, { unit: 1, scale: size * S.fruit, alpha: S.fruitAlpha });
        snapStamp(g, FRUIT[t], c, c, 1);
      }, { w: box, h: box, ax: 0.5, ay: 0.5, outline: false, pad: 0.02 });
      var sb = size * VT.stand.fruitScale + 0.08;
      SP.register(SFRUIT[t], function (g, variant, def) {
        snapStamp(g, FRUIT[t], def.w / 2, def.h / 2, VT.stand.fruitScale);
      }, { w: sb, h: sb, ax: 0.5, ay: 0.5, outline: false, pad: 0.01 });
    })(i);
  }
  registerComposites();

  // ---------------------------------------------------------------------------
  // fast stamps: a sprite resolved once per draw call, then plain drawImage
  // ---------------------------------------------------------------------------
  var serial = 0;
  function Rec() { this.c = null; this.dw = 0; this.dh = 0; this.ox = 0; this.oy = 0; this.serial = -1; this.name = ''; }
  function recs(n) { var a = []; for (var i = 0; i < n; i++) a.push(new Rec()); return a; }
  var R_GROUND = recs(16), R_FRUIT = recs(16), R_SMALL = recs(16), R_COIN = recs(3);
  function rec(r, name) {
    if (r.serial === serial) return r;
    var e = SP.get(name), def, unit = SP.ppu, k;
    r.serial = serial; r.name = name;
    if (!e) { r.c = null; return r; }
    def = e.def; k = unit / e.s;
    r.c = e.canvas; r.dw = e.cw * k; r.dh = e.ch * k;
    r.ox = (def.pad + def.ax * def.w) * unit; r.oy = (def.pad + def.ay * def.h) * unit;
    return r;
  }
  /**
   * The sprite registry releases the canvases of an old scale the moment a new scale has settled
   * (their width becomes 0), and that moment can fall in the middle of a draw call: resolve again.
   */
  function fresh(r) { r.serial = -1; rec(r, r.name); if (r.c && r.c.width === 0) r.c = null; }
  /** One drawImage at world scale, snapped to device pixels. */
  function stamp(ctx, r, x, y) {
    if (!r.c) return;
    if (r.c.width === 0) { fresh(r); if (!r.c) return; }
    var d = SP.dpr;
    ctx.drawImage(r.c, Math.round((x - r.ox) * d) / d, Math.round((y - r.oy) * d) / d, r.dw, r.dh);
  }
  function stampS(ctx, r, x, y, s) {
    if (!r.c) return;
    if (r.c.width === 0) { fresh(r); if (!r.c) return; }
    ctx.drawImage(r.c, x - r.ox * s, y - r.oy * s, r.dw * s, r.dh * s);
  }

  // shared option object for SP.draw (never allocate options per call)
  var D = { variant: undefined, scale: 1, sx: 1, sy: 1, rot: 0, flip: false, alpha: 1, unit: 0, hq: false };
  function d0(variant) { D.variant = variant; D.scale = 1; D.sx = 1; D.sy = 1; D.rot = 0; D.flip = false; D.alpha = 1; return D; }

  // scratch
  var S3 = { x: 0, y: 0, z: 0 }, SC = { sx: 1, sy: 1 }, PV = { shown: 0, scale: 1, lift: 0, check: 0, checkScale: 1 };
  var FP = { x: 0, y: 0, s: 1, sx: 1, sy: 1, rot: 0, alpha: 1, vis: true, wait: false, shadow: false, gx: 0, gy: 0, z: 0, mode: 0, type: 0 };
  var RL = { p: 0, speed: 0, N: 0, moving: false, pulse: 1, type: 0 };
  var SL = { x: 0, y: 0, crate: 0 }, VW = { x0: 0, y0: 0, x1: 0, y1: 0 };
  var ppu = 32, OX = 0, OY = 0, T = 0, CLK = 0;
  function X(x) { return OX + x * ppu; }
  function Y(y) { return OY + y * ppu; }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function h32(a) {
    a |= 0; a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    return (a ^ (a >>> 16)) >>> 0;
  }
  function h01(a) { return h32(a) / 4294967296; }
  function popIn(u) { return u <= 0 ? 0 : (u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(u * 10.5)); }
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

  // per-draw fruit lists (typed arrays; grown when the pool grows)
  var FCAP = 512;
  var restIdx = new Int16Array(FCAP), nRest = 0;
  var growIdx = new Int16Array(FCAP), growS = new Float32Array(FCAP), nGrow = 0;
  var airIdx = new Int16Array(FCAP), airX = new Float32Array(FCAP), airY = new Float32Array(FCAP), airGX = new Float32Array(FCAP),
      airGY = new Float32Array(FCAP), airZ = new Float32Array(FCAP), airSX = new Float32Array(FCAP), airSY = new Float32Array(FCAP),
      airRot = new Float32Array(FCAP), nAir = 0;
  function growLists(n) {
    FCAP = n + 256;
    restIdx = new Int16Array(FCAP); growIdx = new Int16Array(FCAP); growS = new Float32Array(FCAP);
    airIdx = new Int16Array(FCAP); airX = new Float32Array(FCAP); airY = new Float32Array(FCAP); airGX = new Float32Array(FCAP);
    airGY = new Float32Array(FCAP); airZ = new Float32Array(FCAP); airSX = new Float32Array(FCAP); airSY = new Float32Array(FCAP);
    airRot = new Float32Array(FCAP);
  }
  var coinIdx = new Int16Array(128), nCoin = 0;
  var stX = new Float32Array(64), stY = new Float32Array(64);

  // bodies of layer 4
  var B_TREE = 1, B_HOUSE = 2, B_STOOL = 3, B_TILL = 4, B_STAND = 5, B_COUNTER = 6, B_SIGN = 7, B_BUNTING = 8,
      B_PLAYER = 9, B_CAT = 10, B_CUST = 11, B_ROADEND = 12;
  var bKey = new Float32Array(64), bKind = new Int8Array(64), bArg = new Int16Array(64), bN = 0;
  function body(kind, key, arg) {
    if (bN >= 64) return;
    var j = bN++;
    while (j > 0 && bKey[j - 1] > key) { bKey[j] = bKey[j - 1]; bKind[j] = bKind[j - 1]; bArg[j] = bArg[j - 1]; j--; }
    bKey[j] = key; bKind[j] = kind; bArg[j] = arg;
  }

  // ---------------------------------------------------------------------------
  // layer 0: the cached background
  // ---------------------------------------------------------------------------
  var bg = { canvas: null, g: null, dirty: true, force: true, again: 0, ox: 0, oy: 0, w: 0, h: 0, key: '' };
  /** Everything the cached picture depends on. */
  function bgKey() {
    var a = View.avail, sh = vm.show;
    return [View.w, View.h, View.dpr, View.cam.ppu, a.x0, a.y0, a.x1, a.y1, View.cam.follow ? 1 : 0, sh.dropLevel, sh.standSize].join(',');
  }

  function buildBackground() {
    var dpr = View.dpr, a = View.avail, M = RT.bgMargin, R = View.camRange({});
    var p = View.cam.ppu, sh = vm.show;
    bg.ox = (a.x0 + a.x1) / 2 - R.x0 * p + M;            // CSS px of world (0, 0) inside the cached canvas
    bg.oy = (a.y0 + a.y1) / 2 - R.y0 * p + M;
    bg.w = View.w + (R.x1 - R.x0) * p + 2 * M;
    bg.h = View.h + (R.y1 - R.y0) * p + 2 * M;
    if (!bg.canvas) { bg.canvas = SP.makeCanvas(1, 1); bg.g = bg.canvas.getContext('2d', { alpha: false }); }
    var cw = Math.max(1, Math.ceil(bg.w * dpr)), ch = Math.max(1, Math.ceil(bg.h * dpr));
    if (bg.canvas.width !== cw) bg.canvas.width = cw;
    if (bg.canvas.height !== ch) bg.canvas.height = ch;
    var g = bg.g;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.globalAlpha = 1;
    function gx(x) { return bg.ox + x * p; }
    function gy(y) { return bg.oy + y * p; }
    var wx0 = -bg.ox / p, wy0 = -bg.oy / p, wx1 = (bg.w - bg.ox) / p, wy1 = (bg.h - bg.oy) / p;
    var W = C.world.w, roadY0 = LAY.scenery.roadY0, roadY1 = LAY.scenery.roadY1;
    var i, j, k;

    // ---- grass ----
    g.fillStyle = LOOK.groundColor;
    g.fillRect(0, 0, bg.w, bg.h);
    var cell = 1.7;
    for (j = Math.floor(wy0 / cell) - 1; j <= Math.ceil(wy1 / cell); j++) for (i = Math.floor(wx0 / cell) - 1; i <= Math.ceil(wx1 / cell); i++) {
      var hh = h32(i * 73856093 ^ j * 19349663);
      if ((hh & 7) < 3) continue;
      var px = (i + ((hh >>> 3) & 255) / 255) * cell, py = (j + ((hh >>> 11) & 255) / 255) * cell;
      var rx = 0.45 + ((hh >>> 19) & 15) / 15 * 0.75, ry = rx * (0.36 + ((hh >>> 23) & 7) / 7 * 0.2);
      g.globalAlpha = 0.34;
      g.fillStyle = (hh >>> 26) & 1 ? PAL.grassDark : PAL.grassLight;
      g.beginPath(); g.ellipse(gx(px), gy(py), rx * p, ry * p, 0, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;

    // ---- the road: runs on beyond the yard on both sides ----
    g.fillStyle = LOOK.roadColor;
    g.fillRect(0, gy(roadY0), bg.w, (roadY1 - roadY0) * p);
    g.fillStyle = PAL.roadDark;
    g.globalAlpha = 0.55;
    g.fillRect(0, gy(roadY0), bg.w, 0.07 * p);
    g.fillRect(0, gy(roadY1) - 0.09 * p, bg.w, 0.09 * p);
    g.globalAlpha = 0.5;
    for (i = Math.floor(wx0 / 0.9) - 1; i <= Math.ceil(wx1 / 0.9); i++) for (k = 0; k < 2; k++) {       // pebbles and worn patches
      hh = h32(i * 2654435761 ^ (k * 97 + 11));
      px = (i + ((hh >>> 2) & 255) / 255) * 0.9; py = roadY0 + 0.25 + ((hh >>> 10) & 255) / 255 * (roadY1 - roadY0 - 0.5);
      rx = 0.05 + ((hh >>> 18) & 15) / 15 * ((hh >>> 22) & 3 ? 0.07 : 0.3);
      g.fillStyle = (hh >>> 24) & 1 ? PAL.roadDark : '#e8d9b8';
      g.beginPath(); g.ellipse(gx(px), gy(py), rx * p, rx * 0.45 * p, 0, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;

    // ---- the drop area: a worn patch of earth in front of the tree (grows with Bushier Tree) ----
    var dr = LAY.drop[Math.min(LAY.drop.length - 1, sh.dropLevel)] || LAY.drop[0], e = 0.42;
    var dirt = A.mix(PAL.dirt, PAL.grass, 0.3), dirtIn = A.mix(PAL.dirt, PAL.grass, 0.12), dirtDark = A.mix(PAL.dirtDark, PAL.grass, 0.25);
    A.rrect(g, gx(dr.x0 - e), gy(dr.y0 - e * 0.8), (dr.x1 - dr.x0 + 2 * e) * p, (dr.y1 - dr.y0 + 1.8 * e) * p, 0.9 * p);
    g.fillStyle = dirt; g.fill();
    A.rrect(g, gx(dr.x0 - e + 0.22), gy(dr.y0 - e * 0.8 + 0.2), (dr.x1 - dr.x0 + 2 * e - 0.44) * p, (dr.y1 - dr.y0 + 1.8 * e - 0.4) * p, 0.72 * p);
    g.fillStyle = dirtIn; g.fill();
    for (i = 0; i < 46; i++) {                                                   // specks of darker earth and a few grass blades growing in
      hh = h32(i * 7919 + 17);
      px = dr.x0 - 0.1 + ((hh >>> 2) & 1023) / 1023 * (dr.x1 - dr.x0 + 0.2); py = dr.y0 - 0.05 + ((hh >>> 12) & 1023) / 1023 * (dr.y1 - dr.y0 + 0.3);
      rx = 0.04 + ((hh >>> 22) & 7) / 7 * 0.09;
      g.fillStyle = (hh >>> 26) & 3 ? dirtDark : dirt;
      g.beginPath(); g.ellipse(gx(px), gy(py), rx * p, rx * 0.5 * p, 0, 0, 6.2832); g.fill();
    }

    // ---- scenery sprites, back to front ----
    var list = [];
    function put(name, variant, x, y, flip, scale) { list.push({ n: name, v: variant, x: x, y: y, f: !!flip, s: scale || 1 }); }
    var thumbY = View.portrait ? (View.h * (1 - C.camera.thumbZone) - (a.y0 + a.y1) / 2) / p + R.y1 : 1e9;   // nothing but grass below
    var stand = STAND.sizes[sh.standSize] || STAND.sizes[0];
    var sL = STAND.x - stand.w / 2, sR = STAND.x + stand.w / 2;
    // keep-clear zones inside the yard: [x0, y0, x1, y1]
    var clear = [
      [dr.x0 - 0.7, dr.y0 - 0.6, dr.x1 + 0.7, dr.y1 + 0.7],
      [TREE.solid.x - 0.6, 0, TREE.solid.x + TREE.solid.w + 0.9, TREE.y + 0.5],
      [LAY.catHouse.x - LAY.catHouse.w / 2 - 0.2, 0, LAY.catHouse.x + LAY.catHouse.w / 2 + 0.2, LAY.catHouse.y + 0.6],
      [STAND.delivery.x0 - 0.9, STAND.delivery.y0 - 0.3, STAND.delivery.x1 + 0.9, 12.2],
      [STAND.mat.x0 - 0.3, STAND.mat.y0 - 0.3, STAND.mat.x1 + 0.6, 12.2],
      [LAY.spinSpot.x - 1.0, LAY.spinSpot.y - 1.0, LAY.spinSpot.x + 1.0, LAY.spinSpot.y + 1.0],
      [LAY.cats.napSlots[3].x - 0.6, 3.1, LAY.cats.napSlots[0].x + 0.6, 4.6],
      [STAND.signboard.x - 0.7, 10.9, STAND.signboard.x + 0.7, 12.2]
    ];
    for (i = 0; i < LAY.pads.length; i++) clear.push([LAY.pads[i].x - 0.85, LAY.pads[i].y - 0.85, LAY.pads[i].x + 0.85, LAY.pads[i].y + 0.95]);
    function free(x, y) {
      for (var q = 0; q < clear.length; q++) if (x > clear[q][0] && x < clear[q][2] && y > clear[q][1] && y < clear[q][3]) return false;
      return true;
    }
    var FLOWERS = ['red', 'yellow', 'white', 'pink'];
    // small flat things: everywhere except the road and the keep-clear zones
    var c2 = 1.15;
    for (j = Math.floor(wy0 / c2) - 1; j <= Math.ceil(wy1 / c2); j++) for (i = Math.floor(wx0 / c2) - 1; i <= Math.ceil(wx1 / c2); i++) {
      hh = h32(i * 83492791 ^ j * 2971215073 ^ 0x5bd1);
      px = (i + ((hh >>> 2) & 255) / 255) * c2; py = (j + ((hh >>> 10) & 255) / 255) * c2;
      if (py > roadY0 - 0.75 && py < roadY1 + 0.3) continue;
      if (py > thumbY - 0.2) continue;
      var inYard = px > 0 && px < W && py > 0 && py < roadY0;
      if (inYard && !free(px, py)) continue;
      var pick = (hh >>> 18) & 15;
      if (inYard) {                                    // the yard stays calm: tufts, a few flowers
        if (pick < 6) put('tuft', undefined, px, py, (hh >>> 22) & 1);
        else if (pick < 8) put('flower', FLOWERS[(hh >>> 23) & 3], px, py, (hh >>> 22) & 1);
      } else {
        if (pick < 6) put('tuft', undefined, px, py, (hh >>> 22) & 1);
        else if (pick < 11) put('flower', FLOWERS[(hh >>> 23) & 3], px, py, (hh >>> 22) & 1);
        else if (pick < 13) put('stone', undefined, px, py, (hh >>> 22) & 1);
      }
    }
    // hedges along the yard's west and east edge, a tree line behind it
    for (k = 0; k < 2; k++) for (i = 0; i < 12; i++) {
      hh = h32(i * 31 + k * 977 + 5);
      py = 0.75 + i * 0.98 + ((hh >>> 4) & 15) / 15 * 0.12;
      if (py > roadY0 - 0.3) continue;
      put('bush', (hh >>> 1) & 1 ? 'a' : 'b', (k ? W + 0.72 : -0.72) + (((hh >>> 8) & 15) / 15 - 0.5) * 0.16, py, (hh >>> 2) & 1, 0.92 + ((hh >>> 12) & 15) / 15 * 0.16);
    }
    for (i = Math.floor(wx0 / 2.1) - 1; i <= Math.ceil(wx1 / 2.1); i++) {
      hh = h32(i * 191 + 77);
      px = (i + 0.2 + ((hh >>> 3) & 255) / 255 * 0.6) * 2.1; py = -0.75 + ((hh >>> 12) & 255) / 255 * 0.7;
      put('bg_tree', undefined, px, py, (hh >>> 1) & 1, 0.9 + ((hh >>> 20) & 15) / 15 * 0.25);
      if ((hh >>> 25) & 1) put('bg_tree', undefined, px + 1.0, py - 1.5, (hh >>> 2) & 1, 0.85 + ((hh >>> 26) & 15) / 15 * 0.2);
    }
    // the meadow beside the yard: loose trees and bushes (never where their crown would cover the road)
    var c3 = 2.6;
    for (j = Math.floor(wy0 / c3) - 1; j <= Math.ceil(wy1 / c3); j++) for (i = Math.floor(wx0 / c3) - 1; i <= Math.ceil(wx1 / c3); i++) {
      hh = h32(i * 15485863 ^ j * 32452843 ^ 0x9e37);
      px = (i + 0.15 + ((hh >>> 2) & 255) / 255 * 0.7) * c3; py = (j + 0.15 + ((hh >>> 10) & 255) / 255 * 0.7) * c3;
      if (px > -1.9 && px < W + 1.9 && py < roadY1 + 0.5) continue;              // the yard and its hedges
      if (py > thumbY - 0.2) continue;
      pick = (hh >>> 18) & 7;
      if (pick < 3) {
        if (py > roadY0 - 0.2 && py < roadY1 + 3.25) continue;                   // a crown 3 u tall must stay clear of the road
        put('bg_tree', undefined, px, py, (hh >>> 22) & 1, 0.9 + ((hh >>> 23) & 15) / 15 * 0.3);
      } else if (pick < 6) {
        if (py > roadY0 - 0.2 && py < roadY1 + 1.1) continue;
        put('bush', (hh >>> 22) & 1 ? 'a' : 'b', px, py, (hh >>> 21) & 1, 0.9 + ((hh >>> 23) & 15) / 15 * 0.3);
      }
    }
    // the fence between yard and road, open in front of the stand
    var fL = Math.floor(sL - 0.15), fR = Math.ceil(sR + 0.15);
    for (i = Math.floor(wx0) - 1; i <= Math.ceil(wx1); i++) if (i < fL || i >= fR) put('fence', undefined, i, LAY.scenery.fenceY, false, 1);

    list.sort(function (m, n) { return m.y - n.y; });
    var o = { variant: undefined, scale: 1, flip: false };
    for (i = 0; i < list.length; i++) {
      var it = list[i];
      o.variant = it.v; o.scale = it.s; o.flip = it.f;
      SP.draw(g, it.n, gx(it.x), gy(it.y), o);
    }
    bg.dirty = false; bg.force = false; bg.key = bgKey();
  }

  function drawBackground(ctx) {
    if (!bg.canvas || bg.canvas.width === 0) bg.force = true;
    if (bg.again && now() >= bg.again) {            // the sprite cache has settled after a resize: bake once more, sharp
      bg.again = 0; bg.force = true;
      registerComposites();
    }
    if (bg.force || (bg.dirty && bgKey() !== bg.key)) buildBackground();
    bg.dirty = false;
    var d = View.dpr;
    ctx.drawImage(bg.canvas, Math.round((OX - bg.ox) * d) / d, Math.round((OY - bg.oy) * d) / d, bg.canvas.width / d, bg.canvas.height / d);
  }

  // ---------------------------------------------------------------------------
  // layer 1: ground markings, pads, capacity ring
  // ---------------------------------------------------------------------------
  function drawMarkings(ctx, state) {
    var S = STAND, p = state.player, i;
    SP.draw(ctx, 'delivery_mark', X((S.delivery.x0 + S.delivery.x1) / 2), Y((S.delivery.y0 + S.delivery.y1) / 2), d0());
    SP.draw(ctx, 'coin_mat', X((S.mat.x0 + S.mat.x1) / 2), Y((S.mat.y0 + S.mat.y1) / 2), d0());
    d0(p.onSpot ? 'active' : 'idle');
    if (p.onSpot && !View.reducedMotion) D.scale = 1 + RT.spotPulse * Math.sin(T * 5.2);
    SP.draw(ctx, 'spin_spot', X(LAY.spinSpot.x), Y(LAY.spinSpot.y), D);

    var LP = LOOK.pad;
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i];
      View.padVis(state, i, PV);
      var px = X(pad.x), py = Y(pad.y - PV.lift);
      if (PV.shown > 0 && PV.scale > 0.01) {
        var on = pad.state === 'paying' || (pad.state === 'open' && state.balance >= pad.cost);
        d0(on ? 'on' : 'off'); D.scale = PV.scale; D.alpha = Math.min(1, PV.shown * 1.5);
        SP.draw(ctx, 'pad', px, py, D);
        d0(); D.scale = LP.iconScale * PV.scale; D.alpha = Math.min(1, PV.shown * 1.5) * (on ? 1 : 0.8);
        SP.draw(ctx, PADICON[i], px, py + LP.iconDy * PV.scale * ppu, D);
      }
      if (PV.check > 0.01) {
        d0(); D.scale = PV.checkScale; D.alpha = PV.check;
        SP.draw(ctx, 'pad_check', px, py, D);
      }
    }

    // capacity ring at the player's feet
    var rg = vm.ring;
    if (rg.frac > 0.004) {
      var car = vm.car[0], r = LOOK.capRing.r * ppu, x = X(car.x), y = Y(car.y);
      var full = p.stack.length >= state.eff.stackCap, pa = (T - rg.popT) / VT.ring.pop;
      if (pa > 0 && pa < 1) r *= 1 + 0.28 * Math.sin(Math.PI * pa) * (1 - pa);
      ctx.lineWidth = RING.w * ppu; ctx.lineCap = 'round';
      ctx.strokeStyle = RING.track;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = full ? RING.full : RING.fill;
      ctx.beginPath();
      if (full) ctx.arc(x, y, r, 0, 6.2832); else ctx.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * Math.min(1, rg.frac));
      ctx.stroke();
    }
  }

  // ---------------------------------------------------------------------------
  // the fruit lists of this draw call
  // ---------------------------------------------------------------------------
  function collectFruit(state) {
    var F = state.fruits, n = F.length, i, f, bounce = C.spin.bounceTime * HZ;
    if (n > FCAP) growLists(n);
    nGrow = 0; nAir = 0;
    var m = 0;
    for (i = 0; i < n; i++) {
      f = F[i];
      if (!f.alive) continue;
      if (f.state === 'ground' && CLK - f.landStep >= bounce) { restIdx[m++] = i; continue; }
      View.fruitPose(state, f, FP);
      if (FP.mode === 0) { growIdx[nGrow] = i; growS[nGrow++] = FP.s; }
      else if (FP.mode === 2) restIdx[m++] = i;
      else {
        airIdx[nAir] = i; airX[nAir] = FP.x; airY[nAir] = FP.y; airGX[nAir] = FP.gx; airGY[nAir] = FP.gy; airZ[nAir] = FP.z;
        airSX[nAir] = FP.sx; airSY[nAir] = FP.sy; airRot[nAir] = FP.rot; nAir++;
      }
    }
    nRest = m;
    // resting fruit are drawn north to south so that a pile overlaps the right way (an insertion
    // sort of at most ~140 indices: some thousand comparisons, about 0.02 ms)
    for (i = 1; i < m; i++) {
      var idx = restIdx[i], y = F[idx].y, j = i;
      while (j > 0 && F[restIdx[j - 1]].y > y) { restIdx[j] = restIdx[j - 1]; j--; }
      restIdx[j] = idx;
    }
    // coins on the mat, north to south
    var Cn = state.coins, k = 0;
    if (Cn.length > coinIdx.length) coinIdx = new Int16Array(Cn.length + 64);
    for (i = 0; i < Cn.length; i++) {
      var c = Cn[i];
      if (!c.alive) continue;
      var cv = vm.coin[i];
      if (cv && cv.id === c.id && cv.hidden) continue;
      j = k++;
      while (j > 0 && Cn[coinIdx[j - 1]].y > c.y) { coinIdx[j] = coinIdx[j - 1]; j--; }
      coinIdx[j] = i;
    }
    nCoin = k;
  }

  // ---------------------------------------------------------------------------
  // layer 2: shadows
  // ---------------------------------------------------------------------------
  function drawShadows(ctx, state) {
    var S = RT.shadow, i, car, c, f, w, al;
    car = vm.car[0];
    SP.drawShadow(ctx, X(car.x), Y(car.y), S.player * (1 - car.bob * 0.5), 1 - car.bob * 0.9);
    for (i = 0; i < state.cats.length; i++) {
      c = state.cats[i]; car = vm.car[i + 1];
      if (!car) continue;
      if (c.role === 'lever' && (c.state === 'sit' || c.state === 'pull')) continue;      // on the stool
      w = c.state === 'nap' ? S.nap : S.cat;
      al = appear(car);
      if (al <= 0) continue;
      SP.drawShadow(ctx, X(car.x), Y(car.y), w * (1 - car.bob * 0.5) * al, 1 - car.bob * 0.9);
    }
    for (i = 0; i < state.customers.length; i++) {
      c = state.customers[i];
      var cv = vm.cust[i];
      if (!c.alive || !cv || cv.id !== c.id || cv.alpha <= 0) continue;
      SP.drawShadow(ctx, X(cv.x), Y(cv.y), S.cust * (1 - cv.bob * 0.5), cv.alpha * (1 - cv.bob * 0.9));
    }
    // falling and bouncing fruit: the shadow waits at the ground and tightens as the fruit comes down
    for (i = 0; !HOOKS.noAirShadows && i < nAir; i++) {
      f = state.fruits[airIdx[i]];
      var size = FSIZE[f.type], hgt = Math.max(0, airZ[i] - size / 2);
      w = size * S.fruit * Math.max(0.45, 1 - hgt * S.heightShrink);
      al = S.fruitAlpha * Math.max(0.25, 1 - hgt * S.heightFade);
      SP.drawShadow(ctx, X(airGX[i]), Y(airGY[i] + size / 2 * S.fruitDy - size / 2), w, al);
    }
    // coins popping over the counter
    var Fl = vm.flights;
    for (i = 0; i < Fl.length; i++) {
      f = Fl[i];
      if (!f.on || f.kind !== vm.F_COINPOP) continue;
      View.flightPose(state, f, FP);
      if (FP.vis && FP.shadow) SP.drawShadow(ctx, X(FP.gx), Y(FP.gy), RT.shadow.coin * Math.max(0.5, 1 - FP.z * 0.25), Math.max(0.3, 1 - FP.z * 0.4));
    }
  }
  /** 0..1: a hired cat pops out of the cat-house door. */
  function appear(car) {
    var a = (T - car.appearT) / VT.actor.appear;
    return a >= 1 ? 1 : popIn(a);
  }

  // ---------------------------------------------------------------------------
  // layer 3: resting fruit and coins
  // ---------------------------------------------------------------------------
  function drawGround(ctx, state) {
    var F = state.fruits, i, f, t, TW = RT.twinkle, MO = RT.mote, still = View.reducedMotion;
    for (i = 0; i < nRest; i++) {
      f = F[restIdx[i]];
      t = f.type;
      stamp(ctx, rec(R_GROUND[t], GFRUIT[t]), X(f.x), Y(f.y - FSIZE[t] / 2));
    }
    // rarity decoration over the fruit: Rare and better twinkle, Legendary carry orbiting motes
    for (i = 0; i < nRest; i++) {
      f = F[restIdx[i]];
      t = f.type;
      if (RARN[t] < 2) continue;
      rarityOver(ctx, t, f.id, X(f.x), Y(f.y - FSIZE[t] / 2), still, TW, MO);
    }
    // coins on the mat
    var Cn = state.coins, CT = VT.coin;
    for (i = 0; i < nCoin; i++) {
      var ci = coinIdx[i], c = Cn[ci], cv = vm.coin[ci], r = rec(R_COIN[c.kind], COIN[c.kind]);
      var x = X(c.x), y = Y(c.y - (c.kind === 0 ? 0.1 : 0));
      var pa = cv && cv.id === c.id ? (T - cv.popT) / CT.landPop : 2;
      if (pa >= 0 && pa < 1) stampS(ctx, r, x, y - Math.sin(Math.PI * pa) * 0.1 * ppu, 1 + 0.32 * Math.sin(Math.PI * pa) * (1 - pa));
      else stamp(ctx, r, x, y);
    }
    // collected coins that have not left the mat yet (the stream is staggered)
    var Fl = vm.flights;
    for (i = 0; i < Fl.length; i++) {
      f = Fl[i];
      if (!f.on || f.kind !== vm.F_COINGET) continue;
      View.flightPose(state, f, FP);
      if (FP.wait) stamp(ctx, rec(R_COIN[f.type], COIN[f.type]), X(FP.x), Y(FP.y));
    }
  }
  function rarityOver(ctx, t, id, x, y, still, TW, MO) {
    var ph = still ? TW.on * 0.5 : ((T / TW.period + h01(id * 29 + 3)) % 1);
    if (ph < TW.on) {
      var a = Math.sin(Math.PI * ph / TW.on);
      d0(); D.scale = 0.5 + 0.6 * a; D.alpha = a; D.rot = still ? 0 : ph * 2.2;
      SP.draw(ctx, 'rarity_twinkle', x + TW.dx * ppu, y + TW.dy * ppu, D);
    }
    if (RARN[t] >= 4) {
      for (var k = 0; k < MO.n; k++) {
        var an = (still ? 0.6 : T * MO.rate) + k * 6.2832 / MO.n + (id % 7);
        d0(); D.alpha = 0.55 + 0.45 * Math.sin(an);
        SP.draw(ctx, 'rarity_mote', x + Math.cos(an) * MO.rx * ppu, y + Math.sin(an) * MO.ry * ppu - 0.04 * ppu, D);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // layer 4: bodies
  // ---------------------------------------------------------------------------
  function pushScale(ctx, px, py, sx, sy) {
    if (sx === 1 && sy === 1) return false;
    ctx.save(); ctx.translate(px, py); ctx.scale(sx, sy); ctx.translate(-px, -py);
    return true;
  }
  /** Growth of a sprite that just replaced a smaller one: old size -> new size with a spring. */
  function growFrom(ratio) {
    var u = (T - vm.swapT) / C.padRules.transformTime;
    return u >= 1 ? 1 : ratio + (1 - ratio) * popIn(u);
  }

  function drawTree(ctx, state) {
    var sh = vm.show, pv = vm.prev, bx = X(TREE.x), by = Y(TREE.y), i, f;
    View.scaleOf('tree', SC);
    var pushed = pushScale(ctx, bx, by, SC.sx, SC.sy);

    SP.draw(ctx, 'trunk', bx, by, d0(sh.golden ? 'gold' : 'wood'));

    // canopy: shakes like a bush (shear around its base), breathes, sags a little while the tree is paused
    var CT = VT.canopy, still = View.reducedMotion;
    var k = vm.canopy.x * (still ? 0.4 : 1);
    var pauseBlend = clamp01((T - vm.decoT) / 0.4); if (!vm.paused) pauseBlend = 1 - pauseBlend;
    var sy = 1 + (still ? 0 : CT.breathe * Math.sin(T * CT.breatheRate)) - CT.sag * pauseBlend;
    var ax = X(TREE.canopyAnchor.x), ay = Y(TREE.canopyAnchor.y);
    var stage = Math.min(3, sh.treeStage), grow = 1;
    if (pv.treeStage !== stage) grow = growFrom(TREE.canopy[Math.min(3, pv.treeStage)].w / TREE.canopy[stage].w);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.transform(1, 0, -k, 1, 0, 0);
    d0(); D.sy = sy * grow; D.sx = grow * (2 - sy);
    SP.draw(ctx, CANOPY[stage], 0, 0, D);
    ctx.restore();
    // blossoming branches of New Fruits
    for (i = 0; i < sh.blossoms && i < TREE.blossoms.length; i++) {
      var b = TREE.blossoms[i], bs = View.propPop(vm.pop.blossom[i]);
      if (bs <= 0) continue;
      d0(BLOSSOM_V[i]); D.scale = bs;
      SP.draw(ctx, 'blossom', X(b.x + k * (TREE.canopyAnchor.y - b.y)), Y(b.y), D);
    }
    // the ripe decoration fruit of a paused tree
    if (!HOOKS.noTreeFruit && (vm.paused || T - vm.decoT < VT.deco.out)) {
      var nd = View.decoCount();
      for (i = 0; i < nd; i++) {
        View.decoFruit(state, i, FP);
        if (FP.s <= 0.02) continue;
        var sw = still ? 0 : Math.sin(T * 1.7 + i * 1.3) * 0.05;
        d0(); D.scale = FP.s; D.rot = sw;
        SP.draw(ctx, FRUIT[FP.type], X(FP.x + k * (TREE.canopyAnchor.y - FP.y)), Y(FP.y), D);
      }
    }
    // fruit growing on the branches
    for (i = 0; !HOOKS.noTreeFruit && i < nGrow; i++) {
      f = state.fruits[growIdx[i]];
      if (growS[i] <= 0.02) continue;
      d0(); D.scale = growS[i];
      SP.draw(ctx, FRUIT[f.type], X(f.bx + k * (TREE.canopyAnchor.y - f.by)), Y(f.by), D);
    }

    // the machine: reels behind the frame, lights and clover on it
    var mx = X(TREE.machine.x), my = Y(TREE.machine.y);
    View.scaleOf('machine', SC);
    var pushedM = pushScale(ctx, mx, my, SC.sx, SC.sy);
    drawReels(ctx, state);
    SP.draw(ctx, 'machine', mx, my, d0(MACHINE_V[Math.min(3, sh.reelsLevel)]));
    var LP = TREE.lightPos;
    for (i = 0; i < LP.length; i++) SP.draw(ctx, 'machine_light', X(LP[i].x), Y(LP[i].y), d0(View.lightOn(state, i) ? 'on' : 'off'));
    if (sh.clover) {
      var cs = View.propPop(vm.pop.clover);
      if (cs > 0) { d0(); D.scale = cs; D.rot = still ? 0 : Math.sin(T * 2.1) * 0.07; SP.draw(ctx, 'clover', X(TREE.clover.x), Y(TREE.clover.y), D); }
    }
    if (pushedM) ctx.restore();

    // the lever
    d0(); D.rot = View.leverAngle(state);
    SP.draw(ctx, 'lever', X(TREE.lever.pivot.x), Y(TREE.lever.pivot.y), D);

    if (pushed) ctx.restore();
  }

  function drawReels(ctx, state) {
    var RW = TREE.reelWindow, cellH = TREE.reelCell.h * ppu, i, moving = false, VR = VT.reel;
    for (i = 0; i < 3; i++) { View.reel(state, i, RL); if (RL.moving) moving = true; }
    if (moving) { ctx.save(); ctx.beginPath(); ctx.rect(X(RW.x), Y(RW.y), RW.w * ppu, RW.h * ppu); ctx.clip(); }
    for (i = 0; i < 3; i++) {
      View.reel(state, i, RL);
      var cx = X(TREE.reels[i].x), cy = Y(TREE.reels[i].y);
      if (!RL.moving) { reelCell(ctx, cx, cy, RL.type, RL.pulse, 1); continue; }
      var j = Math.floor(RL.p), fr = RL.p - j, N = RL.N, sp = RL.speed, st = 1 + Math.min(0.3, sp * VR.stretch);
      reelCell(ctx, cx, cy + fr * cellH, View.reelSymbol(state, i, j, N), 1, st);
      reelCell(ctx, cx, cy + (fr - 1) * cellH, View.reelSymbol(state, i, j + 1, N), 1, st);
      var bl = clamp01((sp - VR.blurFrom) / (VR.blurFull - VR.blurFrom));
      if (bl > 0.02) { d0(); D.alpha = bl; SP.draw(ctx, 'sym_blur', cx, cy, D); }
    }
    if (moving) ctx.restore();
  }
  function reelCell(ctx, cx, cy, type, pulse, stretch) {
    SP.draw(ctx, 'sym_frame', cx, cy, d0(RAR[type]));
    if (pulse > 1.004) {                             // a matched symbol: glow under it, in step with its pulse
      var g = clamp01((pulse - 1) / VT.reel.pulsePair);
      d0('gold'); D.alpha = 0.3 + 0.6 * g; D.scale = RT.reelGlow * (0.85 + 0.3 * g);
      SP.draw(ctx, 'p_glow', cx, cy - 0.06 * ppu, D);     // the symbol sits that much above the cell centre (rarity band below)
    }
    d0(); D.scale = pulse; D.sy = stretch;
    SP.draw(ctx, SYM[type], cx, cy, D);
  }

  function drawStand(ctx, state) {
    var sh = vm.show, pv = vm.prev, size = Math.min(2, sh.standSize), Z = STAND.sizes[size];
    var sx = X(STAND.x), sy = Y(STAND.y), i, p;
    View.scaleOf('stand', SC);
    var pushed = pushScale(ctx, sx, sy, SC.sx, SC.sy);
    d0();
    if (pv.standSize !== size) D.sx = growFrom(STAND.sizes[Math.min(2, pv.standSize)].w / Z.w);
    SP.draw(ctx, STANDS[size], sx, sy, D);

    var stock = state.stand.stock, seq = state.stand.seq, cap = Z.crateCap, nCr = Z.crates.length, nSlots = nCr * cap;
    var shown = Math.max(0, stock.length - vm.unloadFly);        // the newest are still in the air
    var first = ((seq % nSlots) + nSlots) % nSlots;              // slot of stock[0]
    var SPop = VT.stand.slotPop, CPop = VT.stand.cratePop;
    for (i = 0; i < nCr; i++) {
      var cr = Z.crates[i], cx = sx + cr.dx * ppu, cy = sy + cr.dy * ppu;
      var ca = (T - vm.cratePopT[i]) / CPop, dip = (ca >= 0 && ca < 1) ? Math.sin(Math.PI * ca) * 0.035 * ppu : 0;
      SP.draw(ctx, 'crate_back', cx, cy + dip, d0());
      for (p = cap - 1; p >= 0; p--) {                           // back rows first, the front row last
        var slot = i * cap + p, k = slot - first;
        if (k < 0) k += nSlots;
        if (k >= shown) continue;
        var t = stock[k];
        View.slotPos(size, slot, SL);
        var pa = (T - vm.slotPopT[slot]) / SPop, r = rec(R_SMALL[t], SFRUIT[t]);
        if (pa >= 0 && pa < 1) stampS(ctx, r, X(SL.x), Y(SL.y) + dip, 1 + 0.35 * Math.sin(Math.PI * pa) * (1 - pa));
        else stamp(ctx, r, X(SL.x), Y(SL.y) + dip);
      }
      SP.draw(ctx, 'crate_front', cx, cy + dip, d0());
    }
    if (pushed) ctx.restore();
  }

  function drawBunting(ctx) {
    var Z = STAND.sizes[Math.min(2, vm.show.standSize)], y = Y(STAND.buntingY - STAND.buntingZ), s = View.propPop(vm.pop.sign), i, n, x0, span;
    if (s <= 0) return;
    for (var side = 0; side < 2; side++) {
      x0 = side ? STAND.x + Z.w / 2 + 0.05 : 0;
      span = (side ? C.world.w : STAND.x - Z.w / 2 - 0.05) - x0;
      n = Math.max(1, Math.round(span));
      // on wide screens it runs on along the fence instead of ending in mid-air
      View.visibleWorld(VW);
      var i0 = side ? 0 : Math.min(0, Math.floor((VW.x0 - x0) * n / span)), i1 = side ? Math.max(n, Math.ceil((VW.x1 - x0) * n / span)) : n;
      for (i = i0; i < i1; i++) {
        d0(); D.sx = span / n; D.sy = Math.min(1, s);
        SP.draw(ctx, 'bunting', X(x0 + i * span / n), y, D);
      }
    }
  }

  function drawPlayer(ctx, state) {
    var p = state.player, car = vm.car[0], AT = VT.actor, name;
    var back = p.faceY < -0.3, carrying = p.stack.length > 0;
    var cheer = !car.moving && !carrying && ((T - vm.cheerT >= 0 && T - vm.cheerT < AT.purchaseCheer) || vm.finaleOn);
    if (cheer) name = 'player_cheer';
    else name = N_PLAYER[back ? 1 : 0][(carrying ? 3 : 0) + (car.moving ? 1 + car.frame : 0)];
    View.scaleOf('player', SC);
    d0(vm.show.boots ? 'boots' : 'base');
    D.flip = p.faceX < 0; D.rot = car.lean; D.sx = SC.sx; D.sy = SC.sy;
    if (!car.moving && !View.reducedMotion) D.sy *= 1 + AT.breathe * Math.sin(T * AT.breatheRate);
    var bp = (T - vm.pop.boots) / 0.4;
    if (bp >= 0 && bp < 1) { D.sy *= 1 + 0.12 * Math.sin(Math.PI * bp); }
    SP.draw(ctx, name, X(car.x), Y(car.y - car.bob), D);
  }

  function drawCat(ctx, state, i) {
    var c = state.cats[i], car = vm.car[i + 1], AT = VT.actor, name, flip = c.faceX < 0, z = car.bob, still = View.reducedMotion;
    var st = c.state, carrying = c.stack.length > 0, sy = 1, sc = appear(car);
    if (sc <= 0) return;
    var variant = (c.role === 'hauler' && vm.show.backpacks) ? COAT_PACK[c.coat] : COAT[c.coat];
    var cheer = vm.finaleOn && !car.moving && !carrying && st !== 'pull';
    var x = car.x, y = car.y;
    if (c.role === 'lever' && (st === 'sit' || st === 'pull')) {
      // on the stool: hops up when it arrives
      var ha = (T - car.stateT) / AT.sitHop, seat = LOOK.attach.stool.seat;
      z += seat;
      if (car.statePrev === 'intro' && ha >= 0 && ha < 1) z += -seat * (1 - ha) + Math.sin(Math.PI * ha) * 0.35;
      flip = false;
      name = st === 'pull' ? 'cat_pull' : (cheer ? 'cat_cheer' : 'cat_sit');
      drawRope(ctx, state, c, x, y, z, st === 'pull');
    } else if (st === 'nap') {
      name = cheer ? 'cat_cheer' : 'cat_nap';
      if (!cheer && !still) sy = 1 + 0.045 * Math.sin(T * 1.7 + i);
    } else if (c.role === 'cashier' && (st === 'sit' || st === 'sweep')) {
      name = st === 'sweep' ? 'cat_sweep' : (cheer ? 'cat_cheer' : 'cat_sit');
      flip = false;
      if (st === 'sweep') { var sa = (T - car.stateT) / 0.25; if (sa >= 0 && sa < 1) sy = 1 - 0.1 * Math.sin(Math.PI * sa); }
    } else if (cheer) {
      name = 'cat_cheer';
    } else if (st === 'wait') {
      name = 'cat_carry_f';
    } else {
      name = N_CAT[c.faceY < 0 ? 1 : 0][(carrying ? 3 : 0) + (car.moving ? 1 + car.frame : 0)];
      if (!car.moving && !still) sy = 1 + AT.breathe * Math.sin(T * AT.breatheRate + i * 1.9);
    }
    d0(variant); D.flip = flip; D.rot = name === 'cat_nap' ? 0 : car.lean; D.sy = sy; D.scale = sc;
    var pk = (T - vm.pop.packs) / 0.45;
    if (c.role === 'hauler' && pk >= 0 && pk < 1) D.scale *= 1 + 0.18 * Math.sin(Math.PI * pk) * (1 - pk);
    SP.draw(ctx, name, X(x), Y(y - z), D);
    if (st === 'nap' && !cheer) drawZzz(ctx, x, y, i);
  }
  function drawZzz(ctx, x, y, i) {
    var ZT = RT.zzz, k, u;
    if (View.reducedMotion) { d0(); D.scale = 0.9; SP.draw(ctx, 'zzz', X(x + ZT.dx), Y(y - ZT.z0 - 0.15), D); return; }
    for (k = 0; k < 2; k++) {
      u = (T * VT.actor.zzzRate + k * 0.5 + i * 0.37) % 1;
      d0(); D.scale = 0.55 + 0.55 * u; D.alpha = Math.sin(Math.PI * u) * 0.95; D.rot = Math.sin(u * 5) * 0.12;
      SP.draw(ctx, 'zzz', X(x + ZT.dx + ZT.drift * u + Math.sin(u * 6.3) * 0.04), Y(y - ZT.z0 - ZT.rise * u), D);
    }
  }
  /** The rope from the Lever Cat's paw to the lever knob: taut while it pulls, slack while it sits. */
  function drawRope(ctx, state, c, x, y, z, pulling) {
    var R = RT.rope, paw = pulling ? LOOK.attach.leverCat.paw : R.sitPaw;
    var ang = View.leverAngle(state), lv = TREE.lever;
    var kx = X(lv.pivot.x + Math.sin(ang) * lv.length), ky = Y(lv.pivot.y - Math.cos(ang) * lv.length);
    var px = X(x + paw.x), py = Y(y - z - paw.z);
    var sag = (pulling ? 0.02 : R.sag) * ppu, mx = (kx + px) / 2, my = (ky + py) / 2 + sag;
    ctx.lineCap = 'round';
    ctx.strokeStyle = R.dark; ctx.lineWidth = (R.w + 0.035) * ppu;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mx, my, kx, ky); ctx.stroke();
    ctx.strokeStyle = R.color; ctx.lineWidth = R.w * ppu;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(mx, my, kx, ky); ctx.stroke();
  }

  function drawCustomer(ctx, state, i) {
    var cu = state.customers[i], cv = vm.cust[i], AT = VT.actor, name;
    if (!cu.alive || !cv || cv.id !== cu.id || cv.alpha <= 0.01) return;
    var dx = cu.x - cu.px, dy = cu.y - cu.py, flip = cu.faceX < 0, still = View.reducedMotion;
    var back = cu.state === 'serve' || (cu.state === 'queue' && cu.slot === 0 && !cv.moving) || (cv.moving && dy < -Math.abs(dx) * 0.7);
    var cheer = vm.finaleOn && !cv.moving;
    if (cheer) name = 'cust_cheer';
    else name = N_CUST[back ? 1 : 0][cv.moving ? 1 + cv.frame : 0];
    var x = X(cv.x), y = Y(cv.y - cv.bob), al = cv.alpha;
    d0(LOOK_V[cu.look % LOOK_V.length]); D.flip = flip; D.alpha = al;
    if (!cv.moving && !still) D.sy = 1 + AT.breathe * Math.sin(T * AT.breatheRate + cu.id * 0.7);
    SP.draw(ctx, name, x, y, D);
    // the shopping basket
    var bk = LOOK.attach.customer.basket, full = cu.basket.length - cv.inflight > 0;
    d0(CBASKET_V[Math.min(2, vm.show.standSize)][full ? 1 : 0]); D.flip = flip; D.alpha = al;
    var ta = (T - cv.takeT) / 0.18;
    if (ta >= 0 && ta < 1) D.scale = 1 + 0.3 * Math.sin(Math.PI * ta) * (1 - ta);
    if (cheer) { bk = RT.cheerBasket; D.rot = (flip ? -1 : 1) * (still ? 0 : Math.sin(T * 7 + cu.id) * 0.18); }   // swung up in the raised hand
    SP.draw(ctx, 'cust_basket', x + (flip ? -bk.x : bk.x) * ppu, y - bk.z * ppu, D);
    // waiting at an empty stand: a fruit thought bubble
    var ba = T - cv.bubbleT, bs = cv.bubbleOn ? popIn(ba / AT.bubblePop) : 1 - clamp01(ba / 0.12);
    if (bs > 0.02 && vm.unl.length) {
      var bb = LOOK.attach.customer.bubble, bob = still ? 0 : Math.sin(T * 2.2 + cu.id) * 0.03;
      var bx = x + bb.x * ppu, by = y - (bb.z + bob) * ppu;
      d0(); D.scale = bs; D.alpha = al;
      SP.draw(ctx, 'bubble', bx, by, D);
      var ph = T / AT.bubbleSwap + cu.id * 0.31, type = bubbleFruit(Math.floor(ph) + cu.id), fr = ph - Math.floor(ph);
      d0(); D.scale = 0.5 * bs * (still ? 1 : popIn(fr * AT.bubbleSwap / 0.3)); D.alpha = al;
      SP.draw(ctx, SYM[type], bx + 0.27 * bs * ppu, by - 0.5 * bs * ppu, D);
    }
  }

  /** A yellow or orange ball in a white cloud looks like a fried egg: the bubble skips those fruits. */
  function bubbleFruit(k) {
    var n = vm.unl.length, i, id;
    for (i = 0; i < n; i++) {
      id = C.fruits[vm.unl[(k + i) % n]].id;
      if (id !== 'orange' && id !== 'lemon') return vm.unl[(k + i) % n];
    }
    return vm.unl[k % n];
  }

  function drawBodies(ctx, state) {
    var sh = vm.show, i, c;
    bN = 0;
    body(B_TREE, LAY.walk.y0, 0);
    body(B_HOUSE, LAY.catHouse.y, 0);
    if (sh.leverCat) body(B_STOOL, LAY.cats.leverPost.y - 0.02, 0);
    if (sh.cashierCat) body(B_TILL, LAY.cats.till.y, 0);
    body(B_STAND, STAND.y, 0);
    body(B_COUNTER, STAND.counters[0].y + STAND.counterSprite.dy, 0);
    if (sh.counters > 1) body(B_COUNTER, STAND.counters[1].y + STAND.counterSprite.dy, 1);
    if (sh.signboard) { body(B_SIGN, STAND.signboard.y, 0); body(B_BUNTING, RT.buntingKey, 0); }
    body(B_PLAYER, vm.car[0].y, 0);
    for (i = 0; i < state.cats.length && i < vm.car.length - 1; i++) body(B_CAT, vm.car[i + 1].y, i);
    for (i = 0; i < state.customers.length; i++) {
      c = state.customers[i];
      if (c.alive && vm.cust[i] && vm.cust[i].id === c.id) body(B_CUST, vm.cust[i].y, i);
    }
    for (i = 0; i < RT.roadEnds.length; i++) body(B_ROADEND, RT.roadEnds[i].y, i);

    for (i = 0; i < bN; i++) {
      var a = bArg[i], s;
      switch (bKind[i]) {
        case B_TREE: drawTree(ctx, state); break;
        case B_HOUSE:
          View.scaleOf('catHouse', SC);
          d0(); D.sx = SC.sx; D.sy = SC.sy;
          SP.draw(ctx, 'cat_house', X(LAY.catHouse.x), Y(LAY.catHouse.y), D);
          break;
        case B_STOOL:
          s = View.propPop(vm.pop.stool);
          if (s > 0) { d0(); D.scale = s; SP.draw(ctx, 'stool', X(LAY.cats.leverPost.x), Y(LAY.cats.leverPost.y), D); }
          break;
        case B_TILL:
          s = View.propPop(vm.pop.till);
          if (s > 0) {
            d0(); D.scale = s;
            for (var q = 1; q < vm.car.length; q++) {                 // the drawer jumps when the cashier's coins arrive
              var ca = (T - vm.car[q].catchT) / 0.16;
              if (ca >= 0 && ca < 1) D.sy = 1 + 0.1 * Math.sin(Math.PI * ca);
            }
            SP.draw(ctx, 'till', X(LAY.cats.till.x), Y(LAY.cats.till.y), D);
          }
          break;
        case B_STAND: drawStand(ctx, state); break;
        case B_COUNTER:
          s = a === 1 ? View.propPop(vm.pop.counter1) : 1;
          if (s > 0) {
            d0(); D.scale = s;
            var sa = (T - vm.saleT[a]) / RT.salePop;                  // ka-ching: the desk hops when a sale completes
            if (sa >= 0 && sa < 1) { D.sy = 1 + 0.16 * Math.sin(Math.PI * sa) * (1 - sa); D.sx = 2 - D.sy; }
            SP.draw(ctx, 'counter', X(STAND.counters[a].x), Y(STAND.counters[a].y + STAND.counterSprite.dy), D);
          }
          break;
        case B_SIGN:
          s = View.propPop(vm.pop.sign);
          if (s > 0) { d0(); D.scale = s; SP.draw(ctx, 'signboard', X(STAND.signboard.x), Y(STAND.signboard.y), D); }
          break;
        case B_BUNTING: drawBunting(ctx); break;
        case B_PLAYER: drawPlayer(ctx, state); break;
        case B_CAT: drawCat(ctx, state, a); break;
        case B_CUST: drawCustomer(ctx, state, a); break;
        case B_ROADEND: SP.draw(ctx, 'bg_tree', X(RT.roadEnds[a].x), Y(RT.roadEnds[a].y), d0()); break;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // layer 5: carried stacks
  // ---------------------------------------------------------------------------
  function drawStacks(ctx, state) {
    var p = state.player, car = vm.car[0], at = LOOK.attach, i;
    // the player's basket: the base of the stack, always on the head
    var bz = at.player.stackBase.z, bs = 1, ba = (T - vm.pop.basket) / 0.45;
    if (ba >= 0 && ba < 1) bs = 1 + 0.4 * Math.sin(Math.PI * ba) * (1 - ba);
    d0(BASKET_V[Math.min(2, vm.show.basketLevel)]); D.rot = car.lean; D.scale = bs;
    SP.draw(ctx, 'basket', X(car.x + Math.sin(car.lean) * bz), Y(car.y - bz - car.bob), D);
    drawStack(ctx, state, 0, p.stack, car);
    for (i = 0; i < state.cats.length && i < vm.car.length - 1; i++) {
      var c = state.cats[i];
      if (c.stack.length) drawStack(ctx, state, c.id, c.stack, vm.car[i + 1]);
    }
  }
  function drawStack(ctx, state, who, stack, car) {
    var n = stack.length - car.inflight, i, t, special = false, ST = VT.stack;
    if (n <= 0) return;
    if (n > stX.length) { stX = new Float32Array(n + 32); stY = new Float32Array(n + 32); }
    for (i = 0; i < n; i++) {
      View.stackSlot(state, who, i, S3);
      stX[i] = X(S3.x); stY[i] = Y(S3.y - S3.z);
      if (RARN[stack[i]] >= 2) special = true;
    }
    if (special) for (i = 0; i < n; i++) {                       // halos under the whole tower first
      t = stack[i];
      if (RARN[t] >= 3) SP.draw(ctx, 'rarity_halo', stX[i], stY[i], d0(RARN[t] >= 4 ? 'legendary' : 'epic'));
    }
    var pi = car.popIndex, pa = (T - car.popT) / ST.landPopTime;
    for (i = 0; i < n; i++) {
      t = stack[i];
      if (i === pi && pa >= 0 && pa < 1) stampS(ctx, rec(R_FRUIT[t], FRUIT[t]), stX[i], stY[i], 1 + ST.landPop * Math.sin(Math.PI * pa) * (1 - pa * 0.5));
      else stamp(ctx, rec(R_FRUIT[t], FRUIT[t]), stX[i], stY[i]);
    }
    if (special) {
      var still = View.reducedMotion;
      for (i = 0; i < n; i++) {
        t = stack[i];
        if (RARN[t] >= 2) rarityOver(ctx, t, who * 131 + i * 17, stX[i], stY[i], still, RT.twinkle, RT.mote);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // layer 6: everything in the air
  // ---------------------------------------------------------------------------
  function drawAir(ctx, state) {
    var i, f, Fl = vm.flights;
    for (i = 0; i < nAir; i++) {
      f = state.fruits[airIdx[i]];
      d0(); D.sx = airSX[i]; D.sy = airSY[i]; D.rot = airRot[i];
      SP.draw(ctx, FRUIT[f.type], X(airX[i]), Y(airY[i]), D);
    }
    for (i = 0; i < Fl.length; i++) {
      f = Fl[i];
      if (!f.on) continue;
      View.flightPose(state, f, FP);
      if (!FP.vis || FP.wait) continue;
      d0(); D.scale = FP.s; D.sx = FP.sx; D.rot = FP.rot; D.alpha = FP.alpha;
      SP.draw(ctx, f.kind <= vm.F_SALE ? FRUIT[f.type] : COIN[f.type], X(FP.x), Y(FP.y), D);
    }
  }

  // ---------------------------------------------------------------------------
  // console aid: the layout as lines (FTS.CONFIG.renderTune.wireframe = true)
  // ---------------------------------------------------------------------------
  function drawWireframe(ctx, state) {
    var L = LAY, S = STAND, i, j, eff = state.eff;
    function rect(x0, y0, x1, y1, col) { ctx.strokeStyle = col; ctx.strokeRect(X(x0), Y(y0), (x1 - x0) * ppu, (y1 - y0) * ppu); }
    function circ(x, y, r, col) { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(X(x), Y(y), r * ppu, 0, 6.2832); ctx.stroke(); }
    ctx.lineWidth = 1;
    rect(0, 0, C.world.w, C.world.yardH, '#222'); rect(0, C.world.yardH, C.world.w, C.world.h, '#222');
    rect(L.walk.x0, L.walk.y0, L.walk.x1, L.walk.y1, 'rgba(0,0,0,0.3)');
    rect(eff.drop.x0, eff.drop.y0, eff.drop.x1, eff.drop.y1, '#a60');
    rect(TREE.solid.x, TREE.solid.y, TREE.solid.x + TREE.solid.w, TREE.solid.y + TREE.solid.h, '#830');
    rect(TREE.reelWindow.x, TREE.reelWindow.y, TREE.reelWindow.x + TREE.reelWindow.w, TREE.reelWindow.y + TREE.reelWindow.h, '#f0f');
    var fz = TREE.fruitZone[eff.treeStage];
    ctx.strokeStyle = '#c22'; ctx.beginPath(); ctx.ellipse(X(fz.cx), Y(fz.cy), fz.rx * ppu, fz.ry * ppu, 0, 0, 6.2832); ctx.stroke();
    circ(L.spinSpot.x, L.spinSpot.y, L.spinSpot.r, '#c22');
    rect(eff.standSolid.x, eff.standSolid.y, eff.standSolid.x + eff.standSolid.w, eff.standSolid.y + eff.standSolid.h, '#830');
    rect(S.delivery.x0, S.delivery.y0, S.delivery.x1, S.delivery.y1, '#16c');
    rect(S.mat.x0, S.mat.y0, S.mat.x1, S.mat.y1, '#b80');
    for (i = 0; i < S.counters.length; i++) for (j = 0; j < S.counters[i].slots.length; j++) circ(S.counters[i].slots[j].x, S.counters[i].slots[j].y, 0.3, '#333');
    for (i = 0; i < S.deliverySlots.length; i++) circ(S.deliverySlots[i].x, S.deliverySlots[i].y, 0.12, '#16c');
    for (i = 0; i < L.pads.length; i++) circ(L.pads[i].x, L.pads[i].y, C.padRules.radius, '#383');
    for (i = 0; i < L.cats.napSlots.length; i++) circ(L.cats.napSlots[i].x, L.cats.napSlots[i].y, 0.25, '#74a');
    circ(L.cats.leverPost.x, L.cats.leverPost.y, 0.3, '#74a'); circ(L.cats.cashierPost.x, L.cats.cashierPost.y, 0.3, '#74a');
  }

  // ---------------------------------------------------------------------------
  // the module
  // ---------------------------------------------------------------------------
  /**
   * Look tests (render3d.js): another renderer may take over single layers of this one.
   *   HOOKS.ground(ctx, state)   replaces layer 3 (resting fruit and coins)
   *   HOOKS.stacks / HOOKS.air   replace layers 5 and 6
   *   HOOKS.noTreeFruit          growing and decoration fruit are not drawn here
   *   HOOKS.noAirShadows         no flat shadows under falling fruit
   */
  var HOOKS = {};

  var Render = {
    hooks: HOOKS,
    init: function (canvas, ctx) { Render.canvas = canvas; Render.ctx = ctx; },

    /**
     * Paints the slot machine (reels, frame, lights, clover, lever) into another canvas, at the
     * current world scale, with world (0, 0) at (ox, oy) of that canvas. For the 3D look test.
     */
    paintMachine: function (ctx, state, ox, oy) {
      var keepX = OX, keepY = OY, sh = vm.show, i, still = View.reducedMotion;
      ppu = View.cam.ppu; OX = ox; OY = oy; T = View.time; CLK = View.clock;
      drawReels(ctx, state);
      SP.draw(ctx, 'machine', X(TREE.machine.x), Y(TREE.machine.y), d0(MACHINE_V[Math.min(3, sh.reelsLevel)]));
      var LP = TREE.lightPos;
      for (i = 0; i < LP.length; i++) SP.draw(ctx, 'machine_light', X(LP[i].x), Y(LP[i].y), d0(View.lightOn(state, i) ? 'on' : 'off'));
      if (sh.clover) {
        var cs = View.propPop(vm.pop.clover);
        if (cs > 0) { d0(); D.scale = cs; D.rot = still ? 0 : Math.sin(T * 2.1) * 0.07; SP.draw(ctx, 'clover', X(TREE.clover.x), Y(TREE.clover.y), D); }
      }
      d0(); D.rot = View.leverAngle(state);
      SP.draw(ctx, 'lever', X(TREE.lever.pivot.x), Y(TREE.lever.pivot.y), D);
      OX = keepX; OY = keepY;
    },

    /**
     * The cached background must be rebuilt (CONTRACT D.9): after a resize it is baked at once and a
     * second time when the sprite cache has settled at the new scale (sprites.js keeps stamping the
     * old, soft entries for 150 ms).
     */
    invalidate: function () { bg.dirty = true; bg.force = true; bg.again = now() + RT.bgSettle; },

    /** view.js: a purchase changed what the ground shows (drop area, stand width). Rebuilt only if it really differs. */
    groundChanged: function () { bg.dirty = true; },

    /** Hard sync after boot / restart / advance / load: nothing is remembered here except the background. */
    reset: function (state) { void state; bg.dirty = true; },

    /** Draw one frame (layer order: the header of this file and CONTRACT F.1). */
    draw: function (ctx, state, alpha) {
      void alpha;
      serial++;
      ppu = View.cam.ppu; OX = View.ox; OY = View.oy; T = View.time; CLK = View.clock;
      ctx.setTransform(View.dpr, 0, 0, View.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      // 0 ground and scenery
      drawBackground(ctx);
      if (!state) return;
      collectFruit(state);
      // 1 ground markings
      drawMarkings(ctx, state);
      if (RT.wireframe) drawWireframe(ctx, state);
      hook(ctx, FTS.Hud && FTS.Hud.drawGround, state);
      hook(ctx, FTS.Fx && FTS.Fx.draw, state, 'ground');
      // 2 shadows   3 ground fruit and coins
      drawShadows(ctx, state);
      if (HOOKS.ground) HOOKS.ground(ctx, state); else drawGround(ctx, state);
      // 4 depth-sorted bodies   5 carried stacks   6 flying fruit and coins
      drawBodies(ctx, state);
      if (HOOKS.stacks) HOOKS.stacks(ctx, state); else drawStacks(ctx, state);
      if (HOOKS.air) HOOKS.air(ctx, state); else drawAir(ctx, state);
      // 7 particles and celebrations   8 pad labels, guide arrow   9 screen-space HUD   10 debug overlay
      hook(ctx, FTS.Fx && FTS.Fx.draw, state, 'air');
      hook(ctx, FTS.Hud && FTS.Hud.drawWorld, state);
      hook(ctx, FTS.Hud && FTS.Hud.drawScreen, state);
      hook(ctx, FTS.Debug && FTS.Debug.draw, state);
    }
  };

  /**
   * Calls a layer hook of another module between save() and restore(): a globalAlpha, composite
   * mode, clip or transform that fx / hud / debug leaves behind can never reach the next layer or
   * the next frame (CONTRACT D.9).
   */
  function hook(ctx, fn, state, layer) {
    if (!fn) return;
    ctx.save();
    try { fn(ctx, state, layer); }
    finally { ctx.restore(); }
  }

  FTS.Render = Render;

})(FTS);

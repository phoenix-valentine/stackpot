/* ==========================================================================
 * src/sprites.js  —  FTS.Sprites: sprite registry, cache, shared art style.
 * Owner: architect.  Browser-only (needs a canvas).
 *
 * WHAT IT DOES
 *   Artists register one draw function per sprite NAME. The registry renders
 *   every sprite once into an offscreen canvas at (pixels per u) x
 *   (devicePixelRatio) and afterwards only stamps it with drawImage. The cache
 *   is rebuilt lazily when the scale changes (resize, rotation).
 *   While baking it adds the shared soft OUTLINE, an optional GLOW and an
 *   optional GROUND SHADOW, so no shadowBlur / filter / gradient ever runs in
 *   the per-frame path (GDD §16).
 *
 * FOR ARTISTS (sprites_fruit.js, sprites_chars.js, sprites_world.js)
 *   var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE;
 *   SP.register('fruit_apple', function (g, variant, def) {
 *     // g: CanvasRenderingContext2D scaled so that 1 = 1 u.
 *     // Origin = top-left corner of the sprite's box; the box is def.w x def.h.
 *     A.shaded(g, function (g) { A.circle(g, def.w / 2, def.h / 2, 0.28); }, '#e23d3d');
 *     A.shine(g, 0.22, 0.2, 0.07, 0.05, -0.5);
 *   });
 *   Size, anchor, variants and outline come from MANIFEST (below) — the same
 *   table as docs/CONTRACT.md section E. Do not change them silently: the
 *   renderer positions things by these numbers. Pass a third argument only to
 *   add { pad, glow, shadow, outlineW }.
 *   Need another artist's motif inside your sprite (a cat on a pad icon, fruit
 *   in a basket)? Never redraw it. Inside your draw function call
 *     SP.paint(g, 'cat_sit', x, y, 0.6, 'calico')   the owner's art, no outline of its own
 *     SP.draw(g, 'fruit_apple', x, y, { unit: 0.5 }) the owner's finished, outlined sprite
 *   (CONTRACT E.1 rule 13). Outlined sprites must be painted fully OPAQUE
 *   (rule 1): translucency is applied at draw time with opts.alpha.
 *
 * FOR THE RENDERER
 *   SP.setScale(ppu, dpr)                  once per resize (cheap when unchanged; the cache is
 *                                          swapped lazily once the scale has been stable for 150 ms)
 *   SP.prewarm(ms)                         once per frame after a resize until it returns 0 (main.js does it)
 *   SP.draw(ctx, name, x, y, opts)         x, y in the ctx's current units (CSS px
 *                                          when the ctx transform is dpr-only)
 *   opts: { variant, scale, sx, sy, rot, alpha, flip, unit, hq }
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG;

  // ===========================================================================
  // Shared style — ONE look for three artists (GDD §13 Look)
  // ===========================================================================
  var STYLE = {
    outline: '#3b2a1e',        // the one outline colour of every gameplay sprite (warm dark brown)
    outlineW: 0.04,            // u, baked silhouette outline width (never below 1 device px)
    line: 'rgba(59,42,30,0.6)',// interior detail lines (creases, seams, mouths)
    lineW: 0.03,               // u
    shadeAmt: 0.17,            // two-tone shading: shade colour = base darkened by this
    lightAmt: 0.14,            // highlight colour = base lightened by this (rarely needed)
    shadeShift: [-0.045, -0.055], // u: the lit copy of a shape is shifted up-left by this; what stays
                               //    uncovered at the lower right is the shade crescent
    shineAlpha: 0.4,           // white highlight blobs
    groundShadow: 'rgba(46,36,22,0.24)',  // soft ground shadow colour
    sceneryFade: 0.28,         // scenery colours are mixed this far toward the ground colour
    font: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',  // numbers only
    // every progress ring drawn with canvas arcs: the capacity ring at the player's feet (render),
    // the pad balance and dwell rings and the restart hold ring (hud). One look for all of them.
    ring: {
      track: 'rgba(59,42,30,0.25)',  // the unfilled part
      fill: '#ffc928',               // the filled part (PAL.gold)
      full: '#58b84f',               // a complete ring: affordable pad, full stack (PAL.ui.good)
      w: 0.09                        // u, line width of world rings (the screen-space restart ring picks its own px)
    }
  };

  // Shared palette. Use these instead of inventing near-duplicates.
  var PAL = {
    ink: '#3b2a1e',
    white: '#ffffff', cream: '#fff4d8', paper: '#f7ead0',
    grass: '#8fd070', grassDark: '#7cc260', grassLight: '#a4dc84',
    dirt: '#e2c48f', dirtDark: '#cfae77', road: '#dcc9a2', roadDark: '#c9b48a',
    leaf: '#4fae4a', leafDark: '#3c9443', leafLight: '#76cc5c',
    wood: '#b9794a', woodDark: '#8e5a34', woodLight: '#d69a66',
    gold: '#ffc928', goldDark: '#e39a12', goldLight: '#ffe680',
    metal: '#cfd4dc', metalDark: '#8f97a6', metalLight: '#eef1f5',
    red: '#e5484d', orange: '#ff9a1f', yellow: '#ffd84a', green: '#58b84f',
    blue: '#4a90e2', purple: '#9b6bd6', pink: '#ff8fab', teal: '#3fb8a6',
    skin: ['#f6cfa8', '#e9b384', '#c98d5e', '#8f5b3a'],
    cloth: ['#e5484d', '#4a90e2', '#ffb02e', '#58b84f', '#9b6bd6', '#ff8fab', '#3fb8a6'],
    // cat coats by CONFIG.cats.coats id: [body, patch/markings, belly]
    coats: {
      ginger:  ['#f2994a', '#d97a2b', '#fff0dc'],
      grey:    ['#9aa3ad', '#78818c', '#e8ecef'],
      tux:     ['#3d3d47', '#2a2a32', '#ffffff'],
      cream:   ['#f5e3c0', '#e3c896', '#fffaf0'],
      calico:  ['#fff6e8', '#f2994a', '#3d3d47'],
      siamese: ['#f1e4d0', '#6b4a3a', '#fff8ee']
    },
    player: { body: '#e5484d', trim: '#ffffff', hat: '#ffd84a', skin: '#f6cfa8', pants: '#3f5fa8', boots: '#8e5a34', bootsFast: '#ff7a1a' },
    // panel is OPAQUE on purpose: outlined sprites (hud_button ...) must be painted opaque (E.1 rule 1)
    ui: { panel: '#fff8e6', text: '#3b2a1e', good: '#58b84f', dim: 'rgba(59,42,30,0.45)' },
    rarity: []   // filled from CONFIG.rarities below
  };
  (function () { for (var i = 0; i < C.rarities.length; i++) PAL.rarity.push(C.rarities[i].color); })();

  // ===========================================================================
  // art helpers (colour + path + fill). All lengths in u.
  // ===========================================================================
  function parse(c) {
    if (c.charAt(0) === '#') {
      if (c.length === 4) return [parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16), parseInt(c[3] + c[3], 16)];
      return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    }
    var m = /rgba?\(([^)]+)\)/.exec(c);
    if (m) { var p = m[1].split(','); return [+p[0], +p[1], +p[2]]; }
    return [128, 128, 128];
  }
  function hex2(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }
  function toHex(rgb) { return '#' + hex2(rgb[0]) + hex2(rgb[1]) + hex2(rgb[2]); }

  var art = {
    // ---- colour -------------------------------------------------------------
    /** mix(a, b, t): colour a moved t (0..1) toward colour b. */
    mix: function (a, b, t) {
      var A = parse(a), B = parse(b);
      return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
    },
    /** Darker version for the shade tone (toward a warm dark, not grey). */
    shade: function (c, amt) { return art.mix(c, '#2a1a2e', amt == null ? STYLE.shadeAmt : amt); },
    /** Lighter version (toward warm white). */
    tint: function (c, amt) { return art.mix(c, '#fff6e0', amt == null ? STYLE.lightAmt : amt); },
    /** Colour with alpha as an rgba() string. */
    alpha: function (c, a) { var p = parse(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; },
    /** Scenery colour: lower contrast, pulled toward the ground colour. */
    scenery: function (c) { return art.mix(c, PAL.grass, STYLE.sceneryFade); },

    // ---- paths (each begins a new path; fill or stroke it yourself) ---------
    circle: function (g, cx, cy, r) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.closePath(); },
    ellipse: function (g, cx, cy, rx, ry, rot) { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); g.closePath(); },
    rrect: function (g, x, y, w, h, r) {
      r = Math.min(r || 0, w / 2, h / 2);
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
      g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
      g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
      g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
      g.closePath();
    },
    /** Closed polygon through pts = [[x,y], ...]. */
    poly: function (g, pts) {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.closePath();
    },
    /** Smooth closed curve through pts (Catmull-Rom). tension 0..1, default 0.5. The staple for organic shapes. */
    blob: function (g, pts, tension) {
      var n = pts.length, k = (tension == null ? 0.5 : tension) / 3 * 2;
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (var i = 0; i < n; i++) {
        var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k / 2, p1[1] + (p2[1] - p0[1]) * k / 2,
                        p2[0] - (p3[0] - p1[0]) * k / 2, p2[1] - (p3[1] - p1[1]) * k / 2, p2[0], p2[1]);
      }
      g.closePath();
    },
    /** n-pointed star. */
    star: function (g, cx, cy, rOuter, rInner, n, rot) {
      g.beginPath();
      for (var i = 0; i < n * 2; i++) {
        var a = (rot || 0) - Math.PI / 2 + i * Math.PI / n, r = i % 2 ? rInner : rOuter;
        if (i) g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      g.closePath();
    },
    /** Pointed leaf from (x, y) along rot, length len, width wid. */
    leaf: function (g, x, y, len, wid, rot) {
      var c = Math.cos(rot || 0), s = Math.sin(rot || 0);
      function P(u, v) { return [x + c * u - s * v, y + s * u + c * v]; }
      var a = P(0, 0), b = P(len, 0), c1 = P(len * 0.35, -wid), c2 = P(len * 0.75, -wid * 0.6), c3 = P(len * 0.75, wid * 0.6), c4 = P(len * 0.35, wid);
      g.beginPath(); g.moveTo(a[0], a[1]);
      g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1]);
      g.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], a[0], a[1]);
      g.closePath();
    },

    // ---- fills ---------------------------------------------------------------
    /** Flat fill of the path built by pathFn(g). */
    flat: function (g, pathFn, color) { pathFn(g); g.fillStyle = color; g.fill(); },
    /**
     * THE house shading: flat base + one darker crescent at the lower right.
     * pathFn(g) must build the path (call a helper above).
     * opts: { amt (shade strength), shift:[dx,dy] (u), shadeColor }
     */
    shaded: function (g, pathFn, color, opts) {
      opts = opts || {};
      var sh = opts.shift || STYLE.shadeShift;
      g.save();
      pathFn(g);
      g.fillStyle = opts.shadeColor || art.shade(color, opts.amt);
      g.fill();
      g.clip();
      g.translate(sh[0], sh[1]);
      pathFn(g);
      g.fillStyle = color;
      g.fill();
      g.restore();
    },
    /** White highlight blob (upper left of round things). */
    shine: function (g, cx, cy, rx, ry, rot, alpha) {
      g.save();
      g.globalAlpha *= (alpha == null ? STYLE.shineAlpha : alpha);
      art.ellipse(g, cx, cy, rx, ry, rot || 0);
      g.fillStyle = '#ffffff';
      g.fill();
      g.restore();
    },
    /** Interior detail line through pts (open). */
    line: function (g, pts, color, w) {
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokeStyle = color || STYLE.line; g.lineWidth = w || STYLE.lineW;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.stroke();
    },
    /** Interior curved line: quadratic from a to b with control point c. */
    curve: function (g, a, c, b, color, w) {
      g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
      g.strokeStyle = color || STYLE.line; g.lineWidth = w || STYLE.lineW; g.lineCap = 'round';
      g.stroke();
    },
    /** Stroke the current helper path (for rims and inner frames; the outer outline is baked for you). */
    stroke: function (g, pathFn, color, w) {
      pathFn(g); g.strokeStyle = color || STYLE.outline; g.lineWidth = w || STYLE.lineW; g.lineJoin = 'round'; g.stroke();
    },
    /** Soft radial blob (bake time only): for glows, halos, soft shadows. */
    soft: function (g, cx, cy, rx, ry, color, alpha) {
      g.save();
      g.translate(cx, cy); g.scale(rx, ry);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, art.alpha(color, alpha == null ? 1 : alpha));
      gr.addColorStop(0.55, art.alpha(color, (alpha == null ? 1 : alpha) * 0.55));
      gr.addColorStop(1, art.alpha(color, 0));
      g.fillStyle = gr;
      g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill();
      g.restore();
    },
    /** A simple cute eye: dark dot with a tiny shine. r in u. */
    eye: function (g, cx, cy, r) {
      art.circle(g, cx, cy, r); g.fillStyle = STYLE.outline; g.fill();
      art.circle(g, cx - r * 0.3, cy - r * 0.35, r * 0.35); g.fillStyle = '#ffffff'; g.fill();
    }
  };

  // ===========================================================================
  // MANIFEST — every sprite name the renderer may request.
  // { name, owner, w, h, ax, ay, variants, outline, desc }
  //   w, h   size of the sprite's box in u
  //   ax, ay anchor as a fraction of the box (0.5, 1 = bottom centre). The
  //          anchor is the point that draw(x, y) puts at (x, y); rotation,
  //          flip and squash happen around it.
  //   outline true = gameplay object (baked outline), false = scenery / fx
  // docs/CONTRACT.md section E is generated from this table.
  // ===========================================================================
  var MANIFEST = [];
  var manifestByName = {};
  function M(owner, name, w, h, ax, ay, variants, outline, desc) {
    var e = { name: name, owner: owner, w: w, h: h, ax: ax, ay: ay, variants: variants || null, outline: outline !== false, desc: desc || '' };
    MANIFEST.push(e);
    manifestByName[name] = e;
  }
  (function buildManifest() {
    var i, f, rar = [];
    for (i = 0; i < C.rarities.length; i++) rar.push(C.rarities[i].id);

    // ---- core (sprites.js) --------------------------------------------------
    M('core', 'shadow', 1.0, 0.5, 0.5, 0.5, null, false, 'soft ground shadow ellipse; stamp it under everything that moves, scaled to the object width');

    // ---- fruit (sprites_fruit.js) -------------------------------------------
    for (i = 0; i < C.fruits.length; i++) {
      f = C.fruits[i];
      M('fruit', 'fruit_' + f.id, f.size, f.size, 0.5, 0.5, null, true, f.name + ' (' + rar[f.rarity] + '): ' + f.look + '. Ground / stack / flight version');
    }
    for (i = 0; i < C.fruits.length; i++) {
      f = C.fruits[i];
      M('fruit', 'sym_' + f.id, 0.72, 0.72, 0.5, 0.5, null, true, f.name + ' reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged)');
    }
    M('fruit', 'sym_frame', 0.84, 1.0, 0.5, 0.5, rar, false, 'reel cell background: light panel tinted with the rarity colour, 0-4 pips baked along the bottom edge');
    M('fruit', 'sym_blur', 0.84, 1.0, 0.5, 0.5, null, false, 'vertical motion-blur streaks drawn over a reel while it spins fast');
    M('fruit', 'pips', 1.0, 0.24, 0.5, 0.5, rar, true, 'row of 0-4 rarity pips for the discovery pop (common draws nothing)');
    M('fruit', 'rarity_twinkle', 0.34, 0.34, 0.5, 0.5, null, false, 'four-point white sparkle: Rare fruit twinkle on the ground and in stacks');
    M('fruit', 'rarity_halo', 1.2, 1.2, 0.5, 0.5, ['epic', 'legendary'], false, 'soft round glow in the rarity colour, stamped under Epic and Legendary fruit');
    M('fruit', 'rarity_mote', 0.16, 0.16, 0.5, 0.5, null, false, 'small golden mote that orbits Legendary fruit');
    M('fruit', 'rarity_rays', 3.2, 3.2, 0.5, 0.5, rar, false, 'ray burst behind the discovery pop in the rarity colour (the renderer rotates it slowly)');

    // ---- characters (sprites_chars.js) --------------------------------------
    var poses = ['idle', 'walk1', 'walk2', 'carry', 'cwalk1', 'cwalk2'], facings = ['f', 'b'], p, q;
    var poseDesc = { idle: 'standing', walk1: 'walk frame 1', walk2: 'walk frame 2', carry: 'standing, arms up holding the stack', cwalk1: 'walk frame 1, arms up', cwalk2: 'walk frame 2, arms up' };
    var faceDesc = { f: 'seen from the front', b: 'seen from behind' };
    for (q = 0; q < facings.length; q++) for (p = 0; p < poses.length; p++) {
      M('chars', 'player_' + poses[p] + '_' + facings[q], 1.0, 1.45, 0.5, 0.95, ['base', 'boots'], true, 'player, ' + poseDesc[poses[p]] + ', ' + faceDesc[facings[q]]);
    }
    M('chars', 'player_cheer', 1.0, 1.55, 0.5, 0.95, ['base', 'boots'], true, 'player cheering, both arms up, front');
    M('chars', 'basket', 0.9, 0.45, 0.5, 1.0, ['s', 'm', 'l'], true, 'carrying basket on the player\'s head, the base of the stack; size by Bigger Basket level');
    var coats = C.cats.coats.slice(), packs = [];
    for (i = 0; i < C.cats.haulerCoats.length; i++) packs.push(C.cats.coats[C.cats.haulerCoats[i]] + '_pack');
    var catVariants = coats.concat(packs);
    for (q = 0; q < facings.length; q++) for (p = 0; p < poses.length; p++) {
      M('chars', 'cat_' + poses[p] + '_' + facings[q], 0.9, 1.1, 0.5, 0.95, catVariants, true, 'cat (upright worker), ' + poseDesc[poses[p]] + ', ' + faceDesc[facings[q]]);
    }
    M('chars', 'cat_sit', 0.8, 0.9, 0.5, 0.95, catVariants, true, 'cat sitting upright, front (posts, waiting)');
    M('chars', 'cat_pull', 0.9, 1.0, 0.5, 0.95, catVariants, true, 'sitting cat reaching one paw up-forward, i.e. up and to ITS RIGHT, to look.attach.leverCat.paw (Lever Cat pulling the lever; drawn unflipped)');
    M('chars', 'cat_sweep', 0.9, 0.9, 0.5, 0.95, catVariants, true, 'sitting cat with both paws swept forward (Cashier Cat raking in coins)');
    M('chars', 'cat_nap', 0.9, 0.55, 0.5, 0.9, catVariants, true, 'cat curled up asleep');
    M('chars', 'cat_cheer', 0.9, 1.2, 0.5, 0.95, catVariants, true, 'cat cheering, paws up, front');
    var looks = ['a', 'b', 'c', 'd', 'e', 'f'];
    var cposes = ['idle', 'walk1', 'walk2'];
    for (q = 0; q < facings.length; q++) for (p = 0; p < cposes.length; p++) {
      M('chars', 'cust_' + cposes[p] + '_' + facings[q], 0.95, 1.45, 0.5, 0.95, looks, true, 'customer, ' + poseDesc[cposes[p]] + ', ' + faceDesc[facings[q]] + ' (one arm bent to hold the basket)');
    }
    M('chars', 'cust_cheer', 0.95, 1.55, 0.5, 0.95, looks, true, 'customer cheering, front');
    M('chars', 'cust_basket', 0.5, 0.42, 0.5, 0.5, ['s', 's_full', 'm', 'm_full', 'l', 'l_full'], true, 'customer shopping basket, empty or heaped with fruit; size by Bigger Stand level. The fruit of the _full variants are stamped fruit_* sprites (SP.draw with unit), never redrawn');
    M('chars', 'bubble', 0.9, 0.85, 0.2, 1.0, null, true, 'empty thought bubble, painted opaque, tail at the anchor; the renderer draws a fruit symbol inside at (+0.27, -0.50) u from the anchor');
    M('chars', 'zzz', 0.5, 0.5, 0.5, 1.0, null, true, 'three Z shapes drawn as paths, for napping cats');

    // ---- world (sprites_world.js) -------------------------------------------
    var T = C.layout.tree, St = C.layout.stand;
    M('world', 'trunk', T.trunk.w, T.trunk.h, 0.5, 1.0, ['wood', 'gold'], true, 'fat tree trunk with roots and a dark recess where the reel window is; anchored at the trunk base');
    M('world', 'canopy_0', T.canopy[0].w, T.canopy[0].h, 0.5, 1.0, null, true, 'leafy canopy, starting size; anchored bottom-centre on the trunk top');
    M('world', 'canopy_1', T.canopy[1].w, T.canopy[1].h, 0.5, 1.0, null, true, 'canopy after Bushier Tree 1 (one size bigger, bushier)');
    M('world', 'canopy_2', T.canopy[2].w, T.canopy[2].h, 0.5, 1.0, null, true, 'canopy after Bushier Tree 2');
    M('world', 'canopy_gold', T.canopy[3].w, T.canopy[3].h, 0.5, 1.0, null, true, 'golden canopy of the finale (one more size, gold leaves)');
    M('world', 'blossom', 1.2, 0.9, 0.5, 0.5, ['uncommon', 'rare', 'epic', 'legendary'], true, 'blossoming branch added by each New Fruits level, flowers in the rarity colour');
    M('world', 'machine', T.machine.w, T.machine.h, 0.5, 0.5, ['l0', 'l1', 'l2', 'l3'], true, 'slot machine frame with three TRANSPARENT openings exactly over the reel cells; shinier per Oiled Reels level. Its rim carries the 14 bulbs: keep the points layout.tree.lightPos (0.08 u inside the outer edge) free of detail');
    // lever box: 0.2 u of hub below the pivot, the arm, and the knob centred exactly lever.length above the pivot
    var lvH = T.lever.length + 0.4;
    M('world', 'lever', 0.4, lvH, 0.5, Math.round((T.lever.length + 0.2) / lvH * 1000) / 1000, null, true, 'lever arm with a round knob, drawn pointing straight up from its pivot; hub at the anchor, knob CENTRE exactly layout.tree.lever.length (' + T.lever.length + ' u) above the anchor = 0.2 u below the box top; the renderer rotates it');
    M('world', 'machine_light', 0.2, 0.2, 0.5, 0.5, ['off', 'on'], false, 'small bulb on the machine frame rim, drawn by the renderer at layout.tree.lightPos; "on" has a baked glow');
    M('world', 'clover', 0.55, 0.55, 0.5, 0.5, null, true, 'four-leaf clover emblem, a crest on top of the machine above the top-middle bulb (Lucky Clover)');
    M('world', 'stool', 0.6, 0.5, 0.5, 1.0, null, true, 'small wooden stool for the Lever Cat; seat top exactly look.attach.stool.seat (' + C.look.attach.stool.seat + ' u) above the anchor');
    M('world', 'stand_0', St.sizes[0].w, St.sizes[0].spriteH, 0.5, 1.0, null, true, 'fruit stand, starting size: low open market table seen from the road side, no roof; crates are drawn on top by the renderer');
    M('world', 'stand_1', St.sizes[1].w, St.sizes[1].spriteH, 0.5, 1.0, null, true, 'fruit stand after Bigger Stand 1 (wider)');
    M('world', 'stand_2', St.sizes[2].w, St.sizes[2].spriteH, 0.5, 1.0, null, true, 'fruit stand after Bigger Stand 2 (widest, two tiers)');
    M('world', 'crate_back', 0.8, 0.55, 0.5, 0.5, null, true, 'wooden crate: back wall and inside (drawn before the fruit in it)');
    M('world', 'crate_front', 0.8, 0.55, 0.5, 0.5, null, true, 'wooden crate: front lip only, rest transparent (drawn over the fruit in it)');
    M('world', 'counter', 1.0, 0.85, 0.5, 1.0, null, true, 'sales counter desk with a till, sticking out of the stand toward the road');
    M('world', 'till', 0.7, 0.6, 0.5, 1.0, null, true, 'cash till with an open coin drawer: the Cashier Cat sits beside it (drawn at layout.cats.till once the cat is hired)');
    M('world', 'signboard', 1.1, 2.0, 0.5, 1.0, null, true, 'roadside sign on a post showing a big fruit: the stamped sym_apple (Signboard upgrade)');
    M('world', 'bunting', 1.0, 0.45, 0.0, 0.0, null, true, 'one tileable 1 u length of string with coloured pennants; draw the string 0.1 u past both box ends so the baked outline does not cap it at the seams');
    M('world', 'cat_house', C.layout.catHouse.w, C.layout.catHouse.h, 0.5, 1.0, null, true, 'little cat house with a round door and ears on the roof');
    M('ui', 'pad', 1.3, 1.3, 0.5, 0.5, ['on', 'off'], true, 'upgrade pad plate seen from above (radius 0.6 u): on = bright, off = dimmed. Keep the lower third plain: hud writes the price there (look.pad), the icon sits on the upper part');
    M('ui', 'pad_check', 0.5, 0.5, 0.5, 0.5, null, true, 'check mark shown on a sunk / completed pad');
    // pad icons that show another artist's motif stamp that sprite (E.1 rule 13), they never redraw it
    var hCoat = C.cats.coats[C.cats.haulerCoats[0]];
    var iconFrom = {
      haulerCat: 'cat_carry_f:' + hCoat, leverCat: 'cat_pull:' + C.cats.coats[C.cats.leverCoat],
      cashierCat: 'cat_sweep:' + C.cats.coats[C.cats.cashierCoat], catBackpacks: 'cat_idle_f:' + hCoat + '_pack',
      biggerBasket: 'basket:l', newFruits: 'sym_peach', luckyClover: 'clover', signboard: 'signboard', secondCounter: 'counter'
    };
    for (i = 0; i < C.pads.length; i++) {
      M('ui', 'padicon_' + C.pads[i].id, 0.7, 0.7, 0.5, 0.5, null, true, 'pad icon: ' + C.pads[i].name +
        (iconFrom[C.pads[i].id] ? ' = the stamped ' + iconFrom[C.pads[i].id] : ''));
    }
    M('ui', 'coin', 0.36, 0.36, 0.5, 0.5, null, true, 'gold coin');
    M('ui', 'coin_stack', 0.46, 0.52, 0.5, 0.8, null, true, 'short stack of gold coins (object worth >= ' + C.coins.stackAt + ')');
    M('ui', 'coin_sack', 0.62, 0.66, 0.5, 0.85, null, true, 'sack of gold coins (object worth >= ' + C.coins.sackAt + ')');
    M('world', 'coin_mat', 1.7, 1.6, 0.5, 0.5, null, true, 'woven mat seen from above where coins land (covers the mat rectangle)');
    M('world', 'spin_spot', 1.6, 1.6, 0.5, 0.5, ['idle', 'active'], false, 'ground ring of radius 0.7 u with footprints: the spin spot');
    var dz = St.delivery;
    M('world', 'delivery_mark', Math.round((dz.x1 - dz.x0) * 100) / 100, Math.round((dz.y1 - dz.y0) * 100) / 100, 0.5, 0.5, null, false, 'ground marking of the delivery zone (covers exactly layout.stand.delivery): dashed rounded rectangle with chevrons pointing down to the stand');
    M('ui', 'guide_ring', 1.7, 1.7, 0.5, 0.5, null, false, 'pulsing ground ring of the guide marker');
    M('ui', 'guide_arrow', 0.7, 0.9, 0.5, 1.0, null, true, 'bouncing guide arrow pointing down, tip at the anchor');
    M('world', 'bush', 1.2, 0.9, 0.5, 1.0, ['a', 'b'], false, 'scenery bush (no outline, low contrast)');
    M('world', 'flower', 0.3, 0.35, 0.5, 1.0, ['red', 'yellow', 'white', 'pink'], false, 'scenery flower');
    M('world', 'tuft', 0.4, 0.25, 0.5, 1.0, null, false, 'scenery grass tuft');
    M('world', 'stone', 0.5, 0.35, 0.5, 1.0, null, false, 'scenery stone');
    M('world', 'bg_tree', 2.4, 3.0, 0.5, 1.0, null, false, 'scenery tree for outside the yard (no outline, low contrast, clearly not THE tree)');
    M('world', 'fence', 1.0, 0.6, 0.0, 1.0, null, false, 'one tileable 1 u length of low fence');
    M('ui', 'icon_coin', 1.0, 1.0, 0.5, 0.5, null, true, 'HUD: coin icon beside the balance');
    M('ui', 'icon_sound_on', 1.0, 1.0, 0.5, 0.5, null, true, 'HUD: speaker with waves');
    M('ui', 'icon_sound_off', 1.0, 1.0, 0.5, 0.5, null, true, 'HUD: speaker crossed out');
    M('ui', 'icon_restart', 1.0, 1.0, 0.5, 0.5, null, true, 'HUD: circular restart arrow');
    M('ui', 'icon_play', 1.0, 1.0, 0.5, 0.5, null, true, 'end card: keep playing (triangle)');
    M('ui', 'icon_clock', 1.0, 1.0, 0.5, 0.5, null, true, 'end card: time played');
    M('ui', 'icon_basket', 1.0, 1.0, 0.5, 0.5, null, true, 'end card: fruit sold (basket of fruit: stamped fruit_* sprites in a basket)');
    M('ui', 'icon_thumb', 1.0, 1.0, 0.5, 0.5, null, true, 'move hint: thumb / finger, drawn OPAQUE; hud fades it (opts.alpha) to make the ghost');
    M('ui', 'icon_keys', 1.5, 1.0, 0.5, 0.5, null, true, 'move hint: four arrow-key caps drawn as shapes');
    M('ui', 'hud_button', 1.0, 1.0, 0.5, 0.5, ['normal', 'pressed'], true, 'HUD: round button backplate (opaque)');
    M('ui', 'joy_base', 2.0, 2.0, 0.5, 0.5, null, false, 'joystick base: soft translucent disc with a ring of radius 1 u. hud draws it with unit = input.fullSpeed px, so the ring is the full-speed distance');
    M('ui', 'joy_knob', 0.8, 0.8, 0.5, 0.5, null, true, 'joystick knob (opaque; hud draws it with unit = input.fullSpeed px and fades it)');
    M('ui', 'p_leaf', 0.22, 0.14, 0.5, 0.5, ['green', 'gold'], false, 'particle: leaf');
    M('ui', 'p_spark', 0.2, 0.2, 0.5, 0.5, ['white', 'gold'], false, 'particle: spark (reel symbol -> branch, pickups)');
    M('ui', 'p_star', 0.26, 0.26, 0.5, 0.5, ['gold', 'white'], false, 'particle: five-point star');
    M('ui', 'p_dust', 0.3, 0.3, 0.5, 0.5, null, false, 'particle: dust puff (landing, Speedy Boots)');
    M('ui', 'p_heart', 0.24, 0.22, 0.5, 0.5, null, false, 'particle: small pink heart (a cat is hired)');
    M('ui', 'p_confetti', 0.14, 0.1, 0.5, 0.5, ['red', 'orange', 'yellow', 'green', 'blue', 'purple'], false, 'particle: confetti piece');
    M('ui', 'p_glow', 0.8, 0.8, 0.5, 0.5, ['white', 'gold'], false, 'particle: soft round glow');
    M('ui', 'p_ring', 1.0, 1.0, 0.5, 0.5, null, false, 'particle: thin ring (the renderer scales it up and fades it)');
  })();

  // ===========================================================================
  // registry + cache
  // ===========================================================================
  var defs = {};          // name -> definition
  var cache = {};         // 'name|variant|level' -> { canvas, s (cache px per u), cw, ch, def, gen }
  var MAX_SIDE = 2048;    // px: no cached canvas is larger than this
  var MAX_SIDE_HQ = 1024; // px: an hq entry (level 2 or 4) is not larger than this (but never coarser than level 1)
  var MAX_PPU = 160;      // cache px per u at level 1 never exceed this (a 2560 x 1440 @2x window would want 205:
                          //   110 MB of canvases; capped it is 67 MB and 1.28x upscaled, which nobody sees)
  var SETTLE_MS = 150;    // a new scale must be stable this long before stale cache entries are replaced
  var gen = 0;            // scale generation: +1 at every scale change
  var cacheGen = 0;       // the generation the cache was last cleaned for
  var settleAt = 0;       // ms: from this moment stale entries may be dropped
  var SH = { scale: 1, alpha: 1, unit: 0 };   // scratch options of drawShadow (no per-call allocation)
  var baking = {};        // cache keys being baked right now (guards a sprite that stamps itself)
  var paintDepth = 0;     // nesting of paint() calls (same guard for paint)

  /** Free a cached canvas at once (Safari counts canvas memory until the backing store is released). */
  function release(c) { c.width = 0; c.height = 0; }
  /** Drop cache entries: all of them, or only those baked for an older scale. */
  function drop(staleOnly) {
    for (var k in cache) {
      if (staleOnly && cache[k].gen === gen) continue;
      release(cache[k].canvas);
      delete cache[k];
    }
  }
  /** true when no stale entry is left. Drops them once the scale has been stable for SETTLE_MS. */
  function settle() {
    if (cacheGen === gen) return true;
    if (now() < settleAt) return false;
    drop(true);
    cacheGen = gen;
    return true;
  }

  var Sprites = {
    STYLE: STYLE,
    PAL: PAL,
    art: art,
    MANIFEST: MANIFEST,
    ppu: 32,              // CSS px per u the cache is built for
    dpr: 1,               // device pixel ratio the cache is built for
    builds: 0,            // cache entries built since load (debug)
    missing: {},          // name -> true for every unknown name / variant somebody asked for
    placeholders: {},     // name -> true while a sprite is still a placeholder

    manifest: function (name) { return manifestByName[name] || null; },

    /**
     * register(name, draw, opts)
     *   draw(g, variant, def): paint in unit space, origin at the box's top-left.
     *   opts (all optional): { w, h, ax, ay, variants, outline, outlineW, pad,
     *                          glow: { color, r (u), strength 1..3 },
     *                          shadow: { rx, ry (u), dy (u, down from the anchor), alpha } }
     *   Fields not given come from MANIFEST. A name that is not in MANIFEST
     *   must give w and h.
     */
    register: function (name, draw, opts) {
      opts = opts || {};
      var m = manifestByName[name] || {};
      var def = {
        name: name,
        draw: draw,
        w: opts.w != null ? opts.w : m.w,
        h: opts.h != null ? opts.h : m.h,
        ax: opts.ax != null ? opts.ax : (m.ax != null ? m.ax : 0.5),
        ay: opts.ay != null ? opts.ay : (m.ay != null ? m.ay : 0.5),
        variants: opts.variants || m.variants || null,
        outline: opts.outline != null ? opts.outline : (m.outline != null ? m.outline : true),
        outlineW: opts.outlineW != null ? opts.outlineW : STYLE.outlineW,
        glow: opts.glow || null,
        shadow: opts.shadow || null,
        pad: 0
      };
      if (!(def.w > 0) || !(def.h > 0)) throw new Error('Sprites.register("' + name + '"): unknown size (not in MANIFEST and no w/h given)');
      var auto = 0.02 + (def.outline ? def.outlineW * 1.5 : 0) + (def.glow ? def.glow.r * 1.6 : 0);
      if (def.shadow) {
        // room for the whole baked shadow (drawn with radii x 1.25 around anchor + (dx, dy)) on all four sides
        var sh = def.shadow, cx = def.ax * def.w + (sh.dx || 0), cy = def.ay * def.h + (sh.dy || 0);
        var rx = sh.rx * 1.25, ry = sh.ry * 1.25;
        auto = Math.max(auto, 0.02 + rx - cx, 0.02 + cx + rx - def.w, 0.02 + ry - cy, 0.02 + cy + ry - def.h);
      }
      def.pad = Math.max(auto, opts.pad || 0);
      defs[name] = def;
      delete Sprites.placeholders[name];
      // drop stale cache entries of this name
      for (var k in cache) if (k.lastIndexOf(name + '|', 0) === 0) { release(cache[k].canvas); delete cache[k]; }
      return def;
    },

    has: function (name) { return !!defs[name]; },
    info: function (name) { return defs[name] || null; },
    list: function () { return Object.keys(defs); },

    /**
     * Tell the registry the current scale. ppu and dpr change at once (everything is drawn at the
     * right SIZE immediately: draw() divides by the scale an entry was baked at), but entries baked
     * for the old scale are only replaced after the scale has been stable for 150 ms. Dragging a
     * window edge therefore does not re-bake the scene on every resize event. Returns true when
     * the scale changed. Need sharp sprites this instant (contact sheet)? Call invalidate() after it.
     */
    setScale: function (ppu, dpr) {
      ppu = Math.max(1, ppu); dpr = Math.max(0.5, dpr || 1);
      if (Math.abs(ppu - Sprites.ppu) < 0.01 && Math.abs(dpr - Sprites.dpr) < 0.01) return false;
      Sprites.ppu = ppu; Sprites.dpr = dpr;
      gen++;
      settleAt = now() + SETTLE_MS;
      return true;
    },

    /** Drop every cached canvas NOW and free its memory (they rebuild lazily). */
    invalidate: function () { drop(false); cacheGen = gen; },

    /**
     * Build missing cache entries ahead of time so the first frame that needs
     * them does not hitch. budgetMs: stop after this long (default 8).
     * Returns the number of entries still unbuilt (call again next frame).
     */
    prewarm: function (budgetMs) {
      if (!settle()) return 1;                 // the scale is still changing: nothing is baked yet
      var t0 = now(), left = 0, names = Object.keys(defs);
      for (var i = 0; i < names.length; i++) {
        var def = defs[names[i]], vs = def.variants || [''];
        for (var v = 0; v < vs.length; v++) {
          if (cache[def.name + '|' + vs[v] + '|1']) continue;
          if (now() - t0 > (budgetMs == null ? 8 : budgetMs)) { left++; continue; }
          entry(def, vs[v], 1);
        }
      }
      return left;
    },

    /** The cached canvas of a sprite: { canvas, s, cw, ch, def }. For special uses (patterns, the contact sheet). */
    get: function (name, variant, level) {
      var def = defs[name];
      if (!def) return null;
      return entry(def, resolveVariant(def, variant), level || 1);
    },

    /**
     * draw(ctx, name, x, y, opts) — stamp a sprite with its anchor at (x, y).
     *   x, y   in the ctx's current coordinate units
     *   opts.variant  variant name (default: the first variant)
     *   opts.unit     ctx units per u (default Sprites.ppu, i.e. world scale when the
     *                 ctx is in CSS px). HUD: pass the size you want 1 u to be, in px.
     *   opts.scale    uniform scale (default 1)
     *   opts.sx, sy   squash / stretch factors (default 1)
     *   opts.rot      rotation in radians, clockwise
     *   opts.flip     true = mirror horizontally (art faces right; flip to face left)
     *   opts.alpha    0..1, multiplied into ctx.globalAlpha
     *   opts.hq       true = use a sharper cache entry when drawn much larger than
     *                 world scale (discovery pop, end card). Do not use on many objects.
     */
    draw: function (ctx, name, x, y, opts) {
      var def = defs[name];
      if (!def) { noteMissing(name); def = defs.missing; if (!def) return; }
      var o = opts || NO_OPTS;
      var variant = resolveVariant(def, o.variant);
      var unit = o.unit || Sprites.ppu;
      var scale = o.scale == null ? 1 : o.scale;
      var level = 1;
      if (o.hq) { var need = unit * scale / Sprites.ppu; level = need > 2.2 ? 4 : (need > 1.1 ? 2 : 1); }
      var e = entry(def, variant, level);
      var k = unit / e.s;                               // ctx units per cache pixel
      var dw = e.cw * k, dh = e.ch * k;
      var ox = (def.pad + def.ax * def.w) * unit, oy = (def.pad + def.ay * def.h) * unit;
      var a = o.alpha, prevAlpha = 1;
      if (a != null && a < 1) { if (a <= 0) return; prevAlpha = ctx.globalAlpha; ctx.globalAlpha = prevAlpha * a; }
      var sx = o.sx == null ? 1 : o.sx, sy = o.sy == null ? 1 : o.sy;
      if (!o.rot && !o.flip && sx === 1 && sy === 1) {
        if (scale === 1) {
          // fast path; snap to device pixels at world scale for crisp stamps
          var px = x - ox, py = y - oy;
          if (unit === Sprites.ppu) { var d = Sprites.dpr; px = Math.round(px * d) / d; py = Math.round(py * d) / d; }
          ctx.drawImage(e.canvas, px, py, dw, dh);
        } else {
          ctx.drawImage(e.canvas, x - ox * scale, y - oy * scale, dw * scale, dh * scale);
        }
      } else {
        ctx.save();
        ctx.translate(x, y);
        if (o.rot) ctx.rotate(o.rot);
        ctx.scale((o.flip ? -1 : 1) * scale * sx, scale * sy);
        ctx.drawImage(e.canvas, -ox, -oy, dw, dh);
        ctx.restore();
      }
      if (a != null && a < 1) ctx.globalAlpha = prevAlpha;
    },

    /**
     * Ground shadow under a moving thing: x, y = ground point in ctx units,
     * width in u, alpha 0..1 (fade it as the thing rises).
     */
    drawShadow: function (ctx, x, y, widthU, alpha, unit) {
      SH.scale = widthU; SH.alpha = alpha == null ? 1 : alpha; SH.unit = unit || 0;
      Sprites.draw(ctx, 'shadow', x, y, SH);
    },

    /**
     * paint(g, name, x, y, k, variant) — BAKE TIME ONLY, inside another sprite's draw function.
     * Runs the draw function of sprite `name` with its anchor at (x, y) of your unit space, scaled
     * by k (1 = its normal size), WITHOUT its outline, glow or shadow: your own sprite's bake then
     * puts ONE outline around everything. This is how a pad icon shows the real cat, a basket the
     * real fruit (CONTRACT E.1 rule 13). Resolved when YOUR sprite is baked, so it always shows the
     * owner's final art, whatever the file order. Returns false for an unknown name.
     * (To stamp the finished sprite including its outline use draw(g, name, x, y, { unit: k }).)
     */
    paint: function (g, name, x, y, k, variant) {
      var def = defs[name];
      if (!def) { noteMissing(name); return false; }
      if (paintDepth >= 4) { noteMissing(name + ' (paint nested too deep: does it paint itself?)'); return false; }
      k = k == null ? 1 : k;
      g.save();
      g.translate(x - def.ax * def.w * k, y - def.ay * def.h * k);
      g.scale(k, k);
      paintDepth++;
      try { def.draw(g, resolveVariant(def, variant), def); }
      catch (err) { noteMissing(name + ' (draw threw inside paint: ' + err.message + ')'); }
      paintDepth--;
      g.restore();
      return true;
    },

    /** Register a labelled placeholder for every MANIFEST sprite of one owner that has no art yet. */
    registerPlaceholders: function (owner) {
      for (var i = 0; i < MANIFEST.length; i++) {
        var m = MANIFEST[i];
        if (m.owner !== owner || defs[m.name]) continue;
        Sprites.register(m.name, placeholderDraw(m));
        Sprites.placeholders[m.name] = true;
      }
    },

    /** { entries, pixels } of the cache (debug overlay). */
    cacheStats: function () {
      var n = 0, px = 0;
      for (var k in cache) { n++; px += cache[k].cw * cache[k].ch; }
      return { entries: n, pixels: px };
    }
  };

  var NO_OPTS = {};
  function now() { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); }

  function noteMissing(what) {
    if (!Sprites.missing[what]) Sprites.missing[what] = true;
  }
  function resolveVariant(def, variant) {
    if (!def.variants) return '';
    if (variant == null) return def.variants[0];
    if (def.variants.indexOf(variant) < 0) { noteMissing(def.name + ':' + variant); return def.variants[0]; }
    return variant;
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  Sprites.makeCanvas = makeCanvas;

  function entry(def, variant, level) {
    var key = def.name + '|' + variant + '|' + level;
    var e = cache[key];
    // baked for an older scale: keep using it while the scale is still changing, replace it afterwards
    if (e && e.gen !== gen && settle()) e = null;
    if (!e) {
      if (baking[key]) {                        // a sprite that stamps itself (E.1 rule 13): draw nothing, say so
        noteMissing(def.name + ' (stamps itself)');
        return { canvas: makeCanvas(1, 1), s: 1, cw: 1, ch: 1, def: def, gen: gen };
      }
      baking[key] = true;
      try { e = cache[key] = bake(def, variant, level); } finally { delete baking[key]; }
      Sprites.builds++;
    }
    return e;
  }

  /** Copy of src where every visible pixel has the given colour (keeps alpha). */
  function silhouette(src, color) {
    var c = makeCanvas(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function bake(def, variant, level) {
    var bw = def.w + def.pad * 2, bh = def.h + def.pad * 2, side = Math.max(bw, bh);
    var s = Math.min(Sprites.ppu * Sprites.dpr, MAX_PPU);   // cache pixels per u at level 1
    if (side * s > MAX_SIDE) s = MAX_SIDE / side;
    if (level > 1) s = Math.max(s, Math.min(s * level, MAX_SIDE_HQ / side));   // hq: sharper, bounded, never coarser
    var cw = Math.max(1, Math.ceil(bw * s)), ch = Math.max(1, Math.ceil(bh * s));

    // 1. the artist's drawing
    var artC = makeCanvas(cw, ch), g = artC.getContext('2d');
    g.setTransform(s, 0, 0, s, def.pad * s, def.pad * s);
    g.lineJoin = 'round'; g.lineCap = 'round';
    try { def.draw(g, variant, def); }
    catch (err) {
      // a broken draw function must not take the game down: show a marker instead
      noteMissing(def.name + ' (draw threw: ' + err.message + ')');
      g.setTransform(s, 0, 0, s, def.pad * s, def.pad * s);
      g.fillStyle = '#ff00ff'; g.fillRect(0, 0, def.w, def.h);
    }
    if (!def.outline && !def.glow && !def.shadow) return { canvas: artC, s: s, cw: cw, ch: ch, def: def, gen: gen };

    // 2. compose: ground shadow -> glow -> outline -> art
    var out = makeCanvas(cw, ch), og = out.getContext('2d');
    if (def.shadow) {
      var sh = def.shadow;
      og.save();
      og.setTransform(s, 0, 0, s, def.pad * s, def.pad * s);
      art.soft(og, def.ax * def.w + (sh.dx || 0), def.ay * def.h + (sh.dy || 0), sh.rx * 1.25, sh.ry * 1.25, '#2e2416', sh.alpha == null ? 0.34 : sh.alpha);
      og.restore();
    }
    var gl = null, sil = null;
    if (def.glow) {
      gl = silhouette(artC, def.glow.color);
      og.save();
      og.shadowColor = def.glow.color;
      og.shadowBlur = def.glow.r * s;                    // bake time only
      for (var n = 0; n < (def.glow.strength || 2); n++) og.drawImage(gl, 0, 0);
      og.restore();
    }
    if (def.outline) {
      sil = silhouette(artC, STYLE.outline);
      var r = Math.max(1, def.outlineW * s);
      var steps = Math.max(8, Math.min(28, Math.ceil(r * 5)));
      for (var i = 0; i < steps; i++) {
        var a = i / steps * Math.PI * 2;
        og.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r);
      }
      if (r > 2.5) for (i = 0; i < steps; i++) {        // fill the ring for thick outlines
        a = (i + 0.5) / steps * Math.PI * 2;
        og.drawImage(sil, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
      }
    }
    og.drawImage(artC, 0, 0);
    // the temporary canvases are released at once instead of waiting for the garbage collector
    release(artC); if (gl) release(gl); if (sil) release(sil);
    return { canvas: out, s: s, cw: cw, ch: ch, def: def, gen: gen };
  }

  // ---- placeholders ----------------------------------------------------------
  function hashColor(name) {
    var h = 2166136261;
    for (var i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
    var hue = (h >>> 0) % 360;
    return 'hsl(' + hue + ',55%,62%)';
  }
  function placeholderDraw(m) {
    return function (g, variant, def) {
      var w = def.w, h = def.h, color = hashColor(m.name + (variant || ''));
      var fruitId = /^(?:fruit|sym)_(.+)$/.exec(m.name);
      if (fruitId && C.fruitIndex[fruitId[1]] != null) color = C.fruits[C.fruitIndex[fruitId[1]]].color;
      if (m.outline) {
        if (fruitId || /^(coin|padicon|icon|pad$|p_)/.test(m.name)) art.ellipse(g, w / 2, h / 2, w * 0.44, h * 0.44, 0);
        else art.rrect(g, w * 0.06, h * 0.06, w * 0.88, h * 0.88, Math.min(w, h) * 0.2);
        g.fillStyle = color; g.fill();
      } else {
        art.ellipse(g, w / 2, h / 2, w * 0.46, h * 0.46, 0);
        g.save(); g.globalAlpha = 0.5; g.fillStyle = color; g.fill(); g.restore();
      }
      // label (placeholders only; final art never uses text)
      var label = m.name.replace(/^(fruit|sym|padicon|icon|player|cust|cat)_/, '');
      if (variant) label += ':' + variant;
      g.save();
      var k = 100; g.scale(1 / k, 1 / k);
      var fs = Math.max(7, Math.min(16, w * k / Math.max(3, label.length) * 1.5));
      g.font = '600 ' + fs + 'px ' + STYLE.font; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(30,20,10,0.85)';
      g.fillText(label, w * k / 2, h * k / 2, w * k * 0.92);
      g.restore();
    };
  }

  // ---- sprites registered by the core ---------------------------------------
  Sprites.register('shadow', function (g, variant, def) {
    art.soft(g, def.w / 2, def.h / 2, def.w / 2, def.h / 2, '#2e2416', 0.42);
  }, { outline: false, pad: 0.01 });
  Sprites.register('missing', function (g, variant, def) {
    art.poly(g, [[def.w / 2, 0], [def.w, def.h / 2], [def.w / 2, def.h], [0, def.h / 2]]);
    g.fillStyle = '#ff00ff'; g.fill();
  }, { w: 0.5, h: 0.5, ax: 0.5, ay: 0.5, outline: false });

  FTS.Sprites = Sprites;

})(FTS);

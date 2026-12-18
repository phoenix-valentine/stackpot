/* ==========================================================================
 * src/sprites_fruit.js  —  the 16 fruits, their reel symbols, rarity decorations.
 * Owner: fruit artist.   Browser-only.
 *
 * Names, sizes and anchors: FTS.Sprites.MANIFEST (owner 'fruit') =
 * docs/CONTRACT.md section E. Style rules: section E.1, "House style".
 *   fruit_<id>   ground / stack / flight version, box = CONFIG.fruits[i].size
 *   sym_<id>     reel symbol version (0.72 u box)
 *   sym_frame    reel cell background per rarity, pips baked in
 *   sym_blur, pips, rarity_twinkle, rarity_halo, rarity_mote, rarity_rays
 *
 * HOW THE FRUIT ARE DRAWN
 *   Every fruit is ONE picture, drawn in a normalised 1 x 1 box (0,0 = top-left
 *   of the sprite box). fruit_<id> scales it to the fruit's size (0.62 u, the
 *   two Legendary 0.8 u), sym_<id> to the reel symbol box (0.72 u). On a phone
 *   the two are 20 and 23 px wide, so they are deliberately the same drawing:
 *   a reel symbol is matched to the fruit on the ground without thinking.
 *   Shade crescent and interior line widths are converted back to u, so both
 *   versions follow the house style numbers (STYLE.shadeShift, STYLE.lineW).
 *
 *   Each fruit is designed silhouette first, then value (it must be nameable
 *   in greyscale at 18 px), then colour. The one feature that carries each
 *   fruit is written above its function. Notes: docs/notes/art-fruit.md.
 *
 * RARITY (never colour alone, E.1 rule 9)
 *   The badge of a rarity is a pill in the rarity colour with 1-4 WHITE pips:
 *   baked as the footer of sym_frame and as the standalone 'pips' sprite.
 *   Common has no badge at all. Epic and Legendary cells also get a ray fan.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE, C = FTS.CONFIG;
  var TAU = Math.PI * 2;

  var STEM = PAL.woodDark;          // every stem
  var LEAF = PAL.leaf;              // every leaf

  // ===========================================================================
  // helpers (all coordinates in the normalised 1 x 1 fruit box)
  // ===========================================================================

  /** Drawing kit of one bake: context, scale and the house numbers converted to box units. */
  function kit(g, size) {
    return {
      g: g,
      size: size,                                             // u per box
      lw: ST.lineW / size,                                    // interior line width
      shift: [ST.shadeShift[0] / size, ST.shadeShift[1] / size]   // shade crescent offset
    };
  }
  /** House two-tone volume. shadeColor: optional tone of the crescent (a blush); mul: crescent size factor. */
  function vol(k, pathFn, color, shadeColor, mul) {
    var sh = k.shift;
    if (mul) sh = [sh[0] * mul, sh[1] * mul];
    A.shaded(k.g, pathFn, color, { shift: sh, shadeColor: shadeColor });
  }
  function blob(pts, tension) { return function (g) { A.blob(g, pts, tension); }; }
  function circ(cx, cy, r) { return function (g) { A.circle(g, cx, cy, r); }; }
  function ell(cx, cy, rx, ry, rot) { return function (g) { A.ellipse(g, cx, cy, rx, ry, rot); }; }
  /** The one highlight of a glossy fruit (upper left). */
  function shine(k, cx, cy, rx, ry, rot, alpha) { A.shine(k.g, cx, cy, rx, ry, rot == null ? -0.7 : rot, alpha); }
  /** A chunky stem: a round-capped stroke from (x0, y0) over the control point to (x1, y1). */
  function stem(k, x0, y0, cx, cy, x1, y1, w, color) {
    var g = k.g;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1);
    g.strokeStyle = color || STEM; g.lineWidth = w || 0.085; g.lineCap = 'round'; g.stroke();
  }
  /** A two-tone leaf growing from (x, y) along rot, edged with an interior line where it lies on the fruit. */
  function leaf(k, x, y, len, wid, rot, color, edge) {
    vol(k, function (g) { A.leaf(g, x, y, len, wid, rot); }, color || LEAF);
    if (edge) A.stroke(k.g, function (g) { A.leaf(g, x, y, len, wid, rot); }, ST.line, k.lw);
  }
  /** Interior line (crease, seam): quadratic from a over c to b. w = width factor. */
  function crease(k, a, c, b, w, color) { A.curve(k.g, a, c, b, color || ST.line, (w || 1) * k.lw); }
  function dots(k, pts, r, color) {
    var g = k.g;
    g.fillStyle = color;
    for (var i = 0; i < pts.length; i++) { A.circle(g, pts[i][0], pts[i][1], r); g.fill(); }
  }
  /** Run fn with everything rotated by rot around (cx, cy): a tilt gives a fruit its attitude. */
  function tilted(k, cx, cy, rot, fn) {
    var g = k.g;
    g.save(); g.translate(cx, cy); g.rotate(rot); g.translate(-cx, -cy);
    fn();
    g.restore();
  }
  /** Points scaled by f around (cx, cy): an inner copy of a shape (flesh inside a skin). */
  function inset(pts, cx, cy, f) {
    var out = [];
    for (var i = 0; i < pts.length; i++) out.push([cx + (pts[i][0] - cx) * f, cy + (pts[i][1] - cy) * f]);
    return out;
  }

  // ===========================================================================
  // the 16 fruits
  // ===========================================================================
  var FRUIT = {};

  // APPLE — red heart-round body with a deep top dimple, a stem and ONE leaf to the right.
  FRUIT.apple = function (k, col) {
    var body = [[0.50, 0.31], [0.66, 0.22], [0.86, 0.34], [0.91, 0.57], [0.78, 0.83], [0.61, 0.93],
                [0.50, 0.90], [0.39, 0.93], [0.22, 0.83], [0.09, 0.57], [0.14, 0.34], [0.34, 0.22]];
    stem(k, 0.50, 0.34, 0.50, 0.18, 0.56, 0.07, 0.085);
    leaf(k, 0.55, 0.20, 0.36, 0.13, -0.32);
    vol(k, blob(body), col);
    shine(k, 0.30, 0.42, 0.10, 0.06);
  };

  // PEAR — light green bell: small head on a wide bottom, leaning stem, no leaf.
  FRUIT.pear = function (k, col) {
    var body = [[0.47, 0.15], [0.58, 0.19], [0.64, 0.34], [0.78, 0.52], [0.86, 0.72], [0.74, 0.91],
                [0.50, 0.96], [0.26, 0.91], [0.14, 0.72], [0.21, 0.52], [0.33, 0.34], [0.37, 0.19]];
    stem(k, 0.48, 0.19, 0.50, 0.08, 0.58, 0.03, 0.085);
    vol(k, blob(body), col, A.mix(col, '#6f9a2e', 0.45));
    dots(k, [[0.58, 0.62], [0.42, 0.78], [0.63, 0.81]], 0.026, A.mix(col, '#6f9a2e', 0.6));
    shine(k, 0.34, 0.55, 0.075, 0.11, 0.35);
  };

  // ORANGE — a perfect ball, nothing sticking out: green navel button and pores.
  FRUIT.orange = function (k, col) {
    vol(k, circ(0.50, 0.53, 0.43), col);
    dots(k, [[0.63, 0.48], [0.74, 0.64], [0.56, 0.70], [0.40, 0.62], [0.47, 0.84], [0.66, 0.82]], 0.027, A.shade(col, 0.22));
    A.flat(k.g, function (g) { A.star(g, 0.52, 0.185, 0.085, 0.045, 5, 0.2); }, PAL.leafDark);
    shine(k, 0.30, 0.37, 0.10, 0.06);
  };

  // PLUM — deep purple egg tilted to the right, long seam line, thin stem.
  FRUIT.plum = function (k, col) {
    var body = [[0.50, 0.14], [0.72, 0.22], [0.86, 0.48], [0.80, 0.76], [0.64, 0.93], [0.50, 0.97],
                [0.36, 0.93], [0.20, 0.76], [0.14, 0.48], [0.28, 0.22]];
    stem(k, 0.62, 0.20, 0.64, 0.08, 0.74, 0.03, 0.075);
    tilted(k, 0.5, 0.56, 0.32, function () {
      vol(k, blob(body), col);
      crease(k, [0.53, 0.17], [0.68, 0.55], [0.53, 0.93], 1.2, A.alpha('#24103f', 0.55));
    });
    shine(k, 0.36, 0.38, 0.10, 0.06, -0.5);
  };

  // LEMON — bright yellow spindle with a nipple at BOTH ends, tilted.
  FRUIT.lemon = function (k, col) {
    function path(g) {
      g.beginPath();
      g.moveTo(-0.47, 0.00);
      g.bezierCurveTo(-0.45, -0.07, -0.38, -0.06, -0.33, -0.12);
      g.bezierCurveTo(-0.24, -0.25, -0.12, -0.30, 0.01, -0.30);
      g.bezierCurveTo(0.15, -0.30, 0.27, -0.23, 0.33, -0.12);
      g.bezierCurveTo(0.38, -0.06, 0.45, -0.07, 0.47, 0.00);
      g.bezierCurveTo(0.45, 0.07, 0.38, 0.06, 0.33, 0.12);
      g.bezierCurveTo(0.27, 0.24, 0.14, 0.30, 0.00, 0.30);
      g.bezierCurveTo(-0.14, 0.30, -0.26, 0.24, -0.33, 0.12);
      g.bezierCurveTo(-0.38, 0.06, -0.45, 0.07, -0.47, 0.00);
      g.closePath();
    }
    var g = k.g;
    g.save(); g.translate(0.5, 0.52); g.rotate(-0.42);
    vol(k, path, col, A.mix(col, '#e0a21a', 0.55));
    A.flat(g, ell(0.445, 0.0, 0.035, 0.05, 0), PAL.leafDark);
    dots(k, [[0.08, 0.14], [0.22, 0.05], [-0.06, 0.18], [0.16, -0.08]], 0.025, A.mix(col, '#e0a21a', 0.7));
    g.restore();
    shine(k, 0.33, 0.42, 0.10, 0.055, -0.55);
  };

  // PEACH — pale pink-orange heart with a pointed bottom, rosy cheek, the crease, a leaf to the LEFT.
  FRUIT.peach = function (k, col) {
    var body = [[0.50, 0.29], [0.67, 0.21], [0.87, 0.34], [0.91, 0.57], [0.76, 0.82], [0.50, 0.96],
                [0.24, 0.82], [0.09, 0.57], [0.13, 0.34], [0.33, 0.21]];
    stem(k, 0.50, 0.32, 0.50, 0.22, 0.52, 0.14, 0.08);
    leaf(k, 0.50, 0.24, 0.38, 0.14, -2.72);
    vol(k, blob(body), col, '#f4776f', 1.9);
    crease(k, [0.50, 0.30], [0.66, 0.52], [0.53, 0.80], 1.25, A.alpha('#a8323c', 0.6));
    shine(k, 0.29, 0.43, 0.10, 0.06);
  };

  // MANGO — golden kidney: round back, flat belly, a beak at the lower left, orange-red blush.
  FRUIT.mango = function (k, col) {
    var body = [[0.52, 0.11], [0.73, 0.15], [0.88, 0.32], [0.91, 0.55], [0.79, 0.78], [0.57, 0.92],
                [0.34, 0.96], [0.17, 0.89], [0.12, 0.73], [0.21, 0.55], [0.26, 0.36], [0.35, 0.18]];
    stem(k, 0.55, 0.15, 0.55, 0.08, 0.50, 0.03, 0.085);
    vol(k, blob(body), col, '#f26a32', 2.2);
    shine(k, 0.40, 0.34, 0.10, 0.06, -0.6);
  };

  // AVOCADO — cut in half: dark green pebbled skin, pale flesh, a big brown pit.
  FRUIT.avocado = function (k, col) {
    var skin = [[0.50, 0.05], [0.63, 0.11], [0.70, 0.30], [0.84, 0.52], [0.87, 0.73], [0.73, 0.92],
                [0.50, 0.97], [0.27, 0.92], [0.13, 0.73], [0.16, 0.52], [0.30, 0.30], [0.37, 0.11]];
    tilted(k, 0.5, 0.52, 0.22, function () {
      vol(k, blob(skin), col);
      dots(k, [[0.80, 0.60], [0.79, 0.80], [0.66, 0.91], [0.71, 0.40]], 0.022, A.tint(col, 0.3));
      A.flat(k.g, blob(inset(skin, 0.46, 0.49, 0.84)), '#b7d55c');
      A.flat(k.g, blob(inset(skin, 0.455, 0.50, 0.69)), '#eaee9c');
      vol(k, circ(0.465, 0.665, 0.165), '#9a5a2e');
      shine(k, 0.415, 0.615, 0.05, 0.035, -0.6, 0.5);
    });
  };

  // POMEGRANATE — crimson, slightly squared ball wearing a flared three-point crown.
  FRUIT.pomegranate = function (k, col) {
    var body = [[0.50, 0.26], [0.74, 0.30], [0.90, 0.48], [0.89, 0.72], [0.74, 0.91], [0.50, 0.96],
                [0.26, 0.91], [0.11, 0.72], [0.10, 0.48], [0.26, 0.30]];
    var crown = [[0.37, 0.32], [0.29, 0.08], [0.42, 0.17], [0.50, 0.05], [0.58, 0.17], [0.71, 0.08], [0.63, 0.32]];
    tilted(k, 0.5, 0.58, 0.10, function () {
      var g = k.g;
      A.poly(g, crown);
      g.fillStyle = col; g.fill();
      g.strokeStyle = col; g.lineWidth = 0.05; g.lineJoin = 'round'; g.stroke();
      // the dark inside of the crown
      A.flat(g, function (g) { A.poly(g, [[0.41, 0.31], [0.43, 0.21], [0.50, 0.13], [0.57, 0.21], [0.59, 0.31]]); }, A.shade(col, 0.42));
      vol(k, blob(body), col);
    });
    shine(k, 0.31, 0.47, 0.10, 0.06);
  };

  // PERSIMMON — squat orange tomato shape under a big dark-green four-leaf calyx.
  FRUIT.persimmon = function (k, col) {
    var body = [[0.50, 0.30], [0.73, 0.32], [0.90, 0.48], [0.91, 0.70], [0.77, 0.89], [0.50, 0.94],
                [0.23, 0.89], [0.09, 0.70], [0.10, 0.48], [0.27, 0.32]];
    var cal = '#3f8a3a';
    vol(k, blob(body), col);
    shine(k, 0.25, 0.60, 0.09, 0.055);
    leaf(k, 0.50, 0.33, 0.24, 0.12, -Math.PI / 2, cal, false);        // back leaf, standing up
    leaf(k, 0.52, 0.34, 0.42, 0.15, Math.PI - 0.30, cal, true);       // left
    leaf(k, 0.48, 0.34, 0.42, 0.15, 0.30, cal, true);                 // right
    leaf(k, 0.50, 0.31, 0.30, 0.15, Math.PI / 2, cal, true);          // front
    A.flat(k.g, circ(0.50, 0.335, 0.055), STEM);
  };

  // FIG — purple onion-bulb: narrow green neck on a very fat bottom, pale streaks.
  FRUIT.fig = function (k, col) {
    var body = [[0.47, 0.10], [0.58, 0.14], [0.63, 0.30], [0.80, 0.48], [0.89, 0.70], [0.76, 0.90],
                [0.50, 0.96], [0.24, 0.90], [0.11, 0.70], [0.20, 0.48], [0.36, 0.30], [0.38, 0.14]];
    var g = k.g, streak = A.mix(col, '#e9b6d8', 0.45);
    stem(k, 0.47, 0.14, 0.45, 0.07, 0.40, 0.03, 0.09);
    vol(k, blob(body), col);
    g.save();
    A.blob(g, body); g.clip();
    A.flat(g, ell(0.48, 0.10, 0.16, 0.12, 0), '#a9bd55');
    g.restore();
    crease(k, [0.41, 0.36], [0.25, 0.55], [0.30, 0.80], 1.3, streak);
    crease(k, [0.50, 0.38], [0.49, 0.60], [0.50, 0.86], 1.3, streak);
    crease(k, [0.59, 0.36], [0.74, 0.55], [0.70, 0.80], 1.3, streak);
    dots(k, [[0.50, 0.915]], 0.026, A.shade(col, 0.4));           // the eye of the fig
    shine(k, 0.29, 0.60, 0.07, 0.05, -0.9);
  };

  // STARFRUIT — the star-shaped slice: five fat points, darker rind, seeds around the centre.
  FRUIT.starfruit = function (k, col) {
    var g = k.g, cx = 0.50, cy = 0.535, rind = '#d9a91f';
    function star(R, r, round) {
      return function (g) { A.star(g, cx, cy, R, r, 5, 0); g.lineWidth = round; g.lineJoin = 'round'; };
    }
    // rind (rounded by a same-colour stroke), then the face
    g.save();
    star(0.425, 0.22, 0.10)(g); g.strokeStyle = A.shade(rind, 0.2); g.stroke(); g.fillStyle = A.shade(rind, 0.2); g.fill();
    g.restore();
    g.save();
    g.translate(k.shift[0] * 0.55, k.shift[1] * 0.55);
    star(0.415, 0.215, 0.09)(g); g.strokeStyle = rind; g.stroke(); g.fillStyle = rind; g.fill();
    star(0.36, 0.185, 0.05)(g); g.strokeStyle = col; g.stroke(); g.fillStyle = col; g.fill();
    A.flat(g, function (g) { A.star(g, cx, cy, 0.20, 0.085, 5, 0); }, '#fff6b0');
    g.fillStyle = '#9a6a24';
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * TAU / 5;
      A.ellipse(g, cx + Math.cos(a) * 0.125, cy + Math.sin(a) * 0.125, 0.04, 0.026, a); g.fill();
    }
    g.restore();
    shine(k, 0.30, 0.43, 0.065, 0.035, -0.35);
  };

  // MANGOSTEEN — almost black ball with a pale green clover cap and a fat stem.
  FRUIT.mangosteen = function (k, col) {
    var cap = '#a6d25a';
    stem(k, 0.50, 0.30, 0.50, 0.16, 0.53, 0.07, 0.12, '#7d9a3c');
    vol(k, circ(0.50, 0.61, 0.375), col);
    shine(k, 0.31, 0.56, 0.085, 0.05, -0.7, 0.45);
    vol(k, ell(0.33, 0.335, 0.155, 0.105, -0.35), cap);
    vol(k, ell(0.67, 0.335, 0.155, 0.105, 0.35), cap);
    vol(k, ell(0.50, 0.385, 0.135, 0.105, 0), cap);
    A.flat(k.g, circ(0.505, 0.285, 0.07), '#7d9a3c');
  };

  // SUGAR APPLE — pale green knobbly ball: every scale is a round bump, also on the outline.
  FRUIT.sugarApple = function (k, col) {
    var g = k.g, cx = 0.50, cy = 0.56, i, a, t, dark = A.mix(col, '#2f6b35', 0.62), bumps = [[cx, cy + 0.02]];
    for (i = 0; i < 6; i++) { a = i * TAU / 6 + 0.52; bumps.push([cx + Math.cos(a) * 0.165, cy + 0.01 + Math.sin(a) * 0.16]); }
    for (i = 0; i < 11; i++) {                                // outer ring, drawn in toward the bottom: a heart
      a = i * TAU / 11 - Math.PI / 2; t = Math.max(0, Math.sin(a));
      bumps.push([cx + Math.cos(a) * 0.32 * (1 - 0.16 * t), cy + 0.01 + Math.sin(a) * (0.295 + 0.035 * t)]);
    }
    stem(k, 0.50, 0.26, 0.50, 0.12, 0.55, 0.05, 0.10);
    // footprint: the dark grooves and the bumpy silhouette
    g.fillStyle = dark;
    A.ellipse(g, cx, cy + 0.02, 0.30, 0.30, 0); g.fill();
    for (i = 7; i < bumps.length; i++) { A.circle(g, bumps[i][0], bumps[i][1], 0.105); g.fill(); }
    // the lit top of every scale (paler and mintier than the grass it lies on)
    g.fillStyle = A.mix(col, '#eafbe0', 0.4);
    for (i = 0; i < bumps.length; i++) { A.circle(g, bumps[i][0] + k.shift[0] * 0.35, bumps[i][1] + k.shift[1] * 0.35, 0.082); g.fill(); }
    shine(k, 0.315, 0.31, 0.042, 0.028, -0.7, 0.55);
  };

  // DURIAN — khaki mace: big sharp spikes all around the outline and pyramids on the face.
  FRUIT.durian = function (k, col) {
    var g = k.g, cx = 0.50, cy = 0.57, N = 11, pts = [], i, a;
    for (i = 0; i < N; i++) {
      a = -Math.PI / 2 + (i + 0.5) * TAU / N;
      pts.push([cx + Math.cos(a - Math.PI / N) * 0.32, cy + Math.sin(a - Math.PI / N) * 0.295]);
      pts.push([cx + Math.cos(a) * 0.46, cy + Math.sin(a) * 0.40]);
    }
    stem(k, 0.50, 0.26, 0.50, 0.12, 0.54, 0.05, 0.11);
    vol(k, function (g) { A.poly(g, pts); }, col, A.mix(col, '#5c6a1e', 0.5));
    // pyramids: lit left face, dark right face
    var sp = [[0.50, 0.40], [0.33, 0.50], [0.67, 0.50], [0.50, 0.60], [0.36, 0.70], [0.64, 0.70], [0.50, 0.80]];
    for (i = 0; i < sp.length; i++) {
      var x = sp[i][0], y = sp[i][1];
      A.flat(g, function (g) { A.poly(g, [[x, y - 0.085], [x + 0.075, y + 0.045], [x, y + 0.045]]); }, A.mix(col, '#5c6a1e', 0.62));
      A.flat(g, function (g) { A.poly(g, [[x, y - 0.085], [x, y + 0.045], [x - 0.075, y + 0.045]]); }, A.tint(col, 0.45));
    }
  };

  // JACKFRUIT — the long one: a big green oblong lying on the diagonal, studded all over.
  FRUIT.jackfruit = function (k, col) {
    var g = k.g, i, j;
    var body = [[0.00, -0.43], [0.19, -0.37], [0.28, -0.15], [0.30, 0.11], [0.24, 0.34], [0.00, 0.44],
                [-0.24, 0.34], [-0.30, 0.11], [-0.28, -0.15], [-0.19, -0.37]];
    g.save(); g.translate(0.5, 0.535); g.rotate(0.62);
    leaf(k, -0.01, -0.42, 0.29, 0.11, Math.PI + 0.05, PAL.leafDark);
    stem(k, 0.0, -0.40, 0.0, -0.47, -0.03, -0.51, 0.12);
    vol(k, blob(body), col, A.mix(col, '#3f6a22', 0.55));
    g.save();
    A.blob(g, body); g.clip();
    g.fillStyle = A.mix(col, '#3f6a22', 0.62);
    for (j = -3; j <= 3; j++) for (i = -2; i <= 2; i++) {
      A.circle(g, i * 0.13 + (j & 1 ? 0.065 : 0), j * 0.118, 0.032); g.fill();
    }
    g.restore();
    g.restore();
    shine(k, 0.40, 0.33, 0.09, 0.045, 0.62 - Math.PI / 2 + 0.25);
  };

  // ---- registration: one drawing, two sizes ----------------------------------
  // A reel symbol sits SYM_LIFT higher in its box than the ground fruit: the foot of a reel cell
  // carries the rarity badge (sym_frame), and no fruit, outline included, may reach the pips.
  var SYM_LIFT = 0.035;             // u
  function registerFruit(f) {
    var fn = FRUIT[f.id];
    function drawAt(lift) {
      return function (g, variant, def) {
        g.save();
        g.translate(0, -lift);
        g.scale(def.w, def.h);
        fn(kit(g, def.w), f.color);
        g.restore();
      };
    }
    SP.register('fruit_' + f.id, drawAt(0));
    SP.register('sym_' + f.id, drawAt(SYM_LIFT), { pad: 0.11 });   // a lifted stem tip overshoots the box top by up to 0.05 u
  }
  for (var fi = 0; fi < C.fruits.length; fi++) if (FRUIT[C.fruits[fi].id]) registerFruit(C.fruits[fi]);

  // ===========================================================================
  // rarity: the badge (pill + white pips), reel cell, twinkle, halo, mote, rays
  // ===========================================================================
  function rarityIndex(variant) {
    for (var i = 0; i < C.rarities.length; i++) if (C.rarities[i].id === variant) return i;
    return 0;
  }
  /** Deeper version of a rarity colour: the badge plate (white pips must stand out on it). */
  function badgeColor(ri) { return A.mix(PAL.rarity[ri], '#3b2a1e', ri === 4 ? 0.12 : 0.06); }

  /** n white pips centred on (cx, cy), spaced dx apart, radius r. */
  function pipRow(g, n, cx, cy, dx, r) {
    for (var i = 0; i < n; i++) {
      A.circle(g, cx + (i - (n - 1) / 2) * dx, cy, r);
      g.fillStyle = '#ffffff'; g.fill();
    }
  }
  /** Fan of n wedges around (cx, cy), radius r: every second sector filled. */
  function fan(g, cx, cy, r, n, rot, widthFrac) {
    g.beginPath();
    for (var i = 0; i < n; i++) {
      var a = rot + i * TAU / n, h = TAU / n * (widthFrac == null ? 0.5 : widthFrac) / 2;
      g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - h) * r, cy + Math.sin(a - h) * r);
      g.lineTo(cx + Math.cos(a + h) * r, cy + Math.sin(a + h) * r); g.closePath();
    }
  }

  // sym_frame — one cell of the reel strip (0.84 x 1): paper tinted with the rarity colour;
  // Epic and Legendary add a ray fan; every rarity above Common carries its badge as a footer.
  SP.register('sym_frame', function (g, variant, def) {
    var ri = rarityIndex(variant), col = PAL.rarity[ri], w = def.w, h = def.h;
    var paper = A.mix(PAL.cream, col, [0.10, 0.20, 0.20, 0.22, 0.30][ri]);
    var bandY = 0.85;
    g.fillStyle = paper; g.fillRect(0, 0, w, h);
    if (ri >= 3) {
      g.save();
      g.beginPath(); g.rect(0, 0, w, h); g.clip();
      fan(g, w / 2, 0.47, 1.0, ri === 4 ? 12 : 8, -Math.PI / 2, 0.5);
      g.fillStyle = A.mix(PAL.cream, col, ri === 4 ? 0.52 : 0.38); g.fill();
      A.circle(g, w / 2, 0.47, 0.20); g.fillStyle = paper; g.fill();
      g.restore();
    }
    if (ri === 2) {                                           // Rare: a plain spotlight disc
      A.circle(g, w / 2, 0.45, 0.37); g.fillStyle = A.mix(PAL.cream, col, 0.07); g.fill();
    }
    // strip seams
    g.fillStyle = A.mix(paper, '#3b2a1e', 0.16);
    g.fillRect(0, 0, w, 0.02);
    if (ri > 0) {
      g.fillStyle = badgeColor(ri); g.fillRect(0, bandY, w, h - bandY);
      g.fillStyle = A.mix(badgeColor(ri), '#3b2a1e', 0.28); g.fillRect(0, bandY, w, 0.02);
      pipRow(g, C.rarities[ri].pips, w / 2, 0.924, 0.15, 0.048);
    } else {
      g.fillStyle = A.mix(paper, '#3b2a1e', 0.16);
      g.fillRect(0, h - 0.02, w, 0.02);
    }
  });

  // sym_blur — streaks over a fast reel (drawn over the cell, so it is translucent).
  SP.register('sym_blur', function (g, variant, def) {
    var w = def.w, h = def.h, i;
    g.fillStyle = A.alpha(PAL.cream, 0.42); g.fillRect(0, 0, w, h);
    var xs = [0.07, 0.19, 0.30, 0.43, 0.55, 0.66, 0.77], ws = [0.06, 0.09, 0.05, 0.10, 0.06, 0.08, 0.05];
    var tone = ['#ffffff', '#7a5a3a', '#ffffff', '#ffffff', '#7a5a3a', '#ffffff', '#7a5a3a'];
    var al = [0.75, 0.16, 0.6, 0.8, 0.14, 0.7, 0.16], y0 = [0.0, 0.1, 0.25, 0.0, 0.0, 0.15, 0.3], y1 = [0.8, 1.0, 1.0, 1.0, 0.7, 0.95, 1.0];
    for (i = 0; i < xs.length; i++) {
      var gr = g.createLinearGradient(0, y0[i] * h, 0, y1[i] * h);
      gr.addColorStop(0, A.alpha(tone[i], 0)); gr.addColorStop(0.3, A.alpha(tone[i], al[i]));
      gr.addColorStop(0.7, A.alpha(tone[i], al[i])); gr.addColorStop(1, A.alpha(tone[i], 0));
      g.fillStyle = gr;
      A.rrect(g, xs[i] - ws[i] / 2, y0[i] * h, ws[i], (y1[i] - y0[i]) * h, ws[i] / 2); g.fill();
    }
  });

  // pips — the badge alone (discovery pop): a pill in the rarity colour holding 1-4 white pips.
  SP.register('pips', function (g, variant, def) {
    var ri = rarityIndex(variant), n = C.rarities[ri].pips;
    if (!n) return;                                           // Common: nothing
    var dx = 0.2, pw = (n - 1) * dx + 0.24, ph = 0.2, x = (def.w - pw) / 2, y = (def.h - ph) / 2;
    A.shaded(g, function (g) { A.rrect(g, x, y, pw, ph, ph / 2); }, badgeColor(ri), { shift: [-0.02, -0.03] });
    pipRow(g, n, def.w / 2, def.h / 2, dx, 0.058);
  });

  // rarity_twinkle — four-point white sparkle in a breath of blue (Rare).
  SP.register('rarity_twinkle', function (g, variant, def) {
    var c = def.w / 2;
    A.soft(g, c, c, c, c, PAL.rarity[2], 0.55);
    A.flat(g, function (g) { A.star(g, c, c, 0.165, 0.042, 4, 0); }, A.mix(PAL.rarity[2], '#ffffff', 0.55));
    A.flat(g, function (g) { A.star(g, c, c, 0.145, 0.03, 4, 0); }, '#ffffff');
    A.flat(g, function (g) { A.star(g, c, c, 0.06, 0.02, 4, Math.PI / 4); }, '#ffffff');
  });

  // rarity_halo — glow under Epic and Legendary fruit. The fruit covers the middle, so the
  // glow keeps its strength out to the rim of the fruit and only then falls off.
  SP.register('rarity_halo', function (g, variant, def) {
    var leg = variant === 'legendary', c = def.w / 2, col = PAL.rarity[leg ? 4 : 3];
    var light = A.mix(col, '#ffffff', leg ? 0.55 : 0.5);
    var gr = g.createRadialGradient(c, c, 0, c, c, c);
    // rim = where the fruit's own outline ends (fraction of the halo radius). Inside it the glow is
    // hidden by its fruit, so it is kept weak there: a halo that lands on a NEIGHBOUR must not blot it out.
    var rim = leg ? 0.72 : 0.56;
    gr.addColorStop(0, A.alpha(light, 0.3));
    gr.addColorStop(rim * 0.7, A.alpha(light, 0.45));
    gr.addColorStop(rim, A.alpha(light, 0.85));
    gr.addColorStop(rim + (1 - rim) * 0.42, A.alpha(col, 0.6));
    gr.addColorStop(1, A.alpha(col, 0));
    g.fillStyle = gr;
    A.circle(g, c, c, c); g.fill();
  });

  // rarity_mote — small golden mote with a white-hot heart (orbits Legendary fruit).
  SP.register('rarity_mote', function (g, variant, def) {
    var c = def.w / 2;
    A.soft(g, c, c, c, c, PAL.gold, 0.9);
    A.flat(g, circ(c, c, 0.046), PAL.goldLight);
    A.flat(g, circ(c - 0.008, c - 0.01, 0.022), '#ffffff');
  });

  // rarity_rays — burst behind the discovery pop. More and longer rays with every rarity.
  SP.register('rarity_rays', function (g, variant, def) {
    var ri = rarityIndex(variant), c = def.w / 2, col = PAL.rarity[ri];
    var n = [8, 10, 12, 14, 16][ri], light = A.mix(col, '#fffbe8', 0.62);
    function grad(r, a) {
      var gr = g.createRadialGradient(c, c, 0, c, c, r);
      gr.addColorStop(0, A.alpha(light, a)); gr.addColorStop(0.72, A.alpha(light, a)); gr.addColorStop(1, A.alpha(light, 0));
      return gr;
    }
    // a breath of the rarity colour behind everything
    A.soft(g, c, c, c * 0.98, c * 0.98, col, 0.5);
    // long rays, then (Rare and up) short rays between them
    fan(g, c, c, c, n, -Math.PI / 2, 0.46);
    g.fillStyle = grad(c, 0.95); g.fill();
    if (ri >= 2) {
      fan(g, c, c, c * 0.78, n, -Math.PI / 2 + Math.PI / n, 0.3);
      g.fillStyle = grad(c * 0.78, 0.7); g.fill();
    }
    // bright heart so the fruit sits in light
    A.soft(g, c, c, c * 0.6, c * 0.6, '#fffbe8', 0.9);
  });

  SP.registerPlaceholders('fruit');

})(FTS);

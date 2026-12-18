/* ==========================================================================
 * src/sprites_world.js  —  the tree, the slot machine in its trunk, the fruit
 *                          stand, the cat house, ground markings, scenery.
 * Owner: world artist.   Browser-only.
 *
 * Names, sizes, anchors, variants: FTS.Sprites.MANIFEST (owner 'world') =
 * docs/CONTRACT.md section E. Style rules: section E.1, "House style".
 * Notes and contact-sheet observations: docs/notes/art-world.md.
 *
 * WHAT LINES UP WITH THE LAYOUT (all read from CONFIG.layout, never typed in)
 *   machine    its three transparent openings are exactly the reel cells
 *              (layout.tree.reels, reelCell); the bulb points layout.tree.lightPos
 *              lie in the middle of a plain channel of the rim
 *   trunk      dark recess behind layout.tree.reelWindow; a metal boss under the
 *              lever pivot (layout.tree.lever.pivot)
 *   canopy_*   its lower edge stays ABOVE the reel window between the machine's
 *              sides (the reels are drawn before the canopy) and is hidden
 *              behind the machine's top rim; it covers the fruit zone ellipse
 *   lever      hub at the anchor, knob centre lever.length above it
 *   stool      seat top look.attach.stool.seat above the anchor
 *   stand_N    the table surfaces carry the crates of layout.stand.sizes[N]
 *   coin_mat   the woven field is the mat rectangle; spin_spot ring radius is
 *              layout.spinSpot.r; delivery_mark is the delivery zone
 *
 * HOW IT IS DRAWN
 *   Fills only: the registry bakes the outline (E.1 rule 1). Every volume is a
 *   base colour plus one darker crescent on the lower right (A.shaded). Wood
 *   and cloth are matte; only the lever knob, the bulbs, the gems and gold get
 *   a highlight. Scenery goes through A.scenery and has no outline.
 *   Draw functions run once per bake, never per frame.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE, C = FTS.CONFIG;
  var L = C.layout, T = L.tree, S = L.stand;
  var PI = Math.PI, TAU = Math.PI * 2;

  // ---- colours of this file (PAL where one fits) --------------------------------
  var WOOD = PAL.wood, WOOD_D = PAL.woodDark, WOOD_L = PAL.woodLight;
  var HOLLOW = '#4a2f20';            // inside of dark things: recess, crate, door
  var CLOTH_R = PAL.red, CLOTH_W = PAL.cream;
  var GOLD = PAL.gold, GOLD_D = PAL.goldDark, GOLD_L = PAL.goldLight;
  var MACHINE_RED = '#e8434a';
  var BIG = [-0.075, -0.09];         // shade crescent offset of big volumes (trunk, roofs, table tops)
  var MID = [-0.055, -0.065];        // ... of mid-size volumes

  // ===========================================================================
  // helpers
  // ===========================================================================

  /** Small deterministic generator: the same leaves at every bake. */
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function sgn(v) { return v < 0 ? -1 : 1; }

  /** Adds a rounded rectangle SUBPATH (no beginPath). ccw = true winds it the other way: a hole. */
  function rr(g, x, y, w, h, r, ccw) {
    r = Math.min(r || 0, w / 2, h / 2);
    if (!ccw) {
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r);
      g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r);
      g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r);
      g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r);
    } else {
      g.moveTo(x + r, y); g.arcTo(x, y, x, y + r, r);
      g.lineTo(x, y + h - r); g.arcTo(x, y + h, x + r, y + h, r);
      g.lineTo(x + w - r, y + h); g.arcTo(x + w, y + h, x + w, y + h - r, r);
      g.lineTo(x + w, y + r); g.arcTo(x + w, y, x + w - r, y, r);
    }
    g.closePath();
  }
  function rrect(x, y, w, h, r) { return function (g) { g.beginPath(); rr(g, x, y, w, h, r); }; }
  function circ(cx, cy, r) { return function (g) { A.circle(g, cx, cy, r); }; }
  function ell(cx, cy, rx, ry, rot) { return function (g) { A.ellipse(g, cx, cy, rx, ry, rot); }; }
  function blob(pts, tension) { return function (g) { A.blob(g, pts, tension); }; }
  function poly(pts) { return function (g) { A.poly(g, pts); }; }
  /** Union of circles [[x, y, r], ...] as one path. */
  function lobes(list) {
    return function (g) {
      g.beginPath();
      for (var i = 0; i < list.length; i++) { g.moveTo(list[i][0] + list[i][2], list[i][1]); g.arc(list[i][0], list[i][1], list[i][2], 0, TAU); g.closePath(); }
    };
  }
  /** House two-tone volume with an explicit crescent offset. */
  function vol(g, pathFn, color, shift, shadeColor) {
    A.shaded(g, pathFn, color, { shift: shift || ST.shadeShift, shadeColor: shadeColor });
  }
  /** Round-capped stroke along a quadratic: stems, twigs, rods. */
  function rod(g, a, c, b, w, color) {
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]);
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.stroke();
  }
  /** Mirror a list of points around x = cx. */
  function mirror(pts, cx) {
    var out = [];
    for (var i = pts.length - 1; i >= 0; i--) out.push([2 * cx - pts[i][0], pts[i][1]]);
    return out;
  }
  /** Four-point sparkle (bake-time decoration of golden things). */
  function sparkle(g, x, y, r, color) {
    A.star(g, x, y, r, r * 0.3, 4, 0);
    g.fillStyle = color || '#ffffff'; g.fill();
  }
  /**
   * The silhouette of another artist's sprite in ONE flat colour (a ground stencil): painted into
   * a scratch canvas with SP.paint, tinted, and stamped at (x, y) = that sprite's anchor.
   * Only for sprites without outline (the result may be translucent).
   */
  function stencil(g, name, x, y, k, color, alpha) {
    var def = SP.info(name);
    if (!def) return;
    var m = g.getTransform(), s = Math.abs(m.a);
    var cw = Math.ceil(def.w * k * s) + 4, ch = Math.ceil(def.h * k * s) + 4;
    var c = SP.makeCanvas(cw, ch), cg = c.getContext('2d');
    cg.setTransform(s, 0, 0, s, 2, 2);
    SP.paint(cg, name, def.ax * def.w * k, def.ay * def.h * k, k);
    cg.setTransform(1, 0, 0, 1, 0, 0);
    cg.globalCompositeOperation = 'source-in';
    cg.fillStyle = color; cg.fillRect(0, 0, cw, ch);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.drawImage(c, m.e + (x - def.ax * def.w * k) * s - 2, m.f + (y - def.ay * def.h * k) * s - 2);
    g.restore();
    c.width = 0; c.height = 0;
  }

  // ===========================================================================
  // THE TREE
  // ===========================================================================

  // ---- trunk -----------------------------------------------------------------
  // A fat stump-like trunk that is one piece with the machine: wider than its box at the roots
  // (pad), bulging sides, five root toes. Most of its face is covered by the machine; what the
  // player sees is the wooden surround, the root base and (during a punch) the recess.
  function trunkPath(g) {
    g.beginPath();
    g.moveTo(0.35, 0.30);
    g.bezierCurveTo(1.00, 0.10, 2.40, 0.10, 3.05, 0.30);
    g.bezierCurveTo(3.36, 0.70, 3.52, 1.20, 3.49, 1.72);
    g.bezierCurveTo(3.48, 1.98, 3.56, 2.10, 3.66, 2.20);
    g.bezierCurveTo(3.76, 2.30, 3.62, 2.41, 3.42, 2.35);
    g.quadraticCurveTo(3.08, 2.47, 2.74, 2.31);
    g.quadraticCurveTo(2.395, 2.48, 2.05, 2.32);
    g.quadraticCurveTo(1.70, 2.48, 1.35, 2.32);
    g.quadraticCurveTo(1.005, 2.48, 0.66, 2.31);
    g.quadraticCurveTo(0.32, 2.47, -0.02, 2.35);
    g.bezierCurveTo(-0.22, 2.41, -0.36, 2.30, -0.26, 2.20);
    g.bezierCurveTo(-0.16, 2.10, -0.08, 1.98, -0.09, 1.72);
    g.bezierCurveTo(-0.12, 1.20, 0.04, 0.70, 0.35, 0.30);
    g.closePath();
  }
  SP.register('trunk', function (g, variant, def) {
    var gold = variant === 'gold';
    var base = gold ? '#ffcb30' : WOOD, dark = gold ? GOLD_D : WOOD_D;
    var ox = T.x - def.w / 2, oy = T.y - def.h;          // world -> box
    vol(g, trunkPath, base, [-0.10, -0.07], dark);
    // bark: a few confident strokes on what stays visible (the sides and the root toes)
    var bark = gold ? A.alpha('#a86a00', 0.55) : ST.line, bw = 0.035;
    A.curve(g, [0.02, 1.05], [-0.04, 1.4], [0.0, 1.78], bark, bw);
    A.curve(g, [3.39, 0.95], [3.44, 1.3], [3.41, 1.66], bark, bw);
    var toes = [0.66, 1.35, 2.05, 2.74];
    for (var i = 0; i < toes.length; i++) {
      var lean = (toes[i] - 1.7) * 0.06;
      A.curve(g, [toes[i], 2.30], [toes[i] - lean * 0.4, 2.2], [toes[i] - lean, 2.12], bark, bw);
    }
    if (gold) {
      // polished gold: two soft streaks on the lit side, a sparkle on a root
      A.shine(g, 0.04, 1.42, 0.035, 0.3, 0.04, 0.55);
      A.shine(g, 0.22, 2.24, 0.16, 0.04, -0.15, 0.5);
      A.shine(g, 1.7, 2.33, 0.2, 0.03, 0, 0.4);
      sparkle(g, 3.36, 2.2, 0.1);
    }
    // the dark recess behind the reels (the reel cells and the machine frame cover it)
    var rw = T.reelWindow;
    A.flat(g, rrect(rw.x - ox - 0.06, rw.y - oy - 0.06, rw.w + 0.12, rw.h + 0.12, 0.12), HOLLOW);
    A.flat(g, rrect(rw.x - ox, rw.y - oy + 0.05, rw.w, rw.h - 0.05, 0.08), '#33201a');
    // the socket the lever turns in
    var px = T.lever.pivot.x - ox, py = T.lever.pivot.y - oy;
    vol(g, circ(px, py, 0.15), PAL.metalDark, [-0.03, -0.035]);
  }, { pad: 0.42, shadow: { rx: 2.1, ry: 0.36, dy: -0.1, alpha: 0.3 } });

  // ---- canopy -----------------------------------------------------------------
  // A fat cloud of leaves. Big and small lobes alternate along a squircle (equal steps of arc
  // length), each lit from the upper left; a calm flat interior (the fruit grows there) with ONE
  // raised inner tier that throws a soft scalloped shadow; leaf sprigs in some notches keep the
  // edge lively. Between the machine's sides the lower edge is held above the reel window.
  var LEAVES = { mid: PAL.leaf, dark: PAL.leafDark, light: PAL.leafLight };
  var GOLDEN = { mid: '#ffc21f', dark: '#e79a12', light: '#ffe98a' };
  var LX = -0.6, LY = -0.8;                    // light from the upper left

  /** n points on the superellipse |x/a|^p + |y/b|^p = 1 around (cx, cy), equal arc length apart, with outward normals. */
  function squircle(cx, cy, a, b, p, n, phase) {
    var M = 720, pts = [], len = [0], i, th, c, s;
    for (i = 0; i <= M; i++) {
      th = -PI / 2 + i / M * TAU; c = Math.cos(th); s = Math.sin(th);
      pts.push([a * sgn(c) * Math.pow(Math.abs(c), 2 / p), b * sgn(s) * Math.pow(Math.abs(s), 2 / p)]);
      if (i) len.push(len[i - 1] + Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2)));
    }
    var out = [], j = 0, total = len[M];
    for (i = 0; i < n; i++) {
      var target = ((i + (phase || 0)) / n) * total;
      while (j < M - 1 && len[j + 1] < target) j++;
      var t = (target - len[j]) / Math.max(1e-9, len[j + 1] - len[j]);
      var x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t;
      var nx = sgn(x) * Math.pow(Math.abs(x / a), p - 1) / a, ny = sgn(y) * Math.pow(Math.abs(y / b), p - 1) / b;
      var nl = Math.sqrt(nx * nx + ny * ny) || 1;
      out.push({ x: cx + x, y: cy + y, nx: nx / nl, ny: ny / nl });
    }
    return out;
  }
  /** Lobes whose outer edge touches the squircle: big, small, big, small ... */
  function ringLobes(cx, cy, a, b, p, n, r, R, phase) {
    var ring = squircle(cx, cy, a, b, p, n, phase), list = [];
    for (var i = 0; i < n; i++) {
      var q = ring[i], rr0 = r * (i % 2 ? 0.66 : 1.12) * (0.94 + 0.12 * R());
      list.push({ x: q.x - q.nx * rr0, y: q.y - q.ny * rr0, r: rr0, nx: q.nx, ny: q.ny });
    }
    return list;
  }
  /** One lobe: lit ones get a light rim on the upper left, the others the house crescent on the lower right. */
  function paintLobe(g, l, P, lightCol, darkCol) {
    var d = l.nx * LX + l.ny * LY;
    g.save();
    A.circle(g, l.x, l.y, l.r);
    if (d > 0.25) {
      g.fillStyle = lightCol; g.fill(); g.clip();
      A.circle(g, l.x + l.r * 0.24, l.y + l.r * 0.3, l.r * 1.04); g.fillStyle = P.mid; g.fill();
    } else {
      var k = 0.16 + 0.22 * Math.max(0, -d);
      g.fillStyle = darkCol; g.fill(); g.clip();
      A.circle(g, l.x - l.r * k, l.y - l.r * k * 1.2, l.r * 1.03); g.fillStyle = P.mid; g.fill();
    }
    g.restore();
  }
  function lobeList(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) out.push([list[i].x, list[i].y, list[i].r]);
    return out;
  }
  function drawCanopy(g, w, h, o, P) {
    var R = rng(o.seed), i, l, m = 0.05, cx = w / 2;
    var yTop = m, yBot = h - 0.04, cy = (yTop + yBot) / 2, a = w / 2 - m, b = (yBot - yTop) / 2;
    // the lowest allowed edge above the machine (its top rim hides it): world -> box
    var yMid = (T.machine.y - T.machine.h / 2) + 0.07 - (T.canopyAnchor.y - h);
    var halfM = T.machine.w / 2;
    var list = ringLobes(cx, cy, a, b, o.p, o.n, o.r, R, 0), n = list.length;
    for (i = 0; i < n; i++) {
      l = list[i];
      if (l.ny > 0 && Math.abs(l.x - cx) < halfM + 0.1 + l.r * 0.5) l.y = Math.min(l.y, yMid - l.r);
    }
    // 1. leaf sprigs in some notches between neighbouring lobes (behind the lobes)
    for (i = 0; i < n; i++) {
      var p0 = list[i], p1 = list[(i + 1) % n];
      var ox = p0.nx + p1.nx, oy = p0.ny + p1.ny, ol = Math.sqrt(ox * ox + oy * oy) || 1;
      ox /= ol; oy /= ol;
      var keep = R() < o.sprigs, jit = (R() - 0.5) * 0.8, lf = 0.85 + 0.3 * R();
      if (!keep) continue;
      var mx = (p0.x * p1.r + p1.x * p0.r) / (p0.r + p1.r), my = (p0.y * p1.r + p1.y * p0.r) / (p0.r + p1.r);
      if (oy > 0.3 && Math.abs(mx - cx) < halfM + 0.6) continue;             // nothing hangs over the machine
      var rmin = Math.min(p0.r, p1.r), lit = ox * LX + oy * LY;
      var ang = Math.atan2(oy, ox) + jit, len = 0.34 * lf;
      var sx = mx + ox * rmin * 0.75, sy = my + oy * rmin * 0.75;
      var tx = sx + Math.cos(ang) * len, ty = sy + Math.sin(ang) * len;
      if (tx < 0.03 || tx > w - 0.03 || ty < 0.03 || ty > h - 0.03) continue;   // stays in the box
      vol(g, (function (sx, sy, len, ang) { return function (g) { A.leaf(g, sx, sy, len, len * 0.36, ang); }; })(sx, sy, len, ang),
          lit > 0.25 ? P.light : P.mid, [-0.03, -0.035], lit > 0.25 ? P.mid : P.dark);
    }
    // 2. the lobes: upper ones first so the lower ones overlap them
    var order = list.slice().sort(function (p, q) { return p.y - q.y; });
    for (i = 0; i < n; i++) paintLobe(g, order[i], P, P.light, P.dark);
    // 3. the calm interior, and a band that closes the lower edge behind the machine's top rim
    var inner = squircle(cx, cy, a, b, o.p, 72, 0), poly = [];
    for (i = 0; i < inner.length; i++) {
      var q = inner[i], qx = q.x - q.nx * o.r * 0.95, qy = q.y - q.ny * o.r * 0.95;
      poly.push([qx, Math.min(qy, yMid - 0.02)]);
    }
    A.flat(g, function (g) { A.poly(g, poly); }, P.mid);
    A.flat(g, rrect(cx - halfM + 0.08, yMid - 0.6, halfM * 2 - 0.16, 0.6, 0.14), P.mid);
    // 4. the raised inner tier: soft scalloped shadow at its lower right, light scallops at its upper left
    var tr = o.r * 0.62, tcx = cx - w * 0.035, tcy = cy - h * 0.085;
    var tier = ringLobes(tcx, tcy, w * 0.33, h * 0.3, 2.3, o.tier, tr, R, 0.5);
    var under = A.mix(P.mid, P.dark, 0.62), over = A.mix(P.mid, P.light, 0.7);
    g.save();
    g.translate(0.07, 0.1);
    A.flat(g, lobes(lobeList(tier)), under);
    g.restore();
    for (i = 0; i < tier.length; i++) {
      l = tier[i];
      if (l.nx * LX + l.ny * LY > 0.25) paintLobe(g, l, P, over, under);
      else A.flat(g, circ(l.x, l.y, l.r), P.mid);
    }
    var tin = squircle(tcx, tcy, w * 0.33 - tr * 0.9, h * 0.3 - tr * 0.9, 2.3, 40, 0), tp = [];
    for (i = 0; i < tin.length; i++) tp.push([tin[i].x, tin[i].y]);
    A.flat(g, function (g) { A.poly(g, tp); }, P.mid);
    // 5. two or three chunky leaf-clump scallops inside the tier
    var mk = squircle(tcx + 0.05, tcy + 0.02, w * 0.17, h * 0.1, 2, o.marks, 0.3);
    for (i = 0; i < mk.length; i++) {
      var s = mk[i], ww = 0.17 + 0.05 * R();
      A.curve(g, [s.x - ww, s.y - 0.03], [s.x + 0.02, s.y + 0.13], [s.x + ww, s.y - 0.04], A.mix(P.mid, P.dark, 0.55), 0.06);
    }
    return list;
  }

  var CANOPY = [
    { n: 14, r: 0.50, p: 2.2, seed: 11, tier: 8, marks: 3, sprigs: 0.4 },
    { n: 16, r: 0.53, p: 2.5, seed: 23, tier: 10, marks: 4, sprigs: 0.55 },
    { n: 18, r: 0.56, p: 2.8, seed: 37, tier: 10, marks: 5, sprigs: 0.7 },
    { n: 20, r: 0.58, p: 3.0, seed: 53, tier: 12, marks: 5, sprigs: 0.8 }
  ];
  SP.register('canopy_0', function (g, v, def) { drawCanopy(g, def.w, def.h, CANOPY[0], LEAVES); }, { pad: 0.1 });
  SP.register('canopy_1', function (g, v, def) { drawCanopy(g, def.w, def.h, CANOPY[1], LEAVES); }, { pad: 0.1 });
  SP.register('canopy_2', function (g, v, def) { drawCanopy(g, def.w, def.h, CANOPY[2], LEAVES); }, { pad: 0.1 });
  SP.register('canopy_gold', function (g, v, def) {
    var list = drawCanopy(g, def.w, def.h, CANOPY[3], GOLDEN), R = rng(99);
    // baked glints on the sunny lobes
    for (var i = 0; i < list.length; i += 2) {
      var l = list[i], d = l.nx * LX + l.ny * LY;
      if (d < 0.1) continue;
      sparkle(g, l.x + l.nx * l.r * 0.3 + (R() - 0.5) * 0.2, l.y + l.ny * l.r * 0.3 + 0.06, 0.13 + 0.05 * R());
    }
    sparkle(g, def.w * 0.64, def.h * 0.27, 0.11);
    sparkle(g, def.w * 0.85, def.h * 0.5, 0.1);
  }, { pad: 0.1, glow: { color: '#ffe680', r: 0.22, strength: 2 } });

  // ---- blossom ------------------------------------------------------------------
  // A twig with two leaves and as many flowers as the rarity has pips (1..4): the rarity is
  // readable without colour. Petals in the rarity colour, cream heart.
  function flower(g, x, y, r, col, rot) {
    var pet = [], i;
    for (i = 0; i < 5; i++) {
      var a = rot + i / 5 * TAU;
      pet.push([x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.5]);
    }
    vol(g, lobes(pet), col, [-0.03, -0.035]);
    A.flat(g, circ(x, y, r * 0.36), PAL.cream);
    A.flat(g, circ(x, y, r * 0.18), GOLD);
  }
  SP.register('blossom', function (g, variant, def) {
    var rar = { uncommon: 1, rare: 2, epic: 3, legendary: 4 }[variant] || 1;
    var col = A.mix(PAL.rarity[rar], '#ffffff', rar === 1 ? 0.42 : 0.2);
    // twig
    rod(g, [0.08, 0.80], [0.5, 0.72], [1.08, 0.36], 0.09, WOOD_D);
    rod(g, [0.52, 0.66], [0.6, 0.5], [0.56, 0.3], 0.07, WOOD_D);
    // leaves
    vol(g, function (g) { A.leaf(g, 0.2, 0.76, 0.34, 0.12, -2.3); }, PAL.leafLight, [-0.03, -0.03], PAL.leaf);
    vol(g, function (g) { A.leaf(g, 0.86, 0.52, 0.32, 0.12, 0.7); }, PAL.leafLight, [-0.03, -0.03], PAL.leaf);
    var spots = [
      [[0.60, 0.42, 0.27]],
      [[0.40, 0.50, 0.22], [0.86, 0.36, 0.22]],
      [[0.28, 0.60, 0.19], [0.60, 0.30, 0.21], [0.95, 0.40, 0.19]],
      [[0.24, 0.62, 0.18], [0.52, 0.30, 0.19], [0.78, 0.56, 0.18], [1.0, 0.26, 0.18]]
    ][rar - 1];
    for (var i = 0; i < spots.length; i++) flower(g, spots[i][0], spots[i][1], spots[i][2], col, -PI / 2 + i * 0.4);
  }, { pad: 0.08 });

  // ===========================================================================
  // THE SLOT MACHINE
  // ===========================================================================

  /** The three reel openings in machine-box coordinates: [x, y, w, h]. */
  function reelCells(def) {
    var out = [];
    for (var i = 0; i < T.reels.length; i++) {
      out.push([T.reels[i].x - T.machine.x + def.w / 2 - T.reelCell.w / 2,
                T.reels[i].y - T.machine.y + def.h / 2 - T.reelCell.h / 2, T.reelCell.w, T.reelCell.h]);
    }
    return out;
  }
  // Frame = outer trim band (a little outside the box: pad) + the bulb channel (the rim of the
  // box: the bulb points lie on its centre line) + two dividers. Each level adds polish and gold:
  //   l0 painted wood   l1 enamel + brass   l2 + crest with a gem, shine   l3 + side scrolls, base plaque
  var MACHINE = {
    l0: { trim: '#9a6238', chan: '#c9553f', div: '#9a6238' },
    l1: { trim: '#eab640', chan: MACHINE_RED, div: '#eab640' },
    l2: { trim: GOLD, chan: MACHINE_RED, div: GOLD },
    l3: { trim: GOLD, chan: '#f2353f', div: GOLD }
  };
  SP.register('machine', function (g, variant, def) {
    var lvl = { l0: 0, l1: 1, l2: 2, l3: 3 }[variant] || 0, P = MACHINE['l' + lvl];
    var w = def.w, h = def.h, e = 0.055, cells = reelCells(def), i;
    var gy = cells[0][1], gh = cells[0][3];
    function holes(g) { for (var k = 0; k < cells.length; k++) rr(g, cells[k][0], cells[k][1], cells[k][2], cells[k][3], 0.1, true); }
    var gem = '#ff4d6d';
    // ornaments behind the frame
    // (clipped to the outside of the box, so nothing of them can show through an opening)
    g.save();
    g.beginPath(); g.rect(-1, -1, w + 2, 1.02); g.rect(-1, h - 0.02, w + 2, 1); g.rect(-1, -1, 1.02, h + 2); g.rect(w - 0.02, -1, 1, h + 2); g.clip();
    if (lvl >= 3) {
      vol(g, ell(-0.03, h / 2, 0.17, 0.3), GOLD, MID, GOLD_D);
      vol(g, ell(w + 0.03, h / 2 - 0.12, 0.17, 0.26), GOLD, MID, GOLD_D);
      vol(g, ell(w / 2, h + 0.03, 0.5, 0.16), GOLD, MID, GOLD_D);
    }
    if (lvl >= 2) {
      var cr = lvl >= 3 ? 0.62 : 0.5;
      vol(g, ell(w / 2, 0.0, cr, lvl >= 3 ? 0.25 : 0.21), GOLD, MID, GOLD_D);
    }
    g.restore();
    // outer trim
    vol(g, function (g) { g.beginPath(); rr(g, -e, -e, w + 2 * e, h + 2 * e, 0.21); holes(g); }, P.trim, [-0.035, -0.04],
        lvl === 0 ? WOOD_D : GOLD_D);
    // the bulb channel
    vol(g, function (g) { g.beginPath(); rr(g, 0.012, 0.012, w - 0.024, h - 0.024, 0.16); holes(g); }, P.chan, [-0.03, -0.035]);
    // dividers between the reels
    for (i = 0; i < cells.length - 1; i++) {
      var x0 = cells[i][0] + cells[i][2], x1 = cells[i + 1][0];
      A.flat(g, rrect(x0 - 0.012, gy + 0.03, x1 - x0 + 0.024, gh - 0.06, 0.03), P.div);
    }
    // polish
    if (lvl >= 1) {
      A.shine(g, 0.44, 0.065, 0.17, 0.022, 0, 0.6);
      A.shine(g, 0.068, 0.3, 0.022, 0.09, 0, 0.6);
    }
    if (lvl >= 2) {
      A.shine(g, 1.16, 0.065, 0.13, 0.022, 0, 0.5);
      vol(g, circ(w / 2, -0.115, 0.07), gem, [-0.02, -0.02]);
      A.shine(g, w / 2 - 0.025, -0.14, 0.022, 0.016, -0.6, 0.7);
    }
    if (lvl >= 3) {
      A.shine(g, 1.86, 0.065, 0.13, 0.022, 0, 0.5);
      A.shine(g, 0.068, 0.66, 0.022, 0.07, 0, 0.5);
      vol(g, circ(w / 2, h + 0.1, 0.06), gem, [-0.02, -0.02]);
      A.shine(g, w / 2 - 0.3, -0.12, 0.07, 0.025, -0.3, 0.6);
    }
  }, { pad: 0.3 });

  // ---- lever --------------------------------------------------------------------
  SP.register('lever', function (g, variant, def) {
    var cx = def.w / 2, py = def.ay * def.h, ky = py - T.lever.length;
    // arm: a steel rod, a little thicker at the hub
    vol(g, poly([[cx - 0.06, py], [cx - 0.04, ky + 0.08], [cx + 0.04, ky + 0.08], [cx + 0.06, py]]), PAL.metal, [-0.025, 0], PAL.metalDark);
    // hub
    vol(g, circ(cx, py, 0.115), GOLD, [-0.03, -0.035], GOLD_D);
    A.flat(g, circ(cx, py, 0.045), A.shade(GOLD_D, 0.3));
    // knob: the big red ball the eye follows
    vol(g, circ(cx, ky, 0.175), '#f0323c', [-0.045, -0.055]);
    A.shine(g, cx - 0.065, ky - 0.075, 0.055, 0.038, -0.6, 0.6);
  }, { pad: 0.08 });

  // ---- machine lights ---------------------------------------------------------------
  SP.register('machine_light', function (g, variant, def) {
    var c = def.w / 2;
    if (variant === 'on') {
      A.soft(g, c, c, 0.2, 0.2, '#ffe36e', 0.85);
      A.flat(g, circ(c, c, 0.068), '#a8600c');
      A.flat(g, circ(c, c, 0.053), '#ffe14a');
      A.flat(g, circ(c - 0.008, c - 0.01, 0.032), '#fffbe0');
    } else {
      A.flat(g, circ(c, c, 0.066), '#5a3423');
      A.flat(g, circ(c, c, 0.049), '#e0b06a');
      A.flat(g, circ(c - 0.012, c - 0.014, 0.022), '#f3d9a4');
    }
  }, { pad: 0.12 });

  // ---- clover ---------------------------------------------------------------------
  // Four fat heart leaves in an X, a short stem between the lower two.
  SP.register('clover', function (g, variant, def) {
    var cx = def.w / 2, cy = def.h / 2 - 0.025, col = '#62cf4a', i;
    rod(g, [cx, cy + 0.02], [cx + 0.03, cy + 0.2], [cx + 0.1, cy + 0.27], 0.06, '#2f8f3c');
    function heart(g, rot) {
      // tip at the centre, two lobes outward
      var c = Math.cos(rot), s = Math.sin(rot);
      function P(u, v) { return [cx + c * u - s * v, cy + s * u + c * v]; }
      var t = P(0.01, 0), a1 = P(0.06, -0.15), a2 = P(0.26, -0.17), m = P(0.2, 0), b2 = P(0.26, 0.17), b1 = P(0.06, 0.15), top1 = P(0.27, -0.03), top2 = P(0.27, 0.03);
      g.beginPath(); g.moveTo(t[0], t[1]);
      g.bezierCurveTo(a1[0], a1[1], a2[0], a2[1], top1[0], top1[1]);
      g.quadraticCurveTo(m[0], m[1], top2[0], top2[1]);
      g.bezierCurveTo(b2[0], b2[1], b1[0], b1[1], t[0], t[1]);
      g.closePath();
    }
    for (i = 0; i < 4; i++) {
      vol(g, (function (rot) { return function (g) { heart(g, rot); }; })(PI / 4 + i * PI / 2), col, [-0.025, -0.03], '#3c9a3a');
    }
    A.flat(g, circ(cx, cy, 0.035), '#3c9a3a');
  });

  // ---- stool ------------------------------------------------------------------------
  SP.register('stool', function (g, variant, def) {
    var cx = def.w / 2, top = def.h - C.look.attach.stool.seat;     // y of the seat top
    // legs (the back one first)
    vol(g, poly([[cx - 0.04, top + 0.12], [cx + 0.04, top + 0.12], [cx + 0.045, def.h - 0.06], [cx - 0.045, def.h - 0.06]]), WOOD_D, [-0.02, 0]);
    vol(g, poly([[cx - 0.2, top + 0.1], [cx - 0.1, top + 0.1], [cx - 0.16, def.h], [cx - 0.26, def.h]]), WOOD, [-0.025, 0]);
    vol(g, poly([[cx + 0.1, top + 0.1], [cx + 0.2, top + 0.1], [cx + 0.26, def.h], [cx + 0.16, def.h]]), WOOD, [-0.025, 0]);
    A.flat(g, rrect(cx - 0.19, top + 0.28, 0.38, 0.055, 0.02), WOOD_D);
    // seat: side then top face (its middle is the seat top the cat sits on)
    A.flat(g, rrect(cx - 0.28, top + 0.02, 0.56, 0.15, 0.07), WOOD);
    vol(g, ell(cx, top + 0.045, 0.28, 0.075), WOOD_L, [-0.03, -0.02], WOOD);
  }, { shadow: { rx: 0.3, ry: 0.09, dy: -0.02, alpha: 0.3 } });

  // ===========================================================================
  // THE FRUIT STAND
  // ===========================================================================

  /** Scalloped striped cloth along a table edge: x0..x1, from yTop down to yLow, scallop depth d. */
  function valance(g, x0, x1, yTop, yLow, d) {
    var n = Math.max(4, Math.round((x1 - x0) / 0.3)), i, sw = (x1 - x0) / n;
    if (n % 2 === 0) n += 1, sw = (x1 - x0) / n;
    for (i = 0; i < n; i++) {
      var xa = x0 + i * sw, col = i % 2 ? CLOTH_W : CLOTH_R;
      g.beginPath();
      g.moveTo(xa - 0.005, yTop); g.lineTo(xa + sw + 0.005, yTop); g.lineTo(xa + sw + 0.005, yLow);
      g.quadraticCurveTo(xa + sw / 2, yLow + d * 2, xa - 0.005, yLow);
      g.closePath();
      g.fillStyle = col; g.fill();
    }
    // one soft fold shadow under the table edge
    g.fillStyle = A.alpha('#2a1a2e', 0.14);
    g.fillRect(x0, yTop, x1 - x0, 0.045);
  }
  /** Corner post with a round finial. */
  function post(g, x, yTop, yBot) {
    vol(g, rrect(x - 0.055, yTop, 0.11, yBot - yTop, 0.03), WOOD, [-0.025, 0], WOOD_D);
    vol(g, circ(x, yTop, 0.095), PAL.yellow, [-0.025, -0.03], GOLD_D);
  }
  /** One table tier: top surface (seen from above) with plank seams. */
  function tableTop(g, x0, x1, y0, y1) {
    vol(g, rrect(x0, y0, x1 - x0, y1 - y0, 0.07), WOOD_L, [-0.05, -0.045], WOOD);
    var n = Math.round((y1 - y0) / 0.2);
    for (var i = 1; i < n; i++) {
      var y = y0 + (y1 - y0) * i / n;
      A.line(g, [[x0 + 0.1, y], [x1 - 0.1, y]], A.alpha(WOOD_D, 0.45), 0.03);
    }
  }
  /** Plank front down to the ground. */
  function plankFront(g, x0, x1, y0, y1) {
    vol(g, rrect(x0, y0, x1 - x0, y1 - y0, 0.05), WOOD, [-0.05, -0.04], WOOD_D);
    var n = Math.round((x1 - x0) / 0.62);
    for (var i = 1; i < n; i++) {
      var x = x0 + (x1 - x0) * i / n;
      A.line(g, [[x, y0 + 0.2], [x, y1 - 0.05]], ST.line, 0.03);
    }
  }
  function drawStand(g, w, h, tiers) {
    // y of the lowest crate row's bottom edge decides the front edge of the table
    if (tiers === 1) {
      post(g, 0.13, 0.14, 0.7); post(g, w - 0.13, 0.14, 0.7);
      plankFront(g, 0.07, w - 0.07, 1.0, h);
      tableTop(g, 0.02, w - 0.02, 0.5, 1.1);
      valance(g, 0.02, w - 0.02, 1.07, 1.25, 0.05);
    } else {
      post(g, 0.13, 0.12, 0.6); post(g, w - 0.13, 0.12, 0.6);
      plankFront(g, 0.07, w - 0.07, 1.4, h);
      // upper tier, its riser, then the lower tier in front of it
      tableTop(g, 0.06, w - 0.06, 0.4, 0.98);
      A.flat(g, rrect(0.06, 0.93, w - 0.12, 0.14, 0.03), WOOD_D);
      tableTop(g, 0.02, w - 0.02, 1.0, 1.54);
      valance(g, 0.02, w - 0.02, 1.51, 1.67, 0.045);
    }
  }
  SP.register('stand_0', function (g, v, def) { drawStand(g, def.w, def.h, 1); },
    { shadow: { rx: S.sizes[0].w / 2, ry: 0.2, dy: -0.06, alpha: 0.3 } });
  SP.register('stand_1', function (g, v, def) { drawStand(g, def.w, def.h, 1); },
    { shadow: { rx: S.sizes[1].w / 2, ry: 0.2, dy: -0.06, alpha: 0.3 } });
  SP.register('stand_2', function (g, v, def) { drawStand(g, def.w, def.h, 2); },
    { shadow: { rx: S.sizes[2].w / 2, ry: 0.2, dy: -0.06, alpha: 0.3 } });

  // ---- crate: back part (under the fruit) and front lip (over the fruit) --------------
  var CRATE = '#cf9058', CRATE_D = '#a86a3c';
  function crateFront(g, w, h) {
    vol(g, rrect(0.03, h * 0.5, w - 0.06, h * 0.46, 0.04), CRATE, [-0.03, -0.03], CRATE_D);
    A.line(g, [[0.1, h * 0.73], [w - 0.1, h * 0.73]], ST.line, 0.03);
    // corner battens
    A.flat(g, rrect(0.03, h * 0.5, 0.09, h * 0.46, 0.03), CRATE_D);
    A.flat(g, rrect(w - 0.12, h * 0.5, 0.09, h * 0.46, 0.03), CRATE_D);
  }
  SP.register('crate_back', function (g, variant, def) {
    var w = def.w, h = def.h;
    // outer box, the dark inside, the lit inner face of the back wall
    A.flat(g, rrect(0.03, 0.05, w - 0.06, h - 0.09, 0.05), CRATE_D);
    A.flat(g, rrect(0.09, 0.1, w - 0.18, h * 0.6, 0.03), HOLLOW);
    A.flat(g, rrect(0.09, 0.1, w - 0.18, 0.1, 0.03), '#7a4e30');
    crateFront(g, w, h);
  });
  SP.register('crate_front', function (g, variant, def) { crateFront(g, def.w, def.h); });

  // ---- till ---------------------------------------------------------------------------
  // A chunky cash register: teal body with three keys and a price flag, the coin drawer open.
  var TILL = PAL.teal;
  function drawTill(g, w, h) {
    // open drawer: tray with coins, then its front lip
    A.flat(g, rrect(0.04, h - 0.25, w - 0.08, 0.23, 0.04), A.shade(TILL, 0.45));
    A.flat(g, rrect(0.08, h - 0.22, w - 0.16, 0.12, 0.03), HOLLOW);
    SP.paint(g, 'coin', 0.2, h - 0.15, 0.36);
    SP.paint(g, 'coin', 0.35, h - 0.16, 0.36);
    SP.paint(g, 'coin', 0.5, h - 0.15, 0.36);
    vol(g, rrect(0.04, h - 0.12, w - 0.08, 0.1, 0.04), A.shade(TILL, 0.25), [-0.02, -0.02]);
    // price flag
    A.flat(g, rrect(0.44, 0.07, 0.07, 0.14, 0.02), PAL.metalDark);
    vol(g, rrect(0.36, 0.02, 0.24, 0.13, 0.035), PAL.cream, [-0.02, -0.02]);
    // body
    vol(g, blob([[0.12, h - 0.22], [0.11, 0.33], [0.2, 0.17], [0.5, 0.17], [0.59, 0.33], [0.58, h - 0.22], [0.35, h - 0.2]], 0.35), TILL, [-0.04, -0.045]);
    // keys
    A.flat(g, circ(0.24, 0.3, 0.04), PAL.cream);
    A.flat(g, circ(0.35, 0.3, 0.04), PAL.cream);
    A.flat(g, circ(0.46, 0.3, 0.04), PAL.yellow);
  }
  SP.register('till', function (g, variant, def) { drawTill(g, def.w, def.h); },
    { shadow: { rx: 0.34, ry: 0.09, dy: -0.02, alpha: 0.3 } });

  // ---- counter --------------------------------------------------------------------------
  // The desk a customer steps up to: plank body, light top, a coin painted on its front
  // ("pay here"), a small till on the top.
  SP.register('counter', function (g, variant, def) {
    var w = def.w, h = def.h;
    vol(g, rrect(0.07, 0.36, w - 0.14, h - 0.36, 0.06), WOOD, [-0.04, -0.03], WOOD_D);
    vol(g, rrect(0.17, 0.5, w - 0.34, 0.28, 0.07), PAL.cream, [-0.025, -0.025]);
    SP.draw(g, 'coin', w / 2, 0.64, { unit: 0.6 });
    vol(g, rrect(0.02, 0.25, w - 0.04, 0.18, 0.06), WOOD_L, [-0.04, -0.03], WOOD);
    SP.paint(g, 'till', 0.3, 0.36, 0.52);
  }, { shadow: { rx: 0.5, ry: 0.11, dy: -0.02, alpha: 0.28 } });

  // ---- signboard --------------------------------------------------------------------------
  SP.register('signboard', function (g, variant, def) {
    var w = def.w, h = def.h, cx = w / 2;
    // post with a little brace
    vol(g, rrect(cx - 0.075, 0.9, 0.15, h - 0.9, 0.04), WOOD, [-0.03, 0], WOOD_D);
    // board: arched top, wooden rim, cream face
    function board(g, ins) {
      g.beginPath();
      g.moveTo(0.04 + ins, 1.02 - ins);
      g.lineTo(0.04 + ins, 0.46);
      g.bezierCurveTo(0.04 + ins, 0.16 + ins * 0.6, 0.3, 0.04 + ins, cx, 0.04 + ins);
      g.bezierCurveTo(w - 0.3, 0.04 + ins, w - 0.04 - ins, 0.16 + ins * 0.6, w - 0.04 - ins, 0.46);
      g.lineTo(w - 0.04 - ins, 1.02 - ins);
      g.closePath();
    }
    vol(g, function (g) { board(g, 0); }, CLOTH_R, MID);
    vol(g, function (g) { board(g, 0.09); }, PAL.cream, [-0.03, -0.03], '#ecd9ae');
    SP.draw(g, 'sym_apple', cx, 0.56, { unit: 1.0 });
  }, { shadow: { rx: 0.36, ry: 0.1, dy: -0.02, alpha: 0.3 } });

  // ---- bunting ------------------------------------------------------------------------------
  // One swag per tile: the cord (outline colour, so the seams and the 0.1 u overshoot never
  // show) hangs from the tile's two ends, three pennants hang from the cord.
  SP.register('bunting', function (g, variant, def) {
    var w = def.w, y0 = 0.05, sag = 0.1, cols = [PAL.red, PAL.yellow, PAL.blue], i;
    function cordY(x) { var t = x / w; return y0 + sag * 4 * t * (1 - t); }
    for (i = 0; i < 3; i++) {
      var xc = w * (0.2 + i * 0.3), hw = 0.115, ya = cordY(xc - hw), yb = cordY(xc + hw), yc = cordY(xc);
      vol(g, poly([[xc - hw, ya - 0.01], [xc + hw, yb - 0.01], [xc + 0.02, yc + 0.28], [xc - 0.02, yc + 0.28]]), cols[i], [-0.03, -0.02]);
    }
    g.beginPath(); g.moveTo(-0.1, y0 - 0.0); g.lineTo(0, y0);
    g.quadraticCurveTo(w / 2, y0 + sag * 2, w, y0);
    g.lineTo(w + 0.1, y0);
    g.strokeStyle = ST.outline; g.lineWidth = 0.035; g.lineCap = 'butt'; g.stroke();
  }, { pad: 0.16 });

  // ===========================================================================
  // THE CAT HOUSE
  // ===========================================================================
  // A cream cottage under a fat rose roof with two cat ears, a round door (the cats come out
  // of it) and a paw print over the door.
  var ROOF = '#f06d8c', ROOF_D = '#cf4f74', EAR_IN = '#ffc4d2', WALL = '#ffeccb';
  SP.register('cat_house', function (g, variant, def) {
    var w = def.w, h = def.h, cx = w / 2;
    function ear(g, x, lean) {
      g.beginPath();
      g.moveTo(x - 0.3, 0.62);
      g.quadraticCurveTo(x - 0.2 + lean, 0.2, x + lean * 1.4, 0.05);
      g.quadraticCurveTo(x + 0.24 + lean, 0.24, x + 0.32, 0.62);
      g.closePath();
    }
    function earIn(g, x, lean) {
      g.beginPath();
      g.moveTo(x - 0.15, 0.56);
      g.quadraticCurveTo(x - 0.1 + lean, 0.34, x + lean * 1.2, 0.22);
      g.quadraticCurveTo(x + 0.12 + lean, 0.36, x + 0.17, 0.56);
      g.closePath();
    }
    // ears (behind the roof)
    vol(g, function (g) { ear(g, 0.6, -0.08); }, ROOF, MID, ROOF_D);
    vol(g, function (g) { ear(g, 1.6, 0.08); }, ROOF, MID, ROOF_D);
    A.flat(g, function (g) { earIn(g, 0.6, -0.08); }, EAR_IN);
    A.flat(g, function (g) { earIn(g, 1.6, 0.08); }, EAR_IN);
    // walls
    vol(g, rrect(0.3, 0.9, w - 0.6, h - 0.92, 0.16), WALL, BIG, '#e9cfa2');
    // foot board
    A.flat(g, rrect(0.24, h - 0.14, w - 0.48, 0.14, 0.05), WOOD);
    // roof: a fat rounded gable that overhangs the walls
    var roof = [[0.08, 1.02], [0.16, 0.8], [0.5, 0.52], [1.1, 0.36], [1.7, 0.52], [2.04, 0.8], [2.12, 1.02], [1.9, 1.12], [1.1, 1.1], [0.3, 1.12]];
    vol(g, blob(roof, 0.45), ROOF, BIG, ROOF_D);
    // the eaves' shadow on the wall
    g.save();
    g.beginPath(); rr(g, 0.3, 0.9, w - 0.6, h - 0.92, 0.16); g.clip();
    g.translate(0, 0.07);
    A.flat(g, blob(roof, 0.45), A.alpha('#2a1a2e', 0.16));
    g.restore();
    // round door with a wooden rim and a doorstep
    var dy = h - 0.44, dr = 0.39;
    vol(g, circ(cx, dy, dr + 0.075), WOOD_L, [-0.03, -0.03], WOOD);
    A.flat(g, circ(cx, dy, dr), HOLLOW);
    g.save(); A.circle(g, cx, dy, dr); g.clip();
    A.flat(g, ell(cx + 0.05, dy + dr + 0.12, dr * 1.2, 0.32), '#6b4530');
    g.restore();
    A.flat(g, rrect(cx - 0.56, h - 0.12, 1.12, 0.12, 0.05), WOOD_L);
    // paw print on the roof
    var py = 0.76;
    A.flat(g, ell(cx, py + 0.05, 0.125, 0.1), PAL.cream);
    A.flat(g, circ(cx - 0.15, py - 0.07, 0.055), PAL.cream);
    A.flat(g, circ(cx - 0.05, py - 0.13, 0.058), PAL.cream);
    A.flat(g, circ(cx + 0.06, py - 0.13, 0.058), PAL.cream);
    A.flat(g, circ(cx + 0.16, py - 0.07, 0.055), PAL.cream);
  }, { pad: 0.1, shadow: { rx: 1.15, ry: 0.26, dy: -0.06, alpha: 0.3 } });

  // ===========================================================================
  // GROUND MARKINGS (flat, seen from above, calm)
  // ===========================================================================

  // ---- coin mat: a soft woven rug; gold coins must gleam on it --------------------------------
  var MAT = '#7b8fd8', MAT_L = '#8fa2e4', MAT_D = '#6577c2';
  SP.register('coin_mat', function (g, variant, def) {
    var w = def.w, h = def.h, m = S.mat;
    var mw = m.x1 - m.x0, mh = m.y1 - m.y0, x0 = (w - mw) / 2, y0 = (h - mh) / 2, i, j;
    // fringe: scallops on the two short ends
    var n = 7, sw = mw / n;
    for (i = 0; i < n; i++) {
      A.flat(g, ell(x0 + sw * (i + 0.5), y0 + 0.02, sw * 0.46, 0.09), PAL.cream);
      A.flat(g, ell(x0 + sw * (i + 0.5), y0 + mh - 0.02, sw * 0.46, 0.09), PAL.cream);
    }
    // the rug
    A.flat(g, rrect(x0, y0, mw, mh, 0.1), MAT);
    // weave: a quiet checker of two close tones
    g.save();
    g.beginPath(); rr(g, x0 + 0.14, y0 + 0.14, mw - 0.28, mh - 0.28, 0.05); g.clip();
    var cs = (mw - 0.28) / 6, rows = Math.round((mh - 0.28) / cs), ch = (mh - 0.28) / rows;
    for (j = 0; j < rows; j++) for (i = 0; i < 6; i++) {
      if ((i + j) % 2) continue;
      g.fillStyle = MAT_L; g.fillRect(x0 + 0.14 + i * cs, y0 + 0.14 + j * ch, cs, ch);
    }
    g.restore();
    // border stripe
    A.stroke(g, rrect(x0 + 0.09, y0 + 0.09, mw - 0.18, mh - 0.18, 0.07), PAL.cream, 0.05);
    A.stroke(g, rrect(x0 + 0.025, y0 + 0.025, mw - 0.05, mh - 0.05, 0.09), MAT_D, 0.05);
  }, { pad: 0.08 });

  // ---- spin spot: a trodden disc with a ring and two footprints: "stand here" ---------------------
  function footprint(g, x, y, k, color) {
    A.flat(g, ell(x, y - 0.1 * k, 0.085 * k, 0.13 * k, 0), color);
    A.flat(g, ell(x, y + 0.13 * k, 0.065 * k, 0.07 * k, 0), color);
  }
  SP.register('spin_spot', function (g, variant, def) {
    var c = def.w / 2, r = L.spinSpot.r, on = variant === 'active';
    if (on) A.soft(g, c, c, c, c, '#fff3a0', 0.75);
    A.flat(g, circ(c, c, r), on ? '#ffd23e' : A.mix(PAL.dirtDark, PAL.grass, 0.1));
    A.flat(g, circ(c, c, r - 0.07), on ? '#fff0a3' : PAL.dirt);
    // dashed inner ring
    g.save();
    g.beginPath(); g.arc(c, c, r - 0.19, 0, TAU);
    g.setLineDash([0.2, 0.13]); g.lineCap = 'butt';
    g.strokeStyle = on ? '#ffffff' : PAL.cream; g.lineWidth = 0.06; g.stroke();
    g.restore();
    var fc = on ? '#f08a1c' : PAL.dirtDark;
    g.save(); g.translate(c - 0.15, c + 0.02); g.rotate(-0.16); footprint(g, 0, 0, 1.05, fc); g.restore();
    g.save(); g.translate(c + 0.15, c + 0.02); g.rotate(0.16); footprint(g, 0, 0, 1.05, fc); g.restore();
  });

  // ---- delivery mark: a worn strip, dashed edge, chevrons toward the stand, a fruit stencil ----------
  SP.register('delivery_mark', function (g, variant, def) {
    var w = def.w, h = def.h, i;
    A.flat(g, rrect(0.03, 0.03, w - 0.06, h - 0.06, 0.24), A.mix(PAL.dirt, PAL.grass, 0.18));
    g.save();
    g.beginPath(); rr(g, 0.12, 0.12, w - 0.24, h - 0.24, 0.17);
    g.setLineDash([0.24, 0.16]); g.lineCap = 'butt';
    g.strokeStyle = PAL.cream; g.lineWidth = 0.06; g.stroke();
    g.restore();
    function chevron(x, y) {
      A.line(g, [[x - 0.17, y - 0.07], [x, y + 0.08], [x + 0.17, y - 0.07]], PAL.cream, 0.085);
    }
    var xs = [0.62, 1.24, w - 1.24, w - 0.62];
    for (i = 0; i < xs.length; i++) { chevron(xs[i], h / 2 - 0.1); chevron(xs[i], h / 2 + 0.13); }
    stencil(g, 'sym_apple', w / 2, h / 2, 0.8, PAL.cream, 0.95);
  });

  // ===========================================================================
  // SCENERY (no outline, lower contrast: every colour through A.scenery)
  // ===========================================================================
  var SC = A.scenery;
  function softShadow(g, cx, cy, rx, ry) { A.soft(g, cx, cy, rx, ry, '#2e2416', 0.22); }

  SP.register('bush', function (g, variant, def) {
    var w = def.w, h = def.h, base = SC('#55a94c'), dark = SC('#3f9145');
    softShadow(g, w / 2, h - 0.06, w * 0.48, 0.1);
    var list = variant === 'b'
      ? [[0.26, 0.62, 0.22], [0.5, 0.5, 0.26], [0.78, 0.56, 0.25], [0.98, 0.66, 0.18], [0.62, 0.68, 0.22], [0.36, 0.7, 0.2], [0.86, 0.72, 0.16]]
      : [[0.3, 0.6, 0.24], [0.6, 0.42, 0.3], [0.88, 0.62, 0.24], [0.6, 0.66, 0.26], [0.42, 0.72, 0.18], [0.78, 0.74, 0.16]];
    // flat bottom on the ground
    g.save();
    g.beginPath(); g.rect(-0.1, -0.1, w + 0.2, h - 0.04 + 0.1); g.clip();
    vol(g, lobes(list), base, [-0.06, -0.07], dark);
    g.restore();
    if (variant === 'b') {
      var bc = SC('#ff8fab');
      A.flat(g, circ(0.42, 0.52, 0.045), bc); A.flat(g, circ(0.7, 0.46, 0.045), bc); A.flat(g, circ(0.9, 0.62, 0.045), bc);
    }
  }, { pad: 0.06 });

  SP.register('flower', function (g, variant, def) {
    var w = def.w, h = def.h, cx = w / 2, cy = 0.11;
    var col = SC({ red: PAL.red, yellow: PAL.yellow, white: '#ffffff', pink: PAL.pink }[variant] || PAL.red);
    rod(g, [cx, h], [cx + 0.02, h * 0.6], [cx, cy], 0.035, SC('#3f9145'));
    vol(g, function (g) { A.leaf(g, cx, h - 0.06, 0.12, 0.045, -0.5); }, SC('#55a94c'), [-0.01, -0.01]);
    var pet = [];
    for (var i = 0; i < 5; i++) { var a = -PI / 2 + i / 5 * TAU; pet.push([cx + Math.cos(a) * 0.055, cy + Math.sin(a) * 0.055, 0.05]); }
    A.flat(g, lobes(pet), col);
    A.flat(g, circ(cx, cy, 0.04), SC(variant === 'yellow' ? '#e8862a' : PAL.yellow));
  }, { pad: 0.04 });

  SP.register('tuft', function (g, variant, def) {
    var w = def.w, h = def.h, cx = w / 2, base = SC('#5fb352'), dark = SC('#4a9f49');
    var blades = [[-1.25, 0.15, dark], [-1.95, 0.2, base], [-0.75, 0.17, base], [-2.5, 0.14, dark], [-1.55, 0.24, base]];
    for (var i = 0; i < blades.length; i++) {
      A.flat(g, (function (b) { return function (g) { A.leaf(g, cx + Math.cos(b[0]) * 0.03, h, b[1], 0.04, b[0]); }; })(blades[i]), blades[i][2]);
    }
  }, { pad: 0.03 });

  SP.register('stone', function (g, variant, def) {
    var w = def.w, h = def.h;
    softShadow(g, w / 2, h - 0.04, w * 0.48, 0.07);
    vol(g, blob([[0.05, h - 0.03], [0.08, 0.16], [0.24, 0.04], [0.4, 0.1], [0.47, h - 0.08], [0.4, h - 0.02], [0.2, h - 0.01]], 0.5),
        SC('#c9c4b6'), [-0.035, -0.04], SC('#a39d8f'));
  }, { pad: 0.04 });

  // A fir: three rounded tiers on a short stem. Pointed where THE tree is round, blue-green
  // where it is leaf-green, slender where it is fat.
  SP.register('bg_tree', function (g, variant, def) {
    var w = def.w, h = def.h, cx = w / 2, base = SC('#3f9a6a'), dark = SC('#2f8160');
    softShadow(g, cx, h - 0.08, 0.8, 0.14);
    vol(g, rrect(cx - 0.13, h - 0.5, 0.26, 0.46, 0.05), SC('#9a6a44'), [-0.04, 0], SC('#7d5333'));
    function tier(yTop, yBot, half) {
      var t = yBot - yTop;
      return blob([[cx, yTop], [cx + half * 0.45, yTop + t * 0.5], [cx + half, yBot - t * 0.12], [cx + half * 0.7, yBot],
                   [cx, yBot - t * 0.06], [cx - half * 0.7, yBot], [cx - half, yBot - t * 0.12], [cx - half * 0.45, yTop + t * 0.5]], 0.42);
    }
    vol(g, tier(1.35, 2.62, 1.08), base, [-0.09, -0.08], dark);
    vol(g, tier(0.72, 1.9, 0.86), base, [-0.08, -0.08], dark);
    vol(g, tier(0.06, 1.2, 0.62), base, [-0.07, -0.08], dark);
  }, { pad: 0.06 });

  // Low picket fence: two rails that run through the seams, two pickets per tile (0.5 u apart
  // across tiles too).
  SP.register('fence', function (g, variant, def) {
    var w = def.w, h = def.h, base = SC('#f1dfb9'), dark = SC('#cdb588');
    g.fillStyle = dark;
    g.fillRect(-0.03, h - 0.42, w + 0.06, 0.075);
    g.fillRect(-0.03, h - 0.2, w + 0.06, 0.075);
    for (var i = 0; i < 2; i++) {
      var x = w * (0.25 + i * 0.5);
      A.flat(g, rrect(x - 0.085, 0.03, 0.17, h - 0.03, 0.08), dark);
      g.save(); g.beginPath(); rr(g, x - 0.085, 0.03, 0.17, h - 0.03, 0.08); g.clip();
      g.fillStyle = base; g.fillRect(x - 0.085, 0.0, 0.115, h);
      g.restore();
    }
  }, { pad: 0.05 });

  // Anything not drawn above stays a labelled placeholder instead of a hole (CONTRACT E.3).
  FTS.Sprites.registerPlaceholders('world');

})(FTS);

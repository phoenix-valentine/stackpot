/* ==========================================================================
 * src/sprites_ui.js  —  upgrade pads and their 14 icons, coins, guide marker,
 *                       HUD icons and buttons, joystick, particles.
 * Owner: ui artist.   Browser-only.
 *
 * Names, sizes, anchors, variants: FTS.Sprites.MANIFEST (owner 'ui') =
 * docs/CONTRACT.md section E.4. Style rules: section E.1, "House style".
 * Notes and contact-sheet observations: docs/notes/art-ui.md.
 *
 * WHAT LINES UP WITH THE REST (read from CONFIG, never typed in)
 *   pad        plate radius = CONFIG.padRules.radius (0.6 u) around the box centre;
 *              the lower third is plain (hud writes the price there, look.pad)
 *   padicon_*  drawn by render at look.pad.iconDy, scale look.pad.iconScale: the
 *              picture may overshoot its box a little at the TOP and the sides
 *              (it still lies on the plate) but never at the bottom (the price)
 *   joy_base   ring radius exactly 1 u (hud draws it with unit = input.fullSpeed)
 *   icon_thumb the touching fingertip is at hudLook.thumbTip = (0.5, 0.2) of the box
 *   guide_arrow tip at the anchor (bottom centre)
 *
 * HOW IT IS DRAWN
 *   Fills only: the registry bakes the outline (E.1 rule 1). Two tones per volume,
 *   light from the upper left, one highlight on glossy things (coins, buttons,
 *   knobs). Another artist's motif is never redrawn: it is stamped with SP.paint
 *   (E.1 rule 13), or with stampO() below: SP.paint plus an outline where the
 *   stamp lies on top of something already painted (fruit on a cat's head).
 *   No text and no font glyph anywhere: arrows, plus and check are paths.
 *   Outlined sprites are opaque; only joy_base, guide_ring and the particles
 *   (outline = no) contain translucent pixels.
 *   Draw functions run once per bake, never per frame.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE, C = FTS.CONFIG;
  var PI = Math.PI, TAU = Math.PI * 2;

  // ---- colours of this file (PAL where one fits) --------------------------------
  var GOLD = PAL.gold, GOLD_D = PAL.goldDark, GOLD_L = PAL.goldLight;
  var GOLD_EDGE = '#c2780c';          // the side of a coin (its thickness)
  var WHITE = '#fffdf6';              // the warm white of UI things (arrow, glove, knob, key caps)
  var WHITE_SH = '#e9dcc6';           // its shade tone
  var UP = PAL.green, UP_D = '#3a9440';   // plus badge, check badge, play
  var UPC = '#ffd43a', UPC_D = '#f0941a'; // the yellow of upgrade marks: up arrow, fast forward
  // The pad plate: an orchid violet that nothing else in the yard has (grass is yellow-green,
  // the mat periwinkle, the roof pink, everything else warm). Gold coins and the gold / green
  // price ring sit on it as complementary colours.
  var PADC = {
    on:  { skirt: '#6238bd', cap: '#9a6ff0', dish: '#c4a8ff' },
    off: { skirt: '#5d5479', cap: '#857ca4', dish: '#a299bd' }
  };

  // ===========================================================================
  // helpers
  // ===========================================================================
  function circ(cx, cy, r) { return function (g) { A.circle(g, cx, cy, r); }; }
  function ell(cx, cy, rx, ry, rot) { return function (g) { A.ellipse(g, cx, cy, rx, ry, rot); }; }
  function rrect(x, y, w, h, r) { return function (g) { A.rrect(g, x, y, w, h, r); }; }
  function blob(pts, tension) { return function (g) { A.blob(g, pts, tension); }; }
  /** Closed polygon with rounded corners (radius r, or one radius per corner). */
  function rpoly(pts, r) {
    return function (g) {
      var n = pts.length, a = pts[n - 1], b = pts[0];
      g.beginPath();
      g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      for (var i = 0; i < n; i++) {
        var p = pts[i], q = pts[(i + 1) % n];
        g.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, typeof r === 'number' ? r : r[i]);
      }
      g.closePath();
    };
  }
  /** House two-tone volume with an explicit crescent offset. */
  function vol(g, pathFn, color, shift, shadeColor) {
    A.shaded(g, pathFn, color, { shift: shift || ST.shadeShift, shadeColor: shadeColor });
  }
  /** Round-capped circular arc (angles in rad, clockwise from the +x axis). */
  function arc(g, cx, cy, r, a0, a1, w, color, cap) {
    g.beginPath(); g.arc(cx, cy, r, a0, a1);
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = cap || 'round'; g.stroke();
  }
  /** Four-point sparkle. */
  function sparkle(g, x, y, r, color, rot) {
    A.star(g, x, y, r, r * 0.3, 4, rot || 0);
    g.fillStyle = color || '#ffffff'; g.fill();
  }
  function heart(cx, cy, w, h) {
    return function (g) {
      var t = cy - h / 2, b = cy + h / 2;
      g.beginPath();
      g.moveTo(cx, b);
      g.bezierCurveTo(cx - w * 0.78, cy - h * 0.02, cx - w * 0.5, t - h * 0.2, cx, t + h * 0.27);
      g.bezierCurveTo(cx + w * 0.5, t - h * 0.2, cx + w * 0.78, cy - h * 0.02, cx, b);
      g.closePath();
    };
  }

  /** Device pixels per u of the context (bake-time transforms are axis-aligned scales + translations). */
  function pxPerU(g) { return Math.abs(g.getTransform().a); }

  /**
   * Another artist's sprite painted into a scratch canvas at the resolution of the picture being
   * baked: { c, x, y } = the canvas and where its top-left corner belongs in DEVICE pixels of g
   * when the sprite's anchor is at (x, y) and it is scaled by k. Vector-crisp at any size.
   */
  function scratch(g, name, x, y, k, variant, extraPx) {
    var def = SP.info(name);
    if (!def) return null;
    var m = g.getTransform(), s = Math.abs(m.a);
    // only for plain scale + translation (every bake is; a rotated or squashed SP.paint of one of
    // these sprites by somebody else is not): the callers then fall back to something simpler
    if (Math.abs(m.b) > 1e-6 || Math.abs(m.c) > 1e-6 || Math.abs(m.a - m.d) > 1e-6 * s || !(s > 0)) return null;
    var mg = Math.ceil(def.pad * k * s + (extraPx || 0)) + 2;
    var c = SP.makeCanvas(Math.ceil(def.w * k * s) + mg * 2, Math.ceil(def.h * k * s) + mg * 2), cg = c.getContext('2d');
    cg.setTransform(s, 0, 0, s, mg, mg);
    cg.lineJoin = 'round'; cg.lineCap = 'round';
    SP.paint(cg, name, def.ax * def.w * k, def.ay * def.h * k, k, variant);
    return { c: c, x: m.e + (x - def.ax * def.w * k) * s - mg, y: m.f + (y - def.ay * def.h * k) * s - mg, s: s };
  }
  function tinted(src, color) {
    var c = SP.makeCanvas(src.width, src.height), cg = c.getContext('2d');
    cg.drawImage(src, 0, 0);
    cg.globalCompositeOperation = 'source-in';
    cg.fillStyle = color; cg.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function free(c) { c.width = 0; c.height = 0; }

  /**
   * stampO: the owner's art (SP.paint) with an outline of its own WHERE IT LIES ON TOP of what is
   * already painted; where it sticks out of the picture the registry's bake outlines it, so no edge
   * is ever doubled. For separate objects inside a picture (the fruit on a cat's head, fruit heaped
   * in a basket). Both the art and the outline are made at the resolution of the picture being
   * baked (SP.draw would resample the owner's cached bitmap twice). ow = outline width in u of g.
   */
  function stampO(g, name, x, y, k, variant, ow) {
    var s0 = pxPerU(g), r = Math.max(1, (ow == null ? ST.outlineW * 0.8 : ow) * s0);
    var sc = scratch(g, name, x, y, k, variant, r);
    if (!sc) { SP.paint(g, name, x, y, k, variant); return; }     // unknown name (recorded in SP.missing) or a turned context
    var sil = tinted(sc.c, ST.outline), n = Math.max(8, Math.min(28, Math.ceil(r * 5))), i, a;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    for (i = 0; i < n; i++) { a = i / n * TAU; g.drawImage(sil, sc.x + Math.cos(a) * r, sc.y + Math.sin(a) * r); }
    if (r > 2.5) for (i = 0; i < n; i++) { a = (i + 0.5) / n * TAU; g.drawImage(sil, sc.x + Math.cos(a) * r * 0.5, sc.y + Math.sin(a) * r * 0.5); }
    g.globalCompositeOperation = 'source-over';
    g.drawImage(sc.c, sc.x, sc.y);
    g.restore();
    free(sil); free(sc.c);
  }
  /** The silhouette of another artist's sprite in ONE flat colour (an emblem). */
  function stencil(g, name, x, y, k, color, variant) {
    var sc = scratch(g, name, x, y, k, variant, 0);
    if (!sc) return;
    var t = tinted(sc.c, color);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(t, sc.x, sc.y);
    g.restore();
    free(t); free(sc.c);
  }

  // ===========================================================================
  // COINS
  // ===========================================================================
  // One coin design everywhere: a fat disc (its thickness shows below the face), a groove inside
  // the rim, an apple pressed into the face, ONE glint. The small mat coin, the HUD coin, the
  // coin on the sack and the coins of the pad icons are all this function.
  var COIN_GROOVE = A.mix(GOLD, GOLD_D, 0.85), COIN_MARK = '#fff0a6';
  function coin(g, cx, cy, r, plain) {
    var th = r * 0.2;
    A.flat(g, circ(cx, cy + th, r), GOLD_EDGE);
    vol(g, circ(cx, cy, r), GOLD, [-r * 0.2, -r * 0.24], GOLD_D);
    if (!plain) {
      A.stroke(g, circ(cx, cy, r * 0.74), COIN_GROOVE, r * 0.11);
      stencil(g, 'sym_apple', cx + r * 0.02, cy + r * 0.02, r * 1.2, COIN_MARK);
    }
    A.shine(g, cx - r * 0.46, cy - r * 0.5, r * 0.27, r * 0.15, -0.7, 0.85);
  }
  /** One coin of a stack, seen from the front and a little from above: wall + top face. */
  function coinSlab(g, cx, cy, rx, ry, th, top) {
    function wall(g) {
      g.beginPath();
      g.moveTo(cx - rx, cy); g.lineTo(cx - rx, cy + th);
      g.ellipse(cx, cy + th, rx, ry, 0, PI, 0, true);
      g.lineTo(cx + rx, cy); g.closePath();
    }
    vol(g, wall, GOLD_D, [-rx * 0.5, 0], GOLD_EDGE);
    // the lower edge of this coin against the one below
    g.beginPath(); g.ellipse(cx, cy + th, rx, ry, 0, 0.15, PI - 0.15);
    g.strokeStyle = A.alpha('#7a4300', 0.55); g.lineWidth = 0.022; g.lineCap = 'round'; g.stroke();
    A.flat(g, ell(cx, cy, rx, ry), top ? GOLD : A.mix(GOLD, GOLD_D, 0.35));
    if (top) {
      A.stroke(g, ell(cx, cy, rx * 0.66, ry * 0.62), COIN_GROOVE, 0.022);
      A.shine(g, cx - rx * 0.4, cy - ry * 0.3, rx * 0.3, ry * 0.26, -0.2, 0.85);
    }
  }

  SP.register('coin', function (g, variant, def) {
    coin(g, def.w / 2, def.h / 2 - 0.016, 0.152);
  });

  SP.register('coin_stack', function (g, variant, def) {
    var cx = def.w / 2;
    coinSlab(g, cx - 0.012, 0.355, 0.195, 0.075, 0.085, false);
    coinSlab(g, cx + 0.018, 0.262, 0.195, 0.075, 0.085, false);
    coinSlab(g, cx - 0.006, 0.17, 0.195, 0.075, 0.085, true);
  });

  // A bulging burlap sack, tied with a red cord, a big coin on its belly and one at its foot.
  var SACK = '#dcae6c', SACK_D = '#b9864a';
  SP.register('coin_sack', function (g, variant, def) {
    var cx = def.w / 2;
    // the gathered top above the cord
    vol(g, blob([[cx - 0.085, 0.215], [cx - 0.165, 0.1], [cx - 0.09, 0.035], [cx - 0.02, 0.085], [cx + 0.06, 0.03], [cx + 0.165, 0.095], [cx + 0.085, 0.215]], 0.5),
        SACK, [-0.03, -0.035], SACK_D);
    // the body
    vol(g, blob([[cx - 0.08, 0.2], [cx - 0.2, 0.31], [cx - 0.27, 0.47], [cx - 0.215, 0.61], [cx, 0.645], [cx + 0.215, 0.61], [cx + 0.27, 0.47], [cx + 0.2, 0.31], [cx + 0.08, 0.2]], 0.5),
        SACK, [-0.055, -0.06], SACK_D);
    // folds under the cord
    A.curve(g, [cx - 0.05, 0.25], [cx - 0.07, 0.29], [cx - 0.1, 0.32], ST.line, 0.025);
    A.curve(g, [cx + 0.05, 0.25], [cx + 0.07, 0.29], [cx + 0.11, 0.31], ST.line, 0.025);
    // the cord
    vol(g, rrect(cx - 0.105, 0.172, 0.21, 0.068, 0.034), PAL.red, [-0.015, -0.018]);
    // coins
    coin(g, cx - 0.005, 0.43, 0.118);
    coin(g, cx + 0.2, 0.575, 0.07, true);
  }, { pad: 0.08 });

  // ===========================================================================
  // THE UPGRADE PAD
  // ===========================================================================
  // A big floor button seen from above. "on": the cap stands proud of its skirt, bright orchid,
  // a glossy arc on the rim. "off": the cap is pressed flat, grey-mauve, matte. The dish in the
  // middle is one plain tone: icon above, price below.
  SP.register('pad', function (g, variant, def) {
    var on = variant !== 'off', P = on ? PADC.on : PADC.off;
    var c = def.w / 2, R = C.padRules.radius - 0.012, lift = on ? 0.05 : 0.012;
    var cy = c - lift / 2 + 0.005;
    A.flat(g, circ(c, cy + lift, R), P.skirt);
    vol(g, circ(c, cy, R), P.cap, [-0.05, -0.06]);
    A.flat(g, circ(c, cy, R - 0.105), P.dish);
    if (on) {
      // one glossy highlight on the rim, upper left: a long arc and a dot
      arc(g, c, cy, R - 0.052, PI * 1.06, PI * 1.4, 0.05, A.alpha('#ffffff', 0.75));
      arc(g, c, cy, R - 0.052, PI * 1.47, PI * 1.475, 0.05, A.alpha('#ffffff', 0.75));
    }
  });

  SP.register('pad_check', function (g, variant, def) {
    var c = def.w / 2;
    vol(g, circ(c, c, 0.225), UP, [-0.03, -0.035], UP_D);
    A.line(g, [[c - 0.115, c + 0.01], [c - 0.035, c + 0.09], [c + 0.115, c - 0.085]], '#ffffff', 0.082);
  });

  // ===========================================================================
  // THE 14 PAD ICONS
  // ===========================================================================
  // One bold object per icon, drawn about 0.7 u wide; render shows it at 0.8 of that on the
  // upper part of the plate (18 px on a phone). The object is the thing the upgrade changes,
  // stamped from its owner's sprite wherever one exists. What the upgrade DOES is said by one of
  // three marks, the same everywhere:
  //   a yellow up arrow   = bigger / more        (basket, tree, stand)
  //   yellow fast-forward = faster               (reels; the boots have wings)
  //   a green plus badge  = one more of these    (counter)
  //   white sparkles      = something new / precious (new fruit, clover, golden tree, backpacks)
  // The cats explain themselves by what they hold: the lever, a fruit, a backpack, coins.
  var ICON = { pad: 0.14 };
  var T = C.layout.tree;

  /** Fat up arrow: tip at (cx, yTip), flat end at yBase. */
  function upArrow(g, cx, yTip, yBase, headW, stemW, headH) {
    var hw = headW / 2, sw = stemW / 2, yh = yTip + headH;
    vol(g, rpoly([[cx, yTip], [cx + hw, yh], [cx + sw, yh], [cx + sw, yBase], [cx - sw, yBase], [cx - sw, yh], [cx - hw, yh]],
                 [0.035, 0.04, 0.012, 0.035, 0.035, 0.012, 0.04]), UPC, [-0.025, -0.03], UPC_D);
  }
  /** Dark edge around a shape, drawn only where it lies on top of what is already painted. */
  function edgeAtop(g, pathFn, w) {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    pathFn(g);
    g.strokeStyle = ST.outline; g.lineWidth = w * 2; g.lineJoin = 'round'; g.stroke();
    g.restore();
  }
  /** Green disc with a white plus. */
  function plusBadge(g, cx, cy, r) {
    edgeAtop(g, circ(cx, cy, r), 0.035);
    vol(g, circ(cx, cy, r), UP, [-r * 0.2, -r * 0.24], UP_D);
    A.flat(g, rrect(cx - r * 0.62, cy - r * 0.2, r * 1.24, r * 0.4, r * 0.12), '#ffffff');
    A.flat(g, rrect(cx - r * 0.2, cy - r * 0.62, r * 0.4, r * 1.24, r * 0.12), '#ffffff');
  }
  /** White four-point sparkle; it may lie on top of the object. */
  function twinkle(g, x, y, r, color) {
    function star(g) { A.star(g, x, y, r, r * 0.34, 4, 0); }
    edgeAtop(g, star, 0.035);
    A.flat(g, star, color || '#ffffff');
  }

  // ---- player pads ---------------------------------------------------------------------
  SP.register('padicon_biggerBasket', function (g, variant, def) {
    // the arrow rises out of the basket
    upArrow(g, 0.35, -0.055, 0.5, 0.42, 0.18, 0.21);
    SP.paint(g, 'basket', 0.35, 0.7, 0.76, 'l');
  }, ICON);

  // A tall bright boot with a white cuff and a wing at the ankle: the boots the player gets.
  var BOOT = PAL.player.bootsFast, SOLE = PAL.player.boots;
  SP.register('padicon_speedyBoots', function (g, variant, def) {
    var boot = rpoly([[0.27, 0.07], [0.49, 0.07], [0.49, 0.36], [0.63, 0.4], [0.71, 0.55], [0.69, 0.67], [0.25, 0.67]],
                     [0.03, 0.03, 0.07, 0.09, 0.08, 0.05, 0.07]);
    g.save();
    g.translate(0.35, 0.37); g.rotate(-0.14); g.translate(-0.33, -0.37);
    // wing: three feathers fanning back from the ankle
    var f = [[-2.62, 0.3, 0.075], [-2.95, 0.26, 0.07], [3.0, 0.2, 0.06]], i;
    for (i = 0; i < f.length; i++) {
      vol(g, (function (q) { return function (g) { A.leaf(g, 0.31, 0.42 + 0.0 * q[0], q[1], q[2], q[0]); }; })(f[i]), WHITE, [-0.012, -0.022], WHITE_SH);
    }
    vol(g, boot, BOOT, [-0.04, -0.045]);
    // sole
    g.save(); boot(g); g.clip();
    g.fillStyle = SOLE; g.fillRect(0, 0.6, 1, 0.2);
    g.restore();
    // cuff
    vol(g, rrect(0.235, 0.035, 0.29, 0.135, 0.06), WHITE, [-0.02, -0.025], WHITE_SH);
    A.shine(g, 0.585, 0.475, 0.05, 0.03, 0.5, 0.55);
    g.restore();
  }, ICON);

  // ---- tree pads -----------------------------------------------------------------------
  // The slot machine with its reels blurred, and "fast forward" above it.
  SP.register('padicon_oiledReels', function (g, variant, def) {
    var k = 0.225, cx = 0.35, cy = 0.49, i;
    g.save();
    g.translate(cx, cy); g.scale(1, 1.28);                 // taller than life: the reels must read at 18 px
    A.flat(g, rrect(-T.machine.w * k / 2 + 0.02, -T.machine.h * k / 2 + 0.02, T.machine.w * k - 0.04, T.machine.h * k - 0.04, 0.03), PAL.cream);
    for (i = 0; i < T.reels.length; i++) {
      var rx = (T.reels[i].x - T.machine.x) * k, ry = (T.reels[i].y - T.machine.y) * k;
      SP.paint(g, 'sym_frame', rx, ry, k, 'common');
      SP.paint(g, 'sym_blur', rx, ry, k);
    }
    SP.paint(g, 'machine', 0, 0, k, 'l1');
    g.restore();
    // fast forward
    function tri(x) {
      vol(g, rpoly([[x, -0.05], [x + 0.2, 0.105], [x, 0.26]], 0.04), UPC, [-0.02, -0.03], UPC_D);
    }
    tri(0.165); tri(0.355);
  }, ICON);

  SP.register('padicon_newFruits', function (g, variant, def) {
    SP.paint(g, 'sym_peach', 0.33, 0.4, 0.88);
    twinkle(g, 0.59, 0.11, 0.14);
    twinkle(g, 0.03, 0.4, 0.08);
  }, ICON);

  // A small copy of THE tree in the same language as the world artist's canopy: a cloud of
  // lobes lit from the upper left on a fat trunk with root toes.
  var TREE_GREEN = { mid: PAL.leaf, dark: PAL.leafDark, light: PAL.leafLight, wood: PAL.wood, woodDark: PAL.woodDark };
  var TREE_GOLD = { mid: '#ffcd2e', dark: '#eda01a', light: '#fff0a0', wood: '#f2a81c', woodDark: '#cf8310' };
  function miniTree(g, P, cx, baseY, s) {
    var cy = baseY - 0.47 * s, top = baseY - 0.36 * s;
    // trunk: flared, two root toes
    function trunk(g) {
      g.beginPath();
      g.moveTo(cx - 0.085 * s, top); g.lineTo(cx + 0.085 * s, top);
      g.quadraticCurveTo(cx + 0.085 * s, baseY - 0.09 * s, cx + 0.2 * s, baseY - 0.02 * s);
      g.quadraticCurveTo(cx + 0.1 * s, baseY + 0.035 * s, cx, baseY - 0.02 * s);
      g.quadraticCurveTo(cx - 0.1 * s, baseY + 0.035 * s, cx - 0.2 * s, baseY - 0.02 * s);
      g.quadraticCurveTo(cx - 0.085 * s, baseY - 0.09 * s, cx - 0.085 * s, top);
      g.closePath();
    }
    vol(g, trunk, P.wood, [-0.04 * s, 0], P.woodDark);
    // canopy
    var lobes = [[-0.215, 0.05, 0.135], [0.215, 0.05, 0.135], [-0.11, -0.085, 0.155], [0.12, -0.075, 0.15], [0, -0.02, 0.19], [0, 0.06, 0.15]];
    function cloud(g) {
      g.beginPath();
      for (var i = 0; i < lobes.length; i++) {
        var x = cx + lobes[i][0] * s, y = cy + lobes[i][1] * s, r = lobes[i][2] * s;
        g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); g.closePath();
      }
    }
    // its shadow on the trunk
    g.save(); trunk(g); g.clip(); g.translate(0, 0.045 * s); A.flat(g, cloud, P.woodDark); g.restore();
    vol(g, cloud, P.mid, [-0.05 * s, -0.06 * s], P.dark);
    // lit lobes at the upper left
    g.save(); cloud(g); g.clip();
    A.flat(g, circ(cx - 0.13 * s, cy - 0.125 * s, 0.1 * s), P.light);
    A.flat(g, circ(cx - 0.105 * s, cy - 0.09 * s, 0.11 * s), P.mid);
    A.flat(g, circ(cx - 0.255 * s, cy + 0.015 * s, 0.08 * s), P.light);
    A.flat(g, circ(cx - 0.225 * s, cy + 0.045 * s, 0.09 * s), P.mid);
    g.restore();
    // one leaf-clump scallop
    A.curve(g, [cx - 0.05 * s, cy + 0.04 * s], [cx + 0.06 * s, cy + 0.13 * s], [cx + 0.17 * s, cy + 0.03 * s], A.mix(P.mid, P.dark, 0.7), 0.035 * s);
  }
  function apple(g, x, y, r) {
    A.flat(g, circ(x, y, r + 0.016), A.alpha(ST.outline, 0.6));
    A.flat(g, circ(x, y, r), '#e23d3d');
    A.shine(g, x - r * 0.3, y - r * 0.35, r * 0.34, r * 0.24, -0.6, 0.6);
  }
  SP.register('padicon_bushierTree', function (g, variant, def) {
    upArrow(g, 0.6, -0.055, 0.5, 0.27, 0.12, 0.17);
    miniTree(g, TREE_GREEN, 0.3, 0.7, 0.9);
    apple(g, 0.16, 0.34, 0.043); apple(g, 0.33, 0.21, 0.043); apple(g, 0.42, 0.37, 0.043);
  }, ICON);

  SP.register('padicon_luckyClover', function (g, variant, def) {
    SP.paint(g, 'clover', 0.34, 0.37, 1.2);
    twinkle(g, 0.61, 0.1, 0.13);
    twinkle(g, 0.08, 0.14, 0.08);
  }, ICON);

  // The Lever Cat reaching for the lever's red knob.
  SP.register('padicon_leverCat', function (g, variant, def) {
    var k = 0.7, fx = 0.26, fy = 0.695, paw = C.look.attach.leverCat.paw;
    var kx = fx + paw.x * k + 0.085, ky = fy - paw.z * k + 0.01;         // the knob sits in the paw
    var len = T.lever.length, kl = 0.62, ang = -0.3;
    g.save();
    g.translate(kx - Math.sin(ang) * len * kl, ky + Math.cos(ang) * len * kl); g.rotate(ang);
    SP.paint(g, 'lever', 0, 0, kl);
    g.restore();
    SP.paint(g, 'cat_pull', fx, fy, k, C.cats.coats[C.cats.leverCoat]);
  }, ICON);

  SP.register('padicon_goldenTree', function (g, variant, def) {
    miniTree(g, TREE_GOLD, 0.35, 0.7, 0.98);
    twinkle(g, 0.58, 0.1, 0.125);
    twinkle(g, 0.1, 0.36, 0.08);
  }, ICON);

  // ---- cat pads ------------------------------------------------------------------------
  var HAULER = C.cats.coats[C.cats.haulerCoats[0]];
  SP.register('padicon_haulerCat', function (g, variant, def) {
    var k = 0.57;
    SP.paint(g, 'cat_carry_f', 0.35, 0.695, k, HAULER);
    stampO(g, 'fruit_apple', 0.35, 0.695 - (C.look.attach.cat.stackBase.z + 0.03) * k, 0.5);
  }, ICON);

  SP.register('padicon_catBackpacks', function (g, variant, def) {
    SP.paint(g, 'cat_idle_b', 0.35, 0.695, 0.66, HAULER + '_pack');
    twinkle(g, 0.62, 0.12, 0.11);
  }, ICON);

  // ---- stand pads ----------------------------------------------------------------------
  SP.register('padicon_signboard', function (g, variant, def) {
    var k = 0.6, top = -0.02;
    g.save();
    g.beginPath(); g.rect(-1, -1, 3, 1 + 0.67); g.clip();
    SP.paint(g, 'signboard', 0.35, top + 2.0 * k, k);
    g.restore();
    // planted in a tuft of grass
    vol(g, blob([[0.14, 0.7], [0.19, 0.62], [0.28, 0.6], [0.35, 0.56], [0.43, 0.6], [0.52, 0.62], [0.56, 0.7]], 0.4), PAL.leaf, [-0.02, -0.025], PAL.leafDark);
  }, ICON);

  // The stall, taller than life so its striped cloth reads, fruit on the table, and the arrow.
  SP.register('padicon_biggerStand', function (g, variant, def) {
    upArrow(g, 0.35, -0.055, 0.5, 0.32, 0.14, 0.18);
    g.save();
    g.translate(0.35, 0.7); g.scale(0.205, 0.3);
    SP.paint(g, 'stand_0', 0, 0, 1);
    g.restore();
    stampO(g, 'fruit_apple', 0.15, 0.36, 0.42);
    stampO(g, 'fruit_orange', 0.56, 0.36, 0.42);
  }, ICON);

  SP.register('padicon_cashierCat', function (g, variant, def) {
    SP.paint(g, 'cat_sweep', 0.27, 0.69, 0.72, C.cats.coats[C.cats.cashierCoat]);
    coin(g, 0.57, 0.16, 0.085, true);
    coin(g, 0.64, 0.585, 0.095, true);
  }, ICON);

  SP.register('padicon_secondCounter', function (g, variant, def) {
    SP.paint(g, 'counter', 0.33, 0.7, 0.66);
    plusBadge(g, 0.59, 0.13, 0.125);
  }, ICON);

  // ===========================================================================
  // GUIDE MARKER
  // ===========================================================================
  // Ground ring: four bright arcs (a target, not one more progress ring) on a soft dark under-
  // stroke, so it shows on grass, dirt, the mat and a pad alike.
  SP.register('guide_ring', function (g, variant, def) {
    var c = def.w / 2, r = 0.765, gap = 0.2, i;
    g.save();
    g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 0.07 * pxPerU(g);
    for (i = 0; i < 4; i++) arc(g, c, c, r, i * PI / 2 - PI / 4 + gap, i * PI / 2 + PI / 4 - gap, 0.15, A.alpha(ST.outline, 0.3));
    g.restore();
    for (i = 0; i < 4; i++) arc(g, c, c, r, i * PI / 2 - PI / 4 + gap, i * PI / 2 + PI / 4 - gap, 0.095, WHITE);
  }, { pad: 0.06 });

  // Arrow: one plump white arrow pointing down, tip at the anchor. It is the one thing a new
  // player must not miss, so it is drawn as large as its place allows: wider and taller than its
  // box (pad), which costs nothing because only the tip is positioned.
  SP.register('guide_arrow', function (g, variant, def) {
    var cx = def.w / 2, by = def.h, k = 1.2;
    function P(x, y) { return [cx + x * k, by + y * k]; }
    // the rounded tip (r 0.08) lies 0.065 above its corner point: with the outline it ends at the anchor
    var pts = [P(-0.125, -0.855), P(0.125, -0.855), P(0.125, -0.5), P(0.31, -0.5), P(0, 0.02), P(-0.31, -0.5), P(-0.125, -0.5)];
    vol(g, rpoly(pts, [0.08, 0.08, 0.035, 0.09, 0.08, 0.09, 0.035]), WHITE, [-0.055, -0.06], '#ffc13d');
  }, { pad: 0.2 });

  // ===========================================================================
  // HUD
  // ===========================================================================
  SP.register('icon_coin', function (g, variant, def) {
    coin(g, 0.5, 0.46, 0.415);
  });

  // ---- the three glyph buttons: one chunky shape each, one colour each ----------------
  var SPEAKER = PAL.blue, SPEAKER_OFF = '#a9afb9';
  function speaker(g, color) {
    vol(g, rpoly([[0.1, 0.37], [0.28, 0.37], [0.5, 0.17], [0.5, 0.83], [0.28, 0.63], [0.1, 0.63]], [0.05, 0.03, 0.06, 0.06, 0.03, 0.05]), color, [-0.03, -0.035]);
  }
  SP.register('icon_sound_on', function (g, variant, def) {
    arc(g, 0.52, 0.5, 0.18, -0.75, 0.75, 0.095, SPEAKER);
    arc(g, 0.52, 0.5, 0.34, -0.8, 0.8, 0.095, SPEAKER);
    speaker(g, SPEAKER);
  });
  SP.register('icon_sound_off', function (g, variant, def) {
    speaker(g, SPEAKER_OFF);
    A.line(g, [[0.62, 0.36], [0.9, 0.64]], PAL.red, 0.105);
    A.line(g, [[0.9, 0.36], [0.62, 0.64]], PAL.red, 0.105);
  });
  SP.register('icon_restart', function (g, variant, def) {
    var c = 0.5, r = 0.27, a0 = 0.5, a1 = -PI * 0.3, col = PAL.orange;
    arc(g, c, c, r, a0, TAU + a1, 0.15, col, 'butt');
    arc(g, c, c, r, a0, a0 + 0.01, 0.15, col);                 // the round tail
    // the head: a fat triangle on the end of the arc, pointing on along the circle (clockwise)
    var ex = c + Math.cos(a1) * r, ey = c + Math.sin(a1) * r, tx = -Math.sin(a1), ty = Math.cos(a1), nx = Math.cos(a1), ny = Math.sin(a1);
    A.flat(g, rpoly([[ex - nx * 0.215 - tx * 0.03, ey - ny * 0.215 - ty * 0.03], [ex + nx * 0.215 - tx * 0.03, ey + ny * 0.215 - ty * 0.03], [ex + tx * 0.3, ey + ty * 0.3]], 0.045), col);
  });
  SP.register('icon_play', function (g, variant, def) {
    vol(g, rpoly([[0.27, 0.15], [0.86, 0.5], [0.27, 0.85]], 0.09), PAL.green, [-0.04, -0.05], UP_D);
    A.shine(g, 0.37, 0.36, 0.045, 0.11, -0.25, 0.5);
  });

  // ---- end card: three little objects ------------------------------------------------
  SP.register('icon_clock', function (g, variant, def) {
    var c = 0.5, cy = 0.52, i;
    // the button on top
    A.flat(g, rrect(c - 0.07, 0.03, 0.14, 0.16, 0.05), PAL.red);
    vol(g, circ(c, cy, 0.41), PAL.red, [-0.04, -0.05]);
    vol(g, circ(c, cy, 0.31), PAL.cream, [-0.03, -0.035], '#ecd9ae');
    for (i = 0; i < 4; i++) A.flat(g, circ(c + Math.cos(i * PI / 2) * 0.235, cy + Math.sin(i * PI / 2) * 0.235, 0.032), '#b79b6c');
    A.line(g, [[c, cy], [c, cy - 0.2]], ST.outline, 0.075);
    A.line(g, [[c, cy], [c + 0.14, cy + 0.07]], ST.outline, 0.075);
    A.flat(g, circ(c, cy, 0.055), PAL.red);
  });

  // Fruit sold: the player's big basket heaped with fruit (all stamped).
  SP.register('icon_basket', function (g, variant, def) {
    var k = 1.0, bx = 0.5, by = 0.95, rimY = by - (C.look.attach.player.basketH[2] - 0.06) * k;
    SP.paint(g, 'basket', bx, by, k, 'l');
    stampO(g, 'fruit_pear', 0.5, 0.33, 0.62);
    stampO(g, 'fruit_apple', 0.31, 0.52, 0.62);
    stampO(g, 'fruit_orange', 0.67, 0.53, 0.62);
    // the front of the basket again, over the fruit
    g.save(); g.beginPath(); g.rect(-1, rimY, 3, 2); g.clip();
    SP.paint(g, 'basket', bx, by, k, 'l');
    g.restore();
  }, { pad: 0.1 });

  // ---- move hint -------------------------------------------------------------------------
  // The pointing hand every phone player knows: white glove, index finger up, red cuff (the
  // player's shirt). The touching fingertip is at (0.5, 0.2) of the box = hudLook.thumbTip.
  SP.register('icon_thumb', function (g, variant, def) {
    function capsule(ax, ay, bx, by, w) {
      return function (g) {
        var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, a = Math.atan2(dy, dx);
        g.beginPath();
        g.moveTo(ax + nx, ay + ny); g.lineTo(bx + nx, by + ny);
        g.arc(bx, by, w / 2, a + PI / 2, a - PI / 2, true);
        g.lineTo(ax - nx, ay - ny);
        g.arc(ax, ay, w / 2, a - PI / 2, a + PI / 2, true);
        g.closePath();
      };
    }
    var SH = [-0.03, -0.035];
    // drawn around the fingertip (the origin), leaning a little like a hand that reaches in
    g.translate(0.5, 0.2); g.rotate(-0.17); g.scale(0.95, 0.95);
    // cuff
    vol(g, rrect(-0.085, 0.63, 0.4, 0.15, 0.05), PAL.red, SH);
    // thumb
    vol(g, capsule(-0.03, 0.55, -0.2, 0.37, 0.15), WHITE, SH, WHITE_SH);
    // palm
    vol(g, blob([[-0.1, 0.37], [0.1, 0.33], [0.28, 0.37], [0.335, 0.51], [0.29, 0.66], [0.1, 0.7], [-0.07, 0.67], [-0.13, 0.53]], 0.5), WHITE, SH, WHITE_SH);
    // the folded fingers
    vol(g, capsule(0.175, 0.41, 0.175, 0.335, 0.135), WHITE, SH, WHITE_SH);
    vol(g, capsule(0.285, 0.45, 0.285, 0.39, 0.12), WHITE, SH, WHITE_SH);
    // the index finger
    vol(g, capsule(0, 0, 0.02, 0.42, 0.195), WHITE, SH, WHITE_SH);
    A.curve(g, [0.112, 0.4], [0.122, 0.46], [0.105, 0.51], ST.line, 0.03);
    A.curve(g, [0.232, 0.43], [0.24, 0.48], [0.225, 0.52], ST.line, 0.03);
  }, { pad: 0.08 });

  // Four key caps in the arrow-key T, each with an arrow SHAPE on it (no letters).
  SP.register('icon_keys', function (g, variant, def) {
    var s = 0.43, gap = 0.035, x0 = (def.w - 3 * s - 2 * gap) / 2, y0 = 0.045, INK = '#6a5240';
    function key(x, y, rot) {
      A.flat(g, rrect(x, y + 0.02, s, s, 0.09), '#cbbfa9');
      A.flat(g, rrect(x, y, s, s - 0.065, 0.09), WHITE);
      g.save();
      g.translate(x + s / 2, y + (s - 0.065) / 2); g.rotate(rot);
      A.flat(g, rpoly([[0, -0.115], [0.125, 0.075], [-0.125, 0.075]], 0.03), INK);
      g.restore();
    }
    key(x0 + s + gap, y0, 0);
    key(x0, y0 + s + gap + 0.02, -PI / 2);
    key(x0 + s + gap, y0 + s + gap + 0.02, PI);
    key(x0 + 2 * (s + gap), y0 + s + gap + 0.02, PI / 2);
  });

  // ---- buttons and joystick ---------------------------------------------------------------
  // Same build as the balance plate drawn by hud.js: panel colour, a shade lip below.
  SP.register('hud_button', function (g, variant, def) {
    var pressed = variant === 'pressed', r = 0.44;
    A.flat(g, circ(0.5, 0.56, r), A.shade(PAL.ui.panel, 0.2));
    A.flat(g, circ(0.5, pressed ? 0.545 : 0.49, r), pressed ? A.shade(PAL.ui.panel, 0.07) : PAL.ui.panel);
  });

  SP.register('joy_base', function (g, variant, def) {
    var c = def.w / 2, i;
    var gr = g.createRadialGradient(c, c, 0, c, c, 1);
    gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.20)'); gr.addColorStop(1, 'rgba(255,255,255,0.30)');
    g.fillStyle = gr; A.circle(g, c, c, 0.985); g.fill();
    arc(g, c, c, 0.93, 0, TAU, 0.022, A.alpha(ST.outline, 0.2));
    arc(g, c, c, 0.972, 0, TAU, 0.056, 'rgba(255,255,255,0.8)');
    // four quiet direction marks
    for (i = 0; i < 4; i++) {
      g.save(); g.translate(c, c); g.rotate(i * PI / 2);
      A.flat(g, rpoly([[0, -0.83], [0.1, -0.7], [-0.1, -0.7]], 0.025), 'rgba(255,255,255,0.55)');
      g.restore();
    }
  }, { pad: 0.03 });

  SP.register('joy_knob', function (g, variant, def) {
    var c = def.w / 2;
    vol(g, circ(c, c, 0.345), WHITE, [-0.045, -0.055], WHITE_SH);
    A.stroke(g, circ(c - 0.01, c - 0.012, 0.2), A.alpha('#b9a488', 0.55), 0.035);
    A.shine(g, c - 0.15, c - 0.18, 0.085, 0.05, -0.7, 0.9);
  });

  // ===========================================================================
  // PARTICLES (no outline; tiny, bright, drawn by the hundred)
  // ===========================================================================
  SP.register('p_leaf', function (g, variant, def) {
    var gold = variant === 'gold';
    vol(g, function (g) { A.leaf(g, 0.005, def.h / 2, def.w - 0.01, def.h * 0.62, 0); }, gold ? '#fff1a2' : '#baf07e', [0, -0.04], gold ? GOLD_D : PAL.leafDark);
  }, { pad: 0.01 });

  SP.register('p_spark', function (g, variant, def) {
    var c = def.w / 2, gold = variant === 'gold';
    A.soft(g, c, c, c, c, gold ? GOLD : '#ffffff', 0.4);
    sparkle(g, c, c, 0.1, gold ? GOLD_L : '#ffffff');
    A.flat(g, circ(c, c, 0.028), '#ffffff');
  }, { pad: 0.01 });

  SP.register('p_star', function (g, variant, def) {
    var c = def.w / 2, gold = variant !== 'white';
    function star(R, color) {
      A.star(g, c, c + 0.008, R, R * 0.5, 5, 0);
      g.fillStyle = color; g.fill();
      g.strokeStyle = color; g.lineWidth = R * 0.3; g.lineJoin = 'round'; g.stroke();
    }
    star(0.105, gold ? GOLD_D : '#ffe9a6');
    star(0.076, gold ? GOLD : '#ffffff');
    if (gold) A.shine(g, c - 0.028, c - 0.022, 0.026, 0.017, -0.6, 0.8);
  }, { pad: 0.01 });

  SP.register('p_dust', function (g, variant, def) {
    var col = '#f6ecd6';
    A.soft(g, 0.11, 0.18, 0.1, 0.095, col, 0.8);
    A.soft(g, 0.2, 0.17, 0.095, 0.09, col, 0.8);
    A.soft(g, 0.155, 0.12, 0.105, 0.1, col, 0.9);
  }, { pad: 0.01 });

  SP.register('p_heart', function (g, variant, def) {
    var cx = def.w / 2, cy = def.h / 2;
    A.flat(g, heart(cx, cy + 0.005, 0.225, 0.2), '#e9527f');
    A.flat(g, heart(cx - 0.006, cy - 0.004, 0.17, 0.15), '#ff86a8');
    A.shine(g, cx - 0.045, cy - 0.04, 0.026, 0.017, -0.6, 0.8);
  }, { pad: 0.01 });

  var CONFETTI = { red: PAL.red, orange: PAL.orange, yellow: PAL.yellow, green: PAL.green, blue: PAL.blue, purple: PAL.purple };
  SP.register('p_confetti', function (g, variant, def) {
    var col = CONFETTI[variant] || PAL.red, w = def.w, h = def.h;
    // a folded paper strip: lit half, shaded half
    A.flat(g, rpoly([[0.012, 0.014], [w - 0.03, 0.006], [w - 0.012, h - 0.014], [0.03, h - 0.006]], 0.014), A.shade(col, 0.22));
    A.flat(g, rpoly([[0.012, 0.014], [w * 0.52, 0.01], [w * 0.56, h - 0.01], [0.03, h - 0.006]], 0.014), A.tint(col, 0.22));
  }, { pad: 0.01 });

  SP.register('p_glow', function (g, variant, def) {
    var c = def.w / 2;
    A.soft(g, c, c, c, c, variant === 'gold' ? '#ffe27a' : '#ffffff', 0.9);
  }, { pad: 0.01 });

  SP.register('p_ring', function (g, variant, def) {
    var c = def.w / 2, r = 0.44, w = 0.05;
    var gr = g.createRadialGradient(c, c, r - w, c, c, r + w);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.38, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.62, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; A.circle(g, c, c, r + w); g.fill();
  }, { pad: 0.01 });

  // Anything not drawn above stays a labelled placeholder instead of a hole (CONTRACT E.3).
  FTS.Sprites.registerPlaceholders('ui');

})(FTS);

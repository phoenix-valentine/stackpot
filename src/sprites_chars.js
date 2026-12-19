/* ==========================================================================
 * src/sprites_chars.js  —  the player, the cats, the customers, their baskets,
 * the thought bubble and the zzz.
 * Owner: character artist.   Browser-only.
 *
 * Names, sizes, anchors, variants: FTS.Sprites.MANIFEST (owner 'chars') =
 * docs/CONTRACT.md section E.4. Animation convention: section E.2.
 *   <who>_<pose>_<f|b>   pose: idle, walk1, walk2, carry, cwalk1, cwalk2
 *                        f = seen from the front, b = seen from behind
 *   Art faces screen-RIGHT; the renderer flips it to face left.
 *   Anchor = the point between the feet (0.5, 0.95 of the box).
 *
 * HOW THIS FILE IS BUILT
 *   1. A small tool kit on top of FTS.Sprites.art: part() = one flat volume with
 *      the house shade crescent, limb() = a shaded thick stroke, both with a thin
 *      interior contour where they lie on top of another part.
 *   2. Every character is drawn in FEET SPACE: origin = the sprite's anchor (the
 *      point between the feet), x to the right, y DOWN (so heights are negative).
 *      A frame is "one rig + a pose + a palette": drawPlayer, drawCat*, drawCust.
 *      Head and grounded foot are at the same coordinates in every frame of a
 *      character, so swapping frames never jitters (E.2).
 *   3. Variants only change the palette and small add-ons (boots, backpack, coat
 *      pattern, hair and clothes), never the rig.
 *   4. The registrations are at the end. Draw functions run only when a sprite is
 *      baked, never per frame.
 *
 * House style (E.1): fills only (the registry bakes the outline), two tones,
 * light from the upper left, no text, fully opaque.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE, C = FTS.CONFIG;
  var AT = C.look.attach;

  // ===========================================================================
  // 1. Tool kit
  // ===========================================================================
  var NONE = {};
  function NOOP() {}
  // Laid over an opaque fill this gives exactly art.shade(colour): the shade tone of ANY colour
  // underneath, so coat patterns and clothes get the same crescent as their base.
  var SHADE = A.alpha(A.shade('#ffffff', 1), ST.shadeAmt);
  var EDGE = 0.02;            // u: visible width of an interior contour (STYLE.line)
  var SM = [-0.022, -0.027];  // shade shift for small parts (hands, paws, feet)
  var MD = [-0.032, -0.04];   // shade shift for medium parts (bodies of cats, baskets)
  // The shade crescent needs Path2D.addPath with a matrix (every current browser has it). Without
  // it the parts are simply painted flat instead of failing.
  var CAN_SHADE = typeof DOMMatrix === 'function' && typeof Path2D === 'function' && typeof Path2D.prototype.addPath === 'function';

  // ---- paths as Path2D, built with the shared art.* path helpers --------------
  /** Path2D filled in by fn(p); p accepts the art.* path helpers (they call beginPath first). */
  function mk(fn) { var p = new Path2D(); p.beginPath = NOOP; fn(p); return p; }
  function pBlob(pts, t) { return mk(function (p) { A.blob(p, pts, t); }); }
  function pEll(cx, cy, rx, ry, rot) { return mk(function (p) { A.ellipse(p, cx, cy, rx, ry, rot || 0); }); }
  function pCirc(cx, cy, r) { return mk(function (p) { A.circle(p, cx, cy, r); }); }
  function pRR(x, y, w, h, r) { return mk(function (p) { A.rrect(p, x, y, w, h, r); }); }
  function pPoly(pts) { return mk(function (p) { A.poly(p, pts); }); }
  /** Open polyline. */
  function pLine(pts) {
    var p = new Path2D();
    p.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
    return p;
  }
  /** Open smooth curve through 3 points (quadratic that passes through the middle one). */
  function pBend(a, m, b) {
    var p = new Path2D();
    p.moveTo(a[0], a[1]);
    p.quadraticCurveTo(2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2, b[0], b[1]);
    return p;
  }
  function pCubic(c) {
    var p = new Path2D();
    p.moveTo(c[0][0], c[0][1]);
    p.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]);
    return p;
  }
  /** Point on a cubic [a, c1, c2, b] at t, and the part of the cubic from t to 1. */
  function cubicAt(c, t) {
    var u = 1 - t;
    return [u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0],
            u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]];
  }
  function lerpPt(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function cubicTail(c, t) {
    var ab = lerpPt(c[0], c[1], t), bc = lerpPt(c[1], c[2], t), cd = lerpPt(c[2], c[3], t);
    var abc = lerpPt(ab, bc, t), bcd = lerpPt(bc, cd, t);
    return [lerpPt(abc, bcd, t), bcd, cd, c[3]];
  }

  // ---- fills -------------------------------------------------------------------
  /** Thin interior contour around a path, drawn ONLY where something is already painted. */
  function edge(g, path, extra) {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.strokeStyle = ST.line; g.lineWidth = EDGE * 2 + (extra || 0); g.lineJoin = 'round'; g.lineCap = 'round';
    g.stroke(path);
    g.restore();
  }
  /**
   * One volume in the house style: flat base colour, optional markings clipped to the shape,
   * ONE darker crescent at the lower right. `path` must be a simple closed Path2D.
   * o: { marks: fn(g), flat: true (no crescent), noEdge: true, shift: [dx, dy] }
   */
  function part(g, path, color, o) {
    o = o || NONE;
    if (!o.noEdge) edge(g, path);
    g.fillStyle = color;
    g.fill(path);
    var flat = o.flat || !CAN_SHADE;
    if (!o.marks && flat) return;
    g.save();
    g.clip(path);
    if (o.marks) o.marks(g);
    if (!flat) {
      var sh = o.shift || ST.shadeShift;
      var cres = new Path2D();
      cres.rect(-4, -4, 8, 8);
      cres.addPath(path, new DOMMatrix([1, 0, 0, 1, sh[0], sh[1]]));
      g.fillStyle = SHADE;
      g.fill(cres, 'evenodd');
    }
    g.restore();
  }
  /** A limb, tail or handle: thick round stroke along an open Path2D, shade tone on its lower right. */
  function limb(g, path, w, color, o) {
    o = o || NONE;
    g.save();
    g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
    if (!o.noEdge) {
      g.globalCompositeOperation = 'source-atop';
      g.strokeStyle = ST.line; g.lineWidth = w + EDGE * 2; g.stroke(path);
      g.globalCompositeOperation = 'source-over';
    }
    if (o.flat) { g.strokeStyle = color; g.lineWidth = w; g.stroke(path); g.restore(); return; }
    var d = Math.min(0.04, w * 0.36);
    g.strokeStyle = A.shade(color); g.lineWidth = w; g.stroke(path);
    g.translate(-d * 0.32, -d * 0.39);
    g.strokeStyle = color; g.lineWidth = w - d; g.stroke(path);
    g.restore();
  }
  /** Flat stroke used for markings inside part({ marks }). */
  function mark(g, path, w, color, cap) {
    g.save();
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = cap || 'round'; g.lineJoin = 'round';
    g.stroke(path);
    g.restore();
  }
  function fill(g, path, color) { g.fillStyle = color; g.fill(path); }

  // ---- faces ---------------------------------------------------------------------
  /**
   * Two eyes around (cx, cy), dx apart from the middle, radius r.
   * style: 'open' (art.eye), 'happy' (closed, arched up), 'sleep' (closed, arched down).
   * iris: colour of a lit eye for dark faces (null = plain dark dot); ink: colour of closed eyes.
   */
  function eyes(g, cx, cy, dx, r, style, iris, ink) {
    for (var s = -1; s <= 1; s += 2) {
      var x = cx + s * dx;
      if (style === 'open') {
        if (iris) { fill(g, pCirc(x, cy, r * 1.32), iris); A.eye(g, x, cy, r * 0.82); }
        else A.eye(g, x, cy, r);
      } else {
        var k = style === 'happy' ? -1 : 1, w = r * 1.25;
        A.curve(g, [x - w, cy - k * r * 0.35], [x, cy + k * r * 1.25], [x + w, cy - k * r * 0.35], ink || ST.outline, Math.max(0.03, r * 0.7));
      }
    }
  }

  // ===========================================================================
  // 2. Poses shared by the three upright characters
  //    l / r: [dx, lift] of the screen-left / screen-right foot (u). The art faces
  //    screen-right in a three-quarter view, so "forward" is +x.
  //    tilt: torso lean (rad), sw: arm swing direction.
  // ===========================================================================
  var GAIT = {
    stand: { l: [0, 0],         r: [0, 0],         tilt: 0,      sw: 0 },
    w1:    { l: [-0.05, 0.07],  r: [0.06, 0],      tilt: 0.05,   sw: 1 },   // right foot forward, left foot lifted behind
    w2:    { l: [0.075, 0],     r: [-0.045, 0.07], tilt: -0.05,  sw: -1 },  // left foot forward, right foot lifted behind
    jump:  { l: [-0.055, 0],    r: [0.055, 0],     tilt: 0,      sw: 0 }
  };
  var POSE = {
    idle:   { gait: 'stand', arms: 'down' },
    walk1:  { gait: 'w1',    arms: 'down' },
    walk2:  { gait: 'w2',    arms: 'down' },
    carry:  { gait: 'stand', arms: 'up' },
    cwalk1: { gait: 'w1',    arms: 'up' },
    cwalk2: { gait: 'w2',    arms: 'up' },
    cheer:  { gait: 'jump',  arms: 'v', happy: true }
  };
  /** Runs fn with the context rotated by `a` around (x, y). */
  function leaning(g, x, y, a, fn) {
    if (!a) { fn(); return; }
    g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y);
    fn();
    g.restore();
  }

  // ===========================================================================
  // 3. The player: a little farmer under a BIG straw hat (the one silhouette no
  //    cat and no customer has). Head top 1.335 u above the feet, just under the
  //    stack base (attach.player.stackBase.z = 1.38), where the basket sits.
  // ===========================================================================
  var PC = PAL.player;
  var P_HAIR = '#7a4526', P_BLUSH = A.mix(PC.skin, PAL.pink, 0.55), MOUTH = '#b8434f';
  var P_TORSO = pBlob([[-0.2, -0.66], [0.2, -0.66], [0.275, -0.47], [0.262, -0.275], [0.1, -0.215], [-0.1, -0.215], [-0.262, -0.275], [-0.275, -0.47]], 0.5);
  var P_HEAD = pEll(0, -0.875, 0.285, 0.262);
  var P_BRIM = pEll(0, -1.03, 0.485, 0.128);
  var P_CROWN = pBlob([[-0.265, -1.065], [-0.255, -1.2], [-0.16, -1.305], [0, -1.335], [0.16, -1.305], [0.255, -1.2], [0.265, -1.065], [0, -1.0]], 0.5);

  function playerLeg(g, s, G, boots, back) {
    var d = s < 0 ? G.l : G.r, fx = s * 0.13 + d[0], lift = d[1], tx = back ? 0 : 0.022;
    limb(g, pLine([[s * 0.12, -0.32], [fx, -0.14 - lift]]), 0.17, PC.pants);
    if (!boots) {
      part(g, pEll(fx + tx, -0.064 - lift, 0.125, 0.066), PC.boots, { shift: SM });
      return;
    }
    // Speedy Boots: tall bright boots with a white cuff and a little wing on the outer side:
    // swept up and back, three pointed feathers
    var wy = -lift;
    var wing = pPoly([[fx + s * 0.06, wy - 0.215], [fx + s * 0.275, wy - 0.36], [fx + s * 0.215, wy - 0.262], [fx + s * 0.275, wy - 0.245],
                      [fx + s * 0.195, wy - 0.185], [fx + s * 0.235, wy - 0.15], [fx + s * 0.06, wy - 0.115]]);
    part(g, wing, PC.trim, { shift: SM });
    limb(g, pLine([[fx, -0.2 - lift], [fx, -0.1 - lift]]), 0.175, PC.bootsFast);
    part(g, pEll(fx + tx, -0.068 - lift, 0.135, 0.07), PC.bootsFast, { shift: SM, noEdge: true });
    part(g, pRR(fx - 0.105, -0.262 - lift, 0.21, 0.07, 0.035), PC.trim, { shift: SM });
  }
  function playerArm(g, s, mode, sw) {
    var hx, hy, pth;
    if (mode === 'up') {            // holding the basket that sits on the hat
      hx = s * 0.335; hy = -1.245;
      pth = pBend([s * 0.235, -0.6], [s * 0.385, -0.9], [hx, hy]);
    } else if (mode === 'v') {      // cheering
      hx = s * 0.425; hy = -1.37;
      pth = pBend([s * 0.235, -0.6], [s * 0.395, -0.95], [hx, hy]);
    } else {                        // hanging, swinging while walking
      hx = s * 0.33 + sw * 0.02; hy = -0.365 - s * sw * 0.045;
      pth = pBend([s * 0.235, -0.6], [s * 0.315, -0.49], [hx, hy]);
    }
    limb(g, pth, 0.125, PC.body);
    part(g, pCirc(hx, hy, 0.07), PC.skin, { shift: SM });
  }
  function playerHat(g, back) {
    part(g, P_BRIM, PC.hat);
    part(g, P_CROWN, PC.hat, {
      marks: function (g) { mark(g, pBend([-0.3, -1.105], [0, -1.045], [0.3, -1.105]), 0.08, PC.body); }
    });
    if (back) {                     // the ribbon's bow, only seen from behind
      limb(g, pLine([[-0.005, -1.06], [-0.075, -0.955]]), 0.055, PC.body, { noEdge: true });
      limb(g, pLine([[0.005, -1.06], [0.07, -0.945]]), 0.055, PC.body, { noEdge: true });
      part(g, pCirc(0, -1.065, 0.045), PC.body, { shift: SM });
    }
  }
  function drawPlayer(g, poseName, back, boots) {
    var P = POSE[poseName], G = GAIT[P.gait], raised = P.arms !== 'down';
    if (back && raised) { playerArm(g, -1, P.arms, 0); playerArm(g, 1, P.arms, 0); }
    playerLeg(g, -1, G, boots, back);
    playerLeg(g, 1, G, boots, back);
    leaning(g, 0, -0.66, G.tilt, function () {
      part(g, P_TORSO, PC.body, {
        marks: function (g) {
          // dungarees: trousers, bib and straps (crossed on the back)
          fill(g, pRR(-0.4, -0.415, 0.8, 0.3, 0), PC.pants);
          if (back) {
            mark(g, pLine([[-0.15, -0.68], [0.1, -0.4]]), 0.075, PC.pants);
            mark(g, pLine([[0.15, -0.68], [-0.1, -0.4]]), 0.075, PC.pants);
          } else {
            fill(g, pRR(-0.125, -0.56, 0.25, 0.2, 0.05), PC.pants);
            mark(g, pLine([[-0.1, -0.54], [-0.15, -0.68]]), 0.07, PC.pants);
            mark(g, pLine([[0.1, -0.54], [0.15, -0.68]]), 0.07, PC.pants);
            fill(g, pCirc(-0.085, -0.515, 0.03), PAL.gold);
            fill(g, pCirc(0.085, -0.515, 0.03), PAL.gold);
          }
        }
      });
    });
    if (!raised) { playerArm(g, -1, 'down', G.sw); playerArm(g, 1, 'down', G.sw); }
    if (back) {
      part(g, pEll(0, -0.87, 0.295, 0.268), P_HAIR);
    } else {
      part(g, pEll(-0.265, -0.9, 0.06, 0.1), P_HAIR, { shift: SM });
      part(g, pEll(0.275, -0.9, 0.05, 0.09), P_HAIR, { shift: SM });
      part(g, P_HEAD, PC.skin, {
        marks: function (g) {
          // a fringe under the brim, rosy cheeks
          fill(g, pBlob([[-0.3, -1.0], [0.0, -1.0], [0.0, -0.9], [-0.09, -0.875], [-0.2, -0.86], [-0.3, -0.8]], 0.4), P_HAIR);
          fill(g, pEll(-0.15, -0.745, 0.05, 0.034), P_BLUSH);
          fill(g, pEll(0.235, -0.745, 0.045, 0.034), P_BLUSH);
        }
      });
      eyes(g, 0.05, -0.81, 0.118, 0.047, P.happy ? 'happy' : 'open');
      if (P.happy) fill(g, pEll(0.05, -0.715, 0.05, 0.042), MOUTH);
      else A.curve(g, [-0.005, -0.73], [0.05, -0.685], [0.105, -0.73], ST.outline, 0.03);
    }
    playerHat(g, back);
    if (!back && raised) { playerArm(g, -1, P.arms, 0); playerArm(g, 1, P.arms, 0); }
  }

  // ===========================================================================
  // 4. The basket on the player's head: the base of the stack. Bottom-centre at
  //    the anchor; its height is attach.player.basketH[level], the first fruit
  //    sits 60 % up (View.stackSlot), i.e. down in the opening.
  // ===========================================================================
  var WICKER = '#d9a05b', WICKER_DARK = '#a86f37', WICKER_RIM = '#efc078', WICKER_IN = '#74482a';
  var BASKET_W = { s: 0.58, m: 0.72, l: 0.86 };
  function drawBasket(g, variant) {
    var i = variant === 'l' ? 2 : (variant === 'm' ? 1 : 0);
    var W = BASKET_W[variant] || BASKET_W.s, H = AT.player.basketH[i], hw = W / 2, ry = 0.058;
    var top = -H + ry;                 // centre line of the rim ellipse
    var bw = hw * 0.7;                 // half width of the foot
    // a bowl: straight under the rim, a round belly, a flat foot (never wider than the rim)
    var body = new Path2D();
    body.moveTo(-hw + 0.01, top);
    body.bezierCurveTo(-hw + 0.01, top * 0.5, -bw - 0.035, -0.005, -bw + 0.04, 0);
    body.lineTo(bw - 0.04, 0);
    body.bezierCurveTo(bw + 0.035, -0.005, hw - 0.01, top * 0.5, hw - 0.01, top);
    body.closePath();
    part(g, body, WICKER, {
      shift: MD,
      marks: function (g) {
        // woven bands that follow the bowl, and a few upright canes
        var n = i + 1, k;
        for (k = 1; k <= n; k++) {
          var y = top + (0 - top) * (k / (n + 0.6)) + 0.012;
          mark(g, pBend([-hw, y - 0.022], [0, y + 0.022], [hw, y - 0.022]), 0.034, WICKER_DARK);
        }
        var canes = 3 + i * 2;
        for (k = 0; k < canes; k++) {
          var t = (k + 0.5) / canes * 2 - 1;
          A.line(g, [[t * hw * 0.93, top + 0.02], [t * bw * 0.9, 0]], ST.line, 0.022);
        }
      }
    });
    part(g, pEll(0, top, hw, ry), WICKER_RIM, { shift: SM });
    part(g, pEll(0, top + 0.004, hw - 0.05, ry - 0.026), WICKER_IN, { flat: true });
  }

  // ===========================================================================
  // 5. Cats: round, big-headed, upright workers. Ear tips 0.99 u above the feet,
  //    just under attach.cat.stackBase.z (1.02).
  // ===========================================================================
  var CAT_PINK = '#ffa9b8', CAT_NOSE = '#e8788a', PACK = PAL.blue, PACK_DARK = '#2f6fc4';
  var HEAD_X = 0.02, HEAD_Y = -0.64, FACE_X = 0.04;      // the face sits a little to the right: 3/4 view
  var CAT_HEAD = pBlob([[0, -0.255], [0.17, -0.238], [0.285, -0.14], [0.325, 0.02], [0.3, 0.135], [0.19, 0.228], [0, 0.262], [-0.19, 0.228], [-0.3, 0.135], [-0.325, 0.02], [-0.285, -0.14], [-0.17, -0.238]], 0.5);
  var CAT_BODY = pBlob([[-0.15, -0.47], [0.15, -0.47], [0.215, -0.31], [0.24, -0.16], [0.15, -0.075], [-0.15, -0.075], [-0.24, -0.16], [-0.215, -0.31]], 0.5);
  var CAT_SEAT = pBlob([[-0.14, -0.37], [0.14, -0.37], [0.235, -0.22], [0.275, -0.08], [0.17, -0.005], [-0.17, -0.005], [-0.275, -0.08], [-0.235, -0.22]], 0.5);
  var CAT_LOAF = pBlob([[-0.39, -0.12], [-0.31, -0.29], [-0.12, -0.365], [0.1, -0.34], [0.29, -0.22], [0.36, -0.08], [0.25, -0.005], [-0.27, -0.005], [-0.37, -0.03]], 0.5);

  function ear(s, tilt) {
    return pBlob([[s * 0.335, -0.02], [s * (0.292 + tilt), -0.352], [s * 0.05, -0.215]], 0.28);
  }
  function earInner(s, tilt) {
    return pBlob([[s * 0.283, -0.1], [s * (0.268 + tilt), -0.288], [s * 0.125, -0.208]], 0.28);
  }
  function stripes(g, list, w, color) {
    for (var i = 0; i < list.length; i++) mark(g, pLine(list[i]), w, color);
  }

  // Coats (CONFIG.cats.coats; colours from PAL.coats). Each coat: palette + where its pattern goes.
  //   head(g, back): markings in HEAD space (centre of the head = origin), clipped to the head
  //   body(g, view): markings in FEET space, clipped to the body; view = front | back | sit | nap
  var K = PAL.coats;
  var COATS = {
    // ginger tabby: forehead and cheek stripes, ringed tail
    ginger: {
      base: K.ginger[0], light: K.ginger[2], muzzle: K.ginger[2], tailTip: K.ginger[2], tailRings: K.ginger[1],
      head: function (g, back) {
        var m = K.ginger[1];
        if (back) {
          stripes(g, [[[0, -0.3], [0, -0.08]], [[-0.12, -0.28], [-0.12, -0.12]], [[0.12, -0.28], [0.12, -0.12]],
                      [[-0.36, 0.03], [-0.2, 0.04]], [[0.36, 0.03], [0.2, 0.04]], [[-0.33, 0.13], [-0.21, 0.13]], [[0.33, 0.13], [0.21, 0.13]]], 0.055, m);
        } else {
          stripes(g, [[[FACE_X, -0.3], [FACE_X, -0.14]], [[FACE_X - 0.1, -0.28], [FACE_X - 0.095, -0.17]], [[FACE_X + 0.1, -0.28], [FACE_X + 0.095, -0.17]],
                      [[-0.36, 0.0], [-0.235, 0.015]], [[-0.34, 0.1], [-0.235, 0.095]], [[0.36, 0.0], [0.27, 0.015]], [[0.34, 0.1], [0.27, 0.095]]], 0.052, m);
        }
      },
      body: function (g, view) {
        var m = K.ginger[1];
        if (view === 'front') fill(g, pEll(0.02, -0.22, 0.125, 0.135), K.ginger[2]);
        else if (view === 'sit') {
          fill(g, pEll(0.02, -0.19, 0.13, 0.16), K.ginger[2]);
          stripes(g, [[[-0.3, -0.11], [-0.2, -0.125]], [[-0.28, -0.21], [-0.19, -0.22]], [[0.3, -0.11], [0.2, -0.125]], [[0.28, -0.21], [0.19, -0.22]]], 0.05, m);
        } else if (view === 'back') {
          mark(g, pBend([-0.26, -0.37], [0, -0.345], [0.26, -0.37]), 0.05, m);
          mark(g, pBend([-0.28, -0.265], [0, -0.24], [0.28, -0.265]), 0.05, m);
        } else stripes(g, [[[-0.25, -0.4], [-0.23, -0.24]], [[-0.11, -0.42], [-0.1, -0.27]], [[0.03, -0.42], [0.03, -0.28]]], 0.055, m);
      }
    },
    // grey with white mittens, socks and tail tip
    grey: {
      base: K.grey[0], light: K.grey[2], muzzle: K.grey[2], paw: K.grey[2], foot: K.grey[2], tailTip: K.grey[2], earTip: K.grey[1],
      head: function (g, back) {
        if (!back) fill(g, pBlob([[FACE_X - 0.045, -0.3], [FACE_X + 0.045, -0.3], [FACE_X + 0.03, -0.16], [FACE_X, -0.1], [FACE_X - 0.03, -0.16]], 0.4), K.grey[1]);
        else stripes(g, [[[0, -0.3], [0, -0.12]]], 0.07, K.grey[1]);
      },
      body: function (g, view) {
        if (view === 'front') fill(g, pEll(0.02, -0.22, 0.125, 0.135), K.grey[2]);
        else if (view === 'sit') fill(g, pEll(0.02, -0.19, 0.13, 0.16), K.grey[2]);
        else if (view === 'back') stripes(g, [[[0, -0.5], [0, -0.3]]], 0.07, K.grey[1]);
      }
    },
    // tuxedo: black with a white blaze, bib, paws and tail tip; bright eyes
    tux: {
      base: K.tux[0], light: K.tux[2], paw: K.tux[2], foot: K.tux[2], tailTip: K.tux[2], iris: '#d9ec6a', ink: '#f4f4f4',
      head: function (g, back) {
        if (back) return;
        fill(g, pBlob([[FACE_X, -0.13], [FACE_X + 0.07, 0.0], [FACE_X + 0.2, 0.1], [FACE_X + 0.2, 0.3], [FACE_X - 0.2, 0.3], [FACE_X - 0.2, 0.1], [FACE_X - 0.07, 0.0]], 0.5), K.tux[2]);
      },
      body: function (g, view) {
        if (view === 'front') fill(g, pEll(0.02, -0.33, 0.135, 0.2), K.tux[2]);
        else if (view === 'sit') fill(g, pEll(0.02, -0.25, 0.14, 0.2), K.tux[2]);
        else if (view === 'nap') fill(g, pEll(0.3, -0.03, 0.14, 0.1), K.tux[2]);
      }
    },
    // cream: the fluffy pale one, darker ears and tail tip, rosy cheeks, a tuft between the ears
    cream: {
      base: K.cream[0], light: K.cream[2], muzzle: K.cream[2], earL: K.cream[1], earR: K.cream[1], tailTip: K.cream[1], blush: '#ffb7a8', tuft: true,
      head: function () {},
      body: function (g, view) {
        if (view === 'front') fill(g, pEll(0.02, -0.22, 0.125, 0.135), K.cream[2]);
        else if (view === 'sit') fill(g, pEll(0.02, -0.19, 0.13, 0.16), K.cream[2]);
      }
    },
    // calico: white with one ginger and one black patch over the ears, patched body, two-coloured tail
    calico: {
      base: K.calico[0], light: K.calico[0], earL: K.calico[1], earR: K.calico[2], tail: K.calico[1], tailTip: K.calico[2],
      head: function (g, back) {
        if (back) {
          fill(g, pEll(-0.2, -0.14, 0.21, 0.2), K.calico[1]);
          fill(g, pEll(0.25, -0.12, 0.15, 0.2), K.calico[2]);
        } else {
          fill(g, pBlob([[-0.4, -0.3], [-0.02, -0.3], [0.0, -0.12], [-0.08, 0.06], [-0.22, 0.1], [-0.4, 0.06]], 0.5), K.calico[1]);
          fill(g, pBlob([[0.13, -0.3], [0.4, -0.3], [0.4, -0.06], [0.3, -0.07], [0.21, -0.1], [0.15, -0.17]], 0.5), K.calico[2]);
        }
      },
      body: function (g, view) {
        if (view === 'front') { fill(g, pCirc(0.22, -0.14, 0.125), K.calico[1]); fill(g, pCirc(-0.22, -0.36, 0.115), K.calico[2]); }
        else if (view === 'back') { fill(g, pEll(-0.14, -0.33, 0.16, 0.14), K.calico[1]); fill(g, pEll(0.18, -0.15, 0.14, 0.12), K.calico[2]); }
        else if (view === 'sit') { fill(g, pCirc(0.26, -0.1, 0.13), K.calico[1]); fill(g, pCirc(-0.25, -0.25, 0.11), K.calico[2]); }
        else { fill(g, pEll(-0.22, -0.3, 0.16, 0.15), K.calico[1]); fill(g, pEll(0.04, -0.36, 0.11, 0.1), K.calico[2]); }
      }
    },
    // siamese: pale with dark points (mask, ears, paws, tail) and blue eyes
    siamese: {
      base: K.siamese[0], light: K.siamese[2], earL: K.siamese[1], earR: K.siamese[1], paw: K.siamese[1], foot: K.siamese[1], tail: K.siamese[1],
      iris: '#86d0ff', ink: '#f4ead8', darkFace: true,
      head: function (g, back) {
        if (back) return;
        fill(g, pBlob([[FACE_X, -0.1], [FACE_X + 0.16, -0.07], [FACE_X + 0.225, 0.05], [FACE_X + 0.15, 0.2], [FACE_X, 0.3], [FACE_X - 0.15, 0.2], [FACE_X - 0.225, 0.05], [FACE_X - 0.16, -0.07]], 0.5), K.siamese[1]);
      },
      body: function (g, view) {
        if (view === 'front') fill(g, pEll(0.02, -0.22, 0.125, 0.135), K.siamese[2]);
        else if (view === 'sit') fill(g, pEll(0.02, -0.19, 0.13, 0.16), K.siamese[2]);
      }
    }
  };

  /**
   * The head, in HEAD space translated to (x, y). o: { back, eyes: open | happy | sleep,
   * mouth: smile | open | none, flick: -1 | 0 | 1 (an ear twitches), k: scale, rot }
   */
  function catHead(g, x, y, coat, o) {
    o = o || NONE;
    g.save();
    g.translate(x, y);
    if (o.rot) g.rotate(o.rot);
    if (o.k) g.scale(o.k, o.k);
    var tl = o.flick > 0 ? -0.03 : 0, tr = o.flick < 0 ? 0.03 : 0;
    var earL = coat.earL || coat.base, earR = coat.earR || coat.base;
    part(g, ear(-1, tl), earL, { shift: SM, marks: coat.earTip ? function (g) { fill(g, pCirc(-0.3 - tl, -0.37, 0.1), coat.earTip); } : null });
    part(g, ear(1, tr), earR, { shift: SM, marks: coat.earTip ? function (g) { fill(g, pCirc(0.3 + tr, -0.37, 0.1), coat.earTip); } : null });
    if (!o.back) { fill(g, earInner(-1, tl), CAT_PINK); fill(g, earInner(1, tr), CAT_PINK); }
    if (coat.tuft) part(g, pBlob([[-0.07, -0.22], [-0.05, -0.31], [0.0, -0.27], [0.03, -0.33], [0.08, -0.22]], 0.3), coat.base, { flat: true });
    part(g, CAT_HEAD, coat.base, {
      marks: function (g) {
        coat.head(g, !!o.back);
        if (o.back) return;
        if (coat.muzzle) fill(g, pEll(FACE_X, 0.125, 0.125, 0.088), coat.muzzle);
        if (coat.blush) { fill(g, pEll(FACE_X - 0.21, 0.1, 0.05, 0.034), coat.blush); fill(g, pEll(FACE_X + 0.21, 0.1, 0.045, 0.034), coat.blush); }
      }
    });
    if (!o.back) {
      eyes(g, FACE_X, 0.015, 0.135, 0.052, o.eyes || 'open', coat.iris, coat.ink);
      fill(g, pBlob([[FACE_X - 0.033, 0.07], [FACE_X + 0.033, 0.07], [FACE_X, 0.108]], 0.35), CAT_NOSE);
      if (o.mouth === 'open') fill(g, pEll(FACE_X, 0.158, 0.042, 0.04), MOUTH);
      else if (o.mouth !== 'none') {
        var ink = coat.darkFace ? A.alpha(coat.ink, 0.75) : ST.line;
        A.curve(g, [FACE_X - 0.05, 0.128], [FACE_X - 0.024, 0.16], [FACE_X, 0.118], ink, 0.024);
        A.curve(g, [FACE_X + 0.05, 0.128], [FACE_X + 0.024, 0.16], [FACE_X, 0.118], ink, 0.024);
      }
    }
    g.restore();
  }
  /** Tail along a cubic [a, c1, c2, b]: coat colour, rings (tabby), tip. */
  function catTail(g, c, coat, w) {
    w = w || 0.1;
    limb(g, pCubic(c), w, coat.tail || coat.base);
    if (coat.tailRings) {
      for (var i = 0; i < 2; i++) {
        var t = 0.3 + i * 0.22, p = cubicAt(c, t), q = cubicAt(c, t + 0.02);
        var dx = q[0] - p[0], dy = q[1] - p[1], n = Math.sqrt(dx * dx + dy * dy) || 1, h = w * 0.46;
        mark(g, pLine([[p[0] - dy / n * h, p[1] + dx / n * h], [p[0] + dy / n * h, p[1] - dx / n * h]]), 0.05, coat.tailRings, 'butt');
      }
    }
    if (coat.tailTip) limb(g, pCubic(cubicTail(c, 0.74)), w, coat.tailTip, { noEdge: true });
  }
  function catPaw(g, x, y, coat, r) {
    part(g, pCirc(x, y, r || 0.064), coat.paw || coat.base, { shift: SM, noEdge: !coat.paw });
  }
  function catFoot(g, s, d, coat) {
    part(g, pEll(s * 0.115 + d[0] + 0.012, -0.056 - d[1], 0.108, 0.058), coat.foot || coat.base, { shift: SM });
  }
  /** One arm from the shoulder; mode: down | up (holding the stack) | v (cheering). */
  function catArm(g, s, mode, sw, coat) {
    var hx, hy, pth;
    if (mode === 'up') {
      hx = s * 0.368; hy = -0.922;
      pth = pBend([s * 0.185, -0.385], [s * 0.345, -0.62], [hx, hy]);
    } else if (mode === 'v') {
      hx = s * 0.385; hy = -1.055;
      pth = pBend([s * 0.185, -0.385], [s * 0.35, -0.66], [hx, hy]);
    } else {
      hx = s * 0.262 + sw * 0.018; hy = -0.205 - s * sw * 0.04;
      pth = pLine([[s * 0.185, -0.37], [hx, hy]]);
    }
    limb(g, pth, 0.1, coat.base);
    catPaw(g, hx, hy, coat);
  }
  // the little backpack of the Cat Backpacks upgrade
  // Seen from the front (a three-quarter view: the cat's back is on screen-left) the pack bulges out
  // behind the back, IN FRONT of the tail; dy moves it down for the seated cats.
  function packBehind(g, dx, dy) {
    g.save();
    g.translate(dx || 0, dy || 0);
    part(g, pBlob([[-0.06, -0.53], [-0.24, -0.515], [-0.365, -0.42], [-0.395, -0.27], [-0.33, -0.14], [-0.15, -0.1], [0.02, -0.3]], 0.5), PACK, {
      shift: MD,
      marks: function (g) {
        fill(g, pBlob([[-0.45, -0.6], [0, -0.6], [0, -0.39], [-0.2, -0.375], [-0.45, -0.34]], 0.4), PACK_DARK);   // the flap
        fill(g, pCirc(-0.32, -0.335, 0.036), PAL.gold);                                                              // its buckle
      }
    });
    g.restore();
  }
  function packStraps(g, top, bottom) {  // two straps over the chest (markings on the body)
    mark(g, pLine([[-0.115, top], [-0.2, bottom]]), 0.066, PACK);
    mark(g, pLine([[0.125, top], [0.21, bottom]]), 0.066, PACK);
  }
  function packBack(g, x, y) {           // seen from behind: the whole pack
    part(g, pRR(x - 0.185, y - 0.17, 0.37, 0.33, 0.11), PACK, {
      shift: MD,
      marks: function (g) {
        fill(g, pRR(x - 0.2, y - 0.2, 0.4, 0.15, 0), PACK_DARK);
        fill(g, pCirc(x, y - 0.04, 0.042), PAL.gold);
      }
    });
  }
  // Tails by gait. Arms down: a tall curl beside the body. Arms up (carry, cheer): the tail swishes
  // LOW, because a tall tail and a raised arm would pinch a speck of background between them.
  var TAIL_FRONT = {
    stand: [[-0.12, -0.13], [-0.36, -0.05], [-0.47, -0.27], [-0.355, -0.45]],
    w1:    [[-0.12, -0.13], [-0.33, -0.03], [-0.445, -0.2], [-0.375, -0.36]],
    w2:    [[-0.12, -0.13], [-0.36, -0.1], [-0.43, -0.34], [-0.29, -0.5]],
    jump:  [[-0.12, -0.14], [-0.38, -0.12], [-0.42, -0.4], [-0.33, -0.56]]
  };
  var TAIL_FRONT_UP = {
    stand: [[-0.12, -0.13], [-0.3, -0.03], [-0.425, -0.06], [-0.405, -0.22]],
    w1:    [[-0.12, -0.13], [-0.3, -0.02], [-0.43, -0.03], [-0.415, -0.18]],
    w2:    [[-0.12, -0.13], [-0.3, -0.04], [-0.42, -0.1], [-0.39, -0.25]],
    jump:  [[-0.12, -0.14], [-0.3, -0.03], [-0.43, -0.08], [-0.395, -0.245]]
  };
  var TAIL_BACK = {
    stand: [[0.0, -0.13], [-0.2, -0.02], [-0.47, -0.2], [-0.36, -0.44]],
    w1:    [[0.0, -0.13], [-0.18, 0.0], [-0.445, -0.14], [-0.385, -0.35]],
    w2:    [[0.0, -0.13], [-0.2, -0.06], [-0.44, -0.28], [-0.3, -0.5]]
  };
  var TAIL_BACK_UP = {
    stand: [[0.0, -0.13], [-0.2, -0.02], [-0.425, -0.05], [-0.405, -0.22]],
    w1:    [[0.0, -0.13], [-0.2, -0.01], [-0.43, -0.03], [-0.415, -0.18]],
    w2:    [[0.0, -0.13], [-0.2, -0.03], [-0.42, -0.08], [-0.39, -0.25]]
  };

  /** The upright frames: idle, walk1/2, carry, cwalk1/2 (front and back) and cheer. */
  function drawCat(g, poseName, back, coat, pack) {
    var P = POSE[poseName], G = GAIT[P.gait], raised = P.arms !== 'down';
    if (!back) {
      catTail(g, (raised ? TAIL_FRONT_UP : TAIL_FRONT)[P.gait], coat);
      if (pack) packBehind(g, 0, 0);
    } else if (raised) { catArm(g, -1, P.arms, 0, coat); catArm(g, 1, P.arms, 0, coat); }
    catFoot(g, -1, G.l, coat);
    catFoot(g, 1, G.r, coat);
    leaning(g, 0, -0.45, G.tilt, function () {
      part(g, CAT_BODY, coat.base, {
        shift: MD,
        marks: function (g) { coat.body(g, back ? 'back' : 'front'); if (pack && !back) packStraps(g, -0.46, -0.2); }
      });
    });
    if (back) {
      catTail(g, (raised ? TAIL_BACK_UP : TAIL_BACK)[P.gait], coat);
      if (pack) packBack(g, 0, -0.29);
    }
    if (!raised) { catArm(g, -1, 'down', G.sw, coat); catArm(g, 1, 'down', G.sw, coat); }
    catHead(g, HEAD_X, HEAD_Y, coat, { back: back, eyes: P.happy ? 'happy' : 'open', mouth: P.happy ? 'open' : 'smile', flick: G.sw });
    if (!back && raised) { catArm(g, -1, P.arms, 0, coat); catArm(g, 1, P.arms, 0, coat); }
  }

  /**
   * The seated frames (front view): sit, pull (one paw up at attach.leverCat.paw; the cat leans
   * away from the lever to put its weight on the rope and looks up at its paw), sweep (leaning
   * forward, both paws raking along the ground in front of it, i.e. to screen-right).
   */
  function drawCatSeated(g, mode, coat, pack) {
    var pull = mode === 'pull', sweep = mode === 'sweep';
    var ox = sweep ? -0.095 : 0;         // the sweeping cat sits back so that its paws have room in front
    var hx = pull ? -0.085 : (sweep ? 0.03 : HEAD_X), hy = pull ? -0.5 : (sweep ? -0.46 : -0.47);
    g.save();
    g.translate(ox, 0);
    catTail(g, pull ? [[-0.16, -0.06], [-0.34, -0.02], [-0.41, -0.2], [-0.33, -0.34]]
             : (sweep ? [[-0.15, -0.06], [-0.29, -0.04], [-0.31, -0.3], [-0.22, -0.43]]
                      : [[-0.16, -0.05], [-0.32, -0.01], [-0.4, -0.14], [-0.315, -0.27]]), coat);
    if (pack) packBehind(g, pull ? 0.02 : 0.04, 0.11);
    leaning(g, 0, 0, pull ? -0.09 : (sweep ? 0.13 : 0), function () {
      part(g, CAT_SEAT, coat.base, {
        shift: MD,
        marks: function (g) { coat.body(g, 'sit'); if (pack) packStraps(g, -0.37, -0.13); }
      });
    });
    // haunches
    part(g, pEll(-0.2, -0.045, 0.092, 0.052), coat.foot || coat.base, { shift: SM });
    part(g, pEll(0.21, -0.045, 0.092, 0.052), coat.foot || coat.base, { shift: SM });
    // front legs that stay on the ground: both (sit), the near one (pull), none (sweep)
    if (!sweep) {
      limb(g, pLine([[-0.075, -0.25], [-0.08, -0.07]]), 0.1, coat.base);
      catPaw(g, -0.08, -0.055, coat, 0.058);
      if (!pull) {
        limb(g, pLine([[0.085, -0.25], [0.09, -0.07]]), 0.1, coat.base);
        catPaw(g, 0.09, -0.055, coat, 0.058);
      }
    }
    if (pull) {
      // the pulling arm goes up BESIDE the head (drawn before it, so the cheek overlaps the arm, not the arm the face)
      var paw = AT.leverCat.paw;        // the rope starts exactly here
      g.restore();
      limb(g, pBend([0.15, -0.31], [0.295, -0.56], [paw.x, -paw.z + 0.02]), 0.105, coat.base);
      catPaw(g, paw.x, -paw.z, coat, 0.068);
      g.save();
    }
    catHead(g, hx, hy, coat, { rot: pull ? -0.2 : (sweep ? 0.1 : 0), eyes: 'open', mouth: sweep ? 'open' : 'smile' });
    g.restore();
    if (sweep) {
      // far paw first, then the near one: two arcs from under the chin down to the ground
      limb(g, pBend([0.03, -0.2], [0.24, -0.225], [0.365, -0.1]), 0.1, coat.base);
      catPaw(g, 0.37, -0.092, coat, 0.07);
      limb(g, pBend([-0.02, -0.17], [0.1, -0.14], [0.175, -0.07]), 0.1, coat.base);
      catPaw(g, 0.18, -0.06, coat, 0.07);
    }
  }

  /** Curled up asleep: a loaf with the head resting at the right, the tail wrapped along the front. */
  function drawCatNap(g, coat, pack) {
    part(g, CAT_LOAF, coat.base, { shift: MD, marks: function (g) { coat.body(g, 'nap'); } });
    if (pack) {
      part(g, pBlob([[-0.3, -0.3], [-0.24, -0.42], [-0.08, -0.455], [0.03, -0.38], [0.02, -0.3], [-0.14, -0.26]], 0.5), PACK, {
        shift: SM,
        marks: function (g) { mark(g, pBend([-0.32, -0.34], [-0.13, -0.375], [0.05, -0.36]), 0.036, PACK_DARK); }
      });
    }
    catHead(g, 0.175, -0.2, coat, { k: 0.76, rot: 0.1, eyes: 'sleep', mouth: 'none' });
    var tail = [[-0.37, -0.1], [-0.47, 0.0], [-0.2, -0.035], [-0.04, -0.05]];
    catTail(g, tail, coat, 0.09);
    catPaw(g, 0.335, -0.04, coat, 0.05);
  }

  // ===========================================================================
  // 6. Customers: "other people" — slimmer than the player, bare-headed or with a
  //    small hat, never a brim. Six looks; same height. The screen-right arm is
  //    bent to carry the shopping basket (attach.customer.basket).
  // ===========================================================================
  var CL = PAL.cloth, SK = PAL.skin;
  var LOOKS = {
    a: { skin: SK[0], hair: '#7a4526', style: 'bob',      kind: 'dress', top: CL[5], trim: PAL.cream, legs: SK[0], shoes: '#b0503f' },
    b: { skin: SK[3], hair: '#2e2622', style: 'afro',     kind: 'pants', top: CL[2], pants: '#4a6fa8', shoes: PAL.cream },
    c: { skin: SK[1], hair: PAL.metal, style: 'bun',      kind: 'dress', top: '#8a6bc0', over: CL[6], legs: '#6b5a8a', shoes: '#6b4a3a' },
    d: { skin: SK[2], hair: '#3a2c26', style: 'cap',      kind: 'pants', top: CL[3], pants: '#6a7280', hat: CL[1], shoes: PAL.cream },
    e: { skin: SK[0], hair: '#e0692a', style: 'pigtails', kind: 'pants', top: CL[4], pants: '#8e5a34', shoes: '#4a6fa8' },
    f: { skin: SK[2], hair: '#4a342a', style: 'beanie',   kind: 'coat',  top: CL[1], trim: PAL.cream, legs: '#5a5560', hat: '#f2713a', shoes: '#6b4a3a' }
  };
  var CU_HEAD_Y = -0.965;
  var CU_HEAD = pEll(0, CU_HEAD_Y, 0.25, 0.24);
  var CU_TORSO = {
    pants: pBlob([[-0.165, -0.75], [0.165, -0.75], [0.225, -0.58], [0.215, -0.31], [0.09, -0.26], [-0.09, -0.26], [-0.215, -0.31], [-0.225, -0.58]], 0.5),
    dress: pBlob([[-0.155, -0.75], [0.155, -0.75], [0.225, -0.54], [0.305, -0.2], [0.12, -0.145], [-0.12, -0.145], [-0.305, -0.2], [-0.225, -0.54]], 0.5),
    coat:  pBlob([[-0.17, -0.75], [0.17, -0.75], [0.235, -0.54], [0.255, -0.2], [0.1, -0.15], [-0.1, -0.15], [-0.255, -0.2], [-0.235, -0.54]], 0.5)
  };

  function custLeg(g, s, G, L, back) {
    var d = s < 0 ? G.l : G.r, fx = s * 0.11 + d[0] * 0.9, lift = d[1], tx = back ? 0 : 0.02;
    if (L.kind === 'pants') limb(g, pLine([[s * 0.1, -0.33], [fx, -0.13 - lift]]), 0.15, L.pants);
    else limb(g, pLine([[s * 0.1, -0.24], [fx, -0.12 - lift]]), 0.1, L.legs);
    part(g, pEll(fx + tx, -0.058 - lift, 0.108, 0.06), L.shoes, { shift: SM });
  }
  /** mode: down (swinging) | hold (bent, carrying the basket on the screen-right side) | v (cheering). */
  function custArm(g, s, mode, sw, L) {
    var hx, hy, pth, sleeve = L.over || L.top;
    if (mode === 'hold') {
      hx = AT.customer.basket.x + 0.005; hy = -AT.customer.basket.z - 0.175;
      pth = pLine([[0.19, -0.69], [0.275, -0.555], [hx, hy]]);
    } else if (mode === 'v') {
      hx = s * 0.39; hy = -1.34;
      pth = pBend([s * 0.19, -0.69], [s * 0.36, -0.98], [hx, hy]);
    } else {
      hx = s * 0.285 + sw * 0.02; hy = -0.43 - s * sw * 0.045;
      pth = pBend([s * 0.19, -0.69], [s * 0.27, -0.56], [hx, hy]);
    }
    limb(g, pth, 0.11, sleeve);
    part(g, pCirc(hx, hy, 0.062), L.skin, { shift: SM });
  }
  /** Hair that hangs behind the head (drawn before the head from the front, over it from behind). */
  function custHairBehind(g, L, back) {
    var h = L.hair, y = CU_HEAD_Y;
    if (L.style === 'bob') part(g, pBlob([[0, y - 0.3], [0.2, y - 0.26], [0.3, y - 0.1], [0.305, y + 0.1], [0.24, y + 0.225], [0, y + 0.19], [-0.24, y + 0.225], [-0.305, y + 0.1], [-0.3, y - 0.1], [-0.2, y - 0.26]], 0.5), h);
    else if (L.style === 'afro') part(g, pBlob([[0, y - 0.375], [0.15, y - 0.35], [0.28, y - 0.26], [0.335, y - 0.1], [0.3, y + 0.06], [0.2, y + 0.15], [0, y + 0.12], [-0.2, y + 0.15], [-0.3, y + 0.06], [-0.335, y - 0.1], [-0.28, y - 0.26], [-0.15, y - 0.35]], 0.6), h);
    else if (L.style === 'pigtails') {
      part(g, pEll(-0.315, y + 0.04, 0.075, 0.125, 0.35), h, { shift: SM });
      part(g, pEll(0.315, y + 0.04, 0.075, 0.125, -0.35), h, { shift: SM });
      if (back) part(g, pEll(0, y - 0.01, 0.262, 0.255), h);
    } else if (back) part(g, pEll(0, y - 0.01, 0.262, 0.255), h);     // bun, cap, beanie: short hair all round
    if (back && L.style === 'bun') part(g, pCirc(0, y - 0.285, 0.085), h, { shift: SM });
  }
  /** Hair and hats on top of the head. */
  function custHairTop(g, L, back) {
    var h = L.hair, y = CU_HEAD_Y;
    if (L.style === 'bob') {
      if (!back) part(g, pBlob([[0, y - 0.3], [0.2, y - 0.26], [0.3, y - 0.1], [0.285, y + 0.03], [0.22, y - 0.09], [0.06, y - 0.13], [-0.12, y - 0.07], [-0.285, y + 0.03], [-0.3, y - 0.1], [-0.2, y - 0.26]], 0.5), h, { noEdge: true });
    } else if (L.style === 'afro') {
      if (!back) part(g, pBlob([[0, y - 0.375], [0.15, y - 0.35], [0.28, y - 0.26], [0.335, y - 0.1], [0.27, y - 0.02], [0.2, y - 0.11], [0.04, y - 0.14], [-0.14, y - 0.1], [-0.27, y - 0.02], [-0.335, y - 0.1], [-0.28, y - 0.26], [-0.15, y - 0.35]], 0.6), h, { noEdge: true });
    } else if (L.style === 'bun') {
      if (!back) {
        part(g, pCirc(0, y - 0.285, 0.085), h, { shift: SM });
        part(g, pBlob([[0, y - 0.26], [0.17, y - 0.215], [0.265, y - 0.07], [0.245, y + 0.02], [0.18, y - 0.09], [0.04, y - 0.125], [-0.13, y - 0.08], [-0.245, y + 0.02], [-0.265, y - 0.07], [-0.17, y - 0.215]], 0.5), h);
      }
    } else if (L.style === 'pigtails') {
      if (!back) part(g, pBlob([[0, y - 0.265], [0.17, y - 0.22], [0.27, y - 0.07], [0.255, y + 0.03], [0.19, y - 0.08], [0.05, y - 0.13], [0.03, y - 0.2], [-0.02, y - 0.12], [-0.15, y - 0.07], [-0.255, y + 0.03], [-0.27, y - 0.07], [-0.17, y - 0.22]], 0.5), h);
      // hair ties
      part(g, pCirc(-0.262, y - 0.035, 0.04), PAL.yellow, { flat: true });
      part(g, pCirc(0.262, y - 0.035, 0.04), PAL.yellow, { flat: true });
    } else if (L.style === 'cap') {
      if (!back) {
        part(g, pEll(-0.235, y + 0.0, 0.045, 0.075), h, { shift: SM, noEdge: true });
        part(g, pEll(0.215, y - 0.075, 0.19, 0.05, -0.12), L.hat, { shift: SM });    // the visor points where the customer looks
      }
      part(g, pBlob([[-0.265, y - 0.045], [-0.25, y - 0.17], [-0.14, y - 0.262], [0, y - 0.285], [0.14, y - 0.262], [0.25, y - 0.17], [0.265, y - 0.045], [0, back ? y + 0.0 : y - 0.085]], 0.5), L.hat, {
        marks: back ? function (g) { fill(g, pEll(0, y - 0.0, 0.085, 0.06), h); } : null
      });
      part(g, pCirc(0, y - 0.283, 0.035), A.tint(L.hat, 0.45), { flat: true });
    } else if (L.style === 'beanie') {
      if (!back) part(g, pEll(-0.24, y + 0.02, 0.04, 0.07), h, { shift: SM, noEdge: true });
      part(g, pCirc(0.0, y - 0.31, 0.068), PAL.cream, { shift: SM });
      part(g, pBlob([[-0.27, y - 0.02], [-0.26, y - 0.15], [-0.15, y - 0.25], [0, y - 0.28], [0.15, y - 0.25], [0.26, y - 0.15], [0.27, y - 0.02], [0, back ? y + 0.03 : y - 0.055]], 0.5), L.hat, {
        marks: function (g) { mark(g, pBend([-0.3, y - 0.055], [0, (back ? y + 0.0 : y - 0.09)], [0.3, y - 0.055]), 0.075, A.tint(L.hat, 0.5)); }
      });
    }
  }
  function drawCust(g, poseName, back, L) {
    var P = POSE[poseName], G = GAIT[P.gait], cheer = P.arms === 'v';
    if (back && cheer) { custArm(g, -1, 'v', 0, L); custArm(g, 1, 'v', 0, L); }
    custLeg(g, -1, G, L, back);
    custLeg(g, 1, G, L, back);
    leaning(g, 0, -0.75, G.tilt * 0.8, function () {
      part(g, CU_TORSO[L.kind], L.top, {
        marks: function (g) {
          if (L.kind === 'pants') fill(g, pRR(-0.4, -0.43, 0.8, 0.3, 0), L.pants);
          else if (L.kind === 'dress') {
            if (L.over) {                                           // a cardigan over the long skirt
              fill(g, pRR(-0.4, -0.8, 0.8, 0.31, 0), L.over);
              if (!back) mark(g, pLine([[0.02, -0.78], [0.02, -0.5]]), 0.035, A.shade(L.over, 0.3));
            } else {
              mark(g, pBend([-0.34, -0.215], [0, -0.165], [0.34, -0.215]), 0.055, L.trim);   // hem
              if (!back) fill(g, pEll(0.02, -0.75, 0.1, 0.06), L.trim);                     // collar
            }
          } else if (!back) {                                       // coat: front seam and two buttons
            mark(g, pLine([[0.03, -0.7], [0.03, -0.15]]), 0.03, A.shade(L.top, 0.35));
            fill(g, pCirc(0.1, -0.5, 0.03), L.trim);
            fill(g, pCirc(0.1, -0.36, 0.03), L.trim);
          }
        }
      });
    });
    if (!cheer) { custArm(g, -1, 'down', G.sw, L); custArm(g, 1, 'hold', 0, L); }
    if (L.kind === 'coat') {                                        // scarf
      if (!back) limb(g, pLine([[0.1, -0.73], [0.13, -0.58]]), 0.085, L.trim);
      part(g, pEll(0, -0.735, 0.19, 0.062), L.trim, { shift: SM });
    }
    if (!back) custHairBehind(g, L, false);
    part(g, CU_HEAD, L.skin, {
      marks: back ? null : function (g) {
        var blush = A.mix(L.skin, PAL.pink, 0.5);
        fill(g, pEll(-0.135, CU_HEAD_Y + 0.085, 0.045, 0.03), blush);
        fill(g, pEll(0.205, CU_HEAD_Y + 0.085, 0.04, 0.03), blush);
      }
    });
    if (back) custHairBehind(g, L, true);
    else {
      eyes(g, 0.04, CU_HEAD_Y + 0.025, 0.1, 0.042, P.happy ? 'happy' : 'open');
      if (P.happy) fill(g, pEll(0.04, CU_HEAD_Y + 0.12, 0.045, 0.038), MOUTH);
      else A.curve(g, [-0.005, CU_HEAD_Y + 0.105], [0.04, CU_HEAD_Y + 0.145], [0.085, CU_HEAD_Y + 0.105], ST.outline, 0.028);
    }
    custHairTop(g, L, back);
    if (!back && cheer) { custArm(g, -1, 'v', 0, L); custArm(g, 1, 'v', 0, L); }
  }

  // ===========================================================================
  // 7. The customers' shopping basket (box 0.5 x 0.42, anchor in the middle).
  //    The handle top is at the same place in every size: that is where the
  //    customer's hand is. The fruit of the _full variants are the fruit
  //    artist's sprites, stamped (E.1 rule 13).
  // ===========================================================================
  var CB = {
    s: { w: 0.3,  h: 0.15, k: 0.42, fruit: [['pear', -0.07, -0.01], ['orange', 0.072, -0.012], ['apple', 0.0, -0.062]] },
    m: { w: 0.38, h: 0.18, k: 0.42, fruit: [['orange', -0.105, -0.008], ['pear', 0.11, -0.012], ['plum', 0.048, -0.072], ['lemon', -0.06, -0.066], ['apple', 0.0, -0.018]] },
    l: { w: 0.46, h: 0.21, k: 0.42, fruit: [['pear', -0.15, -0.012], ['plum', 0.15, -0.008], ['orange', -0.09, -0.07], ['lemon', 0.095, -0.068], ['apple', 0.0, -0.08], ['pear', -0.055, -0.012], ['orange', 0.062, -0.016]] }
  };
  function drawCustBasket(g, variant) {
    var full = /_full$/.test(variant), B = CB[variant.charAt(0)] || CB.s;
    var cx = 0.25, top = 0.2, hw = B.w / 2, bot = top + B.h, bw = hw * 0.8, i;
    var handle = pCubic([[cx - hw * 0.8, top + 0.02], [cx - hw * 0.86, 0.0], [cx + hw * 0.86, 0.0], [cx + hw * 0.8, top + 0.02]]);
    if (!full) fill(g, handle, WICKER_IN);            // empty: the dark inside shows under the handle arch
    limb(g, handle, 0.045, WICKER_DARK);
    if (full) {
      // the heap hides the handle's feet; its top still shows between the fruit
      for (i = 0; i < B.fruit.length; i++) SP.draw(g, 'fruit_' + B.fruit[i][0], cx + B.fruit[i][1], top + B.fruit[i][2], { unit: B.k });
    }
    var body = new Path2D();
    body.moveTo(cx - hw, top);
    body.bezierCurveTo(cx - hw, top + B.h * 0.6, cx - bw - 0.02, bot, cx - bw + 0.035, bot);
    body.lineTo(cx + bw - 0.035, bot);
    body.bezierCurveTo(cx + bw + 0.02, bot, cx + hw, top + B.h * 0.6, cx + hw, top);
    body.closePath();
    part(g, body, WICKER, {
      shift: SM,
      marks: function (g) {
        mark(g, pBend([cx - hw, top + B.h * 0.56], [cx, top + B.h * 0.66], [cx + hw, top + B.h * 0.56]), 0.032, WICKER_DARK);
        for (var k = 0; k < 4; k++) {
          var t = (k + 0.5) / 4 * 2 - 1;
          A.line(g, [[cx + t * hw * 0.9, top + 0.03], [cx + t * bw * 0.9, bot]], ST.line, 0.02);
        }
      }
    });
    part(g, pRR(cx - hw - 0.012, top - 0.022, B.w + 0.024, 0.052, 0.026), WICKER_RIM, { shift: SM });
  }

  // ===========================================================================
  // 8. Thought bubble and zzz
  // ===========================================================================
  function drawBubble(g) {
    // The renderer puts a half-size fruit symbol at (+0.27, -0.50) u from the anchor (0.18, 0.85): (0.45, 0.35).
    var cx = 0.45, cy = 0.35, pts = [], n = 9;
    for (var i = 0; i < n * 2; i++) {
      var a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 0.9 : 1.0;
      pts.push([cx + Math.cos(a) * 0.4 * k, cy + Math.sin(a) * 0.315 * k]);
    }
    part(g, pCirc(0.215, 0.795, 0.045), PAL.white, { shift: SM });
    part(g, pCirc(0.3, 0.705, 0.07), PAL.white, { shift: SM });
    part(g, pBlob(pts, 0.75), PAL.white, { noEdge: true });
  }
  function zShape(x, y, w, h, t) {
    return pPoly([[x, y], [x + w, y], [x + w, y + t * 0.9], [x + t * 1.45, y + h - t], [x + w, y + h - t], [x + w, y + h],
                  [x, y + h], [x, y + h - t * 0.9], [x + w - t * 1.45, y + t], [x, y + t]]);
  }
  function drawZzz(g) {
    var col = '#f4fbff';
    g.save(); g.translate(0.065, 0.335); g.rotate(-0.12); part(g, zShape(0, 0, 0.115, 0.12, 0.04), col, { shift: [-0.012, -0.015] }); g.restore();
    g.save(); g.translate(0.165, 0.185); g.rotate(-0.06); part(g, zShape(0, 0, 0.15, 0.155, 0.048), col, { shift: [-0.014, -0.017] }); g.restore();
    g.save(); g.translate(0.265, 0.02); g.rotate(0.06); part(g, zShape(0, 0, 0.195, 0.2, 0.058), col, { shift: [-0.016, -0.02] }); g.restore();
  }

  // ===========================================================================
  // 9. Registrations (names, boxes, anchors and variants come from the manifest)
  // ===========================================================================
  /** Wraps a feet-space draw function: moves the origin to the sprite's anchor. */
  function atAnchor(fn) {
    return function (g, variant, def) {
      g.translate(def.ax * def.w, def.ay * def.h);
      fn(g, variant);
    };
  }
  function coatOf(variant) { return COATS[variant.replace(/_pack$/, '')] || COATS.ginger; }
  function hasPack(variant) { return /_pack$/.test(variant); }

  // Tails, wings, raised paws and hair may overshoot a box by a few hundredths of a u: a little
  // extra cache margin (E.1 rule 12) guarantees that nothing is ever cut at the cache edge.
  var ROOM = { pad: 0.11 };

  var UPRIGHT = ['idle', 'walk1', 'walk2', 'carry', 'cwalk1', 'cwalk2'], CUST = ['idle', 'walk1', 'walk2'], FACING = ['f', 'b'];
  FACING.forEach(function (f) {
    var back = f === 'b';
    UPRIGHT.forEach(function (pose) {
      SP.register('player_' + pose + '_' + f, atAnchor(function (g, v) { drawPlayer(g, pose, back, v === 'boots'); }), ROOM);
      SP.register('cat_' + pose + '_' + f, atAnchor(function (g, v) { drawCat(g, pose, back, coatOf(v), hasPack(v)); }), ROOM);
    });
    CUST.forEach(function (pose) {
      SP.register('cust_' + pose + '_' + f, atAnchor(function (g, v) { drawCust(g, pose, back, LOOKS[v] || LOOKS.a); }), ROOM);
    });
  });
  SP.register('player_cheer', atAnchor(function (g, v) { drawPlayer(g, 'cheer', false, v === 'boots'); }), ROOM);
  SP.register('cat_cheer', atAnchor(function (g, v) { drawCat(g, 'cheer', false, coatOf(v), hasPack(v)); }), ROOM);
  SP.register('cust_cheer', atAnchor(function (g, v) { drawCust(g, 'cheer', false, LOOKS[v] || LOOKS.a); }), ROOM);
  SP.register('cat_sit', atAnchor(function (g, v) { drawCatSeated(g, 'sit', coatOf(v), hasPack(v)); }), ROOM);
  SP.register('cat_pull', atAnchor(function (g, v) { drawCatSeated(g, 'pull', coatOf(v), hasPack(v)); }), ROOM);
  SP.register('cat_sweep', atAnchor(function (g, v) { drawCatSeated(g, 'sweep', coatOf(v), hasPack(v)); }), ROOM);
  SP.register('cat_nap', atAnchor(function (g, v) { drawCatNap(g, coatOf(v), hasPack(v)); }), ROOM);
  SP.register('basket', atAnchor(function (g, v) { drawBasket(g, v); }), ROOM);
  SP.register('cust_basket', function (g, v) { drawCustBasket(g, v); }, ROOM);
  SP.register('bubble', function (g) { drawBubble(g); });
  SP.register('zzz', function (g) { drawZzz(g); });

  // A name of this group that has no art (there is none left) would show as a labelled placeholder.
  FTS.Sprites.registerPlaceholders('chars');

})(FTS);

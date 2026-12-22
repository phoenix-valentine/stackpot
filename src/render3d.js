/* ==========================================================================
 * src/render3d.js  —  LOOK TESTS (not part of the normal game build).
 *
 * Built only by tools/build-look.js, which also puts Three.js into the page and
 * sets window.FTS_LOOK:
 *   '3d'   everything is a low-poly model: ground, tree, stand, characters,
 *          fruit, coins. Only the slot machine face, the pad icons and the HUD
 *          stay flat pictures.
 *   '25d'  the flat game as it is, but fruit and coins are real thick 3D
 *          objects with real shadows.
 *
 * How it fits the flat game. The rules and all movement come from sim.js and
 * view.js, unchanged. The flat game draws a thing at ground (x, y) and height z
 * at the screen point (x, y - z). This file uses a camera with exactly that
 * mapping, so every position, the HUD and the particles line up to the pixel.
 * Three.js coordinates: X = x, Y = height, Z = ground y. Models are built in
 * true proportions and squashed by 1/sqrt(2) in height and depth, which makes
 * them look exactly as if seen from 45 degrees above.
 *
 * The 3D picture is rendered into its own WebGL canvas and copied onto the game
 * canvas with drawImage, so the 2D pipeline (HUD, effects, debug) stays as it is.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var MODE = (typeof window !== 'undefined' && window.FTS_LOOK) || '';
  var THREE = typeof window !== 'undefined' ? window.THREE : null;
  if (!MODE || !THREE) return;

  var C = FTS.CONFIG, View = FTS.View, SP = FTS.Sprites, Old = FTS.Render;
  var LAY = C.layout, LOOK = C.look, TREE = LAY.tree, STAND = LAY.stand, HZ = C.sim.hz;
  var vm = View.vm, VT = View.tune, PAL = SP.PAL;
  var K = Math.SQRT1_2, PI = Math.PI;
  var KY = 0.88, KZ = 0.52;        // characters: taller and flatter than K, as if seen from a lower angle (faces stay visible)

  // --------------------------------------------------------------------------
  // the stage
  // --------------------------------------------------------------------------
  var gl = null, glCanvas = null, scene = null, camera = null, sun = null, catcher = null, world = null;
  var sizeKey = '';

  function initStage() {
    if (gl) return;
    glCanvas = document.createElement('canvas');
    gl = new THREE.WebGLRenderer({ canvas: glCanvas, alpha: true, antialias: true });
    gl.setClearColor(0x000000, 0);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene = new THREE.Scene();
    camera = new THREE.Camera();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c98a, 2.1));
    sun = new THREE.DirectionalLight(0xfff0d2, 2.3);
    sun.position.set(6 - 9, 16, 7 + 5);
    sun.target.position.set(6, 0, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 15; sc.bottom = -15; sc.near = 1; sc.far = 50;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    sun.shadow.radius = 3;
    scene.add(sun); scene.add(sun.target);
    // a see-through ground that only shows shadows (2.5D look)
    catcher = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.ShadowMaterial({ opacity: 0.28 }));
    catcher.rotation.x = -PI / 2; catcher.position.set(6, 0, 7); catcher.receiveShadow = true;
    scene.add(catcher);
    world = new THREE.Group();
    scene.add(world);
  }

  /** The camera of the flat game: screen = (x, y - z). Larger Z + Y is nearer to the eye. */
  function updateCamera() {
    var w = View.w, h = View.h, p = View.cam.ppu, ox = View.ox, oy = View.oy;
    var key = w + 'x' + h + '@' + View.dpr;
    if (key !== sizeKey) { sizeKey = key; gl.setPixelRatio(View.dpr); gl.setSize(w, h, false); }
    camera.projectionMatrix.set(
      2 * p / w, 0, 0, 2 * ox / w - 1,
      0, 2 * p / h, -2 * p / h, 1 - 2 * oy / h,
      0, -1 / 40, -1 / 40, 18 / 40,
      0, 0, 0, 1);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  // --------------------------------------------------------------------------
  // building models: parts are merged into one mesh with a color per face
  // --------------------------------------------------------------------------
  var MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
  var UP = new THREE.Vector3(0, 1, 0);

  function ico(r, d) { return new THREE.IcosahedronGeometry(r, d == null ? 1 : d); }
  function cyl(rt, rb, h, seg) { return new THREE.CylinderGeometry(rt, rb, h, seg || 10); }
  function cone(r, h, seg) { return new THREE.ConeGeometry(r, h, seg || 6); }
  function box(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
  function lathe(pts, seg) {
    var v = [];
    for (var i = 0; i < pts.length; i++) v.push(new THREE.Vector2(pts[i][0], pts[i][1]));
    return new THREE.LatheGeometry(v, seg || 10);
  }
  /** One part: geometry, color, position, scale, rotation (Euler XYZ). */
  function part(geo, col, x, y, z, sx, sy, sz, rx, ry, rz) {
    var m = new THREE.Matrix4();
    m.compose(new THREE.Vector3(x || 0, y || 0, z || 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
    return { geo: geo, col: col, m: m };
  }
  /** A part that points along a direction (spikes, bumps). */
  function partDir(geo, col, dir, dist) {
    var d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize(), m = new THREE.Matrix4();
    m.compose(d.clone().multiplyScalar(dist), new THREE.Quaternion().setFromUnitVectors(UP, d), new THREE.Vector3(1, 1, 1));
    return { geo: geo, col: col, m: m };
  }
  function merge(parts) {
    var pos = [], nor = [], col = [], i, k;
    for (k = 0; k < parts.length; k++) {
      var p = parts[k], g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      g.applyMatrix4(p.m);
      g.computeVertexNormals();
      var a = g.attributes.position.array, n = g.attributes.normal.array, c = new THREE.Color(p.col);
      for (i = 0; i < a.length; i += 3) {
        pos.push(a[i], a[i + 1], a[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b);
      }
      g.dispose();
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return out;
  }
  function fib(n, k) {                              // k-th of n points spread over a ball
    var y = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(1 - y * y), a = k * 2.39996;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  }
  function shade(hex, t) { var c = new THREE.Color(hex); c.offsetHSL(0, 0, t); return '#' + c.getHexString(); }
  function model(parts, shadows) {
    var m = new THREE.Mesh(merge(parts), MAT);
    m.castShadow = shadows !== false; m.receiveShadow = true; m.frustumCulled = false;
    return m;
  }
  /** A squashed holder: put true-shape models inside, place it in world coordinates. */
  function holder(child) {
    var g = new THREE.Group();
    g.scale.set(1, K, K);
    if (child) g.add(child);
    return g;
  }

  // --------------------------------------------------------------------------
  // fruit and coins (both looks)
  // --------------------------------------------------------------------------
  var LEAF = '#4f9d3a', STEM = '#6b4a2b';
  function fruitParts(f) {
    var c = f.color, L = [], i, d, n;
    var stem = function (y) { L.push(part(cyl(0.06, 0.08, 0.4, 5), STEM, 0, y, 0)); };
    var leaf = function (x, y, rz) { L.push(part(ico(0.32, 0), LEAF, x, y, 0, 1.4, 0.3, 0.8, 0, 0, rz)); };
    switch (f.id) {
      case 'apple': L.push(part(ico(1), c, 0, 0, 0, 1, 0.9, 1)); stem(0.95); leaf(0.36, 1.08, -0.5); break;
      case 'pear':
        L.push(part(lathe([[0, -1], [0.7, -0.88], [0.96, -0.4], [0.82, 0.08], [0.52, 0.5], [0.38, 0.86], [0.22, 1.04], [0, 1.1]]), c)); stem(1.2); break;
      case 'orange': L.push(part(ico(1), c)); L.push(part(ico(0.17, 0), '#3f7a2a', 0, 0.97, 0, 1, 0.5, 1)); break;
      case 'plum': L.push(part(ico(1), c, 0, 0, 0, 0.86, 1.02, 0.86, 0, 0, 0.25)); stem(1.05); break;
      case 'lemon':
        L.push(part(ico(1), c, 0, 0, 0, 1.2, 0.84, 0.84));
        L.push(part(cone(0.32, 0.42, 6), c, 1.28, 0, 0, 1, 1, 1, 0, 0, -PI / 2));
        L.push(part(cone(0.32, 0.42, 6), c, -1.28, 0, 0, 1, 1, 1, 0, 0, PI / 2)); break;
      case 'peach': L.push(part(ico(1), c, 0, 0, 0, 1, 0.95, 1)); L.push(part(ico(0.55, 1), shade(c, -0.1), 0.3, -0.1, 0.55, 1, 1, 0.6)); leaf(-0.36, 1.02, 0.5); break;
      case 'mango': L.push(part(ico(1), c, 0, 0, 0, 0.82, 1.14, 0.78, 0, 0, -0.45)); L.push(part(ico(0.6, 1), '#f0693a', 0.3, 0.35, 0.3, 0.8, 0.9, 0.7)); stem(1.0); break;
      case 'avocado':
        L.push(part(lathe([[0, -1], [0.82, -0.82], [1, -0.25], [0.78, 0.3], [0.48, 0.78], [0.3, 1.04], [0, 1.1]]), c));
        for (i = 0; i < 12; i++) { d = fib(12, i); L.push(part(ico(0.16, 0), shade(c, -0.07), d[0] * 0.88, d[1] * 0.7 - 0.2, d[2] * 0.88)); }
        stem(1.18); break;
      case 'pomegranate':
        L.push(part(ico(1), c, 0, 0, 0, 1, 0.94, 1));
        for (i = 0; i < 5; i++) L.push(part(cone(0.16, 0.42, 4), shade(c, -0.12), Math.cos(i * 1.2566) * 0.2, 1.05, Math.sin(i * 1.2566) * 0.2, 1, 1, 1, Math.sin(i * 1.2566) * 0.5, 0, -Math.cos(i * 1.2566) * 0.5));
        break;
      case 'persimmon':
        L.push(part(ico(1), c, 0, 0, 0, 1.08, 0.8, 1.08));
        for (i = 0; i < 4; i++) L.push(part(ico(0.4, 0), '#2a6a34', Math.cos(i * 1.5708) * 0.34, 0.8, Math.sin(i * 1.5708) * 0.34, 1.2, 0.3, 1.2));
        stem(0.9); break;
      case 'fig':
        L.push(part(lathe([[0, -1], [0.86, -0.78], [1, -0.2], [0.7, 0.36], [0.32, 0.8], [0.18, 1.08], [0, 1.14]]), c));
        L.push(part(cyl(0.1, 0.18, 0.2, 6), '#7fae5a', 0, 1.2, 0)); break;
      case 'starfruit':
        (function () {
          var s = new THREE.Shape(), a, r;
          for (i = 0; i < 10; i++) { a = i * PI / 5 - PI / 2; r = i % 2 ? 0.52 : 1.12; if (i) s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
          var g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1 });
          g.translate(0, 0, -0.35);
          L.push(part(g, c, 0, 0, 0, 1, 1, 1, -0.5, 0, 0.18));
        })();
        break;
      case 'mangosteen':
        L.push(part(ico(1), c));
        for (i = 0; i < 4; i++) L.push(part(ico(0.36, 0), '#9ccf7a', Math.cos(i * 1.5708 + 0.6) * 0.33, 0.9, Math.sin(i * 1.5708 + 0.6) * 0.33, 1.1, 0.4, 1.1));
        L.push(part(cyl(0.1, 0.12, 0.3, 5), '#6f8f4a', 0, 1.1, 0)); break;
      case 'sugarApple':
        L.push(part(ico(0.86), shade(c, -0.08), 0, 0, 0, 1, 0.95, 1));
        n = 22; for (i = 0; i < n; i++) { d = fib(n, i); L.push(part(ico(0.3, 0), c, d[0] * 0.78, d[1] * 0.74, d[2] * 0.78)); }
        stem(0.95); break;
      case 'durian':
        L.push(part(ico(0.8), c, 0, 0, 0, 1, 1.05, 1));
        n = 26; for (i = 0; i < n; i++) L.push(partDir(cone(0.2, 0.5, 4), shade(c, 0.06), fib(n, i), 0.92));
        stem(1.1); break;
      case 'jackfruit':
        L.push(part(ico(0.92), c, 0, 0, 0, 0.82, 1.22, 0.82, 0, 0, 0.45));
        n = 20; for (i = 0; i < n; i++) { d = fib(n, i); L.push(part(ico(0.17, 0), shade(c, -0.08), d[0] * 0.72 - d[1] * 0.42, d[1] * 1.02 + d[0] * 0.3, d[2] * 0.76)); }
        L.push(part(cyl(0.1, 0.12, 0.34, 5), STEM, -0.5, 1.05, 0, 1, 1, 1, 0, 0, 0.45)); break;
      default: L.push(part(ico(1), c));
    }
    return L;
  }
  var fruitGeo = [], FR = [];
  function buildFruit() {
    for (var i = 0; i < C.fruits.length; i++) { fruitGeo.push(merge(fruitParts(C.fruits[i]))); FR.push(C.fruits[i].size / 2); }
  }
  var GOLD = '#f2b632', GOLD_HI = '#ffdd66', GOLD_LO = '#c98a16';
  var coinGeo = [];
  function buildCoins() {
    var one = function (y) { return [part(cyl(0.17, 0.17, 0.075, 14), GOLD, 0, y, 0), part(cyl(0.125, 0.125, 0.085, 12), GOLD_HI, 0, y, 0), part(cyl(0.172, 0.172, 0.03, 14), GOLD_LO, 0, y - 0.02, 0)]; };
    coinGeo[0] = merge(one(0));
    var st = [], i;
    for (i = 0; i < 4; i++) { var o = one(i * 0.085); o.forEach(function (p) { p.m.premultiply(new THREE.Matrix4().makeTranslation((i % 2 ? 0.02 : -0.015), 0, (i % 3 ? 0.015 : -0.02))); st.push(p); }); }
    coinGeo[1] = merge(st);
    coinGeo[2] = merge([
      part(ico(0.27, 1), '#c9a26a', 0, 0.2, 0, 1, 1.05, 1), part(cyl(0.1, 0.16, 0.14, 8), '#b08a55', 0, 0.48, 0),
      part(cyl(0.15, 0.12, 0.05, 8), '#8a5a34', 0, 0.42, 0), part(cyl(0.13, 0.13, 0.06, 10), GOLD_HI, 0, 0.56, 0),
      part(cyl(0.08, 0.08, 0.05, 8), GOLD, 0.12, 0.6, 0.02, 1, 1, 1, 0.5, 0, 0.4)
    ]);
  }

  // --------------------------------------------------------------------------
  // pools: every frame the scene is filled again from the game state
  // --------------------------------------------------------------------------
  var pools = {};
  function take(key, make) {
    var p = pools[key] || (pools[key] = { items: [], n: 0 });
    var o = p.items[p.n];
    if (!o) { o = make(); scene.add(o); p.items.push(o); }
    p.n++;
    o.visible = true;
    return o;
  }
  function poolsBegin() { for (var k in pools) pools[k].n = 0; }
  function poolsEnd() { for (var k in pools) { var p = pools[k]; for (var i = p.n; i < p.items.length; i++) p.items[i].visible = false; } }

  function makeFruitObj(t) { return function () { var m = new THREE.Mesh(fruitGeo[t], MAT); m.castShadow = true; m.frustumCulled = false; return holder(m); }; }
  function makeCoinObj(k) { return function () { var m = new THREE.Mesh(coinGeo[k], MAT); m.castShadow = true; m.frustumCulled = false; return holder(m); }; }
  /** A fruit whose centre is drawn at draw point (dx, dy), at height Y above the ground. */
  function putFruit(t, dx, dy, Y, s, rot, sx, sy) {
    var o = take('f' + t, makeFruitObj(t)), r = FR[t] * (s == null ? 1 : s);
    o.position.set(dx, Y, dy + Y);
    o.scale.set(r * (sx || 1), r * K * (sy || 1), r * K);
    o.children[0].rotation.set(0, 0, -(rot || 0));
    return o;
  }
  function putCoin(kind, dx, dy, Y, s, spin) {
    var o = take('c' + kind, makeCoinObj(kind));
    s = s == null ? 1 : s;
    o.position.set(dx, Y, dy + Y);
    o.scale.set(s, s * K, s * K);
    o.children[0].rotation.set(spin || 0, 0, 0);
    return o;
  }

  var FP = { x: 0, y: 0, s: 1, sx: 1, sy: 1, rot: 0, alpha: 1, vis: true, wait: false, shadow: false, gx: 0, gy: 0, z: 0, mode: 0, type: 0 };
  var S3 = { x: 0, y: 0, z: 0 }, SL = { x: 0, y: 0, crate: 0 };

  /** Fruit lying on the ground and coins on the tray. */
  function putGround(state) {
    var F = state.fruits, i, f, bounce = C.spin.bounceTime * HZ, clk = View.clock;
    for (i = 0; i < F.length; i++) {
      f = F[i];
      if (!f.alive || f.state !== 'ground') continue;
      var r = FR[f.type];
      if (clk - f.landStep >= bounce) { putFruit(f.type, f.x, f.y - r, r * K * 0.98); continue; }
      View.fruitPose(state, f, FP);
      if (FP.mode === 2) putFruit(f.type, f.x, f.y - r, r * K * 0.98);
    }
    var Cn = state.coins, T = View.time;
    for (i = 0; i < Cn.length; i++) {
      var c = Cn[i], cv = vm.coin[i];
      if (!c.alive || (cv && cv.id === c.id && cv.hidden)) continue;
      var pa = cv && cv.id === c.id ? (T - cv.popT) / VT.coin.landPop : 2, s = 1, up = 0;
      if (pa >= 0 && pa < 1) { s = 1 + 0.32 * Math.sin(PI * pa) * (1 - pa); up = Math.sin(PI * pa) * 0.1; }
      putCoin(c.kind, c.x, c.y - 0.04 - up, 0.03 + up, s, 0);
    }
    var Fl = vm.flights;
    for (i = 0; i < Fl.length; i++) {
      f = Fl[i];
      if (!f.on || f.kind !== vm.F_COINGET) continue;
      View.flightPose(state, f, FP);
      if (FP.wait) putCoin(f.type, FP.x, FP.y, 0.03, 1, 0);
    }
  }

  /** Fruit on the branches, in the air, in stacks, and everything that flies. */
  function putAir(state) {
    var F = state.fruits, i, f, j, T = View.time;
    var k = vm.canopy.x;
    for (i = 0; i < F.length; i++) {
      f = F[i];
      if (!f.alive) continue;
      if (f.state === 'ground' && View.clock - f.landStep >= C.spin.bounceTime * HZ) continue;
      View.fruitPose(state, f, FP);
      if (FP.mode === 0) { if (FP.s > 0.02) putFruit(f.type, f.bx + k * (TREE.canopyAnchor.y - f.by), f.by, 4.3 - f.by, FP.s); }
      else if (FP.mode === 1) putFruit(f.type, FP.gx, FP.gy - FP.z, FP.z, 1, FP.rot, FP.sx, FP.sy);
    }
    if (vm.paused || T - vm.decoT < VT.deco.out) {
      var nd = View.decoCount();
      for (i = 0; i < nd; i++) { View.decoFruit(state, i, FP); if (FP.s > 0.02) putFruit(FP.type, FP.x, FP.y, 4.3 - FP.y, FP.s); }
    }
    putStack(state, 0, state.player.stack, vm.car[0]);
    for (i = 0; i < state.cats.length && i < vm.car.length - 1; i++) {
      var c = state.cats[i];
      if (c.stack.length) putStack(state, c.id, c.stack, vm.car[i + 1]);
    }
    var Fl = vm.flights;
    for (j = 0; j < Fl.length; j++) {
      f = Fl[j];
      if (!f.on) continue;
      View.flightPose(state, f, FP);
      if (!FP.vis || FP.wait) continue;
      if (f.kind <= vm.F_SALE) putFruit(f.type, FP.x, FP.y, 1.4, FP.s, FP.rot);
      else putCoin(f.type, FP.x, FP.y, 1.6, FP.s, T * 9 + f.jit * 6);
    }
  }
  function putStack(state, who, stack, car) {
    var n = stack.length - car.inflight, i, T = View.time, ST = VT.stack;
    var pi = car.popIndex, pa = (T - car.popT) / ST.landPopTime;
    for (i = 0; i < n; i++) {
      View.stackSlot(state, who, i, S3);
      var s = (i === pi && pa >= 0 && pa < 1) ? 1 + ST.landPop * Math.sin(PI * pa) * (1 - pa * 0.5) : 1;
      var o = putFruit(stack[i], S3.x, S3.y - S3.z, S3.z, s, (i % 2 ? 0.25 : -0.2));
      o.position.z += 0.02 * i;                    // higher fruit a hair nearer: no flicker inside the tower
    }
  }

  function copyToGame(ctx) {
    poolsEnd();
    updateCamera();
    gl.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0, View.w, View.h);
  }

  // ==========================================================================
  // LOOK '25d': the flat game, with thick fruit and coins
  // ==========================================================================
  function setup25() {
    var H = Old.hooks, D = { variant: undefined, scale: 1, sx: 1, sy: 1, rot: 0, flip: false, alpha: 1, unit: 0, hq: false };
    var BASKET_V = ['s', 'm', 'l'];
    H.noTreeFruit = true;
    H.ground = function (ctx, state) {
      poolsBegin();
      world.visible = false; catcher.visible = true;
      putGround(state);
      copyToGame(ctx);
    };
    H.stacks = function (ctx, state) {             // the player's basket stays a flat picture
      var car = vm.car[0], bz = LOOK.attach.player.stackBase.z, bs = 1, ba = (View.time - vm.pop.basket) / 0.45;
      if (ba >= 0 && ba < 1) bs = 1 + 0.4 * Math.sin(PI * ba) * (1 - ba);
      D.variant = BASKET_V[Math.min(2, vm.show.basketLevel)]; D.rot = car.lean; D.scale = bs;
      SP.draw(ctx, 'basket', View.sx(car.x + Math.sin(car.lean) * bz), View.sy(car.y, bz + car.bob), D);
    };
    H.air = function (ctx, state) {
      poolsBegin();
      world.visible = false; catcher.visible = false;
      putAir(state);
      copyToGame(ctx);
    };
    var init0 = Old.init;
    Old.init = function (canvas, ctx) { init0(canvas, ctx); initStage(); buildFruit(); buildCoins(); };
  }

  // ==========================================================================
  // LOOK '3d': the whole yard as models
  // ==========================================================================
  var W3 = { ground: null, groundTex: null, groundKey: '', tree: null, canopy: null, machine: null, machineTex: null, machineCv: null,
             stand: [], standSize: -1, standGroup: null, counters: [], pads: [], spot: null, spotTex: [], player: null, cats: [], custs: [],
             stool: null, till: null, basket: [] };

  function spriteCanvas(name, variant, unit) {
    var def = SP.info(name), m = 0.1;
    var cv = document.createElement('canvas');
    cv.width = Math.ceil((def.w + 2 * m) * unit); cv.height = Math.ceil((def.h + 2 * m) * unit);
    var g = cv.getContext('2d');
    SP.draw(g, name, (m + def.ax * def.w) * unit, (m + def.ay * def.h) * unit, { unit: unit, variant: variant });
    return { cv: cv, w: def.w + 2 * m, h: def.h + 2 * m, ax: (m + def.ax * def.w) / (def.w + 2 * m), ay: (m + def.ay * def.h) / (def.h + 2 * m) };
  }
  function tex(cv) { var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  /** A flat picture lying on the ground, its anchor at (x, z). */
  function decal(name, variant, x, z, y) {
    var s = spriteCanvas(name, variant, 96);
    var geo = new THREE.PlaneGeometry(s.w, s.h);
    geo.translate((0.5 - s.ax) * s.w, -(0.5 - s.ay) * s.h, 0);
    var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(s.cv), transparent: true, depthWrite: false }));
    m.rotation.x = -PI / 2; m.position.set(x, y || 0.02, z); m.frustumCulled = false; m.renderOrder = 1;
    return m;
  }
  /** World-size helpers for parts inside a squashed holder: heights and depths are given as they will appear. */
  function wbox(col, w, h, d, x, y, z) { return part(box(w, h / K, d / K), col, x, y / K, z / K); }

  function paintGround() {
    var cv = W3.groundTex ? W3.groundTex.image : document.createElement('canvas'), S = 26, x0 = -26, z0 = -16, w = 64, h = 46;
    cv.width = w * S; cv.height = h * S;
    var g = cv.getContext('2d'), i;
    function X(x) { return (x - x0) * S; } function Z(z) { return (z - z0) * S; }
    g.fillStyle = LOOK.groundColor; g.fillRect(0, 0, cv.width, cv.height);
    var rnd = 7;
    function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
    for (i = 0; i < 520; i++) {
      g.globalAlpha = 0.3; g.fillStyle = r() < 0.5 ? PAL.grassDark : PAL.grassLight;
      g.beginPath(); g.ellipse(r() * cv.width, r() * cv.height, (0.4 + r() * 0.8) * S, (0.3 + r() * 0.5) * S, 0, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = LOOK.roadColor; g.fillRect(0, Z(LAY.scenery.roadY0), cv.width, (LAY.scenery.roadY1 - LAY.scenery.roadY0) * S);
    g.fillStyle = PAL.roadDark; g.globalAlpha = 0.5;
    for (i = 0; i < 160; i++) { g.beginPath(); g.ellipse(r() * cv.width, Z(LAY.scenery.roadY0 + 0.2 + r() * 1.6), (0.05 + r() * 0.2) * S, (0.03 + r() * 0.08) * S, 0, 0, 6.2832); g.fill(); }
    g.globalAlpha = 1;
    var dr = LAY.drop[Math.min(LAY.drop.length - 1, vm.show.dropLevel)] || LAY.drop[0], e = 0.42;
    g.fillStyle = PAL.dirt; g.globalAlpha = 0.75;
    SP.art.rrect(g, X(dr.x0 - e), Z(dr.y0 - e * 0.8), (dr.x1 - dr.x0 + 2 * e) * S, (dr.y1 - dr.y0 + 1.8 * e) * S, 0.9 * S); g.fill();
    g.globalAlpha = 1;
    if (!W3.groundTex) W3.groundTex = tex(cv); else W3.groundTex.needsUpdate = true;
    return { x0: x0, z0: z0, w: w, h: h };
  }

  function buildWorld() {
    var i, L = [], G;
    // ---- ground
    var gr = paintGround();
    W3.ground = new THREE.Mesh(new THREE.PlaneGeometry(gr.w, gr.h), new THREE.MeshLambertMaterial({ map: W3.groundTex }));
    W3.ground.rotation.x = -PI / 2; W3.ground.position.set(gr.x0 + gr.w / 2, 0, gr.z0 + gr.h / 2); W3.ground.receiveShadow = true; W3.ground.frustumCulled = false;
    world.add(W3.ground);
    // ---- ground markings
    world.add(decal('delivery_mark', undefined, (STAND.delivery.x0 + STAND.delivery.x1) / 2, (STAND.delivery.y0 + STAND.delivery.y1) / 2, 0.015));
    world.add(decal('coin_mat', undefined, (STAND.mat.x0 + STAND.mat.x1) / 2, (STAND.mat.y0 + STAND.mat.y1) / 2, 0.02));
    W3.spot = [decal('spin_spot', 'idle', LAY.spinSpot.x, LAY.spinSpot.y, 0.02), decal('spin_spot', 'active', LAY.spinSpot.x, LAY.spinSpot.y, 0.021)];
    world.add(W3.spot[0]); world.add(W3.spot[1]);

    // ---- scenery: pines behind the yard, hedges at its sides, a fence along the road
    L = [];
    var pine = function (x, z, s, dark) {
      var g1 = dark ? '#3f8a52' : '#4a9a5c', g2 = dark ? '#357a48' : '#418c53';
      L.push(part(cyl(0.16, 0.2, 0.8, 6), '#8a6a45', x, 0.4 * s, z / K, s, s, s));
      L.push(part(cone(1.0, 1.5, 7), g1, x, 1.4 * s, z / K, s, s, s));
      L.push(part(cone(0.8, 1.3, 7), g2, x, 2.25 * s, z / K, s, s, s));
      L.push(part(cone(0.55, 1.1, 7), g1, x, 3.0 * s, z / K, s, s, s));
    };
    var seed = 11;
    function rr() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = -9; i <= 14; i++) { pine(i * 2.1 + rr() * 1.2, -1.2 + rr() * 0.9, 0.85 + rr() * 0.35, i % 2); if (rr() < 0.5) pine(i * 2.1 + 1 + rr(), -3.2 + rr(), 0.8 + rr() * 0.3, !(i % 2)); }
    for (i = 0; i < 26; i++) {
      var px = rr() < 0.5 ? -3 - rr() * 14 : 15 + rr() * 14, pz = 0.5 + rr() * 10.5;
      pine(px, pz, 0.8 + rr() * 0.4, i % 2);
    }
    for (i = 0; i < 14; i++) pine(-14 + i * 3.1 + rr() * 1.5, 17.3 + rr() * 2.5, 0.85 + rr() * 0.3, i % 2);
    for (var side = 0; side < 2; side++) for (i = 0; i < 12; i++) {
      var bx = side ? C.world.w + 0.72 : -0.72, bz = 0.75 + i * 0.98;
      if (bz > LAY.scenery.roadY0 - 0.3) continue;
      L.push(part(ico(0.55, 1), i % 2 ? '#58a85a' : '#4f9d55', bx + (rr() - 0.5) * 0.2, 0.42, bz / K, 1.05, 0.8, 0.95));
      if (rr() < 0.6) L.push(part(ico(0.1, 0), '#f08aa8', bx + (rr() - 0.5) * 0.6, 0.75, (bz + 0.25) / K));
    }
    var FLOWER = ['#ffffff', '#ffd95a', '#f08aa8', '#e2574c'];
    for (i = 0; i < 150; i++) {
      var qx = -12 + rr() * 36, qz = -1 + rr() * 19, inYard = qx > 0.3 && qx < 11.7 && qz > 2.6 && qz < 11.6;
      if (qz > 11.5 && qz < 14.4) continue;
      if (inYard && (i % 3)) continue;
      if (i % 5 === 0) L.push(part(ico(0.16, 0), '#b9c0b6', qx, 0.06, qz / K, 1.2, 0.6, 1));
      else { L.push(part(cyl(0.015, 0.015, 0.2, 4), '#4f9d3a', qx, 0.1, qz / K)); L.push(part(ico(0.07, 0), FLOWER[i % 4], qx, 0.24, qz / K)); }
    }
    var sz = STAND.sizes[0], fL = Math.floor(STAND.x - 2.6), fR = Math.ceil(STAND.x + 2.6), fy = LAY.scenery.fenceY;
    for (i = -26; i < 38; i++) {
      if (i >= fL && i < fR) continue;
      L.push(wbox('#b9905a', 0.1, 0.5, 0.1, i + 0.5, 0.25, fy));
      L.push(wbox('#caa46e', 1.0, 0.07, 0.05, i + 0.5, 0.38, fy));
      L.push(wbox('#caa46e', 1.0, 0.07, 0.05, i + 0.5, 0.2, fy));
    }
    void sz;
    world.add(holder(model(L)));

    // ---- the cat house
    L = [];
    var ch = LAY.catHouse;
    L.push(wbox('#f6ead2', 1.7, 0.85, 0.8, 0, 0.425, -0.45));
    L.push(wbox('#e7d6b6', 1.76, 0.08, 0.86, 0, 0.04, -0.45));
    L.push(part(cone(1.02, 0.75, 4), '#f08aa8', 0, (0.85 + 0.26) / K, -0.45 / K, 1.28, 1, 0.9, 0, PI / 4, 0));
    L.push(part(cone(0.24, 0.42, 4), '#f6a3bc', -0.5, 1.42 / K, -0.4 / K)); L.push(part(cone(0.24, 0.42, 4), '#f6a3bc', 0.5, 1.42 / K, -0.4 / K));
    L.push(part(cyl(0.33, 0.33, 0.06, 14), '#5a3a28', 0, 0.36 / K, -0.045 / K, 1, 1, 1, PI / 2, 0, 0));
    L.push(wbox('#5a3a28', 0.66, 0.36, 0.05, 0, 0.18, -0.045));
    G = holder(model(L)); G.position.set(ch.x, 0, ch.y); world.add(G); W3.catHouse = G;

    // ---- the tree
    L = [];
    L.push(part(cyl(1.0, 1.3, 2.4, 9), '#9a6a3c', 0, 1.2, -0.92 / K));
    for (i = 0; i < 5; i++) L.push(part(cone(0.42, 0.9, 5), '#8a5c32', Math.cos(i * 0.8 + 0.35) * 1.25, 0.3, (-0.92 + Math.sin(i * 0.8 + 0.35) * 0.55) / K, 1, 1, 1, 0, 0, -Math.cos(i * 0.8 + 0.35) * 0.5));
    W3.tree = holder(model(L)); W3.tree.position.set(TREE.x, 0, TREE.y); world.add(W3.tree);
    L = [];
    var blobs = [[-1.55, 1.8, 1.1], [0, 1.05, 1.45], [1.55, 1.8, 1.1], [-1.0, 1.0, 1.15], [1.0, 1.0, 1.15], [0, 1.6, 1.25], [-2.1, 1.5, 0.8], [2.1, 1.5, 0.8],
                 [-0.55, 0.62, 0.7], [0.6, 0.55, 0.65], [-1.5, 1.2, 0.6], [1.45, 1.15, 0.6],
                 [-0.8, 1.32, 0.95], [0.8, 1.32, 0.95], [0, 1.12, 1.08]];
    var greens = ['#4fa94b', '#46a044', '#57b354', '#4aa648', '#52ad4f', '#4ca84a', '#43993f', '#43993f', '#6cc25e', '#6cc25e', '#63ba58', '#63ba58', '#55b052', '#4fab4d', '#5ab556'];
    for (i = 0; i < blobs.length; i++) {
      var Zc = (i < 8 ? -1.75 + (i % 3) * 0.1 : (i < 12 ? -1.35 : -0.6)), Yc = (TREE.y + Zc) - blobs[i][1];     // world height that puts the blob at draw y = blobs[i][1]
      L.push(part(ico(blobs[i][2], 2), greens[i], blobs[i][0], Yc / K, Zc / K));
    }
    W3.canopy = holder(model(L)); W3.canopy.position.set(TREE.x, 0, TREE.y); world.add(W3.canopy);
    // the machine face: the flat slot machine (reels, frame, lever) on an upright panel in the trunk
    var mr = { x0: 4.85, x1: 9.05, y0: 1.95, y1: 3.8 }, Zf = TREE.y + 0.03;
    W3.machineRect = mr;
    W3.machineCv = document.createElement('canvas');
    W3.machineTex = tex(W3.machineCv);
    var mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.Float32BufferAttribute([mr.x0, Zf - mr.y1, Zf, mr.x1, Zf - mr.y1, Zf, mr.x1, Zf - mr.y0, Zf, mr.x0, Zf - mr.y0, Zf], 3));
    mg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    mg.setIndex([0, 1, 2, 0, 2, 3]);
    W3.machine = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ map: W3.machineTex, transparent: true, alphaTest: 0.05 }));
    W3.machine.frustumCulled = false;
    world.add(W3.machine);

    // ---- the stand (three sizes), counters
    for (var size = 0; size < 3; size++) {
      var Zs = STAND.sizes[size], w = Zs.w;
      L = [];
      L.push(wbox('#dbb07a', w, 0.1, 1.1, 0, 0.5, -0.45));                       // table top
      for (i = 0; i < Math.round(w / 0.34); i++) L.push(wbox(i % 2 ? '#fff4e2' : '#e2574c', w / Math.round(w / 0.34), 0.42, 0.05, -w / 2 + (i + 0.5) * w / Math.round(w / 0.34), 0.25, 0.1));
      L.push(wbox('#b9824a', 0.14, 0.5, 0.14, -w / 2 + 0.1, 0.25, -0.9)); L.push(wbox('#b9824a', 0.14, 0.5, 0.14, w / 2 - 0.1, 0.25, -0.9));
      L.push(wbox('#b9824a', 0.14, 0.5, 0.14, -w / 2 + 0.1, 0.25, 0)); L.push(wbox('#b9824a', 0.14, 0.5, 0.14, w / 2 - 0.1, 0.25, 0));
      for (var e2 = -1; e2 <= 1; e2 += 2) {                                      // corner posts with a golden knob, a back rail
        L.push(wbox('#b9824a', 0.1, 0.55, 0.1, e2 * (w / 2 - 0.08), 0.82, -0.92));
        L.push(part(ico(0.11, 1), '#f2b632', e2 * (w / 2 - 0.08), 1.16 / K, -0.92 / K));
      }
      L.push(wbox('#fff4e2', w - 0.1, 0.16, 0.05, 0, 0.98, -0.92));
      for (i = 0; i < Zs.crates.length; i++) {
        var cr = Zs.crates[i], cz = cr.dy + 0.62;                              // crate centre at height 0.62: draw y = dy
        L.push(wbox('#a8703c', 0.78, 0.04, 0.5, cr.dx, 0.56, cz));
        L.push(wbox('#c08a50', 0.78, 0.2, 0.04, cr.dx, 0.66, cz - 0.25)); L.push(wbox('#c08a50', 0.78, 0.14, 0.04, cr.dx, 0.63, cz + 0.25));
        L.push(wbox('#b57e46', 0.04, 0.2, 0.5, cr.dx - 0.39, 0.66, cz)); L.push(wbox('#b57e46', 0.04, 0.2, 0.5, cr.dx + 0.39, 0.66, cz));
      }
      G = holder(model(L)); G.position.set(STAND.x, 0, STAND.y); G.visible = false; world.add(G); W3.stand.push(G);
    }
    for (i = 0; i < 2; i++) {
      L = [wbox('#c98b4f', 0.9, 0.62, 0.42, 0, 0.31, -0.1), wbox('#e9d7b8', 0.96, 0.06, 0.48, 0, 0.65, -0.1), wbox('#7a8794', 0.34, 0.2, 0.26, 0.2, 0.78, -0.1), wbox('#f2b632', 0.3, 0.05, 0.1, 0.2, 0.71, 0.08)];
      G = holder(model(L)); G.position.set(STAND.counters[i].x, 0, STAND.counters[i].y + STAND.counterSprite.dy); G.visible = false; world.add(G); W3.counters.push(G);
    }
    L = [part(cyl(0.26, 0.22, 0.08, 10), '#b9824a', 0, 0.45 / K, 0), wbox('#a8703c', 0.06, 0.45, 0.06, -0.15, 0.22, 0.1), wbox('#a8703c', 0.06, 0.45, 0.06, 0.15, 0.22, 0.1), wbox('#a8703c', 0.06, 0.45, 0.06, 0, 0.22, -0.14)];
    W3.stool = holder(model(L)); W3.stool.position.set(LAY.cats.leverPost.x, 0, LAY.cats.leverPost.y); W3.stool.visible = false; world.add(W3.stool);
    L = [wbox('#7a8794', 0.5, 0.3, 0.34, 0, 0.15, 0), wbox('#5d6a77', 0.5, 0.12, 0.2, 0, 0.36, -0.07), wbox('#f2b632', 0.44, 0.06, 0.14, 0, 0.1, 0.22)];
    W3.till = holder(model(L)); W3.till.position.set(LAY.cats.till.x, 0, LAY.cats.till.y); W3.till.visible = false; world.add(W3.till);

    // ---- pads: thick buttons with their flat icon on top
    for (i = 0; i < C.pads.length; i++) {
      var pad = {};
      pad.on = holder(model([part(cyl(0.6, 0.64, 0.26, 20), '#7446d6', 0, 0.13, 0), part(cyl(0.55, 0.55, 0.06, 20), '#b596ff', 0, 0.28, 0), part(cyl(0.45, 0.45, 0.03, 20), '#dccdff', 0, 0.32, 0)]));
      pad.off = holder(model([part(cyl(0.6, 0.64, 0.16, 20), '#6d5f9c', 0, 0.08, 0), part(cyl(0.55, 0.55, 0.05, 20), '#9d90c8', 0, 0.18, 0), part(cyl(0.45, 0.45, 0.03, 20), '#bdb2dc', 0, 0.22, 0)]));
      pad.icon = decal('padicon_' + C.pads[i].id, undefined, 0, 0, 0);
      pad.icon.renderOrder = 2;
      pad.g = new THREE.Group(); pad.g.add(pad.on); pad.g.add(pad.off); pad.g.add(pad.icon);
      pad.g.position.set(LAY.pads[i].x, 0, LAY.pads[i].y); pad.g.visible = false;
      world.add(pad.g); W3.pads.push(pad);
    }

    // ---- the basket on the player's head, three sizes
    var bw = [0.3, 0.37, 0.44];
    for (i = 0; i < 3; i++) {
      G = holder(model([part(lathe([[0, 0], [bw[i] * 0.75, 0], [bw[i], 0.3], [bw[i] * 0.92, 0.3], [bw[i] * 0.7, 0.06], [0, 0.06]], 12), '#c08a50'), part(cyl(bw[i] * 1.03, bw[i] * 1.03, 0.05, 12), '#a8703c', 0, 0.3, 0)]));
      G.visible = false; world.add(G); W3.basket.push(G);
    }
  }

  // ---- characters ----------------------------------------------------------
  function limb(col, r, h, x, y, z) {
    var m = new THREE.Mesh(merge([part(cyl(r, r * 0.9, h, 6), col, 0, -h / 2, 0)]), MAT);
    m.position.set(x, y, z); m.castShadow = true; m.frustumCulled = false;
    return m;
  }
  function makePerson(o) {
    var body = [];
    body.push(part(cyl(0.3, 0.36, 0.5, 9), o.pants, 0, 0.6, 0));
    body.push(part(cyl(0.33, 0.3, 0.26, 9), o.shirt, 0, 0.9, 0));
    body.push(part(ico(0.4, 2), o.skin, 0, 1.36, 0.02));
    body.push(part(ico(0.065, 1), '#2a1d14', -0.15, 1.36, 0.38)); body.push(part(ico(0.065, 1), '#2a1d14', 0.15, 1.36, 0.38));
    body.push(part(ico(0.07, 0), '#f29a8a', -0.26, 1.26, 0.3, 1, 0.6, 0.5)); body.push(part(ico(0.07, 0), '#f29a8a', 0.26, 1.26, 0.3, 1, 0.6, 0.5));
    if (o.hat) {
      body.push(part(cyl(0.62, 0.66, 0.05, 14), '#f2cf63', 0, 1.62, -0.12, 1, 1, 1, -0.28, 0, 0));
      body.push(part(cyl(0.3, 0.36, 0.26, 12), '#f6da7a', 0, 1.76, -0.16, 1, 1, 1, -0.28, 0, 0));
      body.push(part(cyl(0.365, 0.365, 0.07, 12), '#d94f43', 0, 1.68, -0.14, 1, 1, 1, -0.28, 0, 0));
    } else {
      body.push(part(ico(0.42, 2), o.hair, 0, 1.5, -0.1, 1, 0.78, 1));
      if (o.bun) body.push(part(ico(0.17, 1), o.hair, 0, 1.86, -0.14));
      if (o.cap) { body.push(part(cyl(0.38, 0.42, 0.16, 10), o.cap, 0, 1.7, -0.04)); body.push(part(box(0.4, 0.05, 0.26), o.cap, 0, 1.64, 0.42)); }
    }
    var inner = new THREE.Group();
    inner.add(model(body));
    var P = { inner: inner };
    P.legL = limb(o.pants, 0.12, 0.36, -0.15, 0.36, 0); P.legR = limb(o.pants, 0.12, 0.36, 0.15, 0.36, 0);
    P.armL = limb(o.shirt, 0.1, 0.4, -0.42, 1.0, 0); P.armR = limb(o.shirt, 0.1, 0.4, 0.42, 1.0, 0);
    P.shoeL = null;
    inner.add(P.legL); inner.add(P.legR); inner.add(P.armL); inner.add(P.armR);
    if (o.basket) {
      P.basket = model([part(lathe([[0, 0], [0.14, 0], [0.19, 0.2], [0.17, 0.2], [0.13, 0.04], [0, 0.04]], 8), '#c9995e')]);
      P.basket.position.set(0.5, 0.5, 0.16); inner.add(P.basket);
      P.load = model([part(ico(0.15, 0), '#e2574c', 0, 0.22, 0)]); P.load.position.copy(P.basket.position); inner.add(P.load);
    }
    P.root = holder(inner); P.root.scale.set(1, KY, KZ);
    return P;
  }
  function posePerson(P, x, y, bob, face, moving, t, carry, cheer) {
    P.root.position.set(x, bob, y);
    P.inner.rotation.y = face;
    var sw = moving ? Math.sin(t * 13) * 0.7 : 0;
    P.legL.rotation.x = sw; P.legR.rotation.x = -sw;
    if (cheer) { P.armL.rotation.set(0, 0, -2.6); P.armR.rotation.set(0, 0, 2.6); }
    else if (carry) { P.armL.rotation.set(0, 0, -2.75); P.armR.rotation.set(0, 0, 2.75); }
    else { P.armL.rotation.set(-sw * 0.8, 0, -0.12); P.armR.rotation.set(sw * 0.8, 0, 0.12); }
  }
  var COATS = { ginger: ['#f09a45', '#fbe3c0'], grey: ['#9aa4b0', '#e6eaee'], tux: ['#34343c', '#f4f4f4'], cream: ['#f3e2bf', '#fff8ea'], calico: ['#f6efe2', '#e58a3a'], siamese: ['#eadfca', '#6a4a3a'] };
  function makeCat(coat) {
    var c = COATS[coat] || COATS.ginger, L = [];
    L.push(part(ico(0.3, 1), c[0], 0, 0.36, -0.05, 0.95, 0.92, 1.25));              // body
    L.push(part(ico(0.2, 1), c[1], 0, 0.3, 0.22, 0.9, 0.9, 0.8));                   // chest
    L.push(part(ico(0.33, 2), c[0], 0, 0.74, 0.2));                                 // head
    L.push(part(cone(0.13, 0.24, 4), c[0], -0.2, 1.08, 0.2)); L.push(part(cone(0.13, 0.24, 4), c[0], 0.2, 1.08, 0.2));
    L.push(part(ico(0.12, 1), c[1], 0, 0.66, 0.48, 1.2, 0.8, 0.8));                  // muzzle
    L.push(part(ico(0.055, 1), '#2a1d14', -0.13, 0.8, 0.49)); L.push(part(ico(0.055, 1), '#2a1d14', 0.13, 0.8, 0.49));
    L.push(part(ico(0.035, 0), '#e58a9a', 0, 0.7, 0.6));
    L.push(part(cyl(0.05, 0.07, 0.5, 6), coat === 'siamese' ? c[1] : c[0], 0, 0.55, -0.42, 1, 1, 1, -0.6, 0, 0));
    var inner = new THREE.Group();
    inner.add(model(L));
    var P = { inner: inner, legs: [] };
    var lp = [[-0.14, 0.2], [0.14, 0.2], [-0.14, -0.22], [0.14, -0.22]];
    for (var i = 0; i < 4; i++) { var l = limb(i < 2 ? c[1] : c[0], 0.07, 0.2, lp[i][0], 0.2, lp[i][1]); inner.add(l); P.legs.push(l); }
    P.pack = model([part(box(0.3, 0.26, 0.22), '#4a7fd1', 0, 0.62, -0.2), part(box(0.32, 0.08, 0.24), '#2f5fae', 0, 0.74, -0.2)]);
    P.pack.visible = false; inner.add(P.pack);
    P.root = holder(inner); P.root.scale.set(1, KY, KZ);
    return P;
  }
  var LOOKS = [
    { shirt: '#5aa2e0', pants: '#3b4a6b', skin: '#f2c9a0', hair: '#5a3a22', cap: '#3f6fd1' },
    { shirt: '#f08aa8', pants: '#7a4a8a', skin: '#e8b890', hair: '#8a4a2a', bun: true },
    { shirt: '#f2b632', pants: '#4a5a3a', skin: '#8a5a3a', hair: '#1f1612' },
    { shirt: '#8a6fd1', pants: '#3a3a4a', skin: '#f2d2b0', hair: '#c9c9c9', bun: true },
    { shirt: '#57b38a', pants: '#5a4a3a', skin: '#c98a5a', hair: '#2a1d14' },
    { shirt: '#e2574c', pants: '#2f4a6b', skin: '#f2c9a0', hair: '#d9a441' }
  ];

  var SC = { sx: 1, sy: 1 }, PV = { shown: 0, scale: 1, lift: 0, check: 0, checkScale: 1 };
  function popIn(u) { return u <= 0 ? 0 : (u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(u * 10.5)); }

  function updateWorld(state) {
    var sh = vm.show, T = View.time, i;
    // ground picture follows the drop area
    var gk = String(sh.dropLevel);
    if (gk !== W3.groundKey) { W3.groundKey = gk; paintGround(); }
    W3.spot[0].visible = !state.player.onSpot; W3.spot[1].visible = !!state.player.onSpot;

    // tree: punch, sway, growth
    View.scaleOf('tree', SC);
    var stage = Math.min(3, sh.treeStage), grow = 1 + stage * 0.11;
    W3.tree.scale.set(SC.sx, K * SC.sy, K);
    W3.canopy.scale.set(SC.sx * grow, K * SC.sy * grow, K * grow);
    W3.canopy.position.set(TREE.x, 0, TREE.y);
    W3.canopy.rotation.z = -vm.canopy.x * 0.35;

    // the machine face
    var mr = W3.machineRect, p = View.cam.ppu, d = View.dpr, cw = Math.ceil((mr.x1 - mr.x0) * p * d), chh = Math.ceil((mr.y1 - mr.y0) * p * d);
    var cv = W3.machineCv;
    if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; W3.machineTex.dispose(); }
    var g = cv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, chh);
    g.setTransform(d, 0, 0, d, 0, 0);
    Old.paintMachine(g, state, -mr.x0 * p, -mr.y0 * p);
    W3.machineTex.needsUpdate = true;

    // stand, counters, props
    var size = Math.min(2, sh.standSize);
    View.scaleOf('stand', SC);
    for (i = 0; i < 3; i++) { W3.stand[i].visible = i === size; W3.stand[i].scale.set(SC.sx, K * SC.sy, K); }
    W3.counters[0].visible = true; W3.counters[1].visible = sh.counters > 1;
    for (i = 0; i < 2; i++) {
      var sa = (T - vm.saleT[i]) / C.renderTune.salePop, hop = (sa >= 0 && sa < 1) ? 1 + 0.16 * Math.sin(PI * sa) * (1 - sa) : 1;
      W3.counters[i].scale.set(1, K * hop, K);
    }
    W3.stool.visible = !!sh.leverCat; W3.till.visible = !!sh.cashierCat;
    View.scaleOf('catHouse', SC); W3.catHouse.scale.set(SC.sx, K * SC.sy, K);

    // stock in the crates
    var Zs = STAND.sizes[size], stock = state.stand.stock, seq = state.stand.seq, cap = Zs.crateCap, nSlots = Zs.crates.length * cap;
    var shown = Math.max(0, stock.length - vm.unloadFly), first = ((seq % nSlots) + nSlots) % nSlots;
    for (i = 0; i < nSlots; i++) {
      var kk = i - first; if (kk < 0) kk += nSlots;
      if (kk >= shown) continue;
      View.slotPos(size, i, SL);
      var pa = (T - vm.slotPopT[i]) / VT.stand.slotPop, s = VT.stand.fruitScale * 1.12;
      if (pa >= 0 && pa < 1) s *= 1 + 0.35 * Math.sin(PI * pa) * (1 - pa);
      putFruit(stock[kk], SL.x, SL.y, 0.74, s, (i % 2 ? 0.3 : -0.2));
    }

    // pads
    for (i = 0; i < state.pads.length; i++) {
      var pad = state.pads[i], P3 = W3.pads[i];
      View.padVis(state, i, PV);
      var vis = PV.shown > 0.02 && PV.scale > 0.01;
      P3.g.visible = vis;
      if (!vis) continue;
      var on = pad.state === 'paying' || (pad.state === 'open' && state.balance >= pad.cost);
      P3.on.visible = on; P3.off.visible = !on;
      P3.g.scale.set(PV.scale, PV.scale * Math.min(1, PV.shown), PV.scale);
      P3.g.position.set(pad.x, PV.lift, pad.y + PV.lift);
      P3.icon.position.set(0, (on ? 0.34 : 0.24) * K + 0.01, LOOK.pad.iconDy);
      P3.icon.scale.setScalar(LOOK.pad.iconScale);
      P3.icon.material.opacity = on ? 1 : 0.75;
    }

    // the player
    var pl = state.player, car = vm.car[0];
    if (!W3.player) { W3.player = makePerson({ shirt: '#e2574c', pants: '#3f6fd1', skin: '#f2c9a0', hat: true }); world.add(W3.player.root); }
    var cheer = !car.moving && !pl.stack.length && ((T - vm.cheerT >= 0 && T - vm.cheerT < VT.actor.purchaseCheer) || vm.finaleOn);
    posePerson(W3.player, car.x, car.y, car.bob, Math.atan2(pl.faceX, pl.faceY), car.moving, T, pl.stack.length > 0, cheer);
    View.scaleOf('player', SC);
    W3.player.root.scale.set(SC.sx, KY * SC.sy, KZ);
    var bl = Math.min(2, sh.basketLevel), bz = LOOK.attach.player.stackBase.z;
    for (i = 0; i < 3; i++) W3.basket[i].visible = i === bl;
    W3.basket[bl].position.set(car.x + Math.sin(car.lean) * bz, bz + car.bob - 0.12, car.y + 0.01);

    // cats
    for (i = 0; i < state.cats.length && i < vm.car.length - 1; i++) {
      var c = state.cats[i], cc = vm.car[i + 1], coat = C.cats.coats[c.coat];
      if (!W3.cats[i]) { W3.cats[i] = makeCat(coat); world.add(W3.cats[i].root); }
      var Cm = W3.cats[i], ap = (T - cc.appearT) / VT.actor.appear; ap = ap >= 1 ? 1 : popIn(ap);
      Cm.root.visible = ap > 0;
      var z = cc.bob, sq = 1, face = Math.atan2(c.faceX, c.faceY);
      if (c.role === 'lever' && (c.state === 'sit' || c.state === 'pull')) { z += LOOK.attach.stool.seat; face = 0.9; }
      else if (c.state === 'nap') { sq = 0.6; }
      else if (c.role === 'cashier' && (c.state === 'sit' || c.state === 'sweep')) face = -0.6;
      Cm.root.position.set(cc.x, z, cc.y);
      Cm.root.scale.set(ap, KY * ap * sq, KZ * ap);
      Cm.inner.rotation.y = face;
      Cm.pack.visible = c.role === 'hauler' && !!sh.backpacks;
      var sw = cc.moving ? Math.sin(T * 16 + i) * 0.8 : 0;
      Cm.legs[0].rotation.x = sw; Cm.legs[1].rotation.x = -sw; Cm.legs[2].rotation.x = -sw; Cm.legs[3].rotation.x = sw;
    }
    for (i = state.cats.length; i < W3.cats.length; i++) if (W3.cats[i]) W3.cats[i].root.visible = false;

    // customers
    for (i = 0; i < state.customers.length; i++) {
      var cu = state.customers[i], cvv = vm.cust[i];
      if (!W3.custs[i]) { W3.custs[i] = { look: -1, P: null }; }
      var slot = W3.custs[i];
      var okc = cu.alive && cvv && cvv.id === cu.id && cvv.alpha > 0.35;
      if (!okc) { if (slot.P) slot.P.root.visible = false; continue; }
      var lk = cu.look % LOOKS.length;
      if (slot.look !== lk) {
        if (slot.P) world.remove(slot.P.root);
        var o = Object.assign({ basket: true }, LOOKS[lk]);
        slot.P = makePerson(o); slot.look = lk; world.add(slot.P.root);
      }
      slot.P.root.visible = true;
      var back = cu.state === 'serve' || (cu.state === 'queue' && cu.slot === 0 && !cvv.moving);
      var f2 = back ? PI : (cvv.moving ? Math.atan2(cu.x - cu.px, (cu.y - cu.py) + 0.012) : cu.faceX * 0.5);
      posePerson(slot.P, cvv.x, cvv.y, cvv.bob, f2, cvv.moving, T + i, false, vm.finaleOn && !cvv.moving);
      slot.P.load.visible = cu.basket.length - cvv.inflight > 0;
    }
    for (i = state.customers.length; i < W3.custs.length; i++) if (W3.custs[i] && W3.custs[i].P) W3.custs[i].P.root.visible = false;
  }

  /** Small flat extras drawn over the 3D picture: thought bubbles, zzz, the capacity ring. */
  var D2 = { variant: undefined, scale: 1, sx: 1, sy: 1, rot: 0, flip: false, alpha: 1, unit: 0, hq: false };
  function d2() { D2.variant = undefined; D2.scale = 1; D2.sx = 1; D2.sy = 1; D2.rot = 0; D2.flip = false; D2.alpha = 1; return D2; }
  function drawExtras(ctx, state) {
    var T = View.time, i, ppu = View.cam.ppu;
    var rg = vm.ring, RING = SP.STYLE.ring;
    if (rg.frac > 0.004) {
      var car = vm.car[0], r = LOOK.capRing.r * ppu, x = View.sx(car.x), y = View.sy(car.y, 0), full = state.player.stack.length >= state.eff.stackCap;
      ctx.lineWidth = RING.w * ppu; ctx.lineCap = 'round';
      ctx.strokeStyle = RING.track; ctx.beginPath(); ctx.ellipse(x, y, r, r, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = full ? RING.full : RING.fill; ctx.beginPath();
      if (full) ctx.arc(x, y, r, 0, 6.2832); else ctx.arc(x, y, r, -1.5708, -1.5708 + 6.2832 * Math.min(1, rg.frac));
      ctx.stroke();
    }
    for (i = 0; i < state.customers.length; i++) {
      var cu = state.customers[i], cv = vm.cust[i];
      if (!cu.alive || !cv || cv.id !== cu.id || !cv.bubbleOn || !vm.unl.length) continue;
      var bs = popIn((T - cv.bubbleT) / VT.actor.bubblePop), bb = LOOK.attach.customer.bubble;
      if (bs <= 0.02) continue;
      var bx = View.sx(cv.x + bb.x), by = View.sy(cv.y, bb.z + 0.25);
      d2(); D2.scale = bs; SP.draw(ctx, 'bubble', bx, by, D2);
      var type = vm.unl[(Math.floor(T / VT.actor.bubbleSwap) + cu.id) % vm.unl.length];
      if (C.fruits[type].id === 'orange' || C.fruits[type].id === 'lemon') type = vm.unl[0];
      d2(); D2.scale = 0.5 * bs; SP.draw(ctx, 'sym_' + C.fruits[type].id, bx + 0.27 * bs * ppu, by - 0.5 * bs * ppu, D2);
    }
    for (i = 0; i < state.cats.length && i < vm.car.length - 1; i++) {
      if (state.cats[i].state !== 'nap') continue;
      var cc = vm.car[i + 1], u = (T * VT.actor.zzzRate + i * 0.37) % 1;
      d2(); D2.scale = 0.55 + 0.55 * u; D2.alpha = Math.sin(PI * u) * 0.95;
      SP.draw(ctx, 'zzz', View.sx(cc.x + 0.3 + 0.16 * u), View.sy(cc.y, 0.5 + 0.55 * u), D2);
    }
  }

  function hook(ctx, fn, a, b) {
    if (!fn) return;
    ctx.save();
    try { fn(ctx, a, b); } catch (e) { if (FTS.Debug && FTS.Debug.report) FTS.Debug.report(e, 'render3d hook'); }
    ctx.restore();
  }

  var R3 = {
    hooks: {},
    init: function (canvas, ctx) {
      R3.canvas = canvas; R3.ctx = ctx;
      initStage(); buildFruit(); buildCoins(); buildWorld();
      catcher.visible = false;
      gl.setClearColor(new THREE.Color(LOOK.groundColor), 1);
    },
    invalidate: function () {},
    groundChanged: function () { W3.groundKey = ''; },
    reset: function (state) { void state; W3.groundKey = ''; },
    paintMachine: Old.paintMachine,
    draw: function (ctx, state, alpha) {
      void alpha;
      ctx.setTransform(View.dpr, 0, 0, View.dpr, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      poolsBegin();
      if (state) { updateWorld(state); putGround(state); putAir(state); }
      copyToGame(ctx);
      if (!state) return;
      hook(ctx, FTS.Hud && FTS.Hud.drawGround, state);
      hook(ctx, FTS.Fx && FTS.Fx.draw, state, 'ground');
      hook(ctx, drawExtras, state);
      hook(ctx, FTS.Fx && FTS.Fx.draw, state, 'air');
      hook(ctx, FTS.Hud && FTS.Hud.drawWorld, state);
      hook(ctx, FTS.Hud && FTS.Hud.drawScreen, state);
      hook(ctx, FTS.Debug && FTS.Debug.draw, state);
    }
  };

  if (MODE === '25d') setup25();
  else FTS.Render = R3;
  FTS.Look = { mode: MODE, three: THREE, stage: function () { return { gl: gl, scene: scene, camera: camera, sun: sun, world: world, pools: pools }; } };

})(FTS);

/* ==========================================================================
 * src/render.js  —  FTS.Render: draws the scene every frame.
 * Owner: render agent (together with view.js).   Browser-only.
 *
 * >>> STUB written by the architect: clears to the ground colour and draws
 *     CONFIG.layout as a labelled WIREFRAME so everybody can see the layout.
 *     Replace drawWireframe with the real scene; keep the layer order and the
 *     hook calls exactly as in draw() below (CONTRACT F). <<<
 *
 * The ctx arrives with the transform set to (dpr, 0, 0, dpr, 0, 0): all
 * coordinates are CSS px. World things are placed with FTS.View.toScreen and
 * stamped with FTS.Sprites.draw (default unit = View.cam.ppu).
 * No shadowBlur, ctx.filter or per-object gradients in here (GDD §16).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG, View = FTS.View;

  var Render = {
    wireframe: true,     // the stub always draws the wireframe; later: only with ?debug=1 (or drop it)

    init: function (canvas, ctx) { Render.canvas = canvas; Render.ctx = ctx; },

    /** The cached background (ground, road, scenery) must be rebuilt: resize or a purchase changed it. */
    invalidate: function () {},

    /** Hard sync after boot / restart / advance / load. */
    reset: function (state) { void state; Render.invalidate(); },

    /**
     * Draw one frame. Layer order (GDD §13, CONTRACT F):
     *  0 ground + scenery (cached)      1 ground markings, pads     [Hud.drawGround] [Fx.draw 'ground']
     *  2 shadows                         3 ground fruit and coins
     *  4 depth-sorted bodies             5 carried stacks            6 flying fruit and coins
     *  7 [Fx.draw 'air']                 8 [Hud.drawWorld]           9 [Hud.drawScreen]   10 [Debug.draw]
     */
    draw: function (ctx, state, alpha) {
      var w = View.w, h = View.h;
      void alpha;
      ctx.setTransform(View.dpr, 0, 0, View.dpr, 0, 0);
      ctx.globalAlpha = 1;
      // 0 ground
      ctx.fillStyle = C.look.groundColor;
      ctx.fillRect(0, 0, w, h);
      // 1 ground markings
      if (Render.wireframe) drawWireframe(ctx, state);
      hook(ctx, FTS.Hud.drawGround, state);
      hook(ctx, FTS.Fx.draw, state, 'ground');
      // 2..6 TODO(render agent): shadows, ground fruit and coins, depth-sorted bodies
      //      (the tree composite has depth key layout.walk.y0: it is drawn before every
      //      character), carried stacks, flying fruit and coins
      drawStubActors(ctx, state);
      // 7 particles and celebrations
      hook(ctx, FTS.Fx.draw, state, 'air');
      // 8 pad labels, guide marker
      hook(ctx, FTS.Hud.drawWorld, state);
      // 9 screen-space HUD
      hook(ctx, FTS.Hud.drawScreen, state);
      // 10 debug overlay
      hook(ctx, FTS.Debug.draw, state);
    }
  };

  /**
   * Calls a layer hook of another module between save() and restore(): a globalAlpha, composite
   * mode, clip or transform that fx / hud / debug leaves behind can never reach the next layer or
   * the next frame. KEEP this wrapper around every hook call (CONTRACT D.9).
   */
  function hook(ctx, fn, state, layer) {
    ctx.save();
    fn(ctx, state, layer);
    ctx.restore();
  }

  // ---- stub drawing -----------------------------------------------------------
  var P = { x: 0, y: 0 };
  function X(x) { return View.sx(x); }
  function Y(y) { return View.sy(y, 0); }
  function rect(ctx, x0, y0, x1, y1, stroke, fill, dash) {
    ctx.beginPath(); ctx.rect(X(x0), Y(y0), (x1 - x0) * View.cam.ppu, (y1 - y0) * View.cam.ppu);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.setLineDash(dash || []); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]);
  }
  function circle(ctx, x, y, r, stroke, fill) {
    ctx.beginPath(); ctx.arc(X(x), Y(y), r * View.cam.ppu, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function label(ctx, text, x, y, color) {
    ctx.font = '600 ' + Math.max(8, Math.round(View.cam.ppu * 0.3)) + 'px ' + FTS.Sprites.STYLE.font;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || 'rgba(40,30,20,0.9)';
    ctx.fillText(text, X(x), Y(y));
  }
  function dot(ctx, x, y, color) { ctx.beginPath(); ctx.arc(X(x), Y(y), 3, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); }

  function drawWireframe(ctx, state) {
    var L = C.layout, T = L.tree, S = L.stand, i, j, eff = state.eff;
    // world: yard + road
    rect(ctx, 0, 0, C.world.w, C.world.yardH, 'rgba(40,30,20,0.7)');
    rect(ctx, 0, C.world.yardH, C.world.w, C.world.h, 'rgba(40,30,20,0.7)', C.look.roadColor);
    label(ctx, 'road', 11.2, 13.7);
    rect(ctx, L.walk.x0, L.walk.y0, L.walk.x1, L.walk.y1, 'rgba(40,30,20,0.25)', null, [3, 5]);
    // drop areas (all three levels; the current one filled)
    for (i = L.drop.length - 1; i >= 0; i--) {
      var d = L.drop[i];
      rect(ctx, d.x0, d.y0, d.x1, d.y1, 'rgba(150,90,20,0.7)', d === eff.drop ? 'rgba(226,196,143,0.55)' : null, [6, 4]);
    }
    label(ctx, 'drop area', 6.9, 6.0);
    // tree: canopy boxes, fruit zone, trunk sprite box, solid, reel window, lever
    for (i = 0; i < T.canopy.length; i++) {
      var cn = T.canopy[i];
      rect(ctx, T.canopyAnchor.x - cn.w / 2, T.canopyAnchor.y - cn.h, T.canopyAnchor.x + cn.w / 2, T.canopyAnchor.y,
           i === eff.treeStage ? 'rgba(30,120,40,0.9)' : 'rgba(30,120,40,0.3)', i === eff.treeStage ? 'rgba(79,174,74,0.25)' : null);
    }
    var fz = T.fruitZone[eff.treeStage];
    ctx.beginPath(); ctx.ellipse(X(fz.cx), Y(fz.cy), fz.rx * View.cam.ppu, fz.ry * View.cam.ppu, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(200,40,40,0.6)'; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
    label(ctx, 'canopy (fruit grows in the ellipse)', T.canopyAnchor.x, 0.55);
    rect(ctx, T.x - T.trunk.w / 2, T.y - T.trunk.h, T.x + T.trunk.w / 2, T.y, 'rgba(120,70,30,0.6)');
    rect(ctx, T.solid.x, T.solid.y, T.solid.x + T.solid.w, T.solid.y + T.solid.h, 'rgba(120,70,30,1)', 'rgba(142,90,52,0.6)');
    label(ctx, 'trunk (solid)', T.x, T.solid.y + T.solid.h / 2, '#fff');
    rect(ctx, T.reelWindow.x, T.reelWindow.y, T.reelWindow.x + T.reelWindow.w, T.reelWindow.y + T.reelWindow.h, '#222', '#fff4d8');
    for (i = 0; i < 3; i++) {
      rect(ctx, T.reels[i].x - T.reelCell.w / 2, T.reels[i].y - T.reelCell.h / 2, T.reels[i].x + T.reelCell.w / 2, T.reels[i].y + T.reelCell.h / 2, '#555');
      label(ctx, 'reel ' + i, T.reels[i].x, T.reels[i].y);
    }
    var lv = T.lever, angles = [lv.angleUp, lv.angleDroop, lv.angleDown];
    for (i = 0; i < angles.length; i++) {
      ctx.beginPath(); ctx.moveTo(X(lv.pivot.x), Y(lv.pivot.y));
      ctx.lineTo(X(lv.pivot.x + Math.sin(angles[i]) * lv.length), Y(lv.pivot.y - Math.cos(angles[i]) * lv.length));
      ctx.strokeStyle = i === 0 ? '#c0392b' : 'rgba(192,57,43,0.35)'; ctx.lineWidth = i === 0 ? 3 : 1.5; ctx.stroke();
    }
    dot(ctx, lv.pivot.x, lv.pivot.y, '#c0392b');
    for (i = 0; i < T.blossoms.length; i++) { dot(ctx, T.blossoms[i].x, T.blossoms[i].y, '#ff8fab'); }
    rect(ctx, T.machine.x - T.machine.w / 2, T.machine.y - T.machine.h / 2, T.machine.x + T.machine.w / 2, T.machine.y + T.machine.h / 2, 'rgba(60,60,60,0.6)', null, [2, 3]);
    for (i = 0; i < T.lightPos.length; i++) { dot(ctx, T.lightPos[i].x, T.lightPos[i].y, '#ffc928'); }
    dot(ctx, T.clover.x, T.clover.y, '#3c9443');
    // spin spot
    circle(ctx, L.spinSpot.x, L.spinSpot.y, L.spinSpot.r, '#c0392b', state.player.onSpot ? 'rgba(255,200,40,0.6)' : 'rgba(255,255,255,0.35)');
    label(ctx, 'spin', L.spinSpot.x, L.spinSpot.y);
    // stand: all sizes, current filled; delivery zone; mat; counters; queue slots; sign
    for (i = S.sizes.length - 1; i >= 0; i--) {
      var so = S.sizes[i].solid;
      rect(ctx, so.x, so.y, so.x + so.w, so.y + so.h, 'rgba(120,70,30,0.9)', i === eff.standSize ? 'rgba(185,121,74,0.7)' : null);
      if (i === eff.standSize) {
        rect(ctx, S.x - S.sizes[i].w / 2, S.y - S.sizes[i].spriteH, S.x + S.sizes[i].w / 2, S.y, 'rgba(120,70,30,0.45)', null, [2, 3]);
        for (j = 0; j < S.sizes[i].crates.length; j++) {
          var cr = S.sizes[i].crates[j];
          rect(ctx, S.x + cr.dx - 0.4, S.y + cr.dy - 0.275, S.x + cr.dx + 0.4, S.y + cr.dy + 0.275, 'rgba(90,50,20,0.8)');
        }
      }
    }
    label(ctx, 'stand (solid)', S.x, 11.45, '#fff');
    rect(ctx, S.delivery.x0, S.delivery.y0, S.delivery.x1, S.delivery.y1, '#1e6fd0', state.player.inDelivery ? 'rgba(74,144,226,0.45)' : 'rgba(74,144,226,0.15)', [6, 4]);
    label(ctx, 'delivery zone', S.deliveryPoint.x, S.delivery.y0 + 0.25);
    dot(ctx, S.deliveryPoint.x, S.deliveryPoint.y, '#1e6fd0');
    for (i = 0; i < S.deliverySlots.length; i++) { circle(ctx, S.deliverySlots[i].x, S.deliverySlots[i].y, 0.12, '#1e6fd0'); }
    rect(ctx, S.mat.x0, S.mat.y0, S.mat.x1, S.mat.y1, '#b8860b', state.player.onMat ? 'rgba(255,201,40,0.7)' : 'rgba(255,201,40,0.3)');
    label(ctx, 'coin mat', S.matPoint.x, S.matPoint.y);
    for (i = 0; i < S.counters.length; i++) {
      var ct = S.counters[i];
      rect(ctx, ct.x - 0.5, ct.y - 0.55, ct.x + 0.5, ct.y + S.counterSprite.dy, '#333', 'rgba(255,255,255,0.5)');
      label(ctx, 'c' + i, ct.x, ct.y - 0.1);
      for (j = 0; j < ct.slots.length; j++) { circle(ctx, ct.slots[j].x, ct.slots[j].y, 0.3, 'rgba(40,30,20,0.7)'); label(ctx, String(j), ct.slots[j].x, ct.slots[j].y); }
      ctx.beginPath(); ctx.moveTo(X(ct.spawn.x), Y(ct.spawn.y)); ctx.lineTo(X(ct.slots[3].x), Y(ct.slots[3].y));
      ctx.moveTo(X(ct.slots[0].x), Y(ct.slots[0].y)); ctx.lineTo(X(ct.exitVia.x), Y(ct.exitVia.y)); ctx.lineTo(X(ct.exit.x), Y(ct.exit.y));
      ctx.strokeStyle = 'rgba(40,30,20,0.35)'; ctx.setLineDash([2, 4]); ctx.stroke(); ctx.setLineDash([]);
      dot(ctx, ct.spawn.x, ct.spawn.y, '#2c7'); dot(ctx, ct.exit.x, ct.exit.y, '#c33');
    }
    rect(ctx, S.signboard.x - 0.55, S.signboard.y - 2.0, S.signboard.x + 0.55, S.signboard.y, 'rgba(40,30,20,0.5)', null, [2, 3]);
    label(ctx, 'sign', S.signboard.x, S.signboard.y - 1.5);
    // cat house, posts, nap slots
    var H = L.catHouse;
    rect(ctx, H.x - H.w / 2, H.y - H.h, H.x + H.w / 2, H.y, '#7a4a9a', 'rgba(155,107,214,0.3)');
    label(ctx, 'cat house', H.x, H.y - H.h / 2);
    dot(ctx, H.door.x, H.door.y, '#7a4a9a');
    circle(ctx, L.cats.leverPost.x, L.cats.leverPost.y, 0.3, '#7a4a9a'); label(ctx, 'LC', L.cats.leverPost.x, L.cats.leverPost.y);
    circle(ctx, L.cats.cashierPost.x, L.cats.cashierPost.y, 0.3, '#7a4a9a'); label(ctx, 'CC', L.cats.cashierPost.x, L.cats.cashierPost.y);
    rect(ctx, L.cats.till.x - 0.35, L.cats.till.y - 0.6, L.cats.till.x + 0.35, L.cats.till.y, '#7a4a9a', null, [2, 3]);
    for (i = 0; i < L.cats.napSlots.length; i++) { circle(ctx, L.cats.napSlots[i].x, L.cats.napSlots[i].y, 0.25, 'rgba(122,74,154,0.7)'); label(ctx, 'z', L.cats.napSlots[i].x, L.cats.napSlots[i].y); }
    dot(ctx, L.cats.introVia.x, L.cats.introVia.y, '#7a4a9a'); dot(ctx, L.cats.leverVia.x, L.cats.leverVia.y, '#7a4a9a'); dot(ctx, L.cats.cashierVia.x, L.cats.cashierVia.y, '#7a4a9a');
    // pads
    var zoneColor = { player: '#e5484d', tree: '#3c9443', cats: '#9b6bd6', stand: '#e39a12' };
    for (i = 0; i < C.pads.length; i++) {
      var pd = C.pads[i];
      circle(ctx, pd.x, pd.y, C.padRules.radius, zoneColor[pd.zone], state.player.onPad === i ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.55)');
      label(ctx, String(i), pd.x, pd.y - 0.12, zoneColor[pd.zone]);
      label(ctx, pd.id.replace(/([A-Z])/g, ' $1').toLowerCase(), pd.x, pd.y + 0.85);
    }
    // player start
    dot(ctx, L.playerStart.x, L.playerStart.y, '#000');
    // reference walk
    ctx.beginPath(); ctx.moveTo(X(L.spinSpot.x), Y(L.spinSpot.y)); ctx.lineTo(X(S.deliveryPoint.x), Y(S.deliveryPoint.y));
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
  }

  function drawStubActors(ctx, state) {
    var SP = FTS.Sprites, i;
    // customers
    for (i = 0; i < state.customers.length; i++) {
      var c = state.customers[i];
      if (!c.alive) continue;
      View.toScreen(c.x, c.y, 0, P);
      SP.drawShadow(ctx, P.x, P.y, 0.8);
      SP.draw(ctx, 'cust_idle_b', P.x, P.y, { variant: 'abcdef'.charAt(c.look) });
    }
    // cats
    for (i = 0; i < state.cats.length; i++) {
      var cat = state.cats[i];
      View.actorPos(state, cat.id, P); View.toScreen(P.x, P.y, 0, P);
      SP.drawShadow(ctx, P.x, P.y, 0.7);
      SP.draw(ctx, 'cat_idle_f', P.x, P.y, { variant: C.cats.coats[cat.coat] });
    }
    // player
    View.actorPos(state, 0, P); View.toScreen(P.x, P.y, 0, P);
    SP.drawShadow(ctx, P.x, P.y, 0.9);
    SP.draw(ctx, state.player.faceY < -0.3 ? 'player_idle_b' : 'player_idle_f', P.x, P.y, { flip: state.player.faceX < 0 });
  }

  FTS.Render = Render;

})(FTS);

#!/usr/bin/env node
/* tools/gen-contract-tables.js — refreshes the generated tables of docs/CONTRACT.md
 * (layout A.8 and sprite manifest E.4) from src/config.js and src/sprites.js.
 *   node tools/gen-contract-tables.js
 * Run it after changing CONFIG.layout, CONFIG.pads, CONFIG.purchases or the sprite MANIFEST. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = require('path').resolve(__dirname, '..');
const FTS = {};
// minimal fake DOM so sprites.js can load (it only creates canvases inside functions)
global.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }), width: 0, height: 0 }) };
for (const f of ['config.js', 'sprites.js']) {
  new vm.Script('(function (FTS) {' + fs.readFileSync(path.join(root, 'src', f), 'utf8') + '\n})', { filename: f }).runInThisContext()(FTS);
}
const C = FTS.CONFIG, M = FTS.Sprites.MANIFEST;
const ownerFile = { core: 'sprites.js', fruit: 'sprites_fruit.js', chars: 'sprites_chars.js', world: 'sprites_world.js', ui: 'sprites_ui.js' };
let out = '';
for (const owner of ['core', 'fruit', 'chars', 'world', 'ui']) {
  const rows = M.filter(m => m.owner === owner);
  out += '\n**`' + ownerFile[owner] + '`** (' + rows.length + ' names)\n\n| Name | Size (u) | Anchor | Outline | Variants | What it is |\n|---|---|---|---|---|---|\n';
  for (const m of rows) {
    out += '| `' + m.name + '` | ' + m.w + ' × ' + m.h + ' | ' + m.ax + ', ' + m.ay + ' | ' + (m.outline ? 'yes' : 'no') + ' | ' +
      (m.variants ? m.variants.map(v => '`' + v + '`').join(' ') : '—') + ' | ' + m.desc.replace(/\|/g, '/') + ' |\n';
  }
}
out += '\nTotal: ' + M.length + ' names.\n';

const L = C.layout, T = L.tree, S = L.stand;
const p = o => '(' + o.x + ', ' + o.y + ')';
const r = o => 'x ' + o.x0 + '..' + o.x1 + ', y ' + o.y0 + '..' + o.y1;
const sr = o => 'x ' + o.x + '..' + +(o.x + o.w).toFixed(2) + ', y ' + o.y + '..' + +(o.y + o.h).toFixed(2);
let lay = '';
lay += 'World: `x` 0..12, yard `y` 0..12, road `y` 12..14. All numbers below are read from `CONFIG.layout` (generated); the wireframe at `index.html?debug=1` draws exactly these.\n\n';
lay += '```\n';
lay += ' y\n';
lay += ' 0 +------------------------------------------------+\n';
lay += '   | [cat house]      ( canopy, draw y 0.2..2.6 )   |\n';
lay += ' 2 |                 [reel|reel|reel]=lever         |\n';
lay += '   | (9)(8) z z      [ trunk  solid ]    (spin)  (6)|   6 lever cat pad\n';
lay += ' 4 |              . . . . . . . . . . . LC  . .     |   LC lever cat stool\n';
lay += '   | (4)(2)       .       drop area        .     (5)|   5 lucky clover\n';
lay += ' 6 |              .   (grows with Bushier) .        |\n';
lay += '   | (7)(3)       . . . . . . . . . . . . . .    (0)|   0 bigger basket\n';
lay += ' 8 |                     P start                    |\n';
lay += '   | (13)(10)                                    (1)|   1 speedy boots\n';
lay += '10 |              [ delivery zone ]   [coin mat]    |\n';
lay += '   | sign (11)    [==== STAND ====]     CC till (12)|   12 cashier cat pad\n';
lay += '12 +---road: 3 2 1 0 [c0] [c1] 0 1 2 3 -------------+\n';
lay += '   <- counter 0 customers come and go west | counter 1 customers east ->\n';
lay += '14 +------------------------------------------------+\n';
lay += '   x 0        2        4        6        8       10       12\n';
lay += '```\n\n';
lay += '| Feature | `CONFIG.layout…` | Value (u) |\n|---|---|---|\n';
const row = (a, b, c) => { lay += '| ' + a + ' | `' + b + '` | ' + c + ' |\n'; };
row('walkable area (centres of player and cats)', 'walk', r(L.walk));
row('player start', 'playerStart', p(L.playerStart) + ', facing north (the tree)');
const nearX = Math.max(S.delivery.x0, Math.min(L.spinSpot.x, S.delivery.x1)), nearY = Math.max(S.delivery.y0, Math.min(L.spinSpot.y, S.delivery.y1));
row('reference walk "tree to stand"', 'walkRef', L.walkRef + ' u (speeds = walkRef ÷ walk time); the real spin spot → delivery point distance is ' + Math.hypot(L.spinSpot.x - S.deliveryPoint.x, L.spinSpot.y - S.deliveryPoint.y).toFixed(2) +
  ', spin spot → nearest point of the delivery zone ' + Math.hypot(L.spinSpot.x - nearX, L.spinSpot.y - nearY).toFixed(2));
row('tree: trunk base centre', 'tree.x, tree.y', p(T) + ' (the DEPTH KEY of the tree composite is `walk.y0` = ' + L.walk.y0 + ', see F.1)');
row('tree: solid trunk footprint', 'tree.solid', sr(T.solid));
row('tree: trunk sprite box', 'tree.trunk', T.trunk.w + ' × ' + T.trunk.h + ', bottom-centre at the trunk base');
row('tree: canopy anchor (draw), sizes by stage 0, 1, 2, gold', 'tree.canopyAnchor, tree.canopy', p(T.canopyAnchor) + '; ' + T.canopy.map(c => c.w + ' × ' + c.h).join(', '));
row('tree: ellipse where fruit grows (draw), by stage', 'tree.fruitZone', T.fruitZone.map(z => 'centre (' + z.cx + ', ' + z.cy + ') radii ' + z.rx + ' × ' + z.ry).join('; '));
row('tree: blossoming branches of New Fruits 1..4 (draw)', 'tree.blossoms', T.blossoms.map(p).join(' '));
row('reel window (draw)', 'tree.reelWindow', 'x ' + T.reelWindow.x + '..' + (T.reelWindow.x + T.reelWindow.w) + ', y ' + T.reelWindow.y + '..' + (T.reelWindow.y + T.reelWindow.h));
row('reel cell centres (draw), cell size', 'tree.reels, tree.reelCell', T.reels.map(p).join(' ') + '; ' + T.reelCell.w + ' × ' + T.reelCell.h);
row('machine frame sprite (draw)', 'tree.machine', 'centre ' + p(T.machine) + ', ' + T.machine.w + ' × ' + T.machine.h + '; clover at ' + p(T.clover));
row('machine lights (draw), clockwise from the top-left corner', 'tree.lights, tree.lightInset, tree.lightPos', T.lights + ' bulbs, ' + T.lightInset + ' inside the frame edge: ' + T.lightPos.map(p).join(' '));
row('lever (draw)', 'tree.lever', 'pivot ' + p(T.lever.pivot) + ', length ' + T.lever.length + '; angles up ' + T.lever.angleUp + ', pulled ' + T.lever.angleDown + ', drooping ' + T.lever.angleDroop + ' rad');
row('spin spot', 'spinSpot', 'centre ' + p(L.spinSpot) + ', radius ' + L.spinSpot.r);
row('drop area by Bushier Tree level 0, 1, 2', 'drop', L.drop.map(r).join(' · '));
row('stand: front edge centre (depth key)', 'stand.x, stand.y', p(S));
row('stand: width, solid footprint, crates × fruit shown, by Bigger Stand level', 'stand.sizes', S.sizes.map(z => z.w + ' wide, solid ' + sr(z.solid) + ', ' + z.crates.length + ' × ' + z.crateCap).join(' · '));
row('delivery zone; the point the bot aims at', 'stand.delivery, stand.deliveryPoint', r(S.delivery) + '; ' + p(S.deliveryPoint));
row('where hauler 0..3 stands to unload', 'stand.deliverySlots', S.deliverySlots.map(p).join(' '));
row('coin mat; the point bots aim at', 'stand.mat, stand.matPoint', r(S.mat) + '; ' + p(S.matPoint));
S.counters.forEach((c, i) => row('counter ' + i + ': position, queue slots 0..3, spawn, exit path', 'stand.counters[' + i + ']', p(c) + '; slots ' + c.slots.map(p).join(' ') + '; spawn ' + p(c.spawn) + '; leave via ' + p(c.exitVia) + ' to ' + p(c.exit)));
row('signboard (Signboard upgrade), bunting line', 'stand.signboard, stand.buntingY', p(S.signboard) + '; y ' + S.buntingY + ' at height ' + S.buntingZ);
row('cat house: bottom-centre, size, door', 'catHouse', p(L.catHouse) + ', ' + L.catHouse.w + ' × ' + L.catHouse.h + ', door ' + p(L.catHouse.door));
row('cat intro waypoints', 'cats.introVia, leverVia, cashierVia', p(L.cats.introVia) + ', ' + p(L.cats.leverVia) + ', ' + p(L.cats.cashierVia));
row('Lever Cat post (stool), Cashier Cat post, till', 'cats.leverPost, cats.cashierPost, cats.till', p(L.cats.leverPost) + ', ' + p(L.cats.cashierPost) + ', ' + p(L.cats.till));
row('nap slots of haulers 0..3', 'cats.napSlots', L.cats.napSlots.map(p).join(' '));
lay += '\nPads (`CONFIG.pads[i]`, also `CONFIG.layout.pads[i]`); plate and trigger radius ' + C.padRules.radius + ' u:\n\n| # | id | Zone | Levels | Slot (x, y) | Transforms (`target`) | Major |\n|---|---|---|---|---|---|---|\n';
C.pads.forEach((d, i) => { lay += '| ' + i + ' | `' + d.id + '` | ' + d.zone + ' | ' + d.levels + ' | ' + p(d) + ' | ' + d.target + ' | ' + (d.major ? 'yes' : '') + ' |\n'; });
lay += '\nPurchases (`CONFIG.purchases[i]`, index = GDD # − 1): ' + C.purchases.map((q, i) => (i + 1) + ' ' + q.pad + ' ' + q.level + ' (' + q.cost + ')').join(' · ') + '. Total ' + C.purchases.reduce((s, q) => s + q.cost, 0) + '.\n';
lay += '\nWhy it is laid out this way: the spin spot is east of the trunk, so the player and a 4 u stack never cover the reels; fruit lands in front of the tree with about 8 % of the starting drop area inside the pickup radius of the spin spot ("a little fruit within reach"); the delivery zone is the 1 u strip "behind the stall" as seen from the camera (the stand is low and has no roof so carriers stay visible; the strip is shallow so that the walk from the spin spot to the first unload is about the 7 u of the GDD, not a short cut to a near corner); the Lever Cat sits on a stool south-east of the lever, beside it and never over the knob; the coin mat is beside the delivery zone on the way back to the tree, and the first pad (Bigger Basket) is on the east side between mat and spin spot; the other pads sit in two columns west of the tree-to-stand corridor and one column east of it, never in a drop area and never on the path; customers exist only on the road.\n';

const file = path.join(root, 'docs', 'CONTRACT.md');
let doc = fs.readFileSync(file, 'utf8');
function fill(doc, tag, text) {
  const a = '<!--' + tag + '-->', b = '<!--/' + tag + '-->';
  if (doc.includes(b)) return doc.replace(new RegExp(a + '[\\s\\S]*?' + b), () => a + '\n' + text + '\n' + b);
  if (!doc.includes(a)) throw new Error('marker ' + a + ' not found');
  return doc.replace(a, () => a + '\n' + text + '\n' + b);
}
doc = fill(doc, 'MANIFEST', out);
doc = fill(doc, 'LAYOUT', lay);
fs.writeFileSync(file, doc);
console.log('manifest rows', M.length);

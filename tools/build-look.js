#!/usr/bin/env node
/* ==========================================================================
 * tools/build-look.js — builds the two LOOK TEST pages next to index.html:
 *
 *   index.look3d.html    the game with every object as a low-poly 3D model
 *   index.look25d.html   the flat game with thick 3D fruit and coins
 *
 *   node tools/build-look.js
 *
 * Both are the normal game plus src/render3d.js and the Three.js library
 * (vendor/three.min.js, release 160), all inside the one page: no network.
 * index.html itself is not touched (node build.js makes that one).
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const B = require('../build.js');

const three = fs.readFileSync(path.join(B.ROOT, 'vendor', 'three.min.js'), 'utf8')
  .replace(/^console\.warn\([^)]*\)/, '0');               // drop the "this build is deprecated" notice (the comma after it stays)
if (/<\/script/i.test(three)) throw new Error('vendor/three.min.js contains "</script"');

const at = B.FILES.indexOf('render.js');
if (B.FILES.indexOf('render3d.js') < 0) B.FILES.splice(at + 1, 0, 'render3d.js');

for (const [mode, name] of [['3d', 'index.look3d.html'], ['25d', 'index.look25d.html']]) {
  let html = B.build({ out: name, quiet: true });
  const open = html.indexOf('<script');
  if (open < 0) throw new Error('no script element in the built page');
  html = html.slice(0, open) +
    '<script>/* Three.js r160, MIT licence, (c) three.js authors */\n' + three + '\n</script>\n' +
    '<script>window.FTS_LOOK = ' + JSON.stringify(mode) + ';</script>\n' +
    html.slice(open);
  fs.writeFileSync(path.join(B.ROOT, name), html);
  console.log('built ' + name + '  (' + (html.length / 1024).toFixed(0) + ' KB)');
}

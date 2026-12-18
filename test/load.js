/* ==========================================================================
 * test/load.js — loads the sim-side source files into a fresh FTS object.
 *
 *   const load = require('./load.js');
 *   const FTS = load();                    // config, rng, events, sim, bot
 *   const FTS2 = load({ extra: ['demo.js'] });
 *
 * The files are the SAME text that build.js inlines into index.html (list:
 * SIM_FILES in build.js). Every call returns an independent FTS (its own
 * CONFIG object), so a test may change numbers without affecting another.
 * The loader provides no window or document, so a sim-side file that touches
 * one throws here. That alone is NOT the guard against browser-only or
 * non-deterministic APIs: Node has its own Date, performance, setTimeout and
 * Math.random. test/sim.test.js part 1 scans the source text of the sim-side
 * files for every forbidden name and makes Math.random throw.
 * ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { SIM_FILES, SRC } = require('../build.js');

function load(opts) {
  opts = opts || {};
  const files = SIM_FILES.concat(opts.extra || []);
  const FTS = { FILES: files.slice() };
  for (const file of files) {
    const full = path.join(SRC, file);
    const source = fs.readFileSync(full, 'utf8');
    // Same shape as the build wrapper: the file body sees one local named FTS.
    // The wrapper sits on the first line so that line numbers in stack traces match the file.
    const fn = new vm.Script('(function (FTS) {' + source + '\n})', { filename: full }).runInThisContext();
    fn(FTS);
  }
  return FTS;
}

module.exports = load;
module.exports.SIM_FILES = SIM_FILES;

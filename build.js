#!/usr/bin/env node
/* ==========================================================================
 * build.js — generates index.html from src/ (zero dependencies).
 *
 *   node build.js                      build index.html, STRICT (fails loudly on any bad file).
 *                                      This is the integration build and the deliverable.
 *   node build.js --out=index.sim.html build your OWN copy while several agents work at once:
 *                                      nobody overwrites anybody's page between build and load.
 *                                      Served at http://localhost:8765/index.sim.html
 *   node build.js --out=index.sim.html --tolerant
 *                                      a source file that fails its checks (somebody is in the
 *                                      middle of an edit) does not stop the build: its last
 *                                      version that passed is used instead (kept in
 *                                      .build-cache/), or it is left out when there is none.
 *                                      A warning names it. Never use --tolerant for index.html.
 *   node build.js --check              only check the sources, write nothing
 *
 * What it does
 *   1. Checks every file of FILES on its own: it must parse as a classic script
 *      (the error names the file and the line) and must not contain the texts
 *      "</script" or "<!--" (both can break an inline script) nor import / export.
 *   2. Concatenates them, in the fixed order below, inside ONE wrapper that
 *      creates the shared namespace object FTS. Each file sits in its own
 *      try / catch (a load-time error shows the red banner with the file name)
 *      and is followed by ";" so a missing final semicolon cannot glue two
 *      files together. Nothing is minified, comments are kept, config.js is the
 *      first code of the script.
 *   3. Inlines the result into src/shell.html at the marker and writes the
 *      output ATOMICALLY (temporary file + rename), so a page load during a
 *      build never sees half a file.
 *
 * Source file convention (docs/CONTRACT.md A): every file is
 *      (function (FTS) { 'use strict'; ... FTS.Thing = ...; })(FTS);
 * so the same text runs here, under Node (test/load.js) and from <script>
 * tags (test/sprites.html).
 *
 * Other scripts may require('./build.js') to read FILES / SIM_FILES.
 * ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const CACHE = path.join(ROOT, '.build-cache');     // last version of each source file that passed its checks

// The fixed load order. A file may use, at load time, only files above it.
const FILES = [
  'config.js',         // FTS.CONFIG, FTS.util          (first code in the script)
  'rng.js',            // FTS.RNG
  'events.js',         // FTS.Events
  'sim.js',            // FTS.Sim
  'bot.js',            // FTS.Bot
  'demo.js',           // FTS.Demo (fixture scene + sample events)
  'sprites.js',        // FTS.Sprites (registry, style, manifest)
  'sprites_fruit.js',
  'sprites_chars.js',
  'sprites_world.js',
  'sprites_ui.js',
  'audio.js',          // FTS.Audio
  'input.js',          // FTS.Input
  'view.js',           // FTS.View
  'render.js',         // FTS.Render
  'fx.js',             // FTS.Fx
  'hud.js',            // FTS.Hud
  'save.js',           // FTS.Save
  'debug.js',          // FTS.Debug
  'main.js'            // FTS.App + boot (last)
];

// The sim-side files: the ONLY ones the headless test loads (test/load.js).
const SIM_FILES = ['config.js', 'rng.js', 'events.js', 'sim.js', 'bot.js'];

const MARKER = '/*__FTS_SCRIPT__*/';

class BuildError extends Error {}

function read(file) { return fs.readFileSync(path.join(SRC, file), 'utf8'); }

/** The text of a source file exactly as it is inlined (no BOM, no trailing whitespace). */
function normalize(source) {
  if (source.charCodeAt(0) === 0xFEFF) source = source.slice(1);
  return source.replace(/\s+$/, '');
}

/** Returns null when the file may be inlined, otherwise a message that names the file. */
function problemOf(file, source) {
  // each file must parse on its own as a classic script (no import / export)
  try { new vm.Script(source, { filename: path.join('src', file) }); }
  catch (e) {
    const where = String(e.stack || '').split('\n').slice(0, 4).join('\n');
    return 'syntax error in src/' + file + '\n' + (e.message || e) + '\n' + where;
  }
  if (/<\/script/i.test(source)) return 'src/' + file + ' contains the text "</script" which would end the inline script. Split the string.';
  if (source.indexOf('<!--') >= 0) return 'src/' + file + ' contains the text "<!--": inside an inline script it starts an HTML comment state (and a line comment in JavaScript). Split the string.';
  if (/^\s*(import|export)\s/m.test(source)) return 'src/' + file + ' uses import/export. Source files are plain scripts that attach to FTS.';
  return null;
}

/** Atomic write: a reader sees either the old file or the complete new one. */
function writeAtomic(file, text) {
  const tmp = file + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

function cacheGood(file, source) {
  try {
    fs.mkdirSync(CACHE, { recursive: true });
    const target = path.join(CACHE, file);
    let old = null;
    try { old = fs.readFileSync(target, 'utf8'); } catch (e) { /* first time */ }
    if (old !== source) writeAtomic(target, source);
  } catch (e) { /* the cache is a convenience; never fail a build over it */ }
}
function lastGood(file) {
  try { return fs.readFileSync(path.join(CACHE, file), 'utf8'); } catch (e) { return null; }
}

/** Resolves --out=<file> to a path inside the project folder. */
function outPath(out) {
  const name = out || 'index.html';
  const full = path.resolve(ROOT, name);
  if (path.dirname(full) !== ROOT) throw new BuildError('--out must name a file in the project folder itself (got "' + name + '")');
  if (!/^index(\.[A-Za-z0-9_-]+)?\.html$/.test(path.basename(full))) throw new BuildError('--out must look like index.<role>.html (got "' + name + '")');
  return full;
}

/**
 * build(opts) -> html text (null with checkOnly). Throws BuildError.
 *   opts.checkOnly  only check, write nothing
 *   opts.out        output file name in the project folder (default index.html)
 *   opts.tolerant   replace / skip files that fail their checks instead of failing
 *   opts.quiet      no console output
 */
function build(opts) {
  opts = opts || {};
  const log = opts.quiet ? () => {} : console.log;
  const warn = opts.quiet ? () => {} : console.warn;
  const out = outPath(opts.out);
  const outName = path.basename(out);
  if (opts.tolerant && outName === 'index.html') throw new BuildError('--tolerant may not write index.html (the deliverable is always a strict build). Use --out=index.<role>.html');
  const parts = [], substituted = [], skipped = [];
  let total = 0;
  for (const file of FILES) {
    let source;
    try { source = normalize(read(file)); }
    catch (e) { throw new BuildError('missing source file: src/' + file); }
    const problem = problemOf(file, source);
    if (problem) {
      if (!opts.tolerant) throw new BuildError(problem);
      const good = lastGood(file);
      if (good != null) {
        substituted.push(file);
        warn('WARNING  src/' + file + ' fails its checks; using its last good version.\n         ' + problem.split('\n').slice(0, 2).join('\n         '));
        source = good;
      } else {
        skipped.push(file);
        warn('WARNING  src/' + file + ' fails its checks and has no last good version; LEFT OUT.\n         ' + problem.split('\n').slice(0, 2).join('\n         '));
        continue;
      }
    } else if (!opts.checkOnly) {
      cacheGood(file, source);
    }
    total += source.length;
    parts.push(
      '// ===== src/' + file + ' ' + '='.repeat(Math.max(4, 64 - file.length)) + '\n' +
      'try {\n' + source + '\n;\n} catch (err) { ftsFatal(err, ' + JSON.stringify('src/' + file) + '); }\n');
  }
  if (opts.checkOnly) { log('checks ok: ' + FILES.length + ' files'); return null; }

  const info = { out: outName, tolerant: !!opts.tolerant, substituted, skipped };
  const script =
    '(function () {\n' +
    '\'use strict\';\n' +
    '// Fruit Tree Slots — generated by build.js from src/. Edit the sources, not this file.\n' +
    '// The one shared namespace. Nothing else is global except window.__game (debug hooks).\n' +
    'var FTS = { FILES: ' + JSON.stringify(FILES) + ', BUILD: ' + JSON.stringify(info) + ', loadErrors: [] };\n\n' +
    parts.join('\n') +
    '\n// A load-time error must never fail silently (GDD §16): red banner naming the file.\n' +
    'function ftsFatal(err, file) {\n' +
    '  try {\n' +
    '    FTS.loadErrors.push(file + \': \' + (err && err.message ? err.message : err));\n' +
    '    if (window.console && console.error) console.error(file, err);\n' +
    '    var el = document.getElementById(\'fts-error\');\n' +
    '    if (!el) {\n' +
    '      el = document.createElement(\'div\');\n' +
    '      el.id = \'fts-error\';\n' +
    '      el.setAttribute(\'style\', \'position:fixed;left:0;right:0;top:0;z-index:99999;background:#c62828;color:#fff;font:600 13px/1.35 system-ui,sans-serif;padding:8px 12px;white-space:pre-wrap\');\n' +
    '      (document.body || document.documentElement).appendChild(el);\n' +
    '    }\n' +
    '    if (el.textContent.split(\'\\n\').length < 12) el.textContent += (el.textContent ? \'\\n\' : \'\') + \'Fruit Tree Slots failed to start (\' + file + \'): \' + (err && err.stack ? err.stack : err);\n' +
    '  } catch (e) {}\n' +
    '}\n' +
    '})();';

  // the whole script must parse too
  try { new vm.Script(script, { filename: outName + ' <script>' }); }
  catch (e) { throw new BuildError('the combined script does not parse: ' + e.message); }

  let shell;
  try { shell = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8'); }
  catch (e) { throw new BuildError('missing src/shell.html'); }
  if (shell.split(MARKER).length !== 2) throw new BuildError('src/shell.html must contain the marker ' + MARKER + ' exactly once');
  if ((shell.match(/<script/gi) || []).length !== 1) throw new BuildError('src/shell.html must contain exactly one <script> element');
  if ((shell.match(/<style/gi) || []).length !== 1) throw new BuildError('src/shell.html must contain exactly one <style> element');
  if (/\b(src|href)\s*=\s*["']?(https?:)?\/\//i.test(shell)) throw new BuildError('src/shell.html references a network resource');
  // function replacement: "$" in the script must not be treated as a pattern
  const html = shell.replace(MARKER, () => script);
  writeAtomic(out, html);
  log('built ' + outName + '  (' + parts.length + ' files, ' + (total / 1024).toFixed(1) + ' KB of source, ' + (html.length / 1024).toFixed(1) + ' KB total)' +
    (substituted.length || skipped.length ? '  TOLERANT: ' + substituted.length + ' replaced by their last good version, ' + skipped.length + ' left out' : ''));
  return html;
}

module.exports = { FILES, SIM_FILES, SRC, ROOT, build, normalize, BuildError };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const outArg = argv.find(a => a.indexOf('--out=') === 0);
  const known = a => a === '--check' || a === '--tolerant' || a.indexOf('--out=') === 0;
  try {
    const unknown = argv.filter(a => !known(a));
    if (unknown.length) throw new BuildError('unknown argument ' + unknown.join(' ') + '\nusage: node build.js [--check] [--out=index.<role>.html] [--tolerant]');
    build({ checkOnly: argv.includes('--check'), tolerant: argv.includes('--tolerant'), out: outArg ? outArg.slice(6) : null });
  } catch (e) {
    if (!(e instanceof BuildError)) throw e;
    console.error('\nBUILD FAILED\n' + e.message + '\n');
    process.exit(1);
  }
}

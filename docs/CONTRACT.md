# Fruit Tree Slots — Technical Contract

This is the agreement between all source files. Read `GDD.md` for WHAT the game is; read this for HOW the pieces fit. If the two disagree about game rules, the GDD (Part B) wins; if they disagree about names, shapes, signatures or coordinates, this contract wins, because every other file is written against it.

Several agents build separate files at the same time without talking. Everything shared is decided here: the namespace, the config, the simulation state, the events, every public function, every sprite name, the layer order, the sound names, the debug hooks. If something shared is NOT decided here, do not guess silently: pick the simplest option, write one line in `docs/notes/<your-role>.md`, and keep going.

Contents: [A Files and namespace](#a-files-namespace-build) · [B State](#b-the-simulation-state) · [C Events](#c-events) · [D Module APIs and the frame](#d-module-apis-and-the-frame) · [E Sprites](#e-sprites) · [F Rendering](#f-rendering-layers-camera-view-api) · [G Audio](#g-audio) · [H Debug hooks](#h-debug-hooks) · [I Ownership](#i-file-ownership) · [J Decisions and open points](#j-decisions-and-open-points)

Machine-readable twins of this document (always in step with it, and checked by `node test/sim.test.js`):

| Section | Twin in code |
|---|---|
| numbers, layout | `src/config.js` → `FTS.CONFIG` |
| B state shape | `FTS.Sim.create()` in `src/sim.js` |
| C events | `FTS.Events.SPEC` in `src/events.js` |
| E sprite manifest | `FTS.Sprites.MANIFEST` in `src/sprites.js` |
| a full example state and one sample of every event | `FTS.Demo` in `src/demo.js` |

---

## A. Files, namespace, build

### A.1 One namespace, no globals

- The deliverable is ONE generated file, `index.html`, with one inline `<style>` and one inline `<script>`. It must run from `file://`. Therefore: **no ES modules, no `import`, no `export`, no libraries, no network requests, no images, no fonts.**
- Every source file under `src/` is a plain script wrapped in one function that receives the shared namespace object **`FTS`** and attaches its module to it:

```js
/* src/thing.js — what it is, who owns it */
(function (FTS) {
  'use strict';
  var C = FTS.CONFIG, U = FTS.util;      // aliases are fine
  var Thing = { /* public API */ };
  // private helpers and private state are local variables of this function
  FTS.Thing = Thing;
})(FTS);
```

- This exact shape is required. The same text runs in three places: concatenated into `index.html` (where `FTS` is a local variable of the build wrapper), under Node through `test/load.js`, and from `<script src>` tags in `test/sprites.html` (where the page defines `var FTS = {}` first).
- A file adds exactly ONE property to `FTS` (its module), named in the table below. It adds nothing to `window`, with one exception: `debug.js` sets `window.__game`.
- At LOAD time (top level of the file) a file may use only modules that come earlier in the load order. Inside functions that run after boot it may use any module.
- No `</script` and no `<!--` text anywhere in a source file, not even inside a string or a comment (both can break an inline script; build.js refuses them). Split such a string: `'<' + '!--'`.
- Language level: plain ES2017-ish that current Chrome, Firefox and Safari run without transpiling. `var`/`let`/`const`, arrow functions, classes, template strings and Promises are fine. No top-level `await`.

### A.2 Load order

`build.js` concatenates in this fixed order (the list `FILES` in `build.js`):

| # | File | Module | Side | Owner |
|---|---|---|---|---|
| 1 | `config.js` | `FTS.CONFIG`, `FTS.util` | sim | architect |
| 2 | `rng.js` | `FTS.RNG` | sim | architect |
| 3 | `events.js` | `FTS.Events` | sim | architect |
| 4 | `sim.js` | `FTS.Sim` | sim | sim agent |
| 5 | `bot.js` | `FTS.Bot` | sim | sim agent (the bot agent, if the brief names one) |
| 6 | `demo.js` | `FTS.Demo` | (pure data) | architect |
| 7 | `sprites.js` | `FTS.Sprites` | browser | architect |
| 8 | `sprites_fruit.js` | registers sprites | browser | fruit artist |
| 9 | `sprites_chars.js` | registers sprites | browser | character artist |
| 10 | `sprites_world.js` | registers sprites | browser | world artist |
| 10b | `sprites_ui.js` | registers sprites (pads, pad icons, coins, guide marker, HUD icons, joystick, particles: manifest owner `ui`) | browser | ui artist |
| 11 | `audio.js` | `FTS.Audio` | browser | audio agent |
| 12 | `input.js` | `FTS.Input` | browser | shell agent |
| 13 | `view.js` | `FTS.View` | browser | render agent |
| 14 | `render.js` | `FTS.Render` | browser | render agent |
| 15 | `fx.js` | `FTS.Fx` | browser | fx agent |
| 16 | `hud.js` | `FTS.Hud` | browser | hud agent |
| 17 | `save.js` | `FTS.Save` | browser | shell agent (Should item) |
| 18 | `debug.js` | `FTS.Debug`, `window.__game` | browser | shell agent |
| 19 | `main.js` | `FTS.App` + boot | browser | shell agent (written by the architect) |

The owner names are roles. **If your task brief names your files, the brief wins over this table** (section I). The "shell agent" owns the four browser files that hold the game together (`input.js`, `main.js`, `save.js`, `debug.js`); if no such agent exists they stay as the architect left them and the integration pass finishes them.

"Sim side" files (1–5; the headless test loads exactly these: `SIM_FILES` in `build.js`) must give the same result in Node and in every browser, bit for bit. Three rules, all enforced by `node test/sim.test.js` (it scans the comment-stripped source text and makes `Math.random` throw):

1. **No browser or clock API**: no `window`, `document`, `navigator`, `localStorage`, `performance`, `Date`, `setTimeout` / `setInterval`, `requestAnimationFrame`, `Math.random`, `process`, `require`. (Node HAS `Date`, `performance`, timers and `Math.random`, so merely loading under Node proves nothing.)
2. **Only exactly-rounded arithmetic**: `+ − × ÷`, `Math.sqrt`, `floor`, `ceil`, `round`, `abs`, `min`, `max`, `imul`. No `Math.sin / cos / tan / atan2 / exp / log / pow / hypot / cbrt` and no `**`: their last bits differ between JavaScript engines, and one differing bit makes the browser game drift away from the headless test. A random point in an ellipse = rejection sampling in its bounding box (`x² / rx² + y² / ry² ≤ 1`), a direction = normalise a difference vector with `sqrt`, an easing = a polynomial.
3. **No mutable module-level state** in `sim.js` and `bot.js`: everything a game remembers lives in `state` (the bot: in its bot object). The browser creates many games inside one module instance (restart, `__game.reset()`, the demo, the stress fill); a counter or cache in a closure variable would make the second game differ from the first. Scratch objects that are completely rewritten before each use are fine.

### A.3 Build, test, look

```
node build.js                        # STRICT: checks every file (names the file and line), writes index.html
node build.js --check                # checks only, writes nothing
node build.js --out=index.sim.html --tolerant    # YOUR OWN copy while other agents are editing (see below)
node test/sim.test.js                # headless test (GDD §17); add --seeds=3 for a quick run
node test/sim.test.js --html=index.sim.html      # compare the sources with your own copy (--html=none: skip)
```

- **While several agents work at the same time, never build or load the shared `index.html`.** Build your own copy, named after your role: `node build.js --out=index.<role>.html --tolerant`, and open `http://localhost:8765/index.<role>.html`. Nobody else writes that file, so the page you load is the page you built. `--tolerant`: a source file of ANOTHER agent that is half-written at this moment (it fails the syntax check) does not stop your build: build.js uses that file's last version that passed (it keeps one in `.build-cache/`) and prints a warning; with `?debug=1` the page says so too. Your own file failing is still your problem: read the warning. `index.html` itself is always a strict build (`--tolerant` refuses to write it): the integration pass makes it.
- Every build output is written atomically (temporary file, then rename): a page load never sees half a file.
- Each source file runs inside its own `try / catch` in the built page: a load-time error in one file shows the red banner with the file name, and the other files still load.
- Game: `http://localhost:8765/index.html` (a static server is already running; never start or stop servers).
- Layout wireframe + made-up busy scene with the sim frozen: `index.html?demo=1&debug=1`.
- Sprite contact sheet: `http://localhost:8765/test/sprites.html` (`?mode=fruits&ppu=32.5&grey=1` for the fruit sheet).
- Embed test: `http://localhost:8765/test/embed.html`.
- The browser pane may be hidden, which throttles `requestAnimationFrame`. Never wait for the animation loop in a check. Drive the game explicitly: `__game.frame(seconds)` runs the whole pipeline and draws once; `__game.advance(seconds)` runs sim + bot without drawing (section H).
- Always rebuild before looking at a page. The headless test fails when the page it is pointed at (`--html`, default `index.html`) does not contain the current sim-side sources ("index.html is stale"), so a browser check can never silently run old rules. Run `node build.js --check` before you finish: your files must pass on their own.

### A.4 Node loader

```js
const load = require('./test/load.js');
const FTS = load();                         // config, rng, events, sim, bot — a fresh, independent FTS
const FTS2 = load({ extra: ['demo.js'] });  // plus other pure-data files
```

Each file body is run as `(function (FTS) { …file text… })(FTS)`, the same as in the build. Tests and the browser therefore execute identical code.

### A.5 Units and conventions used everywhere

| Thing | Convention |
|---|---|
| world unit | `u`; 1 u = the player's width |
| world axes | origin = top-left corner of the 12 × 14 u world rectangle (yard `y` 0..12, road `y` 12..14); `x` right, `y` down (south, toward the camera) |
| ground position | `(x, y)` in u: where a thing touches the ground |
| height | `z` in u, upward. A thing at ground `(x, y)` and height `z` is DRAWN at world point `(x, y − z)`. "Draw coordinates" in the layout are already `(x, y − z)` |
| depth | bodies are sorted by ground `y`, larger `y` drawn later (in front) |
| time in config | seconds. Convert with `FTS.util.steps(seconds)` (rounds, **at least 1: `steps(0)` is 1**). Where "0 seconds" must mean "no delay", the rule says so explicitly (Lever Cat pull delay, B.4) |
| time in state and events | simulation steps (60 per second). `…Step` = absolute step number, `…Steps` = a duration |
| screen | CSS px. The canvas context arrives scaled by `dpr`, so all drawing coordinates are CSS px |
| fruit type | integer 0..15 = index into `CONFIG.fruits` (roster order) |
| rarity | integer 0..4 = index into `CONFIG.rarities` (common .. legendary) |
| pad | integer 0..13 = index into `CONFIG.pads`; `CONFIG.padIndex.<id>` gives it by name |
| purchase | integer 0..24 = index into `CONFIG.purchases` (= GDD # − 1) |
| carrier key `who` | `0` = the player; `n ≥ 1` = the cat with id `n` (`state.cats[n − 1]`) |
| object ids | fruits, coins and customers get a unique integer from `state.nextId`, never reused. Cats have ids 1..6 in hire order |
| facing | `faceX`, `faceY`: movement direction. Art faces screen-right; flip when `faceX < 0`; use the "seen from behind" frame when `faceY < −0.3` |

### A.6 `FTS.CONFIG` (central numbers) and `FTS.util`

`src/config.js` is complete and is the only home of game numbers. Groups: `sim, world, rarities, fruits, slot, spin, player, cats, stand, coins, padRules, pads, purchases, costFactor, guide, finale, discovery, perf, audio, camera, input, hud, save, look, layout`. Derived at load: `padIndex`, `fruitIndex`, `fruitsByRarity`, `fruits[i].value`, `fruits[i].index`, `pads[i].index`, `purchases[i].{index, number, padIndex, baseCost}`, `layout.pads`, `layout.tree.lightPos`.

Rules:

- Gameplay and economy numbers live ONLY in `config.js`. Never hard-code a GDD number elsewhere.
- Values that depend on purchases are never recomputed by hand: read `state.eff` (section B.2).
- A presentation module that needs its own cosmetic tunables (particle counts, easing times, sound recipes) declares them at the top of its OWN file as one object attached to the config under its own key, for example `FTS.CONFIG.fxTune = { … }`, `audioTune`, `hudTune`, `viewTune`, `inputTune`. This keeps "one central CONFIG" without several agents editing one file.
- `FTS.util`: `steps(sec)`, `secs(steps)`, `clamp(v, lo, hi)`, `lerp(a, b, t)`, `dist(ax, ay, bx, by)`, `dist2(…)`, `inRect(x, y, {x0,y0,x1,y1})`, `fmt(n)` (number text: `999`, `1K`, `1.2K`, `12.3K`, `123K`, `1.2M`), `clock(sec)` (`m:ss`). All number text in the game goes through `fmt`.

### A.7 `FTS.RNG`

Seeded generator (mulberry32); the generator is plain data `{ s: uint32 }`.

`create(seed) → r` · `next(r) → [0,1)` · `int(r, n) → 0..n−1` · `range(r, a, b)` · `chance(r, p)` · `pick(r, array)` · `weighted(r, weights) → index` · `shuffle(r, array)` · `jitter(r, value, frac)` (value × (1 ± frac)).

- **Only `sim.js` draws from `state.rng`.** One extra draw anywhere else would make the browser game differ from the headless test.
- `bot.js` keeps its own generator in the bot object (`bot.rng`) and never touches `state.rng`. Presentation uses `Math.random()` or its own `FTS.RNG.create(...)`.

### A.8 World layout (all in `CONFIG.layout`)

<!--LAYOUT-->
World: `x` 0..12, yard `y` 0..12, road `y` 12..14. All numbers below are read from `CONFIG.layout` (generated); the wireframe at `index.html?debug=1` draws exactly these.

```
 y
 0 +------------------------------------------------+
   | [cat house]      ( canopy, draw y 0.2..2.6 )   |
 2 |                 [reel|reel|reel]=lever         |
   | (9)(8) z z      [ trunk  solid ]    (spin)  (6)|   6 lever cat pad
 4 |              . . . . . . . . . . . LC  . .     |   LC lever cat stool
   | (4)(2)       .       drop area        .     (5)|   5 lucky clover
 6 |              .   (grows with Bushier) .        |
   | (7)(3)       . . . . . . . . . . . . . .    (0)|   0 bigger basket
 8 |                     P start                    |
   | (13)(10)                                    (1)|   1 speedy boots
10 |              [ delivery zone ]   [coin mat]    |
   | sign (11)    [==== STAND ====]     CC till (12)|   12 cashier cat pad
12 +---road: 3 2 1 0 [c0] [c1] 0 1 2 3 -------------+
   <- counter 0 customers come and go west | counter 1 customers east ->
14 +------------------------------------------------+
   x 0        2        4        6        8       10       12
```

| Feature | `CONFIG.layout…` | Value (u) |
|---|---|---|
| walkable area (centres of player and cats) | `walk` | x 0.4..11.6, y 3..11.55 |
| player start | `playerStart` | (6.3, 8.4), facing north (the tree) |
| reference walk "tree to stand" | `walkRef` | 7 u (speeds = walkRef ÷ walk time); the real spin spot → delivery point distance is 7.12, spin spot → nearest point of the delivery zone 5.89 |
| tree: trunk base centre | `tree.x, tree.y` | (6.4, 4) (the DEPTH KEY of the tree composite is `walk.y0` = 3, see F.1) |
| tree: solid trunk footprint | `tree.solid` | x 5..7.8, y 3.25..4 |
| tree: trunk sprite box | `tree.trunk` | 3.4 × 2.4, bottom-centre at the trunk base |
| tree: canopy anchor (draw), sizes by stage 0, 1, 2, gold | `tree.canopyAnchor, tree.canopy` | (6.4, 2.6); 5.2 × 2.4, 5.8 × 2.5, 6.4 × 2.6, 7 × 2.7 |
| tree: ellipse where fruit grows (draw), by stage | `tree.fruitZone` | centre (6.4, 1.45) radii 2.1 × 0.85; centre (6.4, 1.4) radii 2.4 × 0.9; centre (6.4, 1.35) radii 2.7 × 0.95; centre (6.4, 1.3) radii 3 × 1 |
| tree: blossoming branches of New Fruits 1..4 (draw) | `tree.blossoms` | (4.5, 1.75) (8.3, 1.7) (5.4, 0.8) (7.5, 0.75) |
| reel window (draw) | `tree.reelWindow` | x 5.05..7.75, y 2.45..3.45 |
| reel cell centres (draw), cell size | `tree.reels, tree.reelCell` | (5.47, 2.95) (6.4, 2.95) (7.33, 2.95); 0.84 × 1 |
| machine frame sprite (draw) | `tree.machine` | centre (6.4, 2.95), 3 × 1.3; clover at (6.4, 2) |
| machine lights (draw), clockwise from the top-left corner | `tree.lights, tree.lightInset, tree.lightPos` | 14 bulbs, 0.08 inside the frame edge: (4.98, 2.38) (5.69, 2.38) (6.4, 2.38) (7.11, 2.38) (7.82, 2.38) (7.82, 2.76) (7.82, 3.14) (7.82, 3.52) (7.11, 3.52) (6.4, 3.52) (5.69, 3.52) (4.98, 3.52) (4.98, 3.14) (4.98, 2.76) |
| lever (draw) | `tree.lever` | pivot (8, 3.45), length 0.9; angles up 0.3, pulled 1.5, drooping 0.95 rad |
| spin spot | `spinSpot` | centre (9.4, 4.3), radius 0.7 |
| drop area by Bushier Tree level 0, 1, 2 | `drop` | x 4..9.9, y 4.5..7.3 · x 3.8..10, y 4.5..7.7 · x 3.6..10.1, y 4.5..8.1 |
| stand: front edge centre (depth key) | `stand.x, stand.y` | (5.9, 11.9) |
| stand: width, solid footprint, crates × fruit shown, by Bigger Stand level | `stand.sizes` | 3.4 wide, solid x 4.2..7.6, y 11..11.9, 3 × 5 · 4.2 wide, solid x 3.8..8, y 11..11.9, 5 × 8 · 5 wide, solid x 3.4..8.4, y 11..11.9, 10 × 10 |
| delivery zone; the point the bot aims at | `stand.delivery, stand.deliveryPoint` | x 3.9..7.9, y 10..11; (5.9, 10.5) |
| where hauler 0..3 stands to unload | `stand.deliverySlots` | (5, 10.5) (5.6, 10.5) (6.2, 10.5) (6.8, 10.5) |
| coin mat; the point bots aim at | `stand.mat, stand.matPoint` | x 8.65..10.15, y 9.5..10.9; (9.4, 10.2) |
| counter 0: position, queue slots 0..3, spawn, exit path | `stand.counters[0]` | (5, 11.9); slots (5, 12.55) (4.1, 13.05) (3.2, 13.1) (2.3, 13.1); spawn (-2.5, 13.1); leave via (4.3, 13.75) to (-2.5, 13.75) |
| counter 1: position, queue slots 0..3, spawn, exit path | `stand.counters[1]` | (6.8, 11.9); slots (6.8, 12.55) (7.7, 13.05) (8.6, 13.1) (9.5, 13.1); spawn (14.5, 13.1); leave via (7.5, 13.75) to (14.5, 13.75) |
| signboard (Signboard upgrade), bunting line | `stand.signboard, stand.buntingY` | (1, 11.85); y 11.95 at height 0.95 |
| cat house: bottom-centre, size, door | `catHouse` | (1.7, 2.2), 2.2 × 1.9, door (1.7, 2.35) |
| cat intro waypoints | `cats.introVia, leverVia, cashierVia` | (3.3, 4.45), (8.3, 4.7), (9.4, 9) |
| Lever Cat post (stool), Cashier Cat post, till | `cats.leverPost, cats.cashierPost, cats.till` | (8.2, 4.4), (9.45, 11.4), (10, 11.4) |
| nap slots of haulers 0..3 | `cats.napSlots` | (4.55, 4.2) (3.8, 4.25) (4.4, 3.55) (3.65, 3.6) |

Pads (`CONFIG.pads[i]`, also `CONFIG.layout.pads[i]`); plate and trigger radius 0.6 u:

| # | id | Zone | Levels | Slot (x, y) | Transforms (`target`) | Major |
|---|---|---|---|---|---|---|
| 0 | `biggerBasket` | player | 2 | (11.1, 6.9) | player |  |
| 1 | `speedyBoots` | player | 1 | (11.1, 8.5) | player |  |
| 2 | `oiledReels` | tree | 3 | (2.6, 5) | machine |  |
| 3 | `newFruits` | tree | 4 | (2.6, 6.6) | tree | yes |
| 4 | `bushierTree` | tree | 2 | (1.1, 5) | tree | yes |
| 5 | `luckyClover` | tree | 1 | (11.1, 5.3) | machine |  |
| 6 | `leverCat` | tree | 1 | (11.1, 3.7) | machine | yes |
| 7 | `goldenTree` | tree | 1 | (1.1, 6.6) | tree | yes |
| 8 | `haulerCat` | cats | 4 | (2.6, 3.4) | catHouse | yes |
| 9 | `catBackpacks` | cats | 1 | (1.1, 3.4) | catHouse |  |
| 10 | `signboard` | stand | 1 | (2.6, 8.9) | stand |  |
| 11 | `biggerStand` | stand | 2 | (2.6, 10.5) | stand | yes |
| 12 | `cashierCat` | stand | 1 | (11.1, 10.2) | stand | yes |
| 13 | `secondCounter` | stand | 1 | (1.1, 8.9) | stand | yes |

Purchases (`CONFIG.purchases[i]`, index = GDD # − 1): 1 biggerBasket 1 (15) · 2 oiledReels 1 (18) · 3 newFruits 1 (25) · 4 haulerCat 1 (50) · 5 bushierTree 1 (50) · 6 signboard 1 (70) · 7 speedyBoots 1 (75) · 8 leverCat 1 (100) · 9 haulerCat 2 (100) · 10 biggerStand 1 (100) · 11 newFruits 2 (110) · 12 biggerBasket 2 (130) · 13 oiledReels 2 (150) · 14 haulerCat 3 (175) · 15 cashierCat 1 (190) · 16 newFruits 3 (210) · 17 catBackpacks 1 (250) · 18 biggerStand 2 (300) · 19 luckyClover 1 (340) · 20 bushierTree 2 (380) · 21 newFruits 4 (440) · 22 haulerCat 4 (500) · 23 secondCounter 1 (560) · 24 oiledReels 3 (600) · 25 goldenTree 1 (1200). Total 6138.

Why it is laid out this way: the spin spot is east of the trunk, so the player and a 4 u stack never cover the reels; fruit lands in front of the tree with about 8 % of the starting drop area inside the pickup radius of the spin spot ("a little fruit within reach"); the delivery zone is the 1 u strip "behind the stall" as seen from the camera (the stand is low and has no roof so carriers stay visible; the strip is shallow so that the walk from the spin spot to the first unload is about the 7 u of the GDD, not a short cut to a near corner); the Lever Cat sits on a stool south-east of the lever, beside it and never over the knob; the coin mat is beside the delivery zone on the way back to the tree, and the first pad (Bigger Basket) is on the east side between mat and spin spot; the other pads sit in two columns west of the tree-to-stand corridor and one column east of it, never in a drop area and never on the path; customers exist only on the road.

<!--/LAYOUT-->

---

## B. The simulation state

`FTS.Sim.create({ seed })` returns the complete state: **plain data only** (numbers, strings, booleans, arrays, plain objects; no functions, no class instances, no `undefined`, no `NaN`). `JSON.stringify(state)` is a valid snapshot and is what the determinism test compares. Presentation and the bot may READ everything and must never write anything.

### B.1 The shape

```js
state = {
  version: 1,
  seed: 20260113,            // uint32 the game was created with
  rng: { s: 0 },             // generator state — only sim.js draws from it
  step: 0,                   // steps since the game began; game time in seconds = step / 60
  nextId: 1,                 // next unique object id (fruits, coins, customers share the counter)
  events: [],                // events of the LAST step (cleared at the start of every step) — section C

  // ---- purchases ---------------------------------------------------------------------------
  levels: [0 × 14],          // levels bought, by pad index
  bought: [false × 25],      // by purchase index
  boughtCount: 0,            // 0..25
  eff: { … },                // derived effective values — section B.2

  // ---- the player ----------------------------------------------------------------------------
  player: {
    x: 6.3, y: 8.4,          // u, ground position
    px: 6.3, py: 8.4,        // position at the previous step; render draws lerp(px, x, alpha)
    vx: 0, vy: 0,            // u/s
    faceX: 0, faceY: -1,     // last movement direction (unit vector); starts facing the tree
    moving: false,           // speed above a small threshold
    stack: [],               // carried fruit TYPES; index 0 = bottom, last = top. Pickup pushes, unload pops
    pickCd: 0,               // steps until the next pickup is allowed
    unloadCd: 0,             // steps until the next unload is allowed
    unloadN: 0,              // fruit unloaded in THIS visit to the delivery zone (B.4 "Unloading")
    streak: 0,               // pickups in the current streak (pitch ladder); reset after player.streakReset
    lastPickStep: -9999,
    onSpot: false,           // on the spin spot: dist(player, layout.spinSpot) <= r
    onSpotSince: -1,         // step it stepped on the spot, -1 while off
    inDelivery: false,       // inside layout.stand.delivery
    onMat: false,            // inside layout.stand.mat
    onPad: -1,               // pad index it stands on (dist <= padRules.radius, pad open or paying), else -1
    blocked: false           // in the delivery zone with fruit while the stand is full
  },

  // ---- the tree and the ONE spin ----------------------------------------------------------------
  tree: {
    ready: true,             // no spin cycle in progress  (always === !spin.active)
    paused: false,           // ready, but the ground cap blocks the next spin: the lever droops
    out: 0,                  // fruit in state 'fall' or 'ground' (left the tree, not collected)
    growing: 0,              // fruit in state 'grow' (on the branches)
    lastJackpotStep: -99999, // step of the last 'jackpot' event (set at that event, mega included)
    lastSpinEndStep: 0       // step of the last 'spinEnd' (0 before the first spin)
  },
  spin: {                    // overwritten at every lever pull; keeps the last result between spins.
                             // Nothing is lost by that: every drop is a fruit object before endStep (B.4)
    active: false,           // true from the lever pull until endStep
    n: 0,                    // 1-based number of this spin (0 = no spin yet)
    by: 'player',            // 'player' | 'cat' | 'finale'  — who pulled
    stretch: 1,              // 1, or spin.catStretch (1.5) when the cat pulled alone
    cycleSteps: 0,           // endStep − leverStep
    leverStep: -1,           // the lever pull = spin start
    leverEndStep: -1,        // the lever is back up
    stopStep: [-1, -1, -1],  // reel 0, 1, 2 stops at these steps
    tease: false,            // reels 0 and 1 show the same fruit → reel 2 spins longer
    highlightStep: -1,       // = stopStep[2]: the result shows, matched symbols pulse
    growStep: -1,            // the first fruit starts to grow
    detachStep: -1,          // the first fruit detaches
    lastLandStep: -1,        // the last fruit of this harvest lands
    endStep: -1,             // the tree is ready again (may be earlier than lastLandStep)
    outcome: 'standard',     // 'standard' | 'pair' | 'jackpot' — rolled at the lever pull
    symbols: [-1, -1, -1],   // fruit type on reel 0, 1, 2 (−1 only before the first spin)
    mult: [0, 0, 0],         // match multiplier of each reel's symbol: 1, 2 or 4
    match: [false, false, false],   // the reel is part of the pair / triple
    scripted: '',            // '' | 'firstPair' | 'pityJackpot' | 'newFruits' | 'finale'
    mega: false,             // the finale mega Jackpot
    total: 0,                // fruit this spin produces = sum over reels of eff.q × mult (× finale.megaMult) = drops.length
    drops: [                 // one entry per fruit of the harvest, FIXED AT THE LEVER PULL, in grow order
                             // (a NEW array at every lever pull; the old one is never mutated afterwards)
      // { type, reel,       which symbol it comes from
      //   bx, by,           branch position where it grows (draw coordinates, inside layout.tree.fruitZone[eff.treeStage])
      //   x, y,             landing position on the ground (inside eff.drop)
      //   growStep, detachStep, landStep,   its own beats
      //   wave,             0 for a normal fall; 0..n−1 for the Jackpot fountain waves
      //   id }              −1 until the fruit object exists (from its growStep)
    ],
    nextGrow: 0              // index of the next drop that has not started to grow
  },

  // ---- fruit objects — POOL ---------------------------------------------------------------------
  fruits: [
    // { id, alive,
    //   type,
    //   state: 'grow' | 'fall' | 'ground',
    //   reel, spin (spin number), i (index in its harvest), wave,
    //   n,                  size of its harvest (spin.total of its spin)
    //   pulledBy,           'player' | 'cat' | 'finale': who pulled its spin
    //                       (n and pulledBy are copied here because state.spin may belong to a LATER spin
    //                        by the time this fruit detaches or lands; its events are built from the fruit)
    //   bx, by,             branch position (draw coordinates)
    //   x, y,               landing = resting ground position (constant for the object's life)
    //   growStep, detachStep, landStep,
    //   claimedBy }         id of the cat that claimed it, 0 = nobody
  ],
  fruitsAlive: 0,

  // ---- the stand -----------------------------------------------------------------------------------
  stand: {
    stock: [],               // fruit TYPES in the boxes, OLDEST FIRST. Unload pushes at the end, a sale shifts index 0
    seq: 0                   // fruit ever sold from the front. stock[i] has sequence number seq + i (stable crate slot)
  },
  counters: [                // always 2 entries; counters[1].open is false until Second Counter
    { index: 0, open: true,
      queue: [],             // customer ids, front first, INCLUDING those still walking in (a slot is reserved at spawn)
      nextArrivalStep: 0,    // the next customer for this counter spawns at the first step >= this with room in the queue
      servingId: -1,         // customer being served, −1 none
      serveEndStep: -1 },
    { index: 1, open: false, queue: [], nextArrivalStep: 0, servingId: -1, serveEndStep: -1 }
  ],

  // ---- customers — POOL -------------------------------------------------------------------------------
  customers: [
    // { id, alive,
    //   look,               0..5 → sprite variant 'a'..'f'
    //   counter,            0 | 1
    //   state: 'walkIn' | 'queue' | 'serve' | 'leave',
    //   slot,               queue position 0..3 it stands on / walks to; −1 while leaving
    //   x, y, px, py,       ground position now and at the previous step
    //   faceX,              −1 | 1
    //   basket: [],         fruit types bought so far
    //   value,              coins owed (sum of the basket); paid at the 'sale' event
    //   want, took,         fruit planned for this service / taken so far
    //   nextTakeStep,       step of the next fruit hop while being served
    //   wp }                waypoint index while leaving (0 → exitVia, 1 → exit)
  ],
  customersAlive: 0,

  // ---- coins --------------------------------------------------------------------------------------------
  coins: [                   // coin objects lying on the mat — POOL, at most coins.maxObjects (60) alive
    // { id, alive, value (integer ≥ 1), kind (0 coin | 1 stack ≥ coins.stackAt | 2 sack ≥ coins.sackAt), x, y, bornStep }
  ],
  coinsAlive: 0,
  matValue: 0,               // sum of the values of all alive coin objects
  balance: 0,                // coins the player can spend (integer)

  // ---- pads -----------------------------------------------------------------------------------------------
  pads: [                    // 14 entries, by pad index (not a pool)
    // { index, id, x, y,
    //   state: 'hidden'     never opened yet (nothing is drawn)
    //        | 'open'       on offer: pops out of the ground, can be bought
    //        | 'paying'     the price has been taken, the upgrade lands at doneStep
    //        | 'sunk'       has bought levels; its next level is not open yet (sunk away, check mark)
    //        | 'done',      every level bought (sunk away for good, check mark)
    //   level, maxLevel,    levels bought / available
    //   purchase,           purchase index on offer (−1 when none)
    //   cost,               price on offer (0 when none)
    //   dwell,              steps the player has stood on it while it was affordable (0..steps(padRules.dwell))
    //   needStepOff,        true after a purchase until the player leaves the pad (no double buy)
    //   openedStep,         step it last opened (−1 never) — a newly opened pad pulses for padRules.pulse seconds
    //   payStep, doneStep } step the price was taken / step the upgrade applies (−1 when not paying)
  ],

  // ---- cats ------------------------------------------------------------------------------------------------
  cats: [                    // in hire order, never removed. id = index + 1
    // { id, role: 'hauler' | 'lever' | 'cashier',
    //   coat,               index into CONFIG.cats.coats (sprite variant)
    //   n,                  hauler number 0..3 (nap slot); 0 for the others
    //   x, y, px, py, faceX (−1|1), faceY (−1|1; −1 = walking away from the camera),
    //   state,              AI state name, see B.4
    //   stateStep,          step the state began
    //   hiredStep,
    //   stack: [],          carried fruit types (haulers), bottom first
    //   target,             id of the fruit it has claimed, −1 none
    //   tx, ty,             current walk target
    //   wp,                 waypoint index during 'intro'
    //   cd,                 steps until its next pickup / unload / sweep
    //   unloadN }           fruit unloaded in this visit to the stand (haulers; same meaning as player.unloadN)
  ],

  // ---- fruit knowledge ------------------------------------------------------------------------------------------
  unlocked: [bool × 16],     // the fruit type can be rolled
  seen: [bool × 16],         // it has been harvested at least once (its discovery pop is done)

  // ---- scripted moments -------------------------------------------------------------------------------------------
  flags: {
    firstCoins: false,       // coins were collected at least once → pad 1 pops up
    firstPurchase: false,    // the first upgrade is bought → guide marker rules change
    firstCat: false,         // a cat is hired → the guide marker never returns
    jackpotSeen: false,      // a Jackpot happened (set at the 'jackpot' event) → no pity Jackpot at spin 12
    pairRarity: -1           // ≥ 0: the next unscripted spin is a Pair of a fruit of this rarity (set by New Fruits,
                             //      cleared by the spin that uses it)
  },

  // ---- guide marker (decided by the sim so that it is testable; drawn by hud.js) ---------------------------------
  guide: {
    on: true,                // the marker is visible
    kind: 'spin',            // 'spin' | 'drop' | 'delivery' | 'mat' | 'pad' | 'none'
    pad: -1,                 // pad index when kind === 'pad'
    x: 9.4, y: 4.3,          // ground point the arrow stands over
    lastProgressStep: 0      // last pickup, delivery, coin collection or purchase BY THE PLAYER
  },

  // ---- finale -------------------------------------------------------------------------------------------------------
  finale: {
    started: false, startStep: -1,   // Golden Tree bought
    megaPending: false,              // Golden Tree applied, the mega Jackpot's lever pull has not happened yet
    megaDone: false,                 // the mega Jackpot's result has shown (its 'spinResult')
    card: false, cardStep: -1        // the end card has been called for ('finaleCard' fired at cardStep)
  },

  // ---- conservation counters (never decrease) -------------------------------------------------------------------------
  tally: {
    spins: 0, standards: 0, pairs: 0, jackpots: 0,
    produced: [0 × 16],      // fruit objects created per type (at 'fruitGrow')
    sold: [0 × 16],          // fruit sold per type (at 'fruitSold')
    fruitProduced: 0, fruitSold: 0,
    coinsEarned: 0,          // sum of all sales (at 'sale')
    coinsGranted: 0,         // debug grants, stress fill, and the balancing item after loading a save
    coinsCollected: 0,       // moved from the mat into the balance
    coinsSpent: 0,           // taken at pads (at 'padPay'). ALWAYS = prices of the bought purchases + of pads in 'paying'
    pickups: 0, unloads: 0, customersServed: 0
  },

  // ---- statistics for stats() and the tests -----------------------------------------------------------------------------
  stats: {
    milestones: { firstSpin: -1, firstSale: -1, firstUpgrade: -1, firstJackpot: -1, uncommon: -1, firstHauler: -1,
                  leverCat: -1, rare: -1, haulers3Cashier: -1, epic: -1, legendary: -1, goldenTree: -1 },   // step or −1
    purchaseStep: [-1 × 25], // step each purchase completed
    longestGapSteps: 0,      // longest time between two consecutive purchases (the first gap starts at step 0)
    lastPurchaseStep: -1,
    secCoins: [],            // per second of game time (index = floor(step / 60)): coins earned
    secSold: [],             //   fruit sold
    secMoving: [],           //   peak "objects in motion" = fruit in state 'fall' + fruit in stacks + player + cats + customers
    peaks: { out: 0, coinObjects: 0, customers: 0, moving: 0, stock: 0, carried: 0 }
  }
}
```

**Pools.** `fruits`, `customers` and `coins` are pools: arrays of objects with an `alive` flag. A dead slot is reused for the next object (which gets a NEW id); the array only ever grows. Always iterate with `if (!o.alive) continue;`. Never keep a reference to a pool object across frames; keep its `id` and the data you need (events carry both). `cats` and `pads` are not pools.

**Ids.** `id` is unique for the whole game across fruits, coins and customers. Presentation keys its animations by id.

### B.2 `state.eff` — effective values

`FTS.Sim.computeEff(levels)` (implemented, final) derives everything that depends on purchases. The sim stores it in `state.eff` and recomputes it when an upgrade applies. **Everybody reads `state.eff`; nobody repeats these lookups.**

| Field | Meaning | From |
|---|---|---|
| `stackCap` | player stack capacity | `player.stackCap[Bigger Basket]` 6 / 12 / 24 |
| `basketLevel` | 0..2, size of the head basket sprite | Bigger Basket level |
| `playerSpeed`, `boots` | u/s; boots bought | `player.speed[Speedy Boots]` 2.8 / 3.5 |
| `cycle`, `cycleSteps` | spin cycle of a player pull (s, steps) | `spin.cycle[Oiled Reels]` 3.0 / 2.4 / 1.9 / 1.5 |
| `reelsLevel` | 0..3, machine shine variant | Oiled Reels level |
| `q` | fruit per symbol before the match multiplier | `slot.q[Bushier Tree]` 1 / 2 / 3 |
| `groundCap` | ground cap | `spin.groundCap[Bushier Tree]` 40 / 70 / 100 |
| `drop` | landing rectangle `{x0,y0,x1,y1}` | `layout.drop[Bushier Tree]` |
| `treeStage` | 0..2 = Bushier Tree level, 3 = golden | |
| `golden` | Golden Tree bought | |
| `oddsJackpot`, `oddsPair`, `clover` | outcome odds; clover bought | `slot.odds…[Lucky Clover]` |
| `rarities` | number of unlocked rarities 1..5 | New Fruits level + 1 |
| `haulers` | hired haulers 0..4 | Hauler Cat level |
| `haulerCap`, `haulerSpeed`, `backpacks` | 4 / 10 fruit; 2.0 / 2.5 u/s | Cat Backpacks |
| `leverCat`, `cashierCat` | bought | |
| `storageCap`, `basket`, `standSize`, `standSolid` | 15 / 40 / 100; 4 / 7 / 10; 0..2; solid rect | Bigger Stand |
| `customerInterval`, `customerIntervalSteps`, `signboard` | 2.8 / 1.8 s | Signboard |
| `counters` | open counters 1 / 2 | Second Counter |

Note: an upgrade takes effect when it APPLIES (`pad.doneStep`), not when it is paid. A cat exists in `state.cats` from that step; `eff.leverCat` may be true while the Lever Cat is still walking to its post (`state: 'intro'`) and not pulling yet.

### B.3 Life of a fruit (conservation)

Every fruit is in exactly one place. The check is, per fruit type: `tally.produced[t] = (alive fruit objects of type t) + (t in all stacks) + (t in stand.stock) + tally.sold[t]`.

| Moment | What the sim does | Event |
|---|---|---|
| lever pull | rolls the result; fills `spin.*` including `spin.drops` (positions and beats of every fruit). No objects yet | `spinStart`, `leverPull` |
| `drop.growStep` | creates the fruit object, state `'grow'`; `tally.produced[type]++`, `tree.growing++`; first of its type ever → `seen[type] = true` | `fruitGrow` (+ `discovery`) |
| `drop.detachStep` | state `'fall'`; `tree.growing--`, `tree.out++` | `fruitDetach` |
| `drop.landStep` | state `'ground'`. **Collectable from this step** (first ground contact; bounces are cosmetic) | `fruitLand` |
| pickup | frees the object (`alive = false`), `tree.out--`, pushes its type on the carrier's `stack` | `fruitCollect` (+ `stackFull`) |
| unload | pops the TOP of the stack, pushes it at the END of `stand.stock` | `fruitUnload` (+ `unloadDone`) |
| sold | shifts `stand.stock[0]` (oldest), `stand.seq++`, pushes it on the customer's `basket`, `tally.sold[type]++` | `fruitSold` |

A fruit object is self-contained from the moment it exists: its `detachStep`, `landStep`, `i`, `n`, `wave` and `pulledBy` are on the object, and the sim runs its detach and landing from the OBJECT, never from `state.spin.drops` (Jackpot waves land after the next spin has overwritten `state.spin`).

Coins: `tally.coinsEarned + tally.coinsGranted = matValue + balance + tally.coinsSpent`, always. And `tally.coinsSpent` = the sum of `CONFIG.purchases[i].cost` over the bought purchases plus the `cost` of every pad in state `'paying'`, always (`Sim.stress` and a loaded save set it that way and balance with `coinsGranted`).

### B.4 Rules the state encodes (normative summary for the sim agent; the GDD has the reasons)

**Order inside a step.** `Sim.step` clears `state.events`, increments `state.step`, then works in this order: (1) player movement, solids, the zone flags (`onSpot`, `inDelivery`, `onMat`, `onPad`); (2) every beat that is due at this step: of the running spin in schedule order (`reelStop` … `spinEnd`) and of fruit objects of earlier harvests (Jackpot waves); (3) the spin start rule below; (4) player pickup, unload, coin mat, pad dwell and payment; (5) cats; (6) customers and sales; (7) upgrades that are due (`pad.doneStep`) and the open set of pads; (8) guide target; (9) statistics. **Normative: 1 before 3 and 2 before 3**, so that a spin which ends at this step (`spinEnd`) is followed by the next `spinStart` IN THE SAME STEP when somebody pulls (back-to-back spins are exactly `cycleSteps` apart), and the player standing on the spot at this step wins the pull. The rest of the order is the sim agent's choice, as long as events are pushed in the order things happen.

**Spin start.** Evaluated once per step (point 3 above), only when `tree.ready`. The FIRST case that applies wins:

1. **Finale.** `finale.megaPending` → the mega Jackpot starts now: `by: 'finale'`, `stretch: 1`, cycle = `eff.cycle`. The ground cap is NOT consulted and neither the player nor the Lever Cat is needed; a tree paused by the cap un-pauses (`tree.paused = false`, `treeResume`) as the spin starts. `finale.megaPending = false` at this lever pull; `finale.megaDone = true` at its `spinResult`. So the mega Jackpot starts one step after the Golden Tree applies if the tree is ready then (purchases apply after the start rule, so it is the start rule of the NEXT step that sees the flag), otherwise in the very step the running spin ends.
2. **Ground cap.** `tree.out + tree.growing > eff.groundCap` → no spin. The first step this is the case at a ready tree sets `tree.paused = true` (`treePause`); the first step it is no longer the case clears it (`treeResume`), and cases 3–4 are evaluated in that same step.
3. **Player.** `player.onSpot` → `by: 'player'`, `stretch: 1`.
4. **Lever Cat.** A cat with role `lever` is in state `'sit'` and `step − tree.lastSpinEndStep ≥ (cats.lever.pullDelay > 0 ? steps(cats.lever.pullDelay) : 0)` → `by: 'cat'`, `stretch: spin.catStretch`. With the delay at 0 the cat pulls in the step the previous spin ends; the player on the spot still wins (case 3 comes first).

Leaving the spot never cancels a spin. A started harvest always drops in full.

**Ground cap.** See case 2. Because the test counts fruit on the branches too, "fruit out ≤ cap + one harvest" holds even when Jackpot waves overlap the next spin. Only the mega Jackpot ignores the cap.

**The beat schedule** (all from `CONFIG.spin`; `k = eff.cycle / spin.baseCycle × stretch`; `S(t) = FTS.util.steps(t)`; `L = leverStep`):

```
leverEndStep  = L + S(leverDown × k)
stopStep[0]   = L + S(reelStops[0] × k)
stopStep[1]   = max(stopStep[0] + S(minReelGap), L + S(reelStops[1] × k))
stopStep[2]   = max(stopStep[1] + S(minReelGap), L + S(reelStops[2] × k))
if tease:       stopStep[2] += S(max(teaseMin, teaseExtra × k))        // tease = symbols[0] === symbols[1]
highlightStep = stopStep[2]
endStep       = L + S(eff.cycle × stretch)            // cycleSteps = endStep − L. A tease never changes it
growStep      = highlightStep + S(highlight × k)
detachStep    = max(L + S(detachAt × k), growStep + S(minGrow))        // a tease eats growing time, not cycle time
per fruit i:    growStep ≤ drops[i].growStep ≤ endStep − 1                     (EVERY harvest, Jackpots included)
                drops[i].growStep + S(minGrow) ≤ drops[i].detachStep
                detachStep ≤ drops[i].detachStep ≤ min(detachStep + S(detachSpread × k), endStep − 1)   (normal harvest)
                drops[i].landStep = drops[i].detachStep + S(fall)                         (fall is NOT scaled)
Jackpot:        drops are split into W waves (drops[i].wave = 0..W−1), wave w detaches at
                detachStep + S(gap) × w or later and lands S(jackpotFall) after its detach.
                W = spin.jackpotWaves, gap = spin.jackpotWaveGap; the mega Jackpot uses finale.megaWaves
                and finale.megaWaveGap INSTEAD. Waves may detach and land after endStep.
lastLandStep  = max over drops of landStep
```

**Every drop becomes a fruit object before the cycle ends** (`drops[i].growStep ≤ endStep − 1`, so `spin.nextGrow === drops.length` at `spinEnd`). The next lever pull overwrites `state.spin`, and it can come in the very step of `spinEnd`; a drop that had not grown by then would silently vanish. At the fastest cycle the numbers are tight (1.5 s: grow from step 78, first detach 85, end 90), so grow many fruit per step when the harvest is big. `Sim.check` reports "ended with fruit never grown"; the headless test also checks every drop of every spin against the lines above.

The stagger of grow and detach inside those windows is the sim agent's choice ("stagger shrinks for big harvests"). The view animates only from these fields, so reels, lever, growth and falls stay exactly in sync at any speed.

**Result.** Rolled once at the lever pull: outcome by `eff.oddsJackpot` / `eff.oddsPair`; each fruit by rarity weight among the first `eff.rarities` rarities, then a random UNLOCKED fruit of that rarity (a rarity with no unlocked fruit cannot happen: every unlocked rarity has all its fruit unlocked, and Common always has three). Jackpot: one fruit × 3, `mult [4,4,4]`. Pair: one fruit twice (`mult` 2 each) plus a DIFFERENT fruit on a random reel (`mult` 1). Standard: three different fruits. Fruit per reel = `eff.q × mult[reel]`. Plum unlocks when spin 8 starts, Lemon when spin 20 starts (`fruitUnlock`, reason `'spin'`), before that spin is rolled, whoever pulls.

**Scripted results.** At most one script decides a spin; the first that applies, in this order:

| # | Script (`spin.scripted`) | Applies when | Result |
|---|---|---|---|
| 1 | `'finale'` | the spin was started by start-rule case 1 | the mega Jackpot, see below |
| 2 | `'firstPair'` | `spin.n === 1` and `slot.firstSpinIsPair` | a Pair; the pair fruit is rolled the normal way |
| 3 | `'pityJackpot'` | `spin.n === slot.pityJackpotSpin` and `!flags.jackpotSeen` | a Jackpot; the fruit is rolled the normal way |
| 4 | `'newFruits'` | `flags.pairRarity ≥ 0` and `slot.newFruitsPair` | a Pair whose PAIR fruit is a random unlocked fruit of rarity `flags.pairRarity`; this spin sets `flags.pairRarity = −1` |
| 5 | `''` | otherwise | rolled by the odds |

A scripted Pair fixes only the pair: the third fruit (a different one) and its reel are rolled as in any Pair. `flags.pairRarity` is set when a New Fruits level applies (a later level overwrites an unused one) and survives spins that another script took (1–3), so the showcase Pair is never lost. `flags.jackpotSeen = true` and `tree.lastJackpotStep = step` are set at the `jackpot` event of ANY Jackpot (random, pity or mega); `jackpot.short` is computed against the previous `lastJackpotStep` before it is overwritten.

**Mega Jackpot** (the finale spin). `by: 'finale'`, `scripted: 'finale'`, `outcome: 'jackpot'`, `mega: true`, `stretch: 1`, schedule from `eff.cycle` like any player spin. Symbol × 3: `RNG.pick(state.rng, the unlocked fruits of the highest unlocked rarity)` ("the most valuable unlocked fruit"; several share that value). `mult [4, 4, 4]`, `total = slot.reels × slot.multTriple × eff.q × finale.megaMult` (72 with everything bought), a third of the drops per reel. Waves: `finale.megaWaves` and `finale.megaWaveGap` instead of the normal Jackpot's; fall time `spin.jackpotFall`. It is a spin like any other for the counters (`spin.n`, `tally.spins`, `tally.jackpots`, the spin-number unlocks) and fires `jackpot` with `mega: true`, `short: false`. It never uses up `flags.pairRarity`.

**Player.** Movement: target velocity = input × `eff.playerSpeed`; reaches full speed within `player.accelTime`, stops within `player.stopTime`. Circle of `player.radius` against the two solids (`layout.tree.solid`, `eff.standSolid`): push out and slide; clamp to `layout.walk`. Because solids are resolved by push-out every step, a stand that grows never traps anybody. Pickup: while `stack.length < eff.stackCap`, every `player.pickupInterval` take the NEAREST fruit in state `'ground'` within `player.pickupRadius` (claimed or not). Unload: while `inDelivery`, the stack is not empty and `stand.stock.length < eff.storageCap`, every `player.unloadInterval` move the top fruit to the stand. Coins: when `onMat` and `matValue > 0`, the WHOLE mat is collected in that step.

**Unloading, counted per visit** (the player and every hauler alike). `unloadN` of the carrier is the number of fruit it has unloaded in this visit: each `fruitUnload` carries `k = unloadN` (0, 1, 2 … the position on the sound ladder) and then increments it. The `fruitUnload` that empties the stack is followed by `unloadDone` with `n = unloadN`, and `unloadN` returns to 0. It also returns to 0 (without an event) when the carrier leaves the delivery zone with fruit left (player: `inDelivery` turns false; cat: it leaves the states `unload` / `wait`). Waiting inside the zone for a full stand does not reset it.

**Customers.** For each open counter, at the first step where `step ≥ nextArrivalStep` (never `===`: the step may already be past it) and `queue.length < stand.queueMax`: spawn a customer at `layout.stand.counters[c].spawn` in state `'walkIn'`, append it to the queue (its slot is reserved), and schedule the next arrival `steps(jitter(eff.customerInterval, ±stand.intervalJitter))` later. If the queue is full the arrival waits (retry every step; schedule the next interval from the step it actually spawns). When Second Counter applies: `counters[1].open = true` and `counters[1].nextArrivalStep = step`, so its first customer appears at once. Customers walk at `stand.customerSpeed` to their slot and shuffle forward when the slot ahead frees. The customer on slot 0, in state `'queue'`, starts service when `stand.stock.length ≥ 1`: state `'serve'`, `want = min(eff.basket, stock)`; service lasts `stand.serviceTime` whatever the basket; the `want` fruit hop out of the stock one by one, spread over the first ~70 % of the service (`fruitSold` each; fruit that arrives in the stock during the service may top the basket up to `eff.basket`). At the end: `sale` (coins appear), state `'leave'`, walk `exitVia → exit`, then the object is freed (`customerGone`). With no stock the customer simply waits on slot 0. Game start: `stand.startWaiting` (1) customer already stands on slot 0 of counter 0.

**Sale → coins.** Sale value `V` = sum of the basket's fruit values. Create `n = min(V, maxPerSale, a sensible count for V)` coin objects (at least `minPerSale`) whose integer values add up to exactly `V`, at random points inside `layout.stand.mat` (keep 0.2 u from its edges). If that would exceed `coins.maxObjects`, add the remainder to existing objects instead (`coinMerge`), spreading over several. `kind` follows the object's value (`coins.stackAt`, `coins.sackAt`).

**Pads.** Which purchases are open: before `flags.firstCoins` nothing; from the first coin collection until the first purchase only purchase 0; afterwards the `padRules.openAtOnce` (3) lowest-numbered unbought purchases whose previous level of the same pad is bought, skipping Golden Tree unless the other 24 are bought. A pad on offer is `'open'` (`padOpen`). Standing on an open pad (`dist ≤ padRules.radius`) with `balance ≥ cost` and `!needStepOff` raises `dwell` (first step: `padDwellStart`); leaving, or the balance dropping below the cost, resets it (`padDwellCancel`). At `dwell = steps(padRules.dwell)`: `balance −= cost`, `tally.coinsSpent += cost`, state `'paying'`, `doneStep = step + steps(padRules.payStream)` (`padPay`). At `doneStep` the upgrade applies whether or not the player is still there: `bought`, `levels`, `eff` update (`purchase`, `upgrade`, and their consequences `catHired`, `fruitUnlock`, `finaleStart`), `needStepOff = true` if the player is on it; then the open set is recomputed: the pad becomes `'open'` again with its next level, or `'sunk'` / `'done'` (`padSink`), and newly offered pads open (`padOpen`).

**Cats.** A hired cat appears at `layout.catHouse.door` in state `'intro'` and walks `door → cats.introVia → (leverVia → leverPost | cashierVia → cashierPost | free)` at `cats.introSpeed`, ignoring solids and walk bounds on that scripted path. Coats: `cats.haulerCoats[n]`, `cats.leverCoat`, `cats.cashierCoat`. States (`catState` fires on every change):

| Role | State | Meaning |
|---|---|---|
| hauler | `intro` | walking out of the cat house |
| | `seek` | walking to its claimed fruit, picking it up (one per `cats.hauler.pickupInterval`, within `reach`), claiming the next nearest unclaimed landed fruit |
| | `deliver` | stack full or nothing left to claim (and stack not empty): walking to ITS OWN slot `layout.stand.deliverySlots[n]` (`n` = hauler number 0..3), so four haulers never stand in one spot. It arrives when it is inside `layout.stand.delivery` AND within `cats.hauler.reach` of that slot; then → `unload`, or → `wait` when the stand is full |
| | `unload` | standing at its slot, unloading one per `unloadInterval`; stack empty → `seek` / `toNap`; stand full → `wait` |
| | `wait` | at its slot with fruit while the stand is full (stands still with its stack); room again → `unload` |
| | `toNap` | nothing to carry: walking to `layout.cats.napSlots[n]` |
| | `nap` | asleep ("zzz") until a fruit lands that nobody has claimed |
| lever | `intro`, `sit` (on the stool at `cats.leverPost`, ready), `pull` | `pull` ONLY for a spin the cat started (`spin.by === 'cat'`): from that lever pull to `leverEndStep`, then `sit` again. When the player or the finale pulls, the cat stays in `sit` |
| cashier | `intro`, `sit`, `sweep` (for `cats.cashier.sweepTime` after each sweep) | every `cats.cashier.interval` it moves the whole mat into the balance (`coinsCollect` with its id), if the mat holds anything |

One fruit can be claimed by one cat (`fruit.claimedBy`). The player claims nothing and may take any fruit; a cat whose fruit is gone claims another. Haulers collide with the two solids like the player; nobody collides with anybody else.

**Guide marker.** Every step the sim sets `guide.kind` to the first that applies: carrying fruit and (stack full or no fruit in state `'ground'`) → `'delivery'` (point `deliveryPoint`); `matValue > 0` → `'mat'` (`matPoint`); an open pad with `balance ≥ cost` → `'pad'` (the cheapest; point = the pad); fruit in state `'ground'` → `'drop'` (centre of `eff.drop`); otherwise → `'spin'` (`spinSpot`). `guide.on`: true until `flags.firstPurchase`; afterwards true only when `step − lastProgressStep > steps(guide.idleReturn)`; always false once `flags.firstCat`. A `guide` event fires whenever `kind`, `pad` or `on` changes.

**Finale.** When purchase 24 (Golden Tree) applies: `finale.started = true`, `finale.startStep = step`, `finale.megaPending = true`, `eff.treeStage = 3` (`finaleStart`). The mega Jackpot starts by case 1 of the spin start rule: at the next step if the tree is ready, otherwise in the step the running spin ends, in any case within one cat cycle (the headless test allows `steps(spin.cycle[0] × spin.catStretch) + 2` steps). `finale.cardStep = startStep + steps(finale.show)`: `finaleCard` fires and `finale.card = true`. The game keeps running; the ground-cap check of `Sim.check` is exempt from then on.

**Milestones** (`stats.milestones`, each fires `milestone` once): `firstSpin`, `firstSale`, `firstUpgrade` (purchase 0), `firstJackpot`, `uncommon` / `rare` / `epic` / `legendary` (New Fruits 1–4 applied), `firstHauler`, `leverCat`, `haulers3Cashier` (3 haulers AND the Cashier Cat hired), `goldenTree`.

**Saving** (Should item; `toSave` and `create({ save })` are the sim agent's, `save.js` only stores the object). `FTS.Sim.toSave(state)` → `{ v, balance (mat value added), bought[25], unlocked[16], seen[16], stock[types], step, coinsEarned, sold[16] (per type), spins, jackpots }`. `FTS.Sim.create({ seed, save })` rebuilds a game that passes `check()`:

- purchases: `bought`, `levels`, `boughtCount`, `eff`; `stats.purchaseStep[i] = 0` for bought purchases and the milestones they imply are set to step 0 (no `milestone` events); `flags.firstCoins`, `firstPurchase`, `firstCat` as implied; `flags.jackpotSeen = save.jackpots > 0`; `flags.pairRarity = −1`.
- cats already at their posts / nap slots (no intro); pads opened per the rules; `unlocked`, `seen`, `stand.stock`, `step`, `balance` restored; nothing on the mat, nothing on the ground, the player at `playerStart` with an empty stack.
- `tally`: `sold = save.sold`, `fruitSold` = its sum, `produced[t] = sold[t] +` the count of `t` in the restored stock, `fruitProduced` = its sum, `spins`, `jackpots`, `coinsEarned` from the save; `coinsSpent` = the sum of the bought costs; `coinsCollected = balance + coinsSpent`; `coinsGranted` = the balancing item (`balance + coinsSpent − coinsEarned`, normally 0).
- a saved game that had bought the Golden Tree comes back FINISHED: `finale = { started: true, startStep: 0, megaPending: false, megaDone: true, card: true, cardStep: 0 }`. No mega Jackpot and no `finaleCard` event again: the tree is golden, the end card stays closed (hud opens it only on the event), the player simply keeps playing.

---

## C. Events

During `FTS.Sim.step` the sim pushes plain objects `{ t: '<name>', …payload }` into `state.events`, in the order things happen inside the step. `step()` returns that array; it is cleared at the start of the next step, so **consume events in the same step** (main.js hands them to every listener right after each step). Listeners must treat events as read-only and must ignore event names they do not know.

- Counts change at the step of the event. Everything a listener shows afterwards (flights, hops, pops, particles, sounds) is cosmetic and may be merged or skipped.
- Payloads always carry what a listener needs without looking the object up (type, positions), because by the time the listener runs the object may already be gone.
- **Event objects, and the arrays inside them, are freshly allocated by the sim and never reused or changed afterwards**: a listener may keep an event (or `coinsCollect.coins`, `spinResult.symbols`) for an animation that runs later. Only the `state.events` ARRAY is reused. `state.spin.drops` is a new array at every lever pull, and `state.spin` itself is overwritten then: a listener that needs the drops of a spin after its cycle (sparks to branch positions) takes what it needs at `spinResult`.
- The catalogue below is `FTS.Events.SPEC`; the headless test validates every emitted event against it (name known, every listed field present, no `NaN`). Extra payload fields are allowed. New event names may be ADDED by the sim agent in `events.js` (log it in the notes); names and fields listed here are never renamed or removed.
- `__game.emit('<name>', { overrides })` pushes a well-formed sample of any event through audio, view, fx and hud (works in `?demo=1`).

### C.1 Catalogue

Payload conventions: section A.5. `by` = `'player' | 'cat' | 'finale'`: who pulled the lever of the spin the event belongs to. The three fruit events carry the same value as **`pulledBy`**, because there `by` is the branch y coordinate (`bx, by`). Audio plays everything of a cat-pulled spin quietly (G.1); that is what these fields are for.

**Spin and tree**

| Event | Payload | Fires |
|---|---|---|
| `spinStart` | `n, by, stretch, cycleSteps, tease, mega` | at the lever pull, after `state.spin` is completely filled in (result, schedule, drops). `tease` is included for scheduling only: do not show or sound it before `teaseStart` |
| `leverPull` | `by, downSteps` | same step, right after `spinStart`. `downSteps` = `leverEndStep − leverStep` |
| `reelStop` | `reel` (0..2), `type`, `rarity`, `teased` (this is reel 2 of a teased spin), `last` (reel 2), `by` | at `spin.stopStep[reel]` |
| `teaseStart` | `steps` (until reel 2 stops), `by` | at `stopStep[1]`, after that `reelStop`, when `spin.tease` |
| `teaseEnd` | `hit` (true = Jackpot, false = a miss), `by` | at `stopStep[2]`, before that `reelStop`, when `spin.tease` |
| `spinResult` | `n, outcome, symbols[3], mult[3], match[3], total, by, mega` | at `highlightStep` (= `stopStep[2]`), after the last `reelStop` |
| `jackpot` | `n, type, rarity, count` (fruit), `short` (less than `spin.jackpotShortGap` since the previous Jackpot → play the 0.6 s version; always `false` when `mega`), `mega` | same step, right after `spinResult`, when the outcome is a Jackpot |
| `fruitGrow` | `id, type, reel, bx, by, i` (index in the harvest), `n` (harvest size), `detachStep`, `pulledBy` | when the fruit object is created (its `growStep`) |
| `discovery` | `type, rarity` | right after the `fruitGrow` of the first fruit of a type ever harvested |
| `fruitDetach` | `id, type, bx, by, x, y, landStep, wave, fountain` (true for Jackpot waves: higher, wider arc), `pulledBy` | at the fruit's `detachStep` |
| `fruitLand` | `id, type, x, y, i, n, pulledBy` (`i`, `n`, `pulledBy` come from the fruit object: its spin may be over) | at the fruit's `landStep` (first ground contact; collectable from now) |
| `spinEnd` | `n` | at `endStep`: the tree is ready again |
| `treePause` | `out` (fruit out), `cap` | when a ready tree becomes blocked by the ground cap (once per blockage) |
| `treeResume` | — | when the blockage ends |

**Collecting and carrying**

| Event | Payload | Fires |
|---|---|---|
| `fruitCollect` | `id, type, x, y` (where it lay), `who`, `index` (its index in the carrier's stack), `streak` (1, 2, 3 … pickups in this streak; for cats always 1) | when a carrier picks a fruit up |
| `stackFull` | `who, cap` | right after the `fruitCollect` that fills a stack |
| `fruitUnload` | `type, who, index` (stack index it left), `stock` (stand stock count after), `seq` (its sequence number in the stand = `stand.seq + stock − 1`), `k` (0-based count of this carrier's unloads in this visit = its `unloadN` before the increment) | when a carrier moves one fruit into the stand |
| `unloadDone` | `who, n` (fruit unloaded in this visit = `unloadN`) | right after the `fruitUnload` that empties a stack |
| `standFull` | `who` | when a carrier in the delivery zone with fruit first cannot unload because the stand is full (once per wait) |

**Customers and sales**

| Event | Payload | Fires |
|---|---|---|
| `customerSpawn` | `id, counter, look, x, y` | a customer appears at the road end |
| `customerArrive` | `id, counter, slot` | it reaches its queue slot for the first time |
| `serveStart` | `id, counter, n` (fruit it will take now) | the customer on slot 0 starts being served |
| `fruitSold` | `type, value, id` (customer), `counter, k` (0-based index in this basket), `seq` (stand sequence number of the fruit taken), `stock` (count after) | each fruit leaving the boxes for a basket |
| `sale` | `id, counter, value` (coins), `n` (fruit), `coinCount` (coin objects created or topped up; a NUMBER, unlike the array `coinsCollect.coins`) | the service ends; fires AFTER the `coinSpawn` / `coinMerge` events of this sale |
| `customerLeave` | `id, counter` | same step, after `sale`: the customer walks off |
| `customerGone` | `id` | the customer object is freed at the road end |

**Coins**

| Event | Payload | Fires |
|---|---|---|
| `coinSpawn` | `id, value, kind, x, y` (resting point on the mat), `counter` | a new coin object (pops over the counter onto the mat) |
| `coinMerge` | `id, add, value` (new total), `kind` (new look), `counter`, `x, y` (where that coin object lies) | income added to an existing coin object (cap reached) |
| `coinsCollect` | `who` (0 or the Cashier Cat's id), `amount, balance` (after), `coins: [{ id, x, y, value, kind }]` | the whole mat joins the balance |

**Pads, upgrades, cats**

| Event | Payload | Fires |
|---|---|---|
| `padOpen` | `pad, purchase, level` (the level on offer), `cost, first` (true = this pad has never been up before) | a pad comes on offer: pops out of the ground |
| `padSink` | `pad, done` (true = every level bought) | a pad sinks away with a check mark |
| `padDwellStart` | `pad` | the player starts dwelling on an affordable pad |
| `padDwellCancel` | `pad` | the dwell is broken before it completes |
| `padPay` | `pad, purchase, cost, balance` (after), `streamSteps` | the dwell completes: the price leaves the balance, coins stream into the pad |
| `purchase` | `purchase, pad, level, cost, count` (purchases bought so far) | the upgrade applies (`streamSteps` after `padPay`) |
| `upgrade` | `pad, level, changes` (object: `eff` key → `[from, to]`, e.g. `{ stackCap: [6, 12] }`) | same step, right after `purchase` |
| `catHired` | `cat, role, coat, x, y` | same step, after `upgrade`: the cat appears at the cat-house door |
| `catState` | `cat, role, state, prev` | every change of a cat's AI state |
| `fruitUnlock` | `type, rarity, reason` (`'spin'` or `'newFruits'`) | a fruit joins the reels (New Fruits fires one per fruit, after `upgrade`) |

**Meta**

| Event | Payload | Fires |
|---|---|---|
| `milestone` | `name, step` | the first time a milestone of B.4 is reached |
| `guide` | `kind, pad, x, y, on` | the guide target or its visibility changes |
| `finaleStart` | — | Golden Tree applied (after its `purchase` and `upgrade`) |
| `finaleCard` | — | `finale.show` seconds later: the end card slides in |

### C.2 Who reacts to what

One owner per reaction, so that nothing is shown twice and nothing is forgotten. "view" = `view.js` + `render.js`. Everybody may additionally read the state at any time.

| Event | view (scene objects) | fx (particles, staging) | hud | audio |
|---|---|---|---|---|
| `spinStart` | reels start spinning (speed from `stretch` and the schedule) | — | — | — |
| `leverPull` | lever swings down and springs back over `downSteps`; the Lever Cat shows `cat_pull` only when `by === 'cat'` (it follows the cat's state `pull`) | — | — | `lever` (quiet when `by === 'cat'`) |
| `reelStop` | that reel lands on its symbol with a small overshoot | — | — | `reelStop` (pitch rises with `reel`; quiet when `by === 'cat'`) |
| `teaseStart` | reel 2 visibly slows | — | — | `teaseRise` (lasts `steps`; quiet when `by === 'cat'`) |
| `teaseEnd` | — | — | — | `teaseMiss` when `!hit` (the hit is covered by `jackpot`; quiet when `by === 'cat'`) |
| `spinResult` | matched symbols pulse together (`highlight`); pair: bigger branch shake | one spark per reel flying from the symbol to the branch positions of its drops (`state.spin.drops`, read NOW) | — | `pair` when the outcome is a pair (quiet when `by === 'cat'`) |
| `jackpot` | 60 ms freeze of the reels, all reels pulse; the machine lights run their fast chase (E.4) | leaf confetti, asks `View.punch('tree')` and `View.shake` (not when `short`); more particles for higher `rarity`; haptic pattern. NOT the lights | — | `jackpot` (or `jackpotShort`); `jackpot2` phrase when `rarity ≥ 2`; ducks everything else. Always full volume, whoever pulled |
| `fruitGrow` | fruit pops on its branch with overshoot; branches shake | — | — | `grow` (quiet when `pulledBy === 'cat'`) |
| `discovery` | — | large copy of the fruit above the tree for `discovery.show` s with `rarity_rays` and `pips` | — | `discovery` |
| `fruitDetach` | fruit leaves the branch: arc to `(x, y)` landing at `landStep`, shadow on the ground | fountain waves: a few leaves | — | — |
| `fruitLand` | two cosmetic bounces, then it rests | small dust puff (skip when many land at once) | — | `land` (at most `perf.landThudsPerHarvest` per harvest: play when `i < perf.landThudsPerHarvest`; quiet when `pulledBy === 'cat'`) |
| `spinEnd` | — | — | — | — |
| `treePause` | lever droops; ripe decoration fruit appears on the branches | — | — | `droop` |
| `treeResume` | lever comes back up; decoration fruit hides | — | — | — |
| `fruitCollect` | hop from `(x, y)` onto stack slot `index` of `who` (`look.stack.hopTime`) | tiny sparkle at `(x, y)` | — | `collect` (ladder step = `streak`; quieter when `who > 0`) |
| `stackFull` | capacity ring turns solid, the stack does one bump | — | — | `stackFull` (player only) |
| `fruitUnload` | arc from the top of the stack into the crate slot of `seq` | — | — | `unload` (ladder step = `k`; quieter when `who > 0`) |
| `unloadDone` | — | — | — | `unloadDone` (two notes; player only) |
| `standFull` | carrier shows a waiting pose | — | — | — |
| `customerSpawn` | customer fades in at the road end | — | — | — |
| `customerArrive` | — | — | — | — |
| `serveStart` | — | — | — | — |
| `fruitSold` | hop from the crate slot of `seq` into the customer's basket | — | — | — |
| `sale` | — | sparkle / star burst over the counter. NO coin sprites: the coins of a sale are the real coin objects, animated by the view from `coinSpawn` | — | `sale` (customer volume) |
| `customerLeave` | customer turns and walks off with a full basket | — | — | — |
| `customerGone` | forget the customer | — | — | — |
| `coinSpawn` | coin pops from the counter in an arc and lands at `(x, y)` | — | — | — |
| `coinMerge` | that coin object does a pop and switches look when `kind` changed | glint at `(x, y)` | — | — |
| `coinsCollect` | the listed coins stream to `who` within `coins.collectTime` | — | balance counts up | `coins` (bell run scaled by the number of coins; quieter when `who > 0`) |
| `padOpen` | plate pops out of the ground with a bounce | puff of dust and sparkles around the pad | pulse ring for `padRules.pulse` s; label appears | `padOpen` |
| `padSink` | plate sinks, shows `pad_check` | — | label disappears | — |
| `padDwellStart` | — | — | dwell ring starts to fill (`pad.dwell`) | `dwell` |
| `padDwellCancel` | — | — | dwell ring empties | (stops `dwell`) |
| `padPay` | coins stream from the player into the pad for `streamSteps` | — | balance drops | `pay` |
| `purchase` | — | — | — | — |
| `upgrade` | 0.25 s pop + 0.6 s transformation of `CONFIG.pads[pad].target` (new sprite variant, bigger tree / stand, basket, boots …) | celebratory burst on the target; `View.shake` when `CONFIG.pads[pad].major`; haptic tick | — | `upgrade` |
| `catHired` | cat appears at the door and walks out | `hearts` burst (`p_heart`) and sparkles at the cat house | — | `meow` |
| `catState` | pose change (`nap` → `cat_nap` + `zzz`, `wait`, `sweep` → `cat_sweep` …) | — | — | — |
| `fruitUnlock` | new symbols join the reel strips; `blossom` branch for a New Fruits level | — | — | — |
| `milestone` | — | — | — | — |
| `guide` | — | — | arrow + ring move to the new target or hide | — |
| `finaleStart` | tree turns gold and grows; cats and customers cheer for `finale.show` s | finale staging: coin fountain from the stand, confetti | — | `finale` |
| `finaleCard` | — | — | end card slides in | `card` |

Reactions that have no event (read from the state every frame), also one owner each:

| What | Owner |
|---|---|
| machine lights and their chase (E.4) | view / render |
| capacity ring at the player's feet | render |
| Speedy Boots dust trail: while `state.eff.boots && state.player.moving`, one `dust` burst at `View.actorPos(state, 0)` every 0.12 s | fx (in `Fx.update`) |
| the `till` beside the Cashier Cat, `stool` under the Lever Cat | render |
| thought bubbles, `zzz` | render |

---

## D. Module APIs and the frame

### D.1 The frame (implemented in `src/main.js`, `FTS.App`; this pseudocode is frozen, additions are allowed)

```
boot:
  Debug.init(App)                      // error banner, URL flags, window.__game — first of all
  Audio.init(); Input.init(canvas); View.init(canvas); Render.init(canvas, ctx); Fx.init(); Hud.init(canvas)
  App.resize()                         // View.resize, Render.invalidate, Fx.resize, Hud.resize
  save = debugRun ? null : Save.load()
  App.newGame({ seed, save })          // state = Sim.create(...); syncPresentation()
  if ?bot: App.setBot(true, { careless })   // Bot.create({ seed: the game's seed, careless })
  requestAnimationFrame → Debug.frameTick(t); App.tick(t)

syncPresentation():                    // boot, restart, after __game.advance(), after load
  Input.clear(); Audio.stopAll(); View.reset(state); Render.reset(state); Fx.reset(state); Hud.reset(state)

tick(t):                               // every animation frame (also driven by __game.tick); does nothing while App.hidden
  dt = min(0.25, seconds since the last frame)     // first frame, and first frame after a pause: 1/60
  acc += dt × speed
  repeat while acc ≥ 1/60, at most maxStepsPerFrame × max(1, speed) times:
      input  = botOn ? Bot.move(bot, state, vec) : Input.vector(vec)
      events = Sim.step(state, input)
      Audio.onEvents(state, events)    // ── fixed order ──
      View.onEvents(state, events)
      Fx.onEvents(state, events)
      Hud.onEvents(state, events)
      Debug.onStep(state, events)
      acc −= 1/60
  if acc ≥ 1/60: acc = 0               // the rest of a backlog is dropped
  alpha = acc × 60                     // 0..1 between the previous and the current step
  Input.update(dt)                     // real seconds
  View.update(state, dt × speed, alpha)
  Fx.update(state, dt × speed)
  Hud.update(state, dt)                // real seconds
  Save.update(state, dt)               // not in debug runs
  if warming: warming = Sprites.prewarm(4) > 0     // after a resize: bake the sprite cache a few ms per frame
  Render.draw(ctx, state, alpha)       // × drawRepeat (4 while stress is on)
```

`Render.draw` itself calls the layer hooks of fx, hud and debug (section F.1).

- **Hidden tab**: `visibilitychange` calls `App.setHidden(document.visibilityState === 'hidden')`. `setHidden(true)`: `App.hidden = true` (the loop does nothing), `Input.clear()`, `Audio.suspend()`, `Save.save(state)` (not in debug runs). `setHidden(false)`: accumulator and clock reset (no catch-up: the next frame runs exactly one step), `Audio.resume()`. The debug hook `__game.hide(on)` calls the same function, because `document.visibilityState` cannot be set by a test.
- **Resize / rotation**: canvas backing store = CSS size × `min(devicePixelRatio, camera.maxDpr)`; then `View.resize(w, h, dpr, safe)`, `Render.invalidate()`, `Fx.resize(w, h)`, `Hud.resize(w, h, safe)`, and the sprite cache is warmed over the next frames (`Sprites.prewarm`). `safe` = `{ top, right, bottom, left }` safe-area insets in CSS px.
- **Restart** (`App.restart()`): `Save.wipe()`, a new state (new random seed unless `?seed=N`), `syncPresentation()`; a bot that was on gets a new bot object with the new seed.
- `App` fields others may read: `state`, `speed`, `botOn`, `bot`, `alpha`, `hidden`, `frozen` (demo), `debugRun`, `seed`, `canvas`, `ctx`. Functions others may call: `App.restart()` (hud's restart button), nothing else. (`debug.js` additionally uses `App.setHidden`, `App.tickBy`, `App.setBot` and the other functions behind the hooks of H.2.)

### D.2 What each module may touch

| Module | Reads | Writes | Never |
|---|---|---|---|
| `Sim` | the input vector, `state`, `CONFIG`, `RNG` | `state` (it is the only writer) | DOM, canvas, audio, timers, clock, `Math.random` |
| `Bot` | `state`, `CONFIG`, its own bot object | its bot object | `state` |
| `Audio` | `state`, events, `CONFIG` | its own voices | `state`, canvas |
| `Input` | DOM events, `CONFIG`, `Hud.pointerDown…` | its own vector / joystick | `state` |
| `View` / `Render` | `state`, events, `CONFIG`, `Sprites`, `Input.joystick` (not needed), `Fx.burst` | the canvas, its view-model | `state`, `state.rng` |
| `Fx` | `state`, events, `CONFIG`, `View` (transforms, anchors, stack positions), `Sprites` | the canvas (only inside `Fx.draw`), its particles; may call `View.shake`, `View.punch`, `Audio.play` | `state`, `state.rng`; drawing over pads or the HUD |
| `Hud` | `state`, events, `CONFIG`, `View`, `Input` (joystick, idle time), `Audio.isMuted()`, `Sprites` | the canvas (only inside its three draw hooks); may call `Audio.toggleMute()`, `Audio.play('uiTap')`, `App.restart()` | `state` |
| `Save` | `Sim.toSave(state)`, `Audio.isMuted()`, `localStorage` | `localStorage` (one key) | `state` |
| `Debug` | everything | `window.__game`, the error banner; `state` ONLY through `Sim.grant`, `Sim.stress` | |

### D.3 `FTS.Sim` — `src/sim.js`

| Function | Contract |
|---|---|
| `Sim.create({ seed, save }) → state` | New game. `seed` defaults to `sim.defaultSeed`. Deterministic: same seed → same state, however many games this module instance has created before (no module-level state, A.2). `save`: the object of `toSave` (B.4 "Saving"). |
| `Sim.step(state, input) → events` | Advance exactly one step (1/60 s). `input` = `{ x, y }`, length 0..1 (longer is normalised), `y` down. Clears `state.events`, increments `state.step`, applies every rule, returns `state.events`. |
| `Sim.computeEff(levels) → eff` | Section B.2. Final. |
| `Sim.check(state) → string[]` | Conservation and sanity problems (empty = fine), list in H.4. Final; extend it if you add state. Runs after every step in the headless test and in `?debug=1`. |
| `Sim.stats(state) → object` | Section H.3. Final (reads `state.stats` and `state.tally`). |
| `Sim.grant(state, coins) → balance` | Debug: adds to the balance and to `tally.coinsGranted`. Final. |
| `Sim.stress(state) → state` | Performance test: every purchase bought, fruit out at the ground cap, 60 coin objects, full stand, full queues, every cat hired with a full stack, player stack full; `check()` must stay clean (raise `tally.produced` for the fruit it invents, set `tally.coinsSpent` to the sum of all purchase costs and balance the coin equation with `coinsGranted`; hauler claims, `customersAlive` and the queues must be consistent, H.4). |
| `Sim.toSave(state) → object` | Section B.4 "Saving" (working first version; the sim agent owns it together with `create({ save })`). |
| `Sim.STUB` | `true` while the rules are missing. Set it to `false` (or delete it) when they exist: the headless test skips the playthroughs while it is true. |

### D.4 `FTS.Bot` — `src/bot.js`

| Function | Contract |
|---|---|
| `Bot.create({ careless, seed }) → bot` | Plain-data bot memory: `{ careless, rng, target: { kind, x, y, pad }, idleUntil, … }`. `bot.rng = FTS.RNG.create(seed)`. Callers pass THE GAME'S SEED (the headless test and `App.setBot` both do), so `?seed=N&bot=1` or `?seed=N&bot=careless` replays seed N of the headless test step for step. The focused bot never draws from `bot.rng`; only the careless bot's pauses do. No module-level state (A.2). |
| `Bot.move(bot, state, out) → out` | Writes the movement vector `out.x, out.y` (length 0..1) for this step. Reads `state`, never writes it. Decision order of GDD §16: affordable cheapest open pad → coin mat (if coins there would make that pad affordable, or no pad has opened yet) → delivery zone (stack full) → spin spot (tree ready for a pull) → nearest ground fruit (none: spin spot). It should deliver a partial stack when no ground fruit is left and the tree is busy, and stand on the pad until the purchase applies. `careless: true`: stands still 35 % of the time (in stretches of a few seconds, from `bot.rng`) and otherwise plays the same. |
| `Bot.STUB` | as `Sim.STUB`. |

### D.5 `FTS.Sprites` — `src/sprites.js` (final)

See section E.3 for the full description. In short: `register(name, draw, opts)`, `setScale(ppu, dpr)`, `draw(ctx, name, x, y, opts)`, `paint(g, name, x, y, k, variant)` (bake time: another sprite's art inside yours), `drawShadow(ctx, x, y, widthU, alpha, unit)`, `has`, `info`, `list`, `manifest(name)`, `get(name, variant, level)`, `prewarm(budgetMs)`, `invalidate()`, `cacheStats()`, `registerPlaceholders(owner)`; data `MANIFEST`, `STYLE` (incl. `STYLE.ring`), `PAL`, `art`, `ppu`, `dpr`, `missing`, `placeholders`.

### D.6 `FTS.Audio` — `src/audio.js`

| Function | Contract |
|---|---|
| `Audio.init()` | Prepare tables. Must NOT create the `AudioContext` (no gesture yet). |
| `Audio.unlock()` | Called by input on every `pointerup`, `touchend`, `click`, `keydown`: create the context the first time, `resume()` it whenever it is not running. Cheap when already running. |
| `Audio.contextState() → 'none' or 'suspended' or 'running'` | For acceptance test 11. |
| `Audio.onEvents(state, events)` | Once per sim step: the event → sound mapping of section G. No sound while muted, suspended, or before unlock; never queue. |
| `Audio.play(name, opts)` | A presentation-timed sound. `opts`: `{ pitch (semitones), step (ladder position), vol (0..1), quiet (bool: cat / customer volume) }`. Unknown names are ignored. |
| `Audio.setMuted(bool)`, `toggleMute() → muted`, `isMuted()` | One mute state. Muting silences immediately (master gain to 0). |
| `Audio.suspend()`, `Audio.resume()` | Tab hidden / shown. |
| `Audio.stopAll()` | Restart / hard sync: stop every voice, reset ladders and ducking, `peakVoices = 0`. |
| `Audio.voiceCount()`, `Audio.peakVoices` | Voices sounding now / the maximum since the last `stopAll()`. Never above `audio.maxVoices`. |
| `Audio.selfTest() → Promise<{ ok, results: [{ name, peak, rms, ok }], stormPeak }>` | Renders every name of `Audio.NAMES` through an `OfflineAudioContext`; a sound is ok when it is non-silent and its peak is below 1.0. Then the **voice storm**: the REAL voice allocator (the code `onEvents` uses), pointed at an `OfflineAudioContext`, is fed one Jackpot at full caps inside 0.5 s of context time, with events built by `FTS.Demo.event`: `jackpot`, 36 × `fruitGrow`, 36 × `fruitLand`, 24 × `fruitCollect`, 10 × `fruitUnload`, 2 × `sale`, one `coinsCollect` with 60 coins, `upgrade`. `stormPeak` = the highest number of voices sounding at once. `ok` also requires `stormPeak ≤ audio.maxVoices`. A **voice** = one scheduled source node (oscillator or buffer source), counted from the moment it is scheduled until its stop time; `voiceCount()` and `peakVoices` count the same way. Must work before any user gesture and in a hidden tab (acceptance test 11 cannot rely on a running `AudioContext`). |
| `Audio.NAMES` | The sound names of section G. |

Nothing in audio may throw when Web Audio is missing or blocked: the game then simply runs silent.

### D.7 `FTS.Input` — `src/input.js`

| Member | Contract |
|---|---|
| `Input.init(canvas)` | Install Pointer Event listeners on the canvas (with pointer capture) and key listeners on `window`. |
| `Input.vector(out) → out` | The movement vector now: `{ x, y }`, length 0..1, `y` down. Joystick: 0 inside `input.deadZone` px, 1 at `input.fullSpeed` px, linear between. Keyboard: `input.keys`, diagonals normalised. Joystick and keyboard add, then clamp to length 1. Nothing ever disables it: the game keeps running under the end card and the player can always move. |
| `Input.update(dt)` | Once per frame (real seconds): maintains `idleTime` and `moveTime`. |
| `Input.clear()` | Drop every held key and pointer (blur, tab hidden, pointer cancel, lost capture, restart). |
| `Input.joystick` | `{ active, baseX, baseY, knobX, knobY }` in CSS px, for hud.js to draw. The knob is clamped to `input.fullSpeed` px from the base. |
| `Input.idleTime`, `Input.moveTime`, `Input.everMoved` | Seconds since the last non-zero vector; seconds of continuous movement; ever moved. For the move hint. |
| `Input.finePointer` | `matchMedia('(pointer: fine)').matches` — show the arrow-key glyphs. |

**Synthetic events must steer exactly like real ones** (acceptance test 5 is driven by `canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId, clientX, clientY, bubbles: true }))` and by synthetic `KeyboardEvent`s on `window`): every `setPointerCapture` / `releasePointerCapture` call sits in its own `try / catch` (they throw `NotFoundError` for a pointer id the browser does not know), and nothing depends on `gotpointercapture`, `lostpointercapture` arriving, `event.isTrusted`, `isPrimary` or `pointerType`. Read positions from `clientX / clientY` minus the canvas rectangle.

Pointer routing: on `pointerdown` call `FTS.Hud.pointerDown(x, y, pointerId)` FIRST (canvas-relative CSS px). If it returns `true` the pointer belongs to the HUD: forward that pointer's `pointermove` / `pointerup` / `pointercancel` to `Hud.pointerMove` / `pointerUp` / `pointerCancel` and never steer with it. Otherwise, if no pointer is steering yet, it becomes the joystick (base under the finger); further pointers are ignored. Keys: `KeyM` → `FTS.Audio.toggleMute()`. `preventDefault()` on the game keys (arrows, WASD, Space), on `contextmenu`, and on touch gestures so the page and an itch.io host page never scroll or zoom. Focus the canvas on `pointerdown` (keyboard control after one click in an iframe). Call `FTS.Audio.unlock()` on every `pointerup`, `touchend`, `click`, `keydown`.

### D.8 `FTS.View` — `src/view.js` (camera implemented; API final)

| Member | Contract |
|---|---|
| `View.w, h, dpr, safe, portrait, avail` | Canvas size in CSS px, backing scale, safe-area insets, `h > w`, the CSS-px rectangle the world is fitted into. |
| `View.cam` | `{ ppu, x, y, follow, shakeX, shakeY }` — CSS px per u, world point at the centre of `avail`, follow mode, shake offset in px. |
| `View.ox, View.oy` | CSS px of world (0, 0) this frame, shake included. |
| `View.time`, `View.alpha`, `View.reducedMotion` | Presentation clock (game seconds), interpolation factor, `prefers-reduced-motion`. |
| `View.init(canvas)`, `resize(w, h, dpr, safe)`, `reset(state)`, `onEvents(state, events)`, `update(state, dt, alpha)` | Lifecycle (D.1). `reset` rebuilds the whole view-model from the state without animations. |
| `View.sx(x)`, `View.sy(y, z)`, `View.toScreen(x, y, z, out)`, `View.toWorld(px, py, out)`, `View.visibleWorld(out)` | Transforms between world u and CSS px. |
| `View.actorPos(state, who, out) → { x, y }` | Interpolated ground position of the player (`0`) or a cat (id). |
| `View.customerPos(state, id, out) → { x, y }` or `null` | Interpolated ground position of a customer. |
| `View.stackSlot(state, who, index, out) → { x, y, z }` | Where stack slot `index` of a carrier is drawn NOW, sway included (`index = stack.length` → the next free slot; `−1` → the top fruit). |
| `View.stackTop(state, who, out)` | Shorthand for the top fruit. |
| `View.anchor(state, name, out) → { x, y, z }` | Named points in world draw space: `reel0..2`, `machine`, `leverKnob`, `canopy`, `treeTop`, `treeBase`, `stand`, `counter0`, `counter1`, `mat`, `catHouseDoor`, `spinSpot`, `delivery`, `pad0..pad13`. Unknown name → `null`. |
| `View.padVis(state, i, out) → { shown, scale, lift }` | How pad `i` is shown now: `shown` 0 (under ground) .. 1 (fully up), `scale` (pop / bounce), `lift` in u. hud.js multiplies its label alpha by `shown` and moves it by `lift`. |
| `View.shake(px, seconds) → bool` | Request a camera shake. The view enforces the comfort limits (`camera.shakeMaxPx`, `shakeMaxTime`, once per `shakeMinGap`, never with reduced motion) and returns whether it was accepted. |
| `View.punch(target, amount, seconds)` | One squash-and-stretch pulse of a scene object: `'tree'`, `'machine'`, `'stand'`, `'catHouse'`, `'player'`, `'pad<i>'`, `amount` 0..1. |

### D.9 `FTS.Render` — `src/render.js`

`Render.init(canvas, ctx)` · `Render.invalidate()` (the cached background must be rebuilt: resize, or a purchase changed ground markings) · `Render.reset(state)` · `Render.draw(ctx, state, alpha)` — draws one complete frame in the layer order of F.1 and calls the hooks of fx, hud and debug. `draw` must not depend on `requestAnimationFrame` or on being called once per frame (it is called 4 times per frame in the stress test and once by `__game.frame()`): all animation state advances in `View.update`, never in `draw`.

Hooks and canvas state: `Render.draw` calls every hook of another module (`Hud.drawGround`, `Fx.draw` × 2, `Hud.drawWorld`, `Hud.drawScreen`, `Debug.draw`) between `ctx.save()` and `ctx.restore()` (the stub has the wrapper `hook()`: keep it). A hook therefore starts with the frame's base state (transform = `dpr` scale, `globalAlpha` 1, `source-over`, no clip) and whatever it leaves behind cannot leak into the next layer. Inside its own drawing every module still restores what it changes: a `globalAlpha` or `globalCompositeOperation = 'lighter'` forgotten between two of its own sprites is its own bug.

### D.10 `FTS.Fx` — `src/fx.js`

| Function | Contract |
|---|---|
| `Fx.init()`, `resize(w, h)`, `reset(state)`, `onEvents(state, events)`, `update(state, dt)` | Lifecycle. `reset` drops every particle and running celebration. |
| `Fx.draw(ctx, state, layer)` | `layer` = `'ground'` (dust, landing rings: drawn under shadows and bodies) or `'air'` (particles, celebrations, discovery pop: over flying fruit, under pad labels and HUD). CSS px; use `View.toScreen`. |
| `Fx.burst(kind, x, y, z, opts)` | Cosmetic burst other presentation code may ask for. `kind`: `'dust'`, `'pop'`, `'sparkle'`, `'leaves'`, `'confetti'`, `'coinGlint'`, `'hearts'`; world u; `opts`: `{ n, color, power }`. Unknown kinds are ignored. |
| `Fx.count() → n` | Live particles (never above `perf.maxParticles`; half with reduced motion). |
| `Fx.stressFill()` | Fill the particle pool to the cap (performance test). |

Fx owns exactly one thing that no event announces (C.2): the Speedy Boots dust trail (in `Fx.update`: while `state.eff.boots && state.player.moving`, a `dust` burst at the player's feet every 0.12 s). It does NOT draw the machine lights (view) and never draws coin sprites for a sale (the coin objects are the view's).

### D.11 `FTS.Hud` — `src/hud.js`

| Function | Contract |
|---|---|
| `Hud.init(canvas)`, `resize(w, h, safe)`, `reset(state)`, `onEvents(state, events)`, `update(state, dt)` | Lifecycle. `dt` is real seconds (restart hold ring, hint timers). |
| `Hud.drawGround(ctx, state)` | Under everything that stands: guide ground ring, pulse ring of a newly opened pad. |
| `Hud.drawWorld(ctx, state)` | Over particles: pad price, balance ÷ price ring, dwell ring (the pad face below); guide arrow. |
| `Hud.drawScreen(ctx, state)` | Screen space: balance, mute button, restart button with hold ring, move hint (`icon_thumb` faded to a ghost, `icon_keys`), joystick (`joy_base`, `joy_knob` drawn with `unit = input.fullSpeed` px at `Input.joystick`), end card. |
| `Hud.pointerDown(x, y, id) → bool`, `pointerMove(x, y, id)`, `pointerUp(x, y, id)`, `pointerCancel(id)` | Pointer routing from input (D.7). Buttons are at least `hud.button` px and win over the joystick. Restart needs a `hud.restartHold` s hold, then calls `FTS.App.restart()`. While the end card is open its two buttons (keep playing, restart) are hit-tested first; a press anywhere else is NOT taken (it becomes the joystick). |
| `Hud.balancePos(out) → { x, y }` | Screen position of the balance read-out. |
| `Hud.cardOpen` | The end card is showing. It opens ONLY on the `finaleCard` event and closes on "keep playing"; `Hud.reset(state)` ALWAYS closes it (restart, `__game.advance`, a loaded finished game: B.4 "Saving"). It never disables input. |

**The pad face** is shared by three owners; the numbers are `CONFIG.look.pad`, the ring look is `FTS.Sprites.STYLE.ring`:

| Part | Owner | Where (pad at ground `(x, y)`; `lift`, `scale`, `shown` from `View.padVis`) |
|---|---|---|
| plate `pad` (`on` / `off`) | render, layer 1 | anchor at `(x, y − lift)`, scale `scale` |
| icon `padicon_<id>` | render, layer 1 | centre at `(x, y + iconDy − lift)` (iconDy −0.2: the upper part), scale `iconScale × scale` (0.8) |
| `pad_check` on a sinking / sunk pad | render, layer 1 | plate centre |
| price number (`FTS.util.fmt(cost)`) | hud, layer 8 | centre at `(x, y + priceDy − lift)` (priceDy +0.33: the plate's lower third, which the artist keeps plain); alpha × `shown` |
| balance ÷ price ring | hud, layer 8 | circle of radius `ringR` (0.66, just outside the plate) around `(x, y − lift)`: track `STYLE.ring.track`, arc `min(1, balance / cost)` in `STYLE.ring.fill`, complete ring in `STYLE.ring.full`; width `STYLE.ring.w` u |
| dwell ring | hud, layer 8 | radius `dwellR` (0.5, inside the plate), arc `pad.dwell / steps(padRules.dwell)`, `STYLE.ring.full` |

The capacity ring at the player's feet (render, layer 1; radius `look.capRing.r`, arc `stack.length / eff.stackCap`) and the restart hold ring (hud) use `STYLE.ring` too, so every progress ring in the game is one design.

### D.12 `FTS.Save` — `src/save.js`

`Save.load() → object or null` · `Save.save(state)` · `Save.wipe()` · `Save.update(state, dt)` (autosave every `save.interval` s). One key (`save.key`), value = `JSON.stringify({ …Sim.toSave(state), mute })`. Every storage access in `try/catch`. No load and no save while `FTS.App.debugRun`.

### D.13 `FTS.Debug` — `src/debug.js`

`Debug.flags` (`{ seed, speed, bot, careless, debug, demo, any }`, parsed at load) · `Debug.init(app)` · `Debug.showError(message)` · `Debug.onStep(state, events)` (runs `Sim.check` every step when `?debug=1`) · `Debug.frameTick(tMs)` / `Debug.frameStats(n)` · `Debug.draw(ctx, state)` (last layer). The hooks: section H.

### D.14 `FTS.Demo` — `src/demo.js` (final; a development fixture)

`Demo.fill(state) → state` overwrites a fresh state with a busy made-up scene at 7:00 (17 purchases, 5 cats in different states, a spin in its growing beat, fruit in every state, a stocked stand, customers in every state, coins on the mat). It is written only with documented fields and passes `Sim.check`. `Demo.event(name, state, overrides) → event` builds one valid sample of any event. Reach them with `index.html?demo=1` (sim frozen), `__game.demo()` and `__game.emit(name, overrides)`. Use them to build and check render, fx, hud and audio before the real rules exist.

---

## E. Sprites

### E.1 House style (three artists, ONE look)

GDD §13: flat fills, a darker outline, simple two-tone shading, a soft ground shadow under everything that moves. This is the final look. The shared constants are `FTS.Sprites.STYLE` and `FTS.Sprites.PAL`; the shared drawing helpers are `FTS.Sprites.art`. Use them instead of inventing near-duplicates.

1. **Outline: do not draw it yourself.** Every gameplay sprite (manifest column "outline" = yes) gets the same baked silhouette outline from the registry: colour `STYLE.outline` (`#3b2a1e`, warm dark brown), width `STYLE.outlineW` (0.04 u, never under 1 device px). You draw only fills. Scenery, ground markings, glows and particles (outline = no) get none: "gameplay objects are outlined, scenery is not and has lower contrast". **An outlined sprite is painted fully opaque.** The outline is the sprite's own silhouette drawn underneath in the outline colour, so a translucent fill lets that dark copy show through and the whole shape turns muddy brown. Anything that must look translucent (the ghost thumb of the move hint, the joystick knob, a HUD panel) is drawn opaque and faded by its owner at draw time with `opts.alpha`; `PAL.ui.panel` is an opaque colour for that reason. Only sprites with outline = no (glows, shadows, `joy_base`, particles) may contain translucent pixels.
2. **Fills are flat.** No gradients except soft glows (`art.soft`) in fx / halo / shadow sprites.
3. **Two tones.** Light comes from the upper left. Every volume is its base colour plus ONE darker crescent on the lower right: `art.shaded(g, pathFn, baseColor)` does exactly that (shade colour = `art.shade(base)`, base darkened 17 % toward a warm dark). No third tone.
4. **One highlight** on round, glossy things (fruit, coins, knobs): `art.shine(g, cx, cy, rx, ry, rot)`, a small white blob at 40 % in the upper left. Matte things (wood, cloth, fur) get none.
5. **Interior lines** (creases, seams, mouths, segment lines): `art.line` / `art.curve` with `STYLE.line` (outline colour at 60 %) and `STYLE.lineW` (0.03 u). Keep them few; at 30 px per u a fruit is 18 px wide.
6. **Shapes are round and chunky**, slightly squashed, big heads, tiny limbs. Prefer `art.blob(g, points)` (smooth closed curve through points) for organic shapes. No detail smaller than 0.05 u.
7. **Colours**: saturated and warm for gameplay objects, from `PAL` where one fits. Scenery colours go through `art.scenery(color)` (mixed 28 % toward the grass), no outline, no highlight.
8. **Ground shadow**: never drawn inside a moving sprite. The renderer stamps the shared `shadow` sprite on the ground layer. Static props (tree trunk, stand, cat house, signboard) bake theirs with the `shadow` option of `register`.
9. **Rarity is never colour alone** (GDD §7): fruit keep their natural colours; rarity shows as pips (`sym_frame`, `pips`), twinkle (Rare), halo (Epic), halo + motes (Legendary).
10. **No text, emoji or font glyphs as art.** Numbers are drawn by hud.js with `STYLE.font`. (The placeholder sprites carry labels; real art must not.)
11. Everything faces the camera. Characters and anything directional face **screen-right**; the renderer flips.
12. Draw inside your box. The cache adds a small margin (`pad`) for the outline; if something must overshoot the box (a leaf tip, a glow), pass a larger `pad` in the `register` options rather than changing the box.
13. **Never redraw another artist's motif: stamp it.** A pad icon with a cat on it, the basket of fruit on the end card, a customer's full basket, the fruit on the signboard: the cat, the fruit, the basket already exist as somebody's sprite, and a second hand-drawn version would not match. Inside your draw function use
    - `SP.paint(g, name, x, y, k, variant)`: runs the OWNER'S draw function with its anchor at `(x, y)` of your unit space, scaled by `k`, without its outline. Your sprite's own bake then puts one outline around the whole picture. Use this when the motif is part of your shape (the cat on a pad icon).
    - `SP.draw(g, name, x, y, { unit: k, variant })`: stamps the owner's finished sprite INCLUDING its outline (at bake time `g` is in u, so `unit: k` draws it at `k` times its normal size). Use this for separate objects lying in your picture (fruit heaped in a basket).

    Both are resolved when YOUR sprite is baked (lazily, at first use), so they always show the owner's final art regardless of file order, and a re-registered sprite is picked up after `SP.invalidate()`. The manifest names the source for every sprite this applies to ("= the stamped …"). Do not stamp a sprite into itself.

### E.2 Character animation convention

Characters are whole-frame sprites (no separate limbs). The renderer picks the frame; everything else is a draw-time transform.

| Aspect | How it is expressed |
|---|---|
| name | `<who>_<pose>_<facing>`: who = `player`, `cat`, `cust`; pose = `idle`, `walk1`, `walk2`, `carry`, `cwalk1`, `cwalk2` (customers: `idle`, `walk1`, `walk2` only); facing = `f` (seen from the front) or `b` (seen from behind) |
| facing | art faces screen-right. Flip (`opts.flip`) when `faceX < 0`. Use `_b` when the character moves away from the camera (`faceY < −0.3`), else `_f`. Standing still keeps the last facing; a customer on a queue slot uses `_b` on slot 0 (looking at the stand) and `_f` otherwise |
| walking | alternate `walk1` / `walk2` every `look.walkFrame` s while `moving`; the renderer adds a small bob (z) and lean |
| carrying | when the carrier's stack is not empty use `carry`, `cwalk1`, `cwalk2` (arms up). The player's `basket` sprite (variant by `eff.basketLevel`) sits with its anchor at `look.attach.player.stackBase` above the feet; the stack starts inside it. Cats hold the stack directly at `look.attach.cat.stackBase` |
| idle | `idle` frame with a slow breathing squash (`sy` ±2 %) |
| cat variants | coat names of `cats.coats`, plus `<coat>_pack` for the four hauler coats once `eff.backpacks` (the backpack is part of the art) |
| player variants | `base`, `boots` (`eff.boots`) |
| customer variants | `a`..`f` = `customer.look` 0..5 (different clothes, hair, hats, skin) |
| sitting | `cat_sit`: Lever Cat and Cashier Cat at their posts; haulers in state `wait` use `cat_carry_f`. The Lever Cat sits ON the `stool`: stool anchored at `cats.leverPost` on the ground, the cat drawn at the same ground point with height `z = look.attach.stool.seat` (0.45 u, the stool's seat top), no shadow of its own, depth key just above the stool's. The Cashier Cat sits on the ground at `cats.cashierPost`, beside the `till` |
| lever pull | `cat_pull` while the Lever Cat's state is `pull` (a spin it started itself; from that `leverPull` until `leverEndStep`). The post is south-west of the lever pivot and the lever swings down to the EAST, so the art is used as drawn, never flipped: the cat faces screen-right and its raised paw is at `look.attach.leverCat.paw` (x +0.25, z 0.88 from the feet, inside the `cat_pull` box). The renderer draws a short rope from the paw (ground point `leverPost`, height `seat + paw.z`, x + `paw.x`) to the lever knob, so the pull reads at any lever angle |
| sweep | `cat_sweep` while the cashier's state is `sweep` |
| napping | `cat_nap` + the `zzz` sprite floating above (renderer animates it) |
| cheering | `player_cheer`, `cat_cheer`, `cust_cheer` with a renderer hop (z) during the finale and, for the player, 0.4 s after a purchase |
| customer basket | `cust_basket` at `look.attach.customer.basket` (mirror x when flipped): variant `s` / `m` / `l` by `eff.standSize`, `_full` when the customer's basket holds fruit |
| thought bubble | `bubble` at `look.attach.customer.bubble` over a customer who waits on slot 0 while the stock is empty; the renderer draws any unlocked `sym_<fruit>` inside it at half size, at (+0.27, −0.50) u from the bubble's anchor |

Anchor of every character frame: the point between the feet, (0.5, 0.95) of the box. All frames of one character keep the feet and the head at the same place in the box so that swapping frames never jitters. Stack base heights (`look.attach`): player 1.38 u, cat 1.02 u above the feet; the top of the head must be just under that.

### E.3 The registry (`FTS.Sprites`, final)

```js
var SP = FTS.Sprites, A = SP.art, PAL = SP.PAL, ST = SP.STYLE;

SP.register('fruit_apple', function (g, variant, def) {
  // g: 2D context, already scaled so that 1 = 1 u; origin = top-left of the box (def.w × def.h)
  A.shaded(g, function (g) { A.circle(g, def.w / 2, def.h / 2 + 0.02, 0.27); }, '#e23d3d');
  A.shine(g, 0.22, 0.21, 0.07, 0.045, -0.6);
});
```

- `register(name, draw, opts)`: size, anchor, variants and outline come from the manifest. `opts` may add `{ pad (u), outlineW (u), glow: { color, r (u), strength 1..3 }, shadow: { rx, ry, dy (u), alpha } }`, and for names outside the manifest `{ w, h, ax, ay, variants, outline }`. `draw(g, variant, def)` is called once per variant and scale, never per frame. It may use anything of Canvas 2D, including gradients and `shadowBlur`, because it runs only at bake time.
- Registering a name again replaces it (that is how artists replace the placeholders). `registerPlaceholders(owner)` fills every manifest name of an owner that has no art yet; the stub files call it. Keep that call at the END of your file while you work: names you have not drawn yet stay as labelled placeholders instead of breaking the renderer. `SP.placeholders` lists what is left.
- Private helper sprites are allowed under any name that is not in the manifest (give `w`, `h`); the renderer never asks for them.
- Cache: one canvas per (name, variant) at `min(ppu × dpr, 160)` pixels per u, built lazily on first draw. The cap bounds memory on very large screens (a 2560 × 1440 window at dpr 2 would otherwise bake at 205 px/u, about 110 MB of canvases; capped it is 1.28× upscaled and about 67 MB). `hq` entries are 2× / 4× that but never larger than 1024 px on a side. Dropped canvases are released at once (width and height set to 0), not left to the garbage collector.
- `setScale(ppu, dpr)` takes effect immediately for SIZES (a sprite baked at the old scale is drawn at the right size, slightly soft), but the cache is only re-baked once the scale has been stable for 150 ms: dragging a window edge does not re-bake the whole scene on every resize event. `invalidate()` drops everything at once (the contact sheet calls it after `setScale`). `prewarm(budgetMs)` builds missing entries within a time budget and returns how many are left (1 while the scale is still settling); `main.js` calls it once per frame after a resize until it returns 0.
- `paint(g, name, x, y, k, variant)`: bake-time composition, see E.1 rule 13.
- `STYLE.ring = { track, fill, full, w }`: the look of every progress ring drawn with canvas arcs (D.11).
- `draw(ctx, name, x, y, opts)` puts the sprite's anchor at `(x, y)` (ctx units = CSS px). `opts`: `variant`, `scale`, `sx` / `sy` (squash and stretch), `rot` (radians, clockwise), `flip`, `alpha`, `unit` (CSS px per u; default = world scale `SP.ppu`; HUD passes the pixel size it wants for 1 u), `hq` (use a 2× / 4× cache entry when drawn much larger than world scale: discovery pop, end card; never for crowds). Without rotation, flip or squash it is a single `drawImage`, snapped to device pixels at world scale.
- An unknown name draws a magenta diamond and is recorded in `SP.missing` (shown by `?debug=1` and reported by `__game.check()`), so a typo never crashes and never goes unnoticed. A draw function that throws is recorded the same way.
- `drawShadow(ctx, x, y, widthU, alpha, unit)` stamps the shared ground shadow (no allocation: safe in the hot loop).
- `art` helpers — colour: `mix(a, b, t)`, `shade(c, amt)`, `tint(c, amt)`, `alpha(c, a)`, `scenery(c)`; paths (each begins a new path): `circle`, `ellipse`, `rrect`, `poly(pts)`, `blob(pts, tension)`, `star`, `leaf`; fills and lines: `flat(g, pathFn, color)`, `shaded(g, pathFn, color, opts)`, `shine`, `line(g, pts, color, w)`, `curve(g, a, c, b, color, w)`, `stroke(g, pathFn, color, w)`, `soft(g, cx, cy, rx, ry, color, alpha)` (radial glow), `eye(g, cx, cy, r)`.

Check your work on `test/sprites.html`: every sprite and variant in a labelled grid at a chosen px-per-u, greyscale toggle, boxes and anchors, "placeholders only", and the fruit sheet (`?mode=fruits`). In-game scales: 32.5 px/u on a 390 px phone, 27.9 on 844 × 390, 51.4 on 1280 × 720.

### E.4 The manifest — every sprite name the renderer may request

Generated from `FTS.Sprites.MANIFEST`. Size in u; anchor as a fraction of the box (0.5, 1 = bottom centre). The renderer uses ONLY these names; an artist delivers ALL names of their file.

<!--MANIFEST-->

**`sprites.js`** (1 names)

| Name | Size (u) | Anchor | Outline | Variants | What it is |
|---|---|---|---|---|---|
| `shadow` | 1 × 0.5 | 0.5, 0.5 | no | — | soft ground shadow ellipse; stamp it under everything that moves, scaled to the object width |

**`sprites_fruit.js`** (39 names)

| Name | Size (u) | Anchor | Outline | Variants | What it is |
|---|---|---|---|---|---|
| `fruit_apple` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Apple (common): red, rounded. Ground / stack / flight version |
| `fruit_pear` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Pear (common): light green, teardrop-shaped. Ground / stack / flight version |
| `fruit_orange` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Orange (common): bright orange, spherical. Ground / stack / flight version |
| `fruit_plum` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Plum (common): deep purple, oval. Ground / stack / flight version |
| `fruit_lemon` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Lemon (common): bright yellow, pointed oval. Ground / stack / flight version |
| `fruit_peach` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Peach (uncommon): pink-orange, visible crease. Ground / stack / flight version |
| `fruit_mango` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Mango (uncommon): golden yellow, asymmetrical. Ground / stack / flight version |
| `fruit_avocado` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Avocado (uncommon): dark green, textured. Ground / stack / flight version |
| `fruit_pomegranate` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Pomegranate (rare): crimson, distinctive crown. Ground / stack / flight version |
| `fruit_persimmon` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Persimmon (rare): orange, large green calyx. Ground / stack / flight version |
| `fruit_fig` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Fig (rare): purple, bulb-shaped. Ground / stack / flight version |
| `fruit_starfruit` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Starfruit (epic): yellow, angular ridges. Ground / stack / flight version |
| `fruit_mangosteen` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Mangosteen (epic): dark purple, green crown. Ground / stack / flight version |
| `fruit_sugarApple` | 0.62 × 0.62 | 0.5, 0.5 | yes | — | Sugar Apple (epic): light green, segmented surface. Ground / stack / flight version |
| `fruit_durian` | 0.8 × 0.8 | 0.5, 0.5 | yes | — | Durian (legendary): yellow-green, sharp spikes. Ground / stack / flight version |
| `fruit_jackfruit` | 0.8 × 0.8 | 0.5, 0.5 | yes | — | Jackfruit (legendary): green, large elongated body. Ground / stack / flight version |
| `sym_apple` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Apple reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_pear` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Pear reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_orange` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Orange reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_plum` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Plum reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_lemon` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Lemon reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_peach` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Peach reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_mango` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Mango reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_avocado` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Avocado reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_pomegranate` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Pomegranate reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_persimmon` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Persimmon reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_fig` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Fig reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_starfruit` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Starfruit reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_mangosteen` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Mangosteen reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_sugarApple` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Sugar Apple reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_durian` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Durian reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_jackfruit` | 0.72 × 0.72 | 0.5, 0.5 | yes | — | Jackfruit reel symbol: same fruit, bolder and simpler, fills the cell (Legendary not enlarged) |
| `sym_frame` | 0.84 × 1 | 0.5, 0.5 | no | `common` `uncommon` `rare` `epic` `legendary` | reel cell background: light panel tinted with the rarity colour, 0-4 pips baked along the bottom edge |
| `sym_blur` | 0.84 × 1 | 0.5, 0.5 | no | — | vertical motion-blur streaks drawn over a reel while it spins fast |
| `pips` | 1 × 0.24 | 0.5, 0.5 | yes | `common` `uncommon` `rare` `epic` `legendary` | row of 0-4 rarity pips for the discovery pop (common draws nothing) |
| `rarity_twinkle` | 0.34 × 0.34 | 0.5, 0.5 | no | — | four-point white sparkle: Rare fruit twinkle on the ground and in stacks |
| `rarity_halo` | 1.2 × 1.2 | 0.5, 0.5 | no | `epic` `legendary` | soft round glow in the rarity colour, stamped under Epic and Legendary fruit |
| `rarity_mote` | 0.16 × 0.16 | 0.5, 0.5 | no | — | small golden mote that orbits Legendary fruit |
| `rarity_rays` | 3.2 × 3.2 | 0.5, 0.5 | no | `common` `uncommon` `rare` `epic` `legendary` | ray burst behind the discovery pop in the rarity colour (the renderer rotates it slowly) |

**`sprites_chars.js`** (41 names)

| Name | Size (u) | Anchor | Outline | Variants | What it is |
|---|---|---|---|---|---|
| `player_idle_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, standing, seen from the front |
| `player_walk1_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 1, seen from the front |
| `player_walk2_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 2, seen from the front |
| `player_carry_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, standing, arms up holding the stack, seen from the front |
| `player_cwalk1_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 1, arms up, seen from the front |
| `player_cwalk2_f` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 2, arms up, seen from the front |
| `player_idle_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, standing, seen from behind |
| `player_walk1_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 1, seen from behind |
| `player_walk2_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 2, seen from behind |
| `player_carry_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, standing, arms up holding the stack, seen from behind |
| `player_cwalk1_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 1, arms up, seen from behind |
| `player_cwalk2_b` | 1 × 1.45 | 0.5, 0.95 | yes | `base` `boots` | player, walk frame 2, arms up, seen from behind |
| `player_cheer` | 1 × 1.55 | 0.5, 0.95 | yes | `base` `boots` | player cheering, both arms up, front |
| `basket` | 0.9 × 0.45 | 0.5, 1 | yes | `s` `m` `l` | carrying basket on the player's head, the base of the stack; size by Bigger Basket level |
| `cat_idle_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), standing, seen from the front |
| `cat_walk1_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 1, seen from the front |
| `cat_walk2_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 2, seen from the front |
| `cat_carry_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), standing, arms up holding the stack, seen from the front |
| `cat_cwalk1_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 1, arms up, seen from the front |
| `cat_cwalk2_f` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 2, arms up, seen from the front |
| `cat_idle_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), standing, seen from behind |
| `cat_walk1_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 1, seen from behind |
| `cat_walk2_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 2, seen from behind |
| `cat_carry_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), standing, arms up holding the stack, seen from behind |
| `cat_cwalk1_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 1, arms up, seen from behind |
| `cat_cwalk2_b` | 0.9 × 1.1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat (upright worker), walk frame 2, arms up, seen from behind |
| `cat_sit` | 0.8 × 0.9 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat sitting upright, front (posts, waiting) |
| `cat_pull` | 0.9 × 1 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | sitting cat reaching one paw up-forward, i.e. up and to ITS RIGHT, to look.attach.leverCat.paw (Lever Cat pulling the lever; drawn unflipped) |
| `cat_sweep` | 0.9 × 0.9 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | sitting cat with both paws swept forward (Cashier Cat raking in coins) |
| `cat_nap` | 0.9 × 0.55 | 0.5, 0.9 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat curled up asleep |
| `cat_cheer` | 0.9 × 1.2 | 0.5, 0.95 | yes | `ginger` `grey` `tux` `cream` `calico` `siamese` `ginger_pack` `grey_pack` `tux_pack` `cream_pack` | cat cheering, paws up, front |
| `cust_idle_f` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, standing, seen from the front (one arm bent to hold the basket) |
| `cust_walk1_f` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, walk frame 1, seen from the front (one arm bent to hold the basket) |
| `cust_walk2_f` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, walk frame 2, seen from the front (one arm bent to hold the basket) |
| `cust_idle_b` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, standing, seen from behind (one arm bent to hold the basket) |
| `cust_walk1_b` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, walk frame 1, seen from behind (one arm bent to hold the basket) |
| `cust_walk2_b` | 0.95 × 1.45 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer, walk frame 2, seen from behind (one arm bent to hold the basket) |
| `cust_cheer` | 0.95 × 1.55 | 0.5, 0.95 | yes | `a` `b` `c` `d` `e` `f` | customer cheering, front |
| `cust_basket` | 0.5 × 0.42 | 0.5, 0.5 | yes | `s` `s_full` `m` `m_full` `l` `l_full` | customer shopping basket, empty or heaped with fruit; size by Bigger Stand level. The fruit of the _full variants are stamped fruit_* sprites (SP.draw with unit), never redrawn |
| `bubble` | 0.9 × 0.85 | 0.2, 1 | yes | — | empty thought bubble, painted opaque, tail at the anchor; the renderer draws a fruit symbol inside at (+0.27, -0.50) u from the anchor |
| `zzz` | 0.5 × 0.5 | 0.5, 1 | yes | — | three Z shapes drawn as paths, for napping cats |

**`sprites_world.js`** (30 names)

| Name | Size (u) | Anchor | Outline | Variants | What it is |
|---|---|---|---|---|---|
| `trunk` | 3.4 × 2.4 | 0.5, 1 | yes | `wood` `gold` | fat tree trunk with roots and a dark recess where the reel window is; anchored at the trunk base |
| `canopy_0` | 5.2 × 2.4 | 0.5, 1 | yes | — | leafy canopy, starting size; anchored bottom-centre on the trunk top |
| `canopy_1` | 5.8 × 2.5 | 0.5, 1 | yes | — | canopy after Bushier Tree 1 (one size bigger, bushier) |
| `canopy_2` | 6.4 × 2.6 | 0.5, 1 | yes | — | canopy after Bushier Tree 2 |
| `canopy_gold` | 7 × 2.7 | 0.5, 1 | yes | — | golden canopy of the finale (one more size, gold leaves) |
| `blossom` | 1.2 × 0.9 | 0.5, 0.5 | yes | `uncommon` `rare` `epic` `legendary` | blossoming branch added by each New Fruits level, flowers in the rarity colour |
| `machine` | 3 × 1.3 | 0.5, 0.5 | yes | `l0` `l1` `l2` `l3` | slot machine frame with three TRANSPARENT openings exactly over the reel cells; shinier per Oiled Reels level. Its rim carries the 14 bulbs: keep the points layout.tree.lightPos (0.08 u inside the outer edge) free of detail |
| `lever` | 0.4 × 1.3 | 0.5, 0.846 | yes | — | lever arm with a round knob, drawn pointing straight up from its pivot; hub at the anchor, knob CENTRE exactly layout.tree.lever.length (0.9 u) above the anchor = 0.2 u below the box top; the renderer rotates it |
| `machine_light` | 0.2 × 0.2 | 0.5, 0.5 | no | `off` `on` | small bulb on the machine frame rim, drawn by the renderer at layout.tree.lightPos; "on" has a baked glow |
| `clover` | 0.55 × 0.55 | 0.5, 0.5 | yes | — | four-leaf clover emblem, a crest on top of the machine above the top-middle bulb (Lucky Clover) |
| `stool` | 0.6 × 0.5 | 0.5, 1 | yes | — | small wooden stool for the Lever Cat; seat top exactly look.attach.stool.seat (0.45 u) above the anchor |
| `stand_0` | 3.4 × 1.5 | 0.5, 1 | yes | — | fruit stand, starting size: low open market table seen from the road side, no roof; crates are drawn on top by the renderer |
| `stand_1` | 4.2 × 1.5 | 0.5, 1 | yes | — | fruit stand after Bigger Stand 1 (wider) |
| `stand_2` | 5 × 1.8 | 0.5, 1 | yes | — | fruit stand after Bigger Stand 2 (widest, two tiers) |
| `crate_back` | 0.8 × 0.55 | 0.5, 0.5 | yes | — | wooden crate: back wall and inside (drawn before the fruit in it) |
| `crate_front` | 0.8 × 0.55 | 0.5, 0.5 | yes | — | wooden crate: front lip only, rest transparent (drawn over the fruit in it) |
| `counter` | 1 × 0.85 | 0.5, 1 | yes | — | sales counter desk with a till, sticking out of the stand toward the road |
| `till` | 0.7 × 0.6 | 0.5, 1 | yes | — | cash till with an open coin drawer: the Cashier Cat sits beside it (drawn at layout.cats.till once the cat is hired) |
| `signboard` | 1.1 × 2 | 0.5, 1 | yes | — | roadside sign on a post showing a big fruit: the stamped sym_apple (Signboard upgrade) |
| `bunting` | 1 × 0.45 | 0, 0 | yes | — | one tileable 1 u length of string with coloured pennants; draw the string 0.1 u past both box ends so the baked outline does not cap it at the seams |
| `cat_house` | 2.2 × 1.9 | 0.5, 1 | yes | — | little cat house with a round door and ears on the roof |
| `coin_mat` | 1.7 × 1.6 | 0.5, 0.5 | yes | — | woven mat seen from above where coins land (covers the mat rectangle) |
| `spin_spot` | 1.6 × 1.6 | 0.5, 0.5 | no | `idle` `active` | ground ring of radius 0.7 u with footprints: the spin spot |
| `delivery_mark` | 4 × 1 | 0.5, 0.5 | no | — | ground marking of the delivery zone (covers exactly layout.stand.delivery): dashed rounded rectangle with chevrons pointing down to the stand |
| `bush` | 1.2 × 0.9 | 0.5, 1 | no | `a` `b` | scenery bush (no outline, low contrast) |
| `flower` | 0.3 × 0.35 | 0.5, 1 | no | `red` `yellow` `white` `pink` | scenery flower |
| `tuft` | 0.4 × 0.25 | 0.5, 1 | no | — | scenery grass tuft |
| `stone` | 0.5 × 0.35 | 0.5, 1 | no | — | scenery stone |
| `bg_tree` | 2.4 × 3 | 0.5, 1 | no | — | scenery tree for outside the yard (no outline, low contrast, clearly not THE tree) |
| `fence` | 1 × 0.6 | 0, 1 | no | — | one tileable 1 u length of low fence |

**`sprites_ui.js`** (41 names)

| Name | Size (u) | Anchor | Outline | Variants | What it is |
|---|---|---|---|---|---|
| `pad` | 1.3 × 1.3 | 0.5, 0.5 | yes | `on` `off` | upgrade pad plate seen from above (radius 0.6 u): on = bright, off = dimmed. Keep the lower third plain: hud writes the price there (look.pad), the icon sits on the upper part |
| `pad_check` | 0.5 × 0.5 | 0.5, 0.5 | yes | — | check mark shown on a sunk / completed pad |
| `padicon_biggerBasket` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Bigger Basket = the stamped basket:l |
| `padicon_speedyBoots` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Speedy Boots |
| `padicon_oiledReels` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Oiled Reels |
| `padicon_newFruits` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: New Fruits = the stamped sym_peach |
| `padicon_bushierTree` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Bushier Tree |
| `padicon_luckyClover` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Lucky Clover = the stamped clover |
| `padicon_leverCat` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Lever Cat = the stamped cat_pull:calico |
| `padicon_goldenTree` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Golden Tree |
| `padicon_haulerCat` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Hauler Cat = the stamped cat_carry_f:ginger |
| `padicon_catBackpacks` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Cat Backpacks = the stamped cat_idle_f:ginger_pack |
| `padicon_signboard` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Signboard = the stamped signboard |
| `padicon_biggerStand` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Bigger Stand |
| `padicon_cashierCat` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Cashier Cat = the stamped cat_sweep:siamese |
| `padicon_secondCounter` | 0.7 × 0.7 | 0.5, 0.5 | yes | — | pad icon: Second Counter = the stamped counter |
| `coin` | 0.36 × 0.36 | 0.5, 0.5 | yes | — | gold coin |
| `coin_stack` | 0.46 × 0.52 | 0.5, 0.8 | yes | — | short stack of gold coins (object worth >= 10) |
| `coin_sack` | 0.62 × 0.66 | 0.5, 0.85 | yes | — | sack of gold coins (object worth >= 100) |
| `guide_ring` | 1.7 × 1.7 | 0.5, 0.5 | no | — | pulsing ground ring of the guide marker |
| `guide_arrow` | 0.7 × 0.9 | 0.5, 1 | yes | — | bouncing guide arrow pointing down, tip at the anchor |
| `icon_coin` | 1 × 1 | 0.5, 0.5 | yes | — | HUD: coin icon beside the balance |
| `icon_sound_on` | 1 × 1 | 0.5, 0.5 | yes | — | HUD: speaker with waves |
| `icon_sound_off` | 1 × 1 | 0.5, 0.5 | yes | — | HUD: speaker crossed out |
| `icon_restart` | 1 × 1 | 0.5, 0.5 | yes | — | HUD: circular restart arrow |
| `icon_play` | 1 × 1 | 0.5, 0.5 | yes | — | end card: keep playing (triangle) |
| `icon_clock` | 1 × 1 | 0.5, 0.5 | yes | — | end card: time played |
| `icon_basket` | 1 × 1 | 0.5, 0.5 | yes | — | end card: fruit sold (basket of fruit: stamped fruit_* sprites in a basket) |
| `icon_thumb` | 1 × 1 | 0.5, 0.5 | yes | — | move hint: thumb / finger, drawn OPAQUE; hud fades it (opts.alpha) to make the ghost |
| `icon_keys` | 1.5 × 1 | 0.5, 0.5 | yes | — | move hint: four arrow-key caps drawn as shapes |
| `hud_button` | 1 × 1 | 0.5, 0.5 | yes | `normal` `pressed` | HUD: round button backplate (opaque) |
| `joy_base` | 2 × 2 | 0.5, 0.5 | no | — | joystick base: soft translucent disc with a ring of radius 1 u. hud draws it with unit = input.fullSpeed px, so the ring is the full-speed distance |
| `joy_knob` | 0.8 × 0.8 | 0.5, 0.5 | yes | — | joystick knob (opaque; hud draws it with unit = input.fullSpeed px and fades it) |
| `p_leaf` | 0.22 × 0.14 | 0.5, 0.5 | no | `green` `gold` | particle: leaf |
| `p_spark` | 0.2 × 0.2 | 0.5, 0.5 | no | `white` `gold` | particle: spark (reel symbol -> branch, pickups) |
| `p_star` | 0.26 × 0.26 | 0.5, 0.5 | no | `gold` `white` | particle: five-point star |
| `p_dust` | 0.3 × 0.3 | 0.5, 0.5 | no | — | particle: dust puff (landing, Speedy Boots) |
| `p_heart` | 0.24 × 0.22 | 0.5, 0.5 | no | — | particle: small pink heart (a cat is hired) |
| `p_confetti` | 0.14 × 0.1 | 0.5, 0.5 | no | `red` `orange` `yellow` `green` `blue` `purple` | particle: confetti piece |
| `p_glow` | 0.8 × 0.8 | 0.5, 0.5 | no | `white` `gold` | particle: soft round glow |
| `p_ring` | 1 × 1 | 0.5, 0.5 | no | — | particle: thin ring (the renderer scales it up and fades it) |

Total: 152 names.

<!--/MANIFEST-->

Placement notes for the renderer and the world artist:

- **Tree** (one composite body with depth key **`layout.walk.y0` = 3.0**, i.e. it is drawn before every character: a player at the north edge of the walk area, `y` 3.0, stands in front of the canopy's lower edge and of the machine, not behind them; sorting by the trunk base `y` 4.0 would hide the head of a player standing beside the lever), drawn in this order: `trunk` at `(tree.x, tree.y)` → per reel: `sym_frame` (variant = rarity of the symbol) + `sym_<fruit>` at `tree.reels[i]`, clipped to `tree.reelWindow` while scrolling, `sym_blur` over a fast reel → `canopy_<stage>` at `tree.canopyAnchor` (stage = `eff.treeStage`: `canopy_0/1/2/gold`; `trunk` variant `gold` when `eff.golden`) → `blossom` (variant by level) at `tree.blossoms[0 .. New Fruits level − 1]` → fruit in state `'grow'` at `(bx, by)` and the decoration fruit of a paused tree → `machine` (variant `l<eff.reelsLevel>`) centred on `tree.machine` → `machine_light` at each of `tree.lightPos[0 .. lights − 1]` (see "Machine lights") → `clover` at `tree.clover` (when `eff.clover`) → `lever` at `tree.lever.pivot`, rotated by the lever angle (angles in `layout.tree.lever`: clockwise from straight up; knob = pivot + length × (sin a, −cos a); the sprite has its hub at the anchor and its knob centre exactly `lever.length` above it, so `View.anchor('leverKnob')` is the middle of the drawn knob).
- **Machine lights** (owner: view / render; fx never draws them). The 14 bulbs are part of the machine and are ALWAYS drawn, each at `tree.lightPos[i]` (clockwise from the top-left corner; the `machine` art keeps those points plain), variant `off` unless lit: (a) during a Jackpot show, i.e. for `spin.jackpotShow` s after a `jackpot` event (`spin.jackpotShortShow` s when `short`): `look.lights.fastLit` (2) lit bulbs, evenly apart, advancing one position every `look.lights.fastStep` s: bulb `i` is `on` when `(i − floor(t / fastStep)) mod (lights / fastLit) = 0`; (b) otherwise, when `eff.clover`: ONE lit bulb advancing every `look.lights.step` s; (c) otherwise all `off`. With reduced motion there is no chase: all bulbs are steadily `on` in cases (a) and (b). `t` = `View.time`. No bulb ever blinks faster than 3 times a second.
- **Stand** (one body, key `layout.stand.y`): `stand_<eff.standSize>` at `(stand.x, stand.y)` → for each crate of `stand.sizes[size].crates`: `crate_back`, the fruit in it, `crate_front`, at `(stand.x + dx, stand.y + dy)`. Stock fruit with sequence number `q` (= `stand.seq + index`) lives in slot `q mod (crates × crateCap)`: crate `floor(slot / crateCap)`, position `slot mod crateCap` inside it, so fruit never jumps between crates when the oldest is sold. Counters are separate bodies: `counter` anchored at `(counter.x, counter.y + counterSprite.dy)`, key = that y.
- **Other bodies**: `cat_house` at `catHouse (x, y)`; `signboard` at `stand.signboard` once `eff.signboard`; `stool` at `cats.leverPost` once `eff.leverCat` (key just under the cat's; the cat sits at height `look.attach.stool.seat`, E.2); `till` at `cats.till` once `eff.cashierCat`; `bunting` tiles along `y = stand.buntingY` at height `buntingZ`, left and right of the stand, once `eff.signboard`.
- **Ground markings** (never sorted, never outlined): `spin_spot` at `layout.spinSpot` (variant `active` while the player stands on it), `delivery_mark` centred on the delivery zone (its box IS the zone, 4 × 1 u), `coin_mat` centred on the mat, the pad face at each pad that is up (plate `pad`, variant `on` when `balance ≥ cost` else `off`, and `padicon_<id>`; `pad_check` on a sinking pad: exact positions in D.11 "The pad face"), the capacity ring at the player's feet (`look.capRing`, `STYLE.ring`).
- **Coins on the mat**: `coin`, `coin_stack`, `coin_sack` by `coin.kind`.
- Fruit sprites are anchored at their CENTRE: a fruit resting on the ground is drawn at height `size / 2`.

---

## F. Rendering: layers, camera, view API

### F.1 Layer order (GDD §13) and who draws it

`Render.draw(ctx, state, alpha)` draws back to front. The context arrives with `setTransform(dpr, 0, 0, dpr, 0, 0)`; all coordinates are CSS px; world things go through `View.toScreen` and are stamped with `Sprites.draw`.

| # | Layer | Content | Drawn by |
|---|---|---|---|
| 0 | ground | clear to `look.groundColor`; grass, road strip (`look.roadColor`), drop-area patch (`eff.drop`), fence, scenery sprites outside and around the yard. Static: cache it in one offscreen canvas, rebuild on `Render.invalidate()` | render |
| 1 | ground markings | `delivery_mark`, `coin_mat`, `spin_spot`, pad plates + icons (with `View.padVis`; D.11 "The pad face"), capacity ring at the player's feet | render |
| 1a | | `Hud.drawGround(ctx, state)`: guide ring, pulse ring of new pads | hud |
| 1b | | `Fx.draw(ctx, state, 'ground')`: dust, landing rings | fx |
| 2 | shadows | `shadow` under every mover (player, cats, customers, falling fruit at its landing point, hopping coins) | render |
| 3 | ground fruit and coins | fruit in state `'ground'` with rarity decoration (`rarity_halo` under, `rarity_twinkle` / `rarity_mote` over), coin objects on the mat. Not depth-sorted against bodies: bodies always cover them | render |
| 4 | depth-sorted bodies | tree (composite incl. machine, lights, lever; key `layout.walk.y0` = 3.0, so every character is in front of it), cat house (2.2), stool, till, stand (composite with crates and stock, key 11.9), counters (12.2), signboard (11.85), player, cats, customers (key = their ground `y`); sorted by key, larger later | render |
| 5 | carried stacks | the player's basket and stack, the cats' stacks (drawn after ALL bodies so a stack is never hidden) | render |
| 6 | flying fruit and coins | falling and bouncing fruit, hops into stacks, unload arcs, sale hops, coin pops, coin streams, pay streams | render (view-model) |
| 7 | particles | `Fx.draw(ctx, state, 'air')`: particles, celebrations, discovery pop | fx |
| 8 | world overlay | `Hud.drawWorld(ctx, state)`: pad price and rings, guide arrow. Thought bubbles and `zzz` belong to their characters (layer 4) | hud |
| 9 | HUD | `Hud.drawScreen(ctx, state)`: balance, buttons, move hint, joystick, end card | hud |
| 10 | debug | `Debug.draw(ctx, state)` (only with `?debug=1`) | debug |

Rules: effects never cover pads or the HUD (that is why pad labels are layer 8). Every hook of another module runs between `ctx.save()` and `ctx.restore()` (D.9). No `shadowBlur`, `ctx.filter` or per-object gradients in any per-frame path. Expect up to ~140 ground fruit, 60 coins, ~70 fruit in stacks, 6 cats, 8 customers, 250 particles: every one of them is one `drawImage` of a cached sprite. Sort only the handful of bodies, not the fruit. No per-frame allocation in the hot loops (reuse arrays and `out` objects).

### F.2 Camera rule (implemented in `View.resize` / `View.update`)

1. Available rectangle = the canvas minus the safe-area insets; **in portrait** (`h > w`) additionally minus `camera.hudBand` (56 px) at the top for the HUD row and minus the bottom `camera.thumbZone` (20 %) of the screen, which stays plain ground for the thumb.
2. `ppu = min(availW / 12, availH / 14)`: the whole world rectangle (yard + road, 12 × 14 u) fits. Extra screen shows more scenery (render must draw ground and scenery beyond the world rectangle: `View.visibleWorld()`).
3. If `ppu ≥ camera.minPpu` (26): the camera is static, world centre (6, 7) at the centre of the available rectangle.
4. Otherwise `ppu = 26` and `cam.follow = true`: the camera follows the player smoothly (`camera.followLerp`), clamped so the view never leaves the world rectangle (an axis that fits is centred).
5. Shake is an offset in px added to the world origin (`cam.shakeX/Y`); the HUD layer does not shake.

Reference scales: 390 × 844 → 32.5 px/u; 360 × 640 → 30; 844 × 390 → 27.9; 1280 × 720 → 51.4; 640 × 360 → follow mode at 26. Minimum sizes (GDD §15) at 30 px/u: a ground fruit (0.62 u) is 18.6 px.

HUD placement (hud.js): balance top centre in portrait, top left in landscape (beside the yard, never over the tree); mute and restart top right; everything `hud.margin` (12 px) from the edges plus `View.safe`.

### F.3 What the view-model must reproduce from the state alone (`View.reset`)

After `__game.advance()`, a restart or a load there are no events to replay. `reset(state)` must show: every stack (`player.stack`, `cats[i].stack`), the stand stock in its crate slots (by sequence number), coin objects, ground / falling / growing fruit (falling fruit at the right point of its arc from `detachStep`, `landStep` and `state.step`), pads up or down by `pad.state`, cats and customers in the pose of their state, the reels (spinning or showing `spin.symbols`; before the first spin any three start fruits), the lever angle, tree stage, stand size, every bought decoration. Timed animations in progress simply appear finished.

### F.4 Reels, lever and falls follow the schedule, not their own clocks

- Reel `i` spins from `spin.leverStep` until `spin.stopStep[i]`, then shows `spin.symbols[i]` with a small overshoot. Scroll random UNLOCKED symbols while spinning; never show the final symbol early. On a tease, reel 2 slows visibly from `stopStep[1]` to `stopStep[2]`. Scroll speed scales with `1 / stretch` (a cat pull is visibly lazier). Call `FTS.Audio.play('reelTick', { quiet: state.spin.by === 'cat' })` when a symbol passes the window centre (audio throttles it).
- Lever: down and back between `leverStep` and `leverEndStep`; at `layout.tree.lever.angleDroop` while `tree.paused`.
- Fruit height during the fall: from `(bx, by)` to `(x, y)`; ground position interpolates from under the branch to the landing point; `z` falls from `y − by` to 0 at `landStep` with gravity-like easing; fountain fruit (`fountain`) first rise. After `landStep`: `spin.bounces` cosmetic bounces within `spin.bounceTime`, then it sleeps (no per-frame work for resting fruit).
- Use `state.step + alpha` as the animation clock for everything that follows the schedule, so it stays exact at `?speed=N` and in `__game.frame()`.

---

## G. Audio

All sound is synthesised (Web Audio). `audio.js` owns the recipes, the event mapping, the ladders and the limits; other files only forward events and call `Audio.play` for the three presentation-timed sounds.

### G.1 Rules (GDD §13 Sound, §16 Audio)

- One key: C major pentatonic (`audio.scale`, MIDI 60 62 64 67 69 and octaves).
- Chain: voices → master gain → `DynamicsCompressor` → destination.
- At most `audio.maxVoices` (16) voices. Each sound NAME at most once per `audio.minGap` (40 ms); extra requests are dropped, never queued. ±`audio.pitchJitter` (3 %) random pitch on every repeated sound.
- Sounds caused by cats and customers play at `audio.othersVolume` of the player's ("quiet"): `who > 0`, `sale`, cashier `coinsCollect`, and **every sound of a spin the Lever Cat pulled**: `lever`, `reelTick`, `reelStop`, `teaseRise`, `teaseMiss`, `pair` (events with `by === 'cat'`), `grow` and `land` (`pulledBy === 'cat'`). Once the Lever Cat works, the machine runs all the time and must not drown the player's own sounds (GDD §13).
- The Jackpot fanfare is the only brass-like sound; while it plays everything else ducks to `audio.duckTo`. `jackpot`, `jackpot2`, `jackpotShort` and `discovery` always play at full volume, whoever pulled.
- No sound before the first `unlock()`, while muted, or while the tab is hidden. `__game.advance()` never reaches audio (it does not dispatch events).
- At `?speed=N` events arrive N times as fast: the throttle and the voice cap are the only protection needed. Do not time anything with `setTimeout`; schedule on `AudioContext.currentTime`.

### G.2 Sound names and what triggers them

`Audio.NAMES` — every one is rendered by `selfTest()`.

| Name | Character (GDD recipe) | Triggered by |
|---|---|---|
| `lever` | mechanical click | event `leverPull` |
| `reelTick` | very quiet tick per passing symbol | `Audio.play('reelTick', { quiet })` from view.js |
| `reelStop` | clunk; pitch rises reel 0 → 1 → 2 | event `reelStop` (`reel`) |
| `teaseRise` | rising tone for the length of the tease | event `teaseStart` (`steps`) |
| `teaseMiss` | soft downward slide, never a buzzer | event `teaseEnd` with `hit: false` |
| `pair` | two-note chime | event `spinResult` with `outcome: 'pair'` |
| `grow` | soft pop | event `fruitGrow` (throttled) |
| `land` | soft thud | event `fruitLand` with `i < perf.landThudsPerHarvest` |
| `collect` | soft 60–90 ms pluck, one scale step higher per fruit of the streak (`streak`), up to `audio.ladderSteps` | event `fruitCollect` |
| `stackFull` | short low "bump" | event `stackFull` with `who === 0` |
| `unload` | woodblock-like blip on the same ladder (position = `k`, the fruit unloaded so far in this visit) | event `fruitUnload` |
| `unloadDone` | two-note "done" | event `unloadDone` with `who === 0` |
| `sale` | metallic chime | event `sale` |
| `coins` | bright bells on the higher ladder, a quick run scaled by the number of coin objects (at most ~8 notes within `coins.collectTime`) | event `coinsCollect` |
| `padOpen` | bouncy pop | event `padOpen` |
| `dwell` | short rising tick over `padRules.dwell` | event `padDwellStart` (cut by `padDwellCancel`) |
| `pay` | coin absorption: quick descending coin trickle over `padRules.payStream` | event `padPay` |
| `upgrade` | upward sweep and chord | event `upgrade` |
| `meow` | two-note pitch-bend "meow" | event `catHired` |
| `discovery` | sparkling chime | event `discovery` |
| `jackpot` | brass-like rising arpeggio and held chord, about `audio.jackpotLength` (1.2 s) | event `jackpot` with `short: false` |
| `jackpot2` | second fanfare phrase for higher rarity | event `jackpot` with `rarity ≥ 2` and `short: false`, after `jackpot` |
| `jackpotShort` | 0.6 s short version | event `jackpot` with `short: true` |
| `droop` | soft descending "aww" of the lever | event `treePause` |
| `finale` | the biggest fanfare | event `finaleStart` |
| `card` | soft slide-in chime | event `finaleCard` |
| `uiTap` | tiny click | `Audio.play('uiTap')` from hud.js (buttons) |

Events with no sound: `spinStart`, `teaseEnd` (hit), `spinEnd`, `treeResume`, `fruitDetach`, `standFull`, all customer movement, `fruitSold`, `coinSpawn`, `coinMerge`, `padSink`, `purchase`, `catState`, `fruitUnlock`, `milestone`, `guide`.

---

## H. Debug hooks

Always present; harmless in a single-player prototype.

### H.1 URL flags

| Flag | Effect |
|---|---|
| `?seed=N` | the game (and every restart) uses seed N |
| `?speed=N` | game speed × N (0 < N ≤ 64) |
| `?bot=1` | the bot plays (created with the game's seed: `?seed=1037&bot=1` replays seed 1037 of the headless test exactly) |
| `?bot=careless` | the careless bot plays (`?seed=2041&bot=careless` replays a careless seed of the headless test) |
| `?debug=1` | `Sim.check` after every step (first failure → red banner), on-screen frame interval and object counts |
| `?demo=1` | architect's fixture: the made-up busy scene with the sim frozen (section D.14) |

Any flag makes the run a **debug run** (`App.debugRun`): it neither loads nor saves. Calling `setSpeed`, `advance`, `bot`, `grant`, `stress` or `demo` also turns the run into a debug run.

### H.2 `window.__game`

| Member | Does |
|---|---|
| `state` | (getter) the live simulation state; a new object after `reset()` |
| `config` | `FTS.CONFIG` |
| `fts` | the whole namespace (console poking only) |
| `errors` | messages shown in the red banner so far (load-time errors of source files first) |
| `setSpeed(n)` | game speed multiplier; returns it |
| `advance(seconds)` | runs `seconds` of game time: sim + bot only, no presentation, no drawing, as fast as possible; then re-syncs presentation (`reset`) and draws once. Returns the step count. Runs `Sim.check` every step when `?debug=1` |
| `bot(on, { careless })` | bot on / off |
| `grant(coins)` | `Sim.grant` |
| `stress(on)` | `true`: `Sim.stress(state)`, presentation re-sync, `Fx.stressFill()`, and the scene is drawn `perf.stressDraws` (4) times per frame. `false`: draw once again (the filled state stays) |
| `stats()` | section H.3 |
| `check()` | `{ ok, problems }`: `Sim.check(state)` + missing sprites + banner errors |
| `audioSelfTest()` | `Audio.selfTest()` |
| `reset()` | clean restart (wipes the save) |
| `frame(seconds)` | **drive the whole pipeline without `requestAnimationFrame`**: runs `seconds` of game time in 1/60 s slices WITH presentation (input or bot → `Sim.step` → events to audio, view, fx, hud → their `update`), then renders exactly once. `frame()` / `frame(0)` only updates with dt 0 and re-renders. Also applies a pending resize. Use this for every screenshot and every check when the pane may be hidden |
| `measure(n)` | `Promise<{ frames, avg, max, throttled }>`: intervals of the next `n` (default 120) animation frames in ms (acceptance test 7). Never hangs: if the frames have not arrived after 10 s (a hidden pane throttles `requestAnimationFrame`) it resolves with what it has and `throttled: true`; such a result says nothing about performance and the test must be repeated in a visible pane |
| `hide(on)` | `hide(true)` pauses and silences the game exactly as a hidden tab does (`App.setHidden`), `hide(false)` continues it. For acceptance test 8: `hide(true)`, note `state.step`, `tick(5000)` → the step is unchanged; `hide(false)`, `tick(5000)` → exactly one step ran, nothing was lost, no burst |
| `tick(ms)` | runs ONE animation frame of the real loop (`App.tick`) as if `ms` milliseconds (default 16.7) had passed: hidden check, 0.25 s stall clamp, step cap and backlog drop included. Returns the step count. `frame(seconds)` stays the tool for moving game time on; `tick` is for testing the loop itself |
| `demo()` | switch to the fixture scene (sim frozen) |
| `emit(name, overrides)` | dispatch a sample event to audio, view, fx, hud; returns the event |

Any uncaught error or promise rejection shows a red banner (`#fts-error`); a load-time error in any source file shows it too, with the file name (the build wrapper catches each file separately; `__game.check()` reports it).

### H.3 `stats()` (`Sim.stats(state)` + presentation extras)

```js
{ step, seconds,
  milestones: { firstSpin, firstSale, firstUpgrade, firstJackpot, uncommon, firstHauler, leverCat, rare,
                haulers3Cashier, epic, legendary, goldenTree },     // seconds, or null
  purchases: [25 × seconds or null], purchasesBought, longestPurchaseGap,   // seconds
  coinsEarned, coinsSpent, balance, matValue, fruitProduced, fruitSold, spins, jackpots,
  coinsPerMinute, soldPerMinute,                                    // averages over the whole game
  peaks: { out, coinObjects, customers, moving, stock, carried },
  escalation: null | { first: { coins, sold, moving }, last: { coins, sold, moving },   // first minute vs the minute before the finale
                       coins, sold, moving },                       // ratios last ÷ first (test 6 needs 20, 5, 2.5)
  particles, peakVoices, frame: { frames, avg, max }, spriteCache: { entries, pixels } }   // added by debug.js
```

For this the sim must keep `state.stats` current every step: milestone steps, `purchaseStep`, `longestGapSteps`, the per-second buckets `secCoins` / `secSold` / `secMoving`, `peaks`.

### H.4 `check()` — what `Sim.check` asserts (implemented)

Per fruit type `produced = alive objects + in stacks + in the stand + sold`; `fruitsAlive`, `tree.growing`, `tree.out`, `coinsAlive`, `matValue`, `boughtCount` equal a recount; `coinsEarned + coinsGranted = matValue + balance + coinsSpent`; balance and coin values are non-negative integers; no `NaN` / negative counters or positions; coin objects ≤ 60; stock ≤ storage; stacks ≤ their caps; queues ≤ 4; fruit out ≤ ground cap + one harvest (exempt once the finale started); `spin.active === !tree.ready`; a paused tree is ready. Also:

- **the spin**: a spin that is over has grown every drop (`spin.nextGrow === spin.drops.length`).
- **the finale**: no finale flag without `finale.started`; `megaPending` and `megaDone` never both; `megaPending` at a ready tree only in the very step the Golden Tree applied.
- **claims**, both ways: a fruit with `claimedBy = c` is on the ground and cat `c` has `target === fruit.id`; a cat with `target ≥ 0` is a hauler and that fruit exists, lies on the ground and has `claimedBy === cat.id`. Cat ids equal index + 1.
- **customers**: `customersAlive` equals a recount; ids are unique; every queue entry is a live customer of that counter that is not leaving, listed once; the number of live customers of a counter that are not leaving equals its queue length; `servingId` names a customer in state `serve` at that counter; a closed counter has no queue.
- **coins spent**: `tally.coinsSpent` = prices of the bought purchases + of the pads in `'paying'` (B.3).

### H.5 The headless test — `node test/sim.test.js`

Parts 1–3 run always: config against the GDD tables; the beat schedule of B.4 at every cycle, stretch and tease (every fruit can grow and detach inside the cycle); **the sim-side sources contain no forbidden API and no inexact math function (A.2), and the built page (`--html=<file>`, default `index.html`, `none` to skip) contains exactly the current sim-side sources**; layout constraints (reference walk about 7 u AND the nearest point of the delivery zone at least 5.8 u from the spin spot, delivery slots, pads outside every drop area and off the tree-to-stand paths, spin spot clear of the reels, the seated Lever Cat clear of the lever knob and the reels, the lights on the machine frame …); state shape, `eff`, `toSave`, the demo fixture, every sample event, that `check()` notices broken claims / queues / coins / spins; determinism of an idle game, also for two games stepped alternately in one namespace. `Math.random` throws during the whole test.

Part 4 (skipped while `Sim.STUB` or `Bot.STUB`): the bot (created with the game's seed) plays `sim.testMinutes` (20) game minutes on `sim.testSeeds` (10) seeds, validating every event and running `Sim.check` after every step; at every `spinStart` it compares `state.spin` with the schedule of B.4 and every drop with its windows; it adds up the promised harvests and compares them with the fruit that actually grew; it checks that the mega Jackpot starts within one cat cycle of `finaleStart` and sets `megaDone`. It prints the milestone timeline per seed and the median walk time from leaving the spin spot to the first unload (GDD: 2.5 s), and asserts the medians (first sale ≤ 0:30, first upgrade ≤ 1:00, first Hauler Cat 1:30–3:00, Lever Cat 3:30–6:00, Golden Tree 10:00–13:30, longest purchase gap ≤ 75 s), the careless bot (Golden Tree ≤ 18:00), one spin at a time, that the same seed gives the same final state, **that a game played in a namespace which already played another game equals the same game in a fresh namespace**, and that two bot games stepped alternately equal the same games alone.

---

## I. File ownership

**If your task brief names your files, the brief wins over this table.** The table says who is expected to own what; the roles may be cut differently when the work is handed out.

| File | Owner | State after the architect and the foundation fix |
|---|---|---|
| `src/config.js` | architect | complete |
| `src/rng.js`, `src/events.js`, `src/sprites.js`, `src/demo.js` | architect | complete |
| `build.js`, `src/shell.html`, `test/load.js`, `test/sprites.html`, `test/embed.html`, `tools/gen-contract-tables.js`, `docs/CONTRACT.md` | architect | complete |
| `src/sim.js` | sim agent | stub: state shape, `computeEff`, `check`, `stats`, `grant` final; `toSave` a working first version; rules, `create({ save })` and `stress` missing |
| `src/bot.js` | sim agent | stub |
| `test/sim.test.js` | sim agent | complete harness; extend freely |
| `src/sprites_fruit.js` | fruit artist | placeholders |
| `src/sprites_chars.js` | character artist | placeholders |
| `src/sprites_world.js` | world artist | placeholders |
| `src/sprites_ui.js` | ui artist | placeholders (manifest owner `ui`: split off the world file so that two artists share the 71 names) |
| `src/audio.js` | audio agent | stub (silent) |
| `src/view.js`, `src/render.js` | render agent | camera and API final; wireframe instead of a scene |
| `src/fx.js` | fx agent | stub (empty) |
| `src/hud.js` | hud agent | stub (balance number only) |
| `src/input.js` | shell agent | stub (keyboard only) |
| `src/main.js` | shell agent | complete (D.1 is frozen; additions allowed) |
| `src/debug.js` | shell agent | working first version (the hook names of H.2 are frozen; additions allowed) |
| `src/save.js` | shell agent (Should item; last) | stub. `Sim.toSave` and `Sim.create({ save })` are the sim agent's |
| `NOTES.md` (GDD hand-back) | integration / QA | not written yet |
| `index.html` | integration (strict `node build.js`) | generated; during the parallel phase everybody builds `index.<role>.html` instead |

Rules:

1. **Edit only your own files.** Never "quickly fix" somebody else's file: they are rewriting it at this moment and one of you will lose work.
2. Need a change in a file you do not own (a new sprite name, a new event field, a config key, a bug in a shared file)? Write it under a heading `## Requests` in `docs/notes/<your-role>.md` — one line: file, what, why — and work around it meanwhile (private helper sprite, local constant, defensive default). The integration pass applies the requests.
3. Exceptions, because exactly one agent needs them and nobody else edits these files during the parallel phase:
   - the **sim agent** may change VALUES in `src/config.js` while tuning (GDD §17 procedure, in its order: first make sure the walk from the spin spot to the delivery zone takes 2.5 s — the test prints it; a layout number may change for that — then `costFactor`, then single numbers) and may APPEND events or payload fields in `src/events.js`. Never rename or remove a key, an event or a field. Log every change in the notes and rerun `node tools/gen-contract-tables.js` if a layout, pad or purchase number changed.
   - an **artist** who needs a different box size or anchor for a manifest sprite does NOT change `sprites.js`: keep the manifest box and use `pad` for overshoot. If the box is truly wrong, log a request.
4. Cosmetic tunables of your own module live in your own file as `FTS.CONFIG.<yourKey>` (A.6).
5. Your file must keep the build green on its own. While others are working, build and look at YOUR OWN page, never the shared one: `node build.js --out=index.<role>.html --tolerant`, then load `index.<role>.html?debug=1` (no red banner, `__game.check().ok`; A.3). Before you finish, `node build.js --check` must pass. Code against the stubs of the other modules: every function listed in D exists now and will exist later, with the same signature. Delete your `index.<role>.html` when you are done.
6. Write one line per notable decision into `docs/notes/<your-role>.md`.

---

## J. Decisions and open points

Decisions taken by the architect (details and reasons in `docs/notes/architect.md`):

1. **Layout** (A.8). Tree base (6.4, 4.0), spin spot east of the trunk at (9.4, 4.3), stand front at (5.9, 11.9), delivery zone "behind the stall", coin mat east of it. The delivery zone is a shallow strip (x 3.9..7.9, y 10..11): unloading starts the moment a carrier is inside it, so what matters for pacing is the distance from the spin spot to its NEAREST point, 5.89 u, and to the point the bot aims at, 7.12 u (GDD: "about 7 u"; with the fruit picked up on the way the real trip is close to the GDD's 2.5 s). `layout.walkRef` = 7.0 is the distance the walk times refer to, so speeds are exactly 2.8 / 3.5 and 2.0 / 2.5 u/s. The headless test prints the bot's measured walk; if it is far from the design value, GDD §17 step 2 applies in its order: fix the GEOMETRY first (delivery zone, drop area), and only then expect `costFactor` to need a value other than 1.
2. **Counters and queues.** Two fixed counter positions on the stand front (x 5.0 and 6.8). Queues trail along the road away from the stand centre; counter 0's customers come from and leave to the west, counter 1's to the east, so the two flows never cross. Customers spawn 2.5 u outside the yard; on wide screens that point is visible, so the renderer fades them over `look.fadeEdge` and the world artist puts scenery at the road ends.
3. **The stand has no roof** and is at most 1.8 u tall in the picture, because the delivery zone is directly north of it and carriers must stay visible. The signboard is a roadside post at the yard's south-west corner; bunting hangs along the yard's south edge.
4. **Stand widths** grow 3.4 → 4.2 → 5.0 u, centred; solids are resolved by push-out every step, so growth cannot trap anybody.
5. **Ground cap test** counts fruit on the branches too: no new spin while `tree.out + tree.growing > eff.groundCap`. This keeps "cap plus one harvest" true even when Jackpot waves overlap the next spin.
6. **`fall` (0.5 s) is not scaled** with the cycle or the cat stretch: fruit falls at the same speed however fast the machine is. All beats inside the cycle scale.
7. **Tease** takes its time out of the growing beat exactly as the formula in B.4 says; at the base cycle a teased spin grows fruit for 0.12 s instead of 0.6 s and detaches 0.12 s late, still inside the cycle.
8. **The guide target is computed by the sim** (`state.guide`), so acceptance test 5 can be checked headlessly; hud.js only draws it.
9. **Events carry copies** of what listeners need; `coinsCollect` lists the collected coin objects.
10. **Stock positions are stable**: the stand keeps a sequence counter (`stand.seq`) so the renderer can keep each fruit in one crate slot until it is sold.
11. **Carrier keys**: 0 = player, cat ids from 1. Cats are not pooled.
12. **Characters are whole-frame sprites** in two facings (front / behind) plus horizontal flip; backpacks and boots are sprite variants, the player's basket and the customers' baskets are separate sprites.
13. **The outline is baked by the registry** from each sprite's silhouette, one colour and width for everything: this is what makes three artists look like one.
14. **All drawing is in CSS px** on a dpr-scaled context; sprites are cached at `ppu × dpr` (at most 160 px per u, E.3). HUD is drawn on the canvas (no DOM), so screenshots show everything.
15. **Presentation is restartable from the state** (`reset(state)`), which is what makes `__game.advance()`, load and restart safe.
16. **`__game.frame(seconds)`** drives sim + presentation + one render synchronously; `advance` stays sim-only as the GDD defines it.
17. **Demo fixture** (`?demo=1`, `__game.emit`) exists so presentation can be built before the rules.
18. **Mega Jackpot** = `finale.megaMult` (2) × a normal Jackpot harvest in `finale.megaWaves` (5) waves `finale.megaWaveGap` apart (the GDD gives no number); it starts by itself, ignores the ground cap and comes before every other spin (B.4).
19. **Lever Cat pull delay** is 0 s (`cats.lever.pullDelay`), meaning NO delay (not `steps(0)` = 1): the cat pulls in the step the previous spin ends; a player standing on the spot at that step still wins the pull.
20. **Cosmetic tunables** of presentation modules live in their own files under `FTS.CONFIG.<key>` (A.6) so that config.js has one editor.

Decisions added by the foundation fix (after two reviews; reasons in `docs/notes/foundation-fixer.md`):

21. **`pulledBy`, not `by`, on the three fruit events** and on fruit objects, because `by` is already the branch y there. `by` on `reelStop`, `teaseStart`, `teaseEnd`.
22. **`sale.coinCount`** (a number) replaces `sale.coins`, so nobody confuses it with the array `coinsCollect.coins`. No alias: nothing consumed the old name yet.
23. **The tree composite is drawn before every character** (depth key `walk.y0`), F.1.
24. **Machine lights belong to the view**, are always drawn (`off`) and are lit by a chase (E.4); fx does not touch them. The clover sits above the top-middle bulb at (6.4, 2.0).
25. **The Lever Cat sits south-west of the lever on a stool** at (8.2, 4.4), unflipped, paw at (+0.25, 0.88); a rope joins paw and knob. It shows `cat_pull` only for its own pulls.
26. **Haulers unload at their own slot** (`layout.stand.deliverySlots[n]`), not all at one point.
27. **One pad face** (`look.pad`) and one ring style (`STYLE.ring`) shared by render and hud (D.11).
28. **Stamping** (`SP.paint`, `SP.draw` at bake time) instead of redrawing another artist's motif (E.1 rule 13).
29. **Per-agent build outputs** (`--out`, `--tolerant`, atomic writes) and a stale-page check in the headless test (A.3).
30. **The bot is created with the game's seed** everywhere, and `?bot=careless` exists, so any test seed replays in the browser.
31. **The end card never disables input** and opens only on `finaleCard`; a loaded finished game comes back with the finale flags set and the card closed.
32. **`toSave` stores `sold` per type** plus `spins` and `jackpots`.

Open points (for the agents named; decide, note, move on):

- **sim agent**: exact stagger of grow / detach inside the windows of B.4; how a sale value is split into 1–5 coin objects; whether a served customer tops its basket up with fruit that arrives during the service; hauler path-finding around the two solids (straight line + slide is enough: all work is south of the trunk and north of the stand); bot details beyond §16. Pacing is unverified until the rules exist: follow the tuning procedure of GDD §17 in its order (first the walk the test prints, then `costFactor`, then single numbers).
- **render agent**: whether ground fruit get individual shadow stamps (budget allows it); background cache strategy. A player at the north edge of the walk area (`y` 3.0) is drawn IN FRONT of the tree composite (F.1): its head (top at draw `y` 1.62) overlaps the canopy's lower edge and, beside the lever, the machine. That is intended; check with the real art that the reels stay readable (the spin spot keeps the player east of them).
- **world artist + render agent**: the golden canopy (7.0 × 2.7 u) reaches 0.1 u above the world rectangle; on a height-limited landscape screen its top edge is cropped by 3 px. Accepted.
- **hud agent**: DOM-free end card layout; the move hint's exact position "near the player".
- **audio agent**: recipes are free within G.1; `coins` and `pay` are scheduled runs inside audio.js, not per-coin calls.
- **integration**: acceptance tests 2–11 of GDD §17, `NOTES.md`, and applying the `## Requests` of all notes files.

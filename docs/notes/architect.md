# Architect notes

One line per notable decision. The contract (`docs/CONTRACT.md`) is the normative text; this file records why.

## Foundation

- Every `src/` file is `(function (FTS) { 'use strict'; … })(FTS);` so the identical text runs in the build wrapper, under Node (`test/load.js`) and from `<script>` tags (`test/sprites.html`).
- The build wrapper is one IIFE that creates `FTS` and catches load-time errors into the red banner; the only global is `window.__game`.
- `build.js` syntax-checks each file alone with `vm.Script` and names the file and line; it also refuses `</script`, `import` / `export` and network references in the shell.
- Added two files beyond the brief's list: `src/events.js` (event catalogue + validator, sim side) and `src/demo.js` (made-up busy state + one sample of every event). Reason: parallel presentation agents need something to look at and listen to before the rules exist, and the test needs a machine-readable event list.
- Added `tools/gen-contract-tables.js`: the layout table (A.8) and sprite manifest (E.4) of the contract are generated from the code, so they cannot drift.
- Cosmetic tunables of presentation modules live in their own files under `FTS.CONFIG.<key>`, so `config.js` has a single editor during the parallel phase.
- All drawing is in CSS px on a dpr-scaled context; dpr is capped at 2.
- `__game.frame(seconds)` runs sim + presentation + exactly one render synchronously (hidden panes throttle rAF); it also applies a pending resize. `advance` stays sim + bot only, as the GDD defines it.
- `__game.demo()` / `?demo=1` freezes the sim on the fixture; `__game.emit(name)` dispatches a sample event to audio, view, fx, hud.
- Any URL flag or debug call makes the run a debug run: no load, no save.

## State and events

- State is plain JSON data; pools for fruits, customers, coins (ids unique, never reused); cats are a plain array (id = index + 1); carrier key `who` 0 = player, n = cat id.
- `state.eff` holds every purchase-dependent value (`Sim.computeEff`, final); nobody else looks levels up.
- The whole harvest (`spin.drops`: type, branch point, landing point, grow / detach / land steps) is fixed at the lever pull, so the view only animates a schedule and the test can assert "one spin at a time" and "full harvest always drops".
- Fruit objects are created at their grow step (`tally.produced` counts there), so conservation holds while fruit is still on the branch.
- The stand keeps `stock` oldest-first plus a sequence counter, so a fruit stays in one crate slot until sold.
- The guide marker target is computed in the sim (`state.guide`), drawn by hud: acceptance test 5 can be checked headlessly.
- Balance changes at the sim event (`coinsCollect`, `padPay`); the streams are cosmetic.
- An upgrade applies 0.8 s (pay stream) after the price is taken, whether or not the player stays on the pad; `needStepOff` prevents a double buy.
- After loading a save `tally.coinsGranted` is the balancing item so that `check()` holds.
- 43 events, each with a fixed payload and firing moment; payloads carry copies (type, positions) because pool objects may be gone when a listener runs.
- One owner per reaction (table C.2) so nothing is shown twice: view owns scene objects and flights, fx owns particles and staging, hud owns rings / labels / balance, audio owns all sound.

## Layout

- Tree base (6.4, 4.0), reels at draw y 2.95, lever on the trunk's east side, spin spot east of the trunk at (9.4, 4.3): a player with a 4 u stack never covers the reels and can watch them while standing on the spot.
- Drop area in front of the tree, x 4.0..9.9 at the start; 8.2 % of it is inside the pickup radius of the spin spot ("a little fruit within reach, most needs walking").
- Stand front edge at y 11.9, delivery zone north of it ("behind the stall"), coin mat east of the delivery zone on the way back to the spin spot.
- Spin spot → delivery point measures 6.86 u; `layout.walkRef` = 7.0 defines the speeds (2.8 / 3.5 u/s, haulers 2.0 / 2.5 u/s).
- Pads: two columns west (tree pads near the tree, cat pads by the cat house, stand pads near the stand), one column east (player pads beside the mat-to-spot route, Lucky Clover and Lever Cat beside the lever, Cashier Cat beside the mat). None in a drop area, none on the tree-to-stand path (asserted by the test).
- Counters at x 5.0 and 6.8; queues trail outward along the road; counter 0 flows west, counter 1 east, so flows never cross and a leaving customer walks a lower lane (y 13.75) than the queue (y 13.1).
- Customers spawn and vanish 2.5 u outside the yard; the renderer fades them over `look.fadeEdge` because wide screens show that far.
- Cat house in the north-west corner; nap slots between cat house and trunk, outside every drop area.
- Walk bounds y ≥ 3.0 keep heads below the canopy edge. (Correction by the foundation fix: they do not. A player at y 3.0 has its head top at draw y 1.62, inside the canopy and beside the machine. The tree composite is therefore drawn BEFORE every character, depth key `layout.walk.y0`; CONTRACT F.1.)

## GDD contradictions and gaps, and how they were resolved

- "Tree-to-stand walk 2.5 s" and "about 7 u" versus a 12 u yard: kept 7.0 as the reference distance for speeds; the real spot → delivery walk is 6.86 u (2.45 s). (Foundation fix: the delivery zone became the strip y 10..11, because unloading starts at the zone's nearest point, which was only 5.32 u away; now 5.89 u to the nearest point and 7.12 u to the delivery point.)
- Tease "+0.6 s on reel 3, taken from the growing beat" equals the whole 0.6 s grow beat at the base cycle: fruit then grows for a minimum of 0.12 s and detaches 0.12 s later than usual; the cycle length never changes.
- "All beats shrink in proportion" versus "0.5 s fall": the fall is not scaled (and not stretched by the cat); it may overlap the next spin, as the beat table says.
- Ground cap: the spin is blocked on `out + growing > cap`, so the maximum on the ground is cap + one harvest even with overlapping Jackpot waves.
- Lever Cat "pulls whenever the tree is ready" versus the player's pull being worth +50 %: the player on the spot wins a tie at the same step; cat pull delay 0 s.
- The delivery zone is "behind the stall" from the camera's view, so the stand is a low table without a roof; signboard and bunting moved off the stand to the yard's south edge.
- Cashier Cat pad is in zone "Stand" but placed east beside the coin mat (beside the thing it changes); Lucky Clover and Lever Cat pads (zone "Tree") stand on the east side beside the lever.
- The GDD gives no size for the finale mega Jackpot: `finale.megaMult` 2 × a Jackpot harvest in 5 waves; it ignores the ground cap.
- The GDD says the player "faces the tree" but describes a fixed front view: characters get a second, seen-from-behind frame set (`_b`).
- Portrait: besides the 20 % thumb zone a 56 px band at the top is kept for the HUD row, so the balance never covers the canopy (32.5 px/u at 390 × 844; 30 at 360 × 640).
- Landscape, height-limited: the golden canopy overshoots the world rectangle by 0.1 u (3 px cropped). Accepted.

## Verified before hand-off

- `node build.js` green; `node test/sim.test.js` 457 checks, 0 failed (playthroughs skipped: rules not implemented).
- `index.html` at 390 × 844, 844 × 390, 1280 × 720: no console errors, `__game.check().ok`, wireframe readable, reels clear of the spin spot, pads off the tree-to-stand path, thumb zone plain.
- `?demo=1&debug=1`: all 43 sample events pass through audio / view / fx / hud stubs without error.
- `test/sprites.html`: 148 manifest names, 148 registered (147 placeholders + shadow), none missing.
- `test/embed.html`: iframe game runs in follow-camera mode at 640 × 360, host page does not scroll.
- Contract cross-checked by script: every `CONFIG` path it names exists; the event tables match `FTS.Events.SPEC` field by field; every function named in section D exists on the stubs.
- Not verified: opening `index.html` from `file://` by double click (the browser pane cannot open file URLs); the build has no network references and no modules, so nothing known blocks it.

## Requests

- none (architect owns the shared files).

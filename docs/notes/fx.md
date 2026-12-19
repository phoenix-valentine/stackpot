# fx agent — notes

Owner of `src/fx.js` only. Own build copy: `index.fx.html` (deleted when done).

## Progress

(second fx agent: the first was cut off by the usage limit and left no notes)

- DONE: read GDD, CONTRACT, architect + foundation notes, config.js, sprites.js, the View API, all of the inherited `src/fx.js`.
- DONE (verdict on the inherited code): it is sound and stays. One pooled particle system (250, oldest reused), budget classes with ceilings, token buckets per event class, cue pool for delayed bursts, two draw layers, discovery pop, Jackpot / finale staging, haptics. No rewrite; I verify and polish it.
- DONE, first look at every effect in `index.fx.html?demo=1&debug=1` at 390 x 844 (filmstrips of 8 frames per effect, on the render WIREFRAME, with stand-in particle art registered in my tab because `sprites_ui.js` is still placeholders): fruitLand, fruitCollect (player / cat), fruitUnload, sale, spinResult (pair), jackpot rarity 0 / 2 / 4, discovery (1 and 4 at once), upgrade biggerBasket + haulerCat + catHired, coinsCollect, padOpen, finale.
- DONE, baseline robustness in the browser (all passed, no error banner): storm of 40 x every event per frame for 30 frames: max 224 live, cap 250; `Fx.reset` -> 0; `Fx.stressFill()` -> 250 and stays 250; reduced motion (View.reducedMotion = true): Jackpot burst 98 -> 50 particles, cap 125, `View.shake` never called; switching reduced motion on with a full pool trims 250 -> 125 in one update. Time at the cap (desktop, dpr 2): `Fx.update` 0.02 ms, `Fx.draw` both layers 0.75 ms (1.2 ms with a forced flush).
- DONE: the REAL renderer and the real `p_*` art are in my tolerant build since 08:30. First looks on the real scene (portrait Jackpot, landscape finale + pops): particles were too thin beside the chunky art -> confetti scale 2.1-3.2, leaves 1.7-2.6; sunburst moved to the canopy centre, radius 4 u, alpha 1 (was mostly hidden behind the canopy).
- DONE: discovery pop shrinks (never below 0.62) and comes down over the canopy when the screen ends just above the tree (landscape), so copy + pips end above the reels (looked at, 1280 x 720).
- DONE: second full tour on the REAL scene, portrait 390 x 844 (every pad's upgrade celebration, sale, coins, hearts, pad open, Pair, Jackpot rarity 0 / 2 / 4, short Jackpot, discovery, Fx.burst kinds incl. bad input, reduced motion) and landscape 1280 x 720 + 640 x 360 (Jackpot, pops, finale). Fixes from it: upgrade ring / flash were sized 2.3 x the object (a ring over half the yard for the stand) -> at most 2.2 u larger than the object and flat for wide objects; front glows of Jackpot and mega Jackpot reduced to canopy size (comfort: no flash filling a phone screen; the light is the sunburst behind the tree); spark arrival rings smaller; pips offset as the fruit artist asked (1.25 u / 1.5 u under the centre); dust a little larger.
- DONE: LIVE GAME with the bot, `index.fx.html?seed=1037&bot=1&debug=1`, driven with `__game.frame`: pity Jackpot at 0:52 (filmstrip: sunburst, confetti, pears fountain), first Hauler Cat at 2:13 (hearts, cat walks out with trailing hearts), discoveries, 6:20-9:20 sampled every 1/6 s: average 25.6 live particles (by class noise 9.4 / minor 7.2 / event 2.5 / milestone 2.2 / peak 4.4), max 141, never recycled; the REAL finale at 11:28 (gold sunburst, tree turns gold, mega Jackpot of 72 jackfruit at +2.0 s, rockets and fireworks, confetti rain, coin fountain; peak 235 live). No error banner in any run.
- DONE, final checks on the FINAL code (browser, `index.fx.html`, 390 x 844, dpr 2):
  - storm: 40 x every event (mega Jackpots included) per frame for 40 frames: max 250 = cap, oldest reused (108 799 recycles), no error; 1 500 cheap events in one frame leave 62 particles, a Legendary Jackpot then adds 100 (it always has room);
  - broken payloads (undefined / null / NaN / -1 / 1e9 / string / {} / [] in every field of every event), null state, NaN / negative / huge dt, unknown layer, bad `Fx.burst` arguments: nothing throws;
  - `Fx.reset` -> 0 particles, no cue, no pop, no show; `Fx.stressFill()` -> 250 and stays 250; `__game.stress(true)` runs clean, `__game.check().ok`;
  - reduced motion: cap 125, stress fill 125, a full pool is trimmed 250 -> 125 in one update, `View.shake` is never called (0 calls through Jackpot + major upgrade + finale); normal motion: one shake request (6 px, 0.3 s) for a Legendary Jackpot;
  - time at the cap: `Fx.update` 0.025 ms, `Fx.draw` (both layers) 0.73 ms, 1.0 ms with a forced flush; in the finale with sunburst + pop + 250 particles 0.08 ms / 1.5 ms; 5 events 0.002 ms;
  - haptics with a spy on `navigator.vibrate`: nothing before a user gesture, 12 ms on an upgrade, [18,40,18,40,45] on a Jackpot, 14 ms on the short one, the long pattern on the mega Jackpot, nothing while muted, at most one per 350 ms, a throwing `vibrate` is swallowed;
  - a WHOLE live game, `?seed=1037&bot=1&debug=1` (Sim.check every step), start to end card, 41 888 steps: no error banner, no missing sprite, particles max 225 (3.8 s into the finale), average 23.4, never above the cap.
- DONE: `node build.js --check` passes; `index.fx.html` deleted; my browser tab closed.
- NOTHING IN PROGRESS. The job is finished.
- KNOWN PROBLEMS: none in fx. Seen while testing (not mine): after the finale `Hud.cardOpen` is true but no end card was visible in my tolerant build (hud.js was still the old version there).

How I look at effects (for a successor): open `index.fx.html?demo=1&debug=1` in an own tab, `__game.hide(true)` (stops the real loop, `__game.frame` still works), `__game.fts.Fx.reset(__game.state)`, `__game.emit(name, overrides)`, `__game.frame(seconds)`, screenshot. For a sequence I copy the game canvas into an overlay canvas, one cell per time step (a filmstrip), and take ONE screenshot.

Polish list (tick when done AND looked at):
- [x] short Jackpot was class EVENT (thinned to nothing after a full Jackpot) -> peak class, small counts
- [x] discovery burst flew IN FRONT of the big fruit copy -> drawn between the rays and the copy (looked at)
- [x] pad open burst was weak -> bigger dust ring + torn grass blades thrown outward + rim sparkles, nothing on the plate face (looked at)
- [x] cat house confetti landed on pads 8 / 9 -> lands in front of the house; removed a duplicate catHouse punch (the view does it)
- [x] NEW sunburst: `rarity_rays` stamped on the GROUND layer behind the tree, rarity colour, on a full Jackpot, gold when the tree turns gold, big gold one from the mega Jackpot until the finale calms down (looked at on the real scene in its first version; the bigger canopy-centred one NOT yet)
- [x] fireworks: a rocket (spark with trail) climbs 0.3 s, then a clean star wheel + one-colour confetti (looked at in the finale)
- [x] finale looked at frame by frame (wireframe portrait, real scene landscape): clearly bigger than a Jackpot
- [x] second tour on the real scene, portrait + landscape
- [x] live game with the bot (Jackpot, cat hire, discovery, late game budget, the real finale)
- [x] final numeric checks on the final code; Speedy Boots trail looked at in the live game

## Decisions

(one line each, added as they are taken)

- Kept the inherited architecture (see Progress). Tunables stay under `FTS.CONFIG.fx`.
- Sunburst = the fruit artist's `rarity_rays` (already the discovery-pop rays), drawn by fx on layer 1b at (tree.x, canopyAnchor.y + 0.2): under fruit and bodies, radius 3.3 u for a Jackpot (short of pad 8 / 9), 4.9 u in the finale (every pad is sunk by then). One extra drawImage, not a pool particle.
- The short Jackpot (and every Jackpot while the finale runs) uses the peak budget class with small counts, so "a Jackpot always has room".
- Draw order inside the air layer: pop rays -> glows / rings / pop burst -> pop fruit + pips -> flying particles.
- fx does not punch the cat house on `catHired` (view.js already does).
- Tunables live under `FTS.CONFIG.fx` (the brief's name; CONTRACT A.6 only gives `fxTune` as an example). Nobody else reads them.
- Comfort: the glow in FRONT of the tree at a Jackpot / mega Jackpot is canopy-sized (4.2-5.4 u / 6.4 u); the big light is the sunburst on the ground layer, which opens in 0.19-0.25 s and covers no body, fruit or HUD.
- An upgrade's ring and flash are at most 2.2 u (major) / 1.3 u larger than the upgraded object and flattened for wide objects.
- The discovery pop stands above the tree; where the screen ends there (landscape) it comes down over the canopy and shrinks to at least 0.62 so that copy and pips end above the reels.
- Particles are drawn larger than the first agent had them (confetti 2.1-3.2 x, leaves 1.7-2.6 x the sprite): thin pieces vanished beside the chunky art.
- fx plays no sound (CONTRACT G gives fx no presentation-timed sound).

## What each event does (for integration and QA)

| Event | Effect |
|---|---|
| `fruitLand` | soft ground ring + 1-2 dust puffs; a twinkle for Rare and better; thinned for big harvests (every 2nd / 3rd / 4th fruit above 6 / 14 / 40) |
| `fruitDetach` | fountain waves tear leaves off their branch; an ordinary harvest now and then drops one leaf |
| `fruitCollect` | player: two sparkles + tiny ground ring; cat: one small sparkle |
| `fruitUnload` | a pop (ring + sparkles) at the crate when the fruit arrives (player); one sparkle (cat) |
| `sale` | ring + 3-6 gold stars over the counter, a glow from 150 coins on; never coin sprites |
| `coinMerge` | one gold glint on that coin object |
| `coinsCollect` | ring on the mat, glints on the lifting coins, 3-12 plus signs rising over the collector (more for more money), a star burst where the coins arrive; small version for the Cashier Cat |
| `spinResult` | one spark per reel (2-3 for matched reels) flying to the branch points of its drops, with a trail, a twinkle and a ring where the fruit pops; Pair: rings on the two reels, stars off the machine top, leaves from the canopy |
| `jackpot` | sunburst behind the tree in the rarity colour, glow, ring, stars off the machine rim, confetti cannon out of the canopy (rarity-coloured), leaves, then 2.4 s of leaf / confetti shower and rim twinkles; `View.punch('tree')`, `View.shake`, haptic pattern; Rare+: a second burst at 1.2 s; Epic+: motes rising from the roots; `short` (or while the finale runs): ring, 8 stars, 10 confetti, 5 leaves, small punch, no shake |
| `discovery` | the big copy with `rarity_rays` and `pips` for `discovery.show` s, burst of stars and confetti behind it; up to 3 side by side, more queue |
| `padOpen` | dust ring, torn grass blades, rim sparkles; stars the first time a pad comes up |
| `purchase` | ground ring + stars jumping off the pad rim |
| `upgrade` | ring, flash, stars off the object's rim, sparkles climbing it for 0.6 s; confetti and `View.shake` for major ones; extras per pad (dust at the boots, shine along the machine / bunting, leaves for the tree, sparkles on every hauler ...); haptic tick |
| `catHired` | hearts pouring out of the cat-house door, sparkles, hearts trailing the cat for 1.5 s |
| `finaleStart` | gold sunburst, ground rings, gold stars and leaves, sparkles climbing the tree, then gold motes until the mega Jackpot |
| `jackpot` with `mega` | the big gold sunburst (stays until the show calms down), three rings, 26 stars, 80 confetti, gold leaves, punch, shake, long haptic pattern; then confetti rain from the top of the screen, a rocket + firework every 0.4-0.65 s, four coin fountains from the stand; calm 0.8 s before the end card |
| no event | Speedy Boots dust every 0.12 s while moving; a twinkle on the golden canopy every 0.4 s |

## Requests

(none: fx needed no change in anybody else's file)

For the hud agent / integration, an observation only: after the finale in my tolerant build (hud.js of Dec 14) `Hud.cardOpen` was true but no end card was drawn.

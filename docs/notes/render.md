# Render agent — notes

Files: `src/view.js` (view-model), `src/render.js` (one frame from state + view-model). Build copy: `index.render.html`.

## Progress

(Second render agent; the first one was cut off after writing view.js. Updated after every milestone.)

- DONE: read GDD, CONTRACT, architect + foundation notes, config.js, the inherited view.js.
- DONE: `src/render.js` written from scratch (all layers of F.1, hooks inside save / restore, cached background with scenery beyond the world rectangle, composite tree and stand, characters, stacks, flights). The inherited `src/view.js` was read critically, kept, and fixed where it was wrong (list under Decisions).
- VERIFIED by looking (film strips of the real game `?seed=1037&bot=1&debug=1`, driven with `__game.frame`, 1280 x 720): lever swing + spring back; reels spin with blur, stop one by one with overshoot; tease (the hoped-for fruit crawls through the window, then the miss); matched symbols pulse; fruit pops on the branches, falls in arcs, bounces, shadow on the ground; magnetic pick-up hop; stack leans back as a curved chain, wobbles and settles on a stop; unload stream into the crates; sale hop into the customer basket; coin pop over the counter; coin stream mat -> player -> balance read-out; pad pop-up, pay stream, check mark + sink, player cheer; basket upgrade (pop + bigger basket); cat walks out of the cat house; Lever Cat pull pose with rope; Jackpot fountain; paused tree (drooping lever, ripe decoration fruit popping up one by one); finale (gold tree, everybody cheers, customers swing their baskets); thought bubble; Lever Cat on the stool.
- VERIFIED by numbers: all 43 sample events through `__game.emit` in `?demo=1`: no error, `__game.check().ok`, no flight left over. `View.reset` against playback on the same state (pixel diff at 7:02): only walk-cycle phase and canopy sway differ (a missing thought bubble was found this way and fixed). Stress (`__game.stress(true)`, scene drawn 4 x per frame, visible pane): `__game.measure(120)` avg 16.66 ms, max 17.7 ms at 1280 x 720 @2x and avg 16.67, max 17.8 at 390 x 844 @2x (4 runs); JavaScript time 0.93 ms per `Render.draw` with fx + hud, 0.62 ms for the render layers alone. Background rebuild 3.6 ms.
- LOOKED AT: 390 x 844 (0:10, 3:01, stress), 844 x 390, 640 x 360 (follow camera), 1280 x 720 (0:01, 5:01, 7:02, 9:09, finale).
- HOW TO DRIVE CHECKS: the pane's rAF loop keeps running, so freeze real time first with `__game.setSpeed(1e-9)`; `__game.frame(s)` still advances exactly (`__game.hide(true)` does NOT stick: a screenshot un-hides the page).
- IN PROGRESS: detail polish at phone scale, reduced-motion look, final read-through of both files for allocation in the per-frame path.
- KNOWN PROBLEMS: none open.

## Decisions

- Schedule clock = `state.step - 1 + alpha` (`View.clock`), not `state.step + alpha`: it is the instant the interpolated positions `lerp(px, x, alpha)` show; with `__game.frame()` (alpha 1) it equals `state.step`. A fruit that is `'ground'` in the state but not yet on the clock is drawn at its first ground contact, never at rest.
- Tree composite order: trunk -> canopy -> blossoms -> decoration and growing fruit -> reels (clipped to the reel window) -> machine frame -> lights -> clover -> lever. The reels are drawn after the canopy (E.4 lists them before it) so no leaf can ever cover a symbol; everything else as listed.
- Bunting depth key 11.0 instead of 11.95 (`renderTune.buntingKey`): drawn where the contract says, but BEHIND whoever stands at the yard's south edge. With key 11.95 the pennants crossed the Cashier Cat's face and the till.
- Stack height: `look.stack.maxHeight`, and additionally never out of the top of the screen (`viewTune.stack.minHeight / topMargin`): on a height-limited landscape screen the world top is the screen top, and a 24-fruit tower near the tree would lose its top third (where pick-ups land). The tower closes up as its carrier walks north. Portrait is unaffected (4 u of scenery above the tree).
- Resting ground fruit are ONE stamp each: private composite sprites `r_gfruit_<id>` (halo for Epic / Legendary + contact shadow + the fruit artist's sprite, stamped pixel-exact at bake time) and `r_sfruit_<id>` (crate size). Registered by render.js under names outside the manifest (E.3 allows it), re-registered after a resize has settled.
- Ground fruit and coins are drawn north to south (insertion sort of an almost sorted index list, once per draw; 0.02 ms): piles overlap the right way. Bodies are sorted as the contract says.
- Background cache = screen + the follow camera's range + 8 px for the shake, rebuilt on `Render.invalidate()` (and once more 300 ms later, when sprites.js has re-baked at the new scale) and when the drop area or the stand width changes (`Render.groundChanged()`, called by view.js; skipped when nothing it shows has changed). It holds: grass mottling, road with pebbles running on beyond the yard, the drop-area earth patch, fence (open in front of the stand), hedges west and east of the yard, a tree line north of it, meadow scenery; nothing but grass in the portrait thumb zone; no tall scenery where its crown would cover the road.
- Two `bg_tree` stamps at the road ends are BODIES (depth key 14.9): customers walk behind them while they fade (`look.fadeEdge`).
- Rope of the Lever Cat is always there while the cat is at its post: slack to its lap while it sits, taut to the raised paw while it pulls.
- Cheering customers hold the basket up in the raised hand (`renderTune.cheerBasket`); with the normal attachment point it floated beside the raised arms.
- Upgrade transformation without cross-fade: 0.25 s squash of the old look, swap at the lowest point, the new look springs up (`View.scaleOf`), a bigger canopy / stand grows from the old width (`growFrom`), new props pop in (`View.propPop`).
- Reels run at slightly different speeds (`viewTune.reel.spread`), so three strips are never in step.
- A flight that is still in the air when its object moves on is taken over from where it is: unload of a fruit whose pick-up hop has not landed, sale of a fruit whose unload arc has not landed, collection of a coin that is still popping.
- render.js re-resolves a cached sprite canvas whose width is 0: sprites.js releases the canvases of an old scale as soon as the new scale has settled, and that can happen in the middle of a draw call.
- `renderTune.wireframe = true` (console) draws the layout rectangles over the ground: kept as an alignment aid for integration.

## Requests

- `src/fx.js` (fx agent), low priority: once, right after a viewport resize, `Fx.draw` threw `InvalidStateError: drawImage ... canvas element with a width or height of 0` (stack: `drawPass` <- `draw`), when `Render.draw` was called many times in a row without a frame in between. Cause as far as I can see: a sprite canvas kept from before the scale change; `FTS.Sprites` sets the width of stale canvases to 0 the moment the new scale has settled (150 ms after a resize), possibly in the middle of a draw. A `canvas.width === 0` check before `drawImage` (re-resolve with `SP.get`) makes it safe. Could not reproduce it a second time in the normal frame loop.

# Foundation fixer — notes

Role: apply the two critics' 34 findings to the architect's foundation (contract, config, stubs, build, test scaffolding). No game rules, art, sound or rendering were written. One line per notable decision.

## Where I deviated from what a critic proposed

- `pulledBy`, not `by`, on `fruitGrow` / `fruitDetach` / `fruitLand` and on fruit objects: those events already carry `by` = branch y (`bx, by`). `by` was added to `reelStop`, `teaseStart`, `teaseEnd`.
- Lever Cat paw is `{ x: 0.25, z: 0.88 }`, not the proposed `{ x: 0.1, z: 1.0 }`: z 1.0 is outside the `cat_pull` box (its top is 0.95 above the feet). The test checks the paw is inside the box and within 0.75 u of the pulled knob.
- The 5 / 2 / 5 / 2 light layout puts a bulb at (6.4, 2.38), under the clover at (6.4, 2.25): moved the clover to (6.4, 2.0), a crest above the frame.
- Harvest check in the test adds up `state.spin.total` at `spinStart` (not `spinResult.total`): a game that ends between lever pull and highlight would otherwise mismatch.
- "Stale index.html" check and per-agent build outputs conflict (an agent's sources never match the shared index.html): the test takes `--html=<file>` (default `index.html`, `none` skips).
- `tally.coinsSpent` = prices of bought purchases + paying pads is checked UNCONDITIONALLY (not only when nothing was granted); `Sim.stress` and a loaded save must set it that way (contract B.3, D.3).
- `sale.coins` renamed to `sale.coinCount` without an alias: no consumer existed yet.

## Decisions nobody specified

- Spin start rule is an ordered list (finale → ground cap → player → Lever Cat) evaluated after the beats of the running spin in the same step; back-to-back spins are exactly `cycleSteps` apart.
- `finale.megaPending` clears at the mega lever pull, `megaDone` sets at its `spinResult`; `Sim.check` allows `megaPending` at a ready tree only in the step the Golden Tree applied.
- Scripted-result priority: finale > firstPair > pityJackpot > newFruits > random; `flags.pairRarity` survives a spin another script took.
- Mega Jackpot fruit = random pick among the unlocked fruits of the highest unlocked rarity (they share one value).
- Fruit objects carry `n` and `pulledBy` (their events fire after `state.spin` was overwritten).
- `unloadN` on the player and on every cat; `fruitUnload.k` is its value before the increment.
- Haulers unload at `layout.stand.deliverySlots[n]`; arrival = inside the delivery zone and within `cats.hauler.reach` of the slot.
- Delivery zone is the strip y 10..11 (nearest point 5.89 u from the spin spot, delivery point 7.12 u); `delivery_mark` box is derived from it.
- Machine lights: always drawn `off`; one lit bulb chasing every 0.12 s with Lucky Clover; two bulbs every 0.06 s during a Jackpot show; reduced motion = steadily on. Numbers in `look.lights`.
- `layout.cats.till` (10.0, 11.4) is new: the `till` sprite needed a place.
- Lever sprite box is derived from `layout.tree.lever.length` (0.4 x 1.3, anchor y 0.846): knob centre exactly at the lever length.
- Pad face numbers in `look.pad`; ring look in `Sprites.STYLE.ring` (width lives only there); capacity ring radius in `look.capRing`.
- `SP.paint(g, name, x, y, k, variant)` added next to bake-time `SP.draw`: paint = owner's art without outline (one outline around the composite), draw = outlined stamp. Both guard against a sprite stamping itself.
- Sprite cache: at most 160 px per u, hq entries at most 1024 px a side, canvases released on drop, scale changes debounced 150 ms (stale entries keep drawing at the right size meanwhile).
- `build.js`: `--out=index.<role>.html`, `--tolerant` (last good copy from `.build-cache/`, never for index.html), atomic writes, a `try / catch` and a `;` per source file, refuses `<!--`. `FTS.BUILD` and `FTS.loadErrors` exist in the built page.
- `App.setHidden`, `App.tickBy`; hooks `__game.hide(on)`, `__game.tick(ms)`; `measure()` resolves after 10 s with `throttled: true`.
- `?bot=careless` URL flag; the bot always gets the game's seed.
- `Input.enabled` removed; the end card never blocks movement.
- `toSave` stores `sold` per type, `spins`, `jackpots`; a loaded finished game has the finale flags set and no second end card.
- Ownership: `input.js`, `main.js`, `save.js`, `debug.js` → "shell agent"; "the brief wins over the table" added (I cannot see how the work will be cut).
- Tree composite depth key is `layout.walk.y0` (3.0): it is drawn before every character.

## To check when real art and rules exist

- The seated Lever Cat's head covers the lever hub and the lower half of the arm (the knob stays visible in all three positions, tested). If that reads badly, lower `look.attach.stool.seat`.
- The walk the test prints (leaving the spin spot → first unload, before Speedy Boots) should be near 2.5 s; if not, change the delivery zone before `costFactor` (GDD §17 step 2).
- Part 4 of the headless test could only be dry-run against the stubs (it executes without errors; its assertions need the rules).
- `.build-cache/` appears in the project folder after the first build; it is safe to delete.

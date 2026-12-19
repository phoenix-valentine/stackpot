# Fruit Tree Slots — what is left for the prototype

Written 2026-12-18, after the big agent runs were stopped. Rule for all of this:
work alone or with ONE small agent, one item at a time, stop at 80 % of the
5-hour limit, commit to git after each item. The core loop comes first.

State today: `index.html` is the full game and runs. Rules test: 781 checks pass.
A bot was watched to minute 3 on a phone-size screen. Nobody has played by hand.

## 1. Core loop (first)

- [ ] Phoenix plays 3 minutes by hand and gives notes
- [ ] Fix what feels wrong (joystick, spin, pick-up, carry, sell, coins, first pad), one thing at a time

## 2. Finish what the stopped agents left open

- [ ] **HUD** (`src/hud.js`): the agent was stopped before it checked anything. Check each part on
      390x844, 360x640, 844x390, 1280x720, 640x360: coin counter, mute and restart buttons (restart
      hold ring), pad prices and rings, guide arrow order in the first minute, move hint, joystick, end card
- [ ] **End card**: one agent saw "card open but nothing drawn" after the finale (old hud.js). Re-check
- [ ] **Rules test** (`test/sim.test.js`): finish the missing direct tests: carrying, stand and customers,
      coins, pads, cats, guide (first minute), finale, save round trip, stress, robustness
- [ ] **Rules**: speed measurement (time per 1000 steps late game); browser check that seed 1037 gives
      the same milestone times as the headless test
- [ ] **Render** (`src/view.js`, `src/render.js`): detail polish at phone size, reduced-motion look,
      read-through for per-frame allocation
- [ ] **Audio** (`src/audio.js`): last read-through; then listen by ear (Phoenix): too loud, too sharp, annoying?
- [ ] Remove `settleLoadedPads` workaround in `src/main.js` (the sim now fixes loaded pads itself). Check a save / reload first

## 3. Small bugs and requests logged by the agents

- [ ] `drawImage` error "canvas with width or height of 0" seen once right after a resize, in
      `src/render.js` (`stamp` in `drawGround`) and in `src/fx.js` (`drawPass`). Guard zero-size cache canvases
- [ ] Bunting and fence are drawn over the lower half of the Cashier Cat at its post (y 11.4)
- [ ] Bunting ends hang in mid-air on wide screens: run it as far as the fence
- [ ] Gold glow under a matched reel symbol is 0.06 u too low (`src/render.js`), 2 px
- [ ] End-card medal: gold tree on a gold disc is weak; use a cream or deep-blue inner disc (`src/hud.js`)
- [ ] Manifest text for `padicon_catBackpacks` says `cat_idle_f`, the icon uses `cat_idle_b` (`src/sprites.js`, text only)

## 4. Reviews that never ran (do them small, one at a time)

- [ ] Rules review: GDD Part B line by line against the running game
- [ ] Rules robustness: random and nasty input for 20 minutes on many seeds, more seeds for pacing (30 focused, 10 careless)
- [ ] Art direction pass at phone size: fruit sheet in colour and grey, pad icons, cats, do the four art files look like one hand
- [ ] Render look-and-feel pass against the feel table in GDD section 13
- [ ] Audio review by measurement (clicks, loudness order, 5-second late-game mix)
- [ ] Shell review: stuck movement on a real phone, resize storms, save edge cases

## 5. Acceptance tests (GDD section 17) — report measured numbers

- [x] 1 Headless test passes (781 checks; Golden Tree median 10:57, careless 12:15; escalation 40x / 9.6x / 3.8x)
- [ ] 2 Clean run: full bot game in the browser to the finale, no console errors, no network requests
- [ ] 3 Screens at 0:10, 3:00, 8:00 and after the finale, at 390x844, 844x390, 1280x720
- [ ] 4 Fruit sheet: all 16 nameable, also in grey
- [ ] 5 Touch only: first spin, sale and upgrade by drags; guide arrow order
- [ ] 6 Escalation numbers from the browser `stats()`
- [ ] 7 Performance with `__game.stress(true)` in the assembled game (render agent measured 16.7 ms in its own build)
- [ ] 8 Robustness: rotate, resize, hide tab 60 s, restart during a Jackpot, mute
- [ ] 9 Idle 2 minutes after Lever Cat and two Hauler Cats
- [ ] 10 Embed in an iframe (`test/embed.html`)
- [ ] 11 Audio: context running after first input, self-test, at most 16 voices
- [ ] Open `index.html` by double click from the folder (`file://`); never checked
- [ ] Try it on a real phone

## 6. Finish

- [ ] Look-and-feel pass (GDD section 17 list), 3 minutes by hand
- [ ] Write `NOTES.md` (how to run and rebuild, debug flags, itch.io settings, test results, decisions, known issues, five numbers worth tweaking)
- [ ] Final commit

## Where things are

- Design: `GDD.md`. Shared rules for the code: `docs/CONTRACT.md`. Per-part notes: `docs/notes/*.md`
- Build: `node build.js` · Test: `node test/sim.test.js` · Play: `index.html`
- Debug: `?seed=N&bot=1&debug=1`, and `__game.frame(seconds)` in the console

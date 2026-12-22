# Fruit Tree Slots — what is left for the prototype

Written 2026-12-18, after the big agent runs were stopped. Rule for all of this:
work alone or with ONE small agent, one item at a time, stop at 80 % of the
5-hour limit, commit to git after each item. The core loop comes first.

State today (2026-12-19): everything that does not need Phoenix is done. `index.html` is the full game,
all tests pass, `NOTES.md` has the results. Nobody has played it through by hand.

## 1. Waiting for Phoenix

- [x] Play the game by hand and send detailed notes (done 2026-12-21: the notes became `PLAN.md`, which is now the main plan)
- [ ] Try it on a real phone (joystick, sound, speed)
- [ ] Say if the two trees at the front of the road should go (wide screens)

## 2. After the notes (Fable, one at a time)

- [ ] Fix what feels wrong in the core loop, one thing at a time
- [ ] Rules review by a fresh pair of eyes: GDD Part B line by line
- [ ] Look-and-feel pass: every action against the feel table in GDD section 13
- [ ] Optional: art direction pass (do the four art files look like one hand?)

## 3. Done (2026-12-19)

- [x] HUD and end card checked on 5 screen sizes
- [x] Guide arrow now shows the first affordable pad (it never did before)
- [x] Ten missing rules test families; the suite runs in 4 parallel parts (`sh test/all.sh`, about 15 s)
- [x] The six small logged bugs (two were already fixed; the end-card medal was one of them)
- [x] Bug: closing the game while a pad is being paid gave the price back twice
- [x] Saving, controls, resize, iframe, audio limits, speed, memory, open from disk
- [x] Acceptance tests 1 to 11, see `NOTES.md` for numbers and what was not covered
- [x] `NOTES.md`

## Where things are

- Design: `GDD.md`. Shared rules for the code: `docs/CONTRACT.md`. Results: `NOTES.md`. Per-part notes: `docs/notes/*.md`
- Build: `node build.js` · Test: `sh test/all.sh` · Play: `index.html`
- Debug: `?seed=N&bot=1&debug=1`, and `__game.frame(seconds)` in the console

## Look tests (2026-12-22)

Three versions of the same game, to choose the look for the next prototype:

- `index.html`: flat 2D, as before
- `index.look25d.html`: flat art, but fruit and coins are thick 3D objects with real shadows
- `index.look3d.html`: everything as low-poly 3D models (the slot machine face, pad icons and HUD stay flat)

Rebuild them with `node tools/build-look.js` (code in `src/render3d.js`, Three.js in `vendor/`).
Not in the 3D version yet: signboard, flags, gold tree, rarity glows. Speed was not measured.

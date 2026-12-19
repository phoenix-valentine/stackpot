# Sim agent — notes

Files: `src/sim.js`, `src/bot.js`, `test/sim.test.js` (plus VALUES in `src/config.js`, APPENDS in `src/events.js`).

## Progress

(Second sim agent; the first was cut off without notes. Keep this section current.)

- DONE: read GDD, CONTRACT, architect + foundation-fixer notes, config.js.
- DONE: read the inherited `src/sim.js` line by line against CONTRACT B/C. It is complete and sound (kept). Nothing in it had to be rewritten; planned small fixes are listed under "Review of the inherited sim".
- DONE: `src/bot.js` written (Bot.STUB false), second version (see "Bot"). `node test/sim.test.js --html=none`: parts 1-4 green (649 checks).
- DONE: pacing baseline at `costFactor` 1.0, NO config value changed: focused medians match the GDD §14 table within seconds (Golden Tree 11:12, aim 11:00; table under "Pacing").
- DONE: small sim fixes 1-5 (list under "Review of the inherited sim"), all in `src/sim.js`.
- DONE: `test/sim.test.js` restructured: parts 4 and 5 are started at the END of the file; an `Auditor` (independent mirror of the world built from the event stream) + `world()` / `mkSave()` / `expectedOpen()` helpers exist and the Auditor already runs inside every playthrough of part 4 (10 + 10 games green, 649 checks, Golden Tree median 10:57).
- IN PROGRESS: part 5 = `family('name', fn)` blocks, inserted at the marker `//__FAMILIES__` in `test/sim.test.js` (run one with `node test/sim.test.js --html=none --only=rules --family=<text>`). Families still to write are listed under "Test plan".
- NEXT: speed measurement -> browser smoke test with `index.sim.html` (?seed=1037&bot=1&debug=1) -> final `node build.js --check`, delete `index.sim.html`, final pacing table into these notes.
- KNOWN PROBLEMS: none open.

Scratch tools (not in the project, safe to lose): `/private/tmp/claude-501/s/205330006930/scratchpad/pace.js` (medians with config overrides), `timeline.js` (30 s economy timeline), `botprof.js`.

## Review of the inherited sim (what I checked, what I change)

Checked against CONTRACT B.4 / C line by line: step order, spin start rule, beat schedule, scripted results, mega Jackpot, drops, fruit life, pickup / unload, coins, pads, cats, customers, guide, finale, save, stress, check. All as specified.

Changes made (each small):
1. a customer whose first fruit was taken by the other counter before it hopped (took 0 at the end of the service) is first in line again and gets a whole service when stock arrives (before: it left with exactly one fruit).
2. guide: two refinements (see Decisions).
3. `pad.offer` (a temporary field that came and went on pad objects) replaced by a local scratch array.
4. BUG: `create({ save })` left pads that had sold levels but were not on offer in state `'hidden'` (check() failed for almost every mid-game save). Fixed in `applySave`.
5. BUG: `toSave` during the 0.8 s pay stream lost the price (taken from the balance, purchase not yet bought). The price of a paying pad is now added back to the saved balance.
6. a save claiming more than 100 h of play time is cut to 100 h (the per-second statistics would otherwise allocate one array entry per claimed second).
7. haulers in `unload` / `wait` stand still (before: they kept creeping the last 0.45 u to their slot while "waiting").

## Test plan (part 5 families)

slot outcomes; scripted moments; spin cycle + lever cat + ground cap; carrying; stand and customers; coins; pads; cats; guide (first minute); finale; save round trip; stress; robustness (idle, random walk, parked); same-step triggers; determinism (key order / JSON clone); speed; bot quality.

## Bot (src/bot.js)

Decision order = GDD §16 / CONTRACT D.4: (0 stay on a paying pad; finish an unload that is running) 1 cheapest open pad when affordable, 2 coin mat when it would make that pad affordable or before any pad exists, 3 delivery zone with a full stack (stays until the stack is empty), 4 spin spot when the tree is ready for a pull, 5 nearest ground fruit, 6 otherwise the spin spot.

Refinements ("bot details beyond §16" are the sim agent's, CONTRACT J):
- Fruit a cat has claimed is left to that cat (the bot only targets unclaimed fruit; what lies within reach hops on anyway).
- Partial stack: delivered only when NOTHING ELSE IS USEFUL = fruit on the head, nothing unclaimed to pick up and the tree cannot be pulled (paused by the ground cap). First version delivered whenever "no ground fruit and the tree is busy" (the literal D.4 sentence): the bot then spent 37 % of its time walking 3-fruit stacks to the stand, pulled the lever once per 6 s instead of once per 3 s, and the game was production-starved (Golden Tree median 12:06). Standing on the spot until the stack is full is what a sensible player does; with it the medians land on the GDD §14 table.
- No Lever Cat: while the fruit lying around would not fill the stack, the bot times its walks so that it is back on the spot when the running spin ends (it only fetches fruit it can fetch in time).
- Lever Cat at work and haulers hired: the bot's own pull is worth +50 % harvest, so it stays on the spot and goes carrying only when unclaimed ground fruit >= half its stack cap (`botTune.helpAt`) or the tree is paused, and then until no unclaimed fruit is left. Tried helpAt 0.25 / 0.5 / 1.0: Golden Tree 11:27 / 11:12 / 11:13.
- Coin mat: no trip once the Cashier Cat is at the till (it sweeps within 3 s).
- Same pad again (next level affordable): steps off the plate and on again (`needStepOff`).
- Careless: stands still in stretches of 2..5 s, plays 3.6..9.4 s in between (35 % idle on average), from `bot.rng`. The focused bot never draws.
- Movement: `Sim.route` round the trunk and the stand, eases off inside 0.3 u of a point target, stops inside zones.

## Pacing (costFactor 1.0, no config change), 10 seeds, medians

```
              firstSale firstUpg firstJack uncommon firstHauler leverCat  rare  3haul+cash  epic  legendary golden  longest gap
GDD §14 aim     0:15     0:35     1:00      1:20     1:50       4:00     5:25    7:05      7:30    9:30    11:00
focused bot     0:11     0:30     0:52      1:22     2:00       4:04     5:24    6:55      7:29    9:40    11:12     41 s
careless aim    0:25     0:50     1:20      1:55     2:45       5:40     7:35    9:40     10:10   12:25    14:05
careless bot    0:13     0:39     1:00      1:46     2:35       5:00     6:46    8:29      8:56   11:06    12:57     55 s
```
(to be re-measured after the sim fixes; final table at the end of the job)

## Decisions

- `Sim.route(px, py, tx, ty, r, standSolid, out)` is public (inherited): the bot steers with the same way-round-the-solids the haulers use.
- `C.simTune` and `C.botTune` hold the sim's and the bot's own small numbers (staggers, tolerances), per CONTRACT A.6.

## Config / events changes

- none (config.js and events.js are untouched).

## Requests

(none yet)

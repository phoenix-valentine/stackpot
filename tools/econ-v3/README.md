# tools/econ-v3 — the economy model behind GDD-v3.md and GDD-v4.md

A small model of the game's economy (not the game). It answers: when is the house finished, what holds income back, and what is each pad, kitten and special pad worth?

    node tools/econ-v3/run.js                 timeline, stand, which stage limits income, growth
    node tools/econ-v3/run.js worth           what every pad, kitten and special pad is worth over a game
    node tools/econ-v3/run.js felt            what each pad changes at the moment it appears
    node tools/econ-v3/run.js traps           other ways to play, each switch off, luck
    node tools/econ-v3/run.js all seeds=200   everything (about two minutes)
    node tools/econ-v3/tune.js                finds prices for the schedule in config.js

Every number is in `config.js` (function `v3()`), and they are the starting values written in GDD-v3.md and GDD-v4.md.
The model before it is `tools/econ-v2` (GDD-v2.md).

Results of 22 December 2026 (200 games): house finished at 18:48 (about 16:15 to 22:00); careless bot 22:16;
the fixed first game 18:54; stand empty 24% of the time; income held back by growing / carrying / selling for
26% / 46% / 27% of the game; coins per minute grow 67 times; a bot that buys at random needs 22:38, and one that
pours everything into the house first 21:06 (two hours without the rule `houseNeeds`).

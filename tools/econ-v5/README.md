# tools/econ-v5 — the economy model behind GDD/GDD-v5.md

The simple core loop: no golden fruit, sticky reels, Giant Fruit, pot, special customer or special pads.
Eight kittens: five helpers arrive with the first five house parts; the Lever Cat, the Cashier Cat and the
Lucky Cat are pads. It uses the code of tools/econ-v3 with one addition (sim.js).

    node tools/econ-v5/run.js            timeline, stand, limits, growth, each pad, other ways to play
    node tools/econ-v5/tune.js           finds prices for the schedule in config.js

Results of 23 December 2026 (200 games): house finished at 18:29 (17:15 to 19:35); careless bot 20:26;
Lever Cat 6:36, Lucky Cat 11:16, Cashier Cat 14:41; stand empty 14% of the time; income held back by
growing / carrying / selling for 22% / 51% / 27% of the game; coins per minute grow 68 times; a bot that buys
at random needs 23:42; a bot that pours everything into the house needs 22:22 with the rule "new pads first"
(houseNeeds = 1) and over two hours without it.
Under +10% coins per minute at the moment they are bought: Bigger Basket 1 and 2, Bushier Tree 1, Lever Cat,
Speedy Boots, Bigger Stand 2, Oiled Reels 2.

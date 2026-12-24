# tools/econ-v5 — the economy model behind GDD/GDD-v5.md

The simple core loop: no golden fruit, sticky reels, Giant Fruit, pot, special customer or special pads.
Eight kittens: five helpers arrive with the first five house parts; the Lever Cat, the Cashier Cat and the
Lucky Cat are pads. It uses the code of tools/econ-v3 with one addition (sim.js).

    node tools/econ-v5/run.js            timeline, stand, limits, growth, each pad, other ways to play
    node tools/econ-v5/tune.js           finds prices for the schedule in config.js

Results of 23 December 2026 (200 games): house finished at 18:44 (17:39 to 19:53); careless bot 19:54;
stand empty 16% of the time; income held back by growing / carrying / selling for 26% / 46% / 28% of the game;
coins per minute grow 74 times; a bot that buys at random needs 27:51; a bot that pours everything into the
house needs 145 minutes without the rule "new pads first" (houseNeeds) and 23:05 with it.
Weak at the moment they are bought (under +10% coins per minute): Bigger Basket 1 and 2, Bushier Tree 1,
Lever Cat, Speedy Boots, Bigger Stand 2, Cashier Cat, Cat Backpacks, Lucky Cat.

# Stackpot! — Ideas and wishes

This file belongs to `GDD-v2.md`. It holds everything that is **not** built in the heart run, and the list that shows where each of Phoenix's wishes went. It stays with Phoenix; the build team does not get it, so that nobody builds from it by mistake.

Sources, all word for word in `docs/`: Phoenix's playtest notes (`playtest-notes-2026-12-21.md`), the design interview (`interview-2026-12-22.md`), and the ideas from ChatGPT (`chatgpt-ideas-2026-12-22.md`). The first design document is `GDD.md` with `GDD-full-game-notes.md`.

---

# Part A — The idea bank

Everything here is saved on purpose and none of it is decided. Nothing here is built in the heart run. Ideas marked **(heart)** would change the core loop, so they need a decision before they are tried.

## A.1 The slot machine, more ideas

- **Cascading reels (heart).** Matching symbols pay and vanish, new ones drop in, another match pays again. Chains of wins. Risk: slows spins and turns into noise late in the game.
- **Echo branch.** A pair leaves two fruits waiting on a branch; any later reel with that fruit completes it for a bonus.
- **Fruit sandwich.** When the outer reels match, they squeeze the middle fruit and it multiplies.
- **Special symbols.** A rainbow fruit that matches anything, a golden fruit worth more, a ×2 symbol.
- **Fever.** Matches fill a meter; when full, ten seconds of fast lucky spins and faster music.
- **Feed the tree.** Pay coins for one golden spin with better odds. (This would be a bet, so it breaks the rule that you never bet anything.)
- **Bonus round: fruit rain.** Three star symbols make fruit pour for ten seconds.
- **Mystery gift box** that sometimes falls from the tree.
- **Choose your first reel.** Two spin spots, each guaranteeing a different fruit on reel one.
- **Merging on your head (heart).** Three of the same fruit in a row on your stack merge into one bigger fruit.
- **Your head as a slot machine (heart).** Carry two of a kind; a matching symbol on any reel sends you the third.
- **Jackpot collection board.** Sixteen fruit shapes; each first jackpot fills one in.
- **Record sign.** A wooden sign shows your best spin ever; beating it is celebrated.
- **Growing the orchard.** A first jackpot of a fruit plants a small tree that adds fruit whenever that symbol appears.
- **Fruit pinball.** Falling fruit bounces off branches and flowers, some paths doubling it.
- **Jackpot shockwave.** A jackpot sends all fruit on the ground flying to the stand.
- **Fruit train.** Matching fruit on the ground links up and follows you like ducklings.
- **Wobbly branch.** In place of the pot: one big bonus fruit sits on a crooked branch; falling fruit bumps it toward the edge until it drops.
- **Golden branch.** In place of the Lever Cat's call: a special spin waits as a golden branch for as long as you like; walk under it to play it. No clock.
- **Growing in stages.** A fruit swells through several stages before it drops, so you slowly see how good it is.
- More reels, if they ever improve the machine.

## A.2 The goal and what comes after

- **After the house.** The game is over when the house is done, and then it plays itself. Open question: an ending and done; an endless mode; or a restart with a bonus (prestige)? Rule from the first document: no restart that only takes things away, and no slowing down just to make the game longer.
- **Replay value.** Phoenix wants a game people start again and again, not one they finish once. What makes a second run different and better? Runs of 20 to 60 minutes, at least three hours of content in total. To find out: how long is one run in successful incremental games? A cheap first step: the end card keeps your best time.
- **Other goals**: a bigger house, a whole farm, a town; saving up for something; filling a collection.
- **The house as upgrades** and not a building site: tent, bigger tent, wooden shack, stone house, modern house.
- **A family** that moves into the finished house with you.
- **The Golden Tree** (the old last upgrade: the tree turned gold and gave many more jackpots) could return as a late upgrade.
- **More reasons to build**: house parts with their own small perks; decorating the house; a garden.
- **A story at the start.** How did this family get a slot machine tree? One idea: a poor farming family, a strange seed. Open question: how much story does a wordless, cozy game want?
- **A little challenge.** The game may be too easy. Optional goals, trade-offs, orders with rewards, without breaking the cozy rules.

## A.3 Surprises and events

- **The truck.** A truck pulls up; fill it in ten seconds for a bonus. (Open question: does a timer fit the cozy rules? A version without a clock: the truck waits, but the bonus is biggest when it is filled fast.)
- **Box orders.** A customer wants a certain mix of fruit, and pays extra for it.
- **Farmers market day**, fruit festivals, rare happenings in the yard.
- **More special customers**: characters with their own look and wishes, a wagon, a bulk buyer; a cart that holds as much as your whole stand.
- **Seasons** as big chapters, each with its own fruit, look and twist.

## A.4 More business

- **The stand as a shopkeeper game**: prices, displays, decoration, regulars.
- **A juice or smoothie stand** that pays more for certain fruit.
- **Cooking**, a kitten cook, dishes made to order, a small restaurant.
- **From stand to market to supermarket.**
- **Beyond the yard (heart)**: your own land, a full farm, new areas, with the first yard running on its kittens.
- **Processing**: jam, dried fruit, baskets.

## A.5 More upgrades and more choice

- More kinds: pickup reach, pickup speed, unloading speed, selling speed, jackpot size, fruit value, kitten speed, specialist kittens, more stations.
- Upgrades that work together. Branching paths. Rare, powerful upgrades.
- Let the player steer the odds: favor certain fruit.
- Rules to keep: one exciting upgrade beats ten small ones; never show too many choices at once.
- The next pad group waits in the ground as closed buds, so you can count what is coming but not see what it is.
- Hold a key to show all pad signs at once.

## A.6 Walking away, other answers

If sleepy cats do not feel right: a limit on how many coins the tray holds; kittens that need a pat now and then; or accepting idle play and designing for it.

## A.7 The look

- **The art style.** A screenshot must be recognized at once as Stackpot. Candidates to explore with concept art: chunky pixel art; pixel art with a 3D feel; soft low-poly 3D; hand-painted storybook; clay or toy-like.
- **Flat, 2.5D or 3D**: decided on 22 December 2026 after three look tests: 2D. The 2.5D and 3D test versions are kept (`index.look25d.html`, `index.look3d.html`) in case the question comes back.
- **Hand-made feel.** It must look as if a person with taste made it.
- **Characters redone**: the player, the customers, the kittens, with better animation; characters seen from eight directions instead of two.
- **More customer variety**, keeping the mix of ages, genders and skin colors.
- **The avocado.** It is drawn cut in half, because a whole one looks like a pear. Try a whole one, or swap it for another fruit. A new fruit must grow on a real tree and be about the size of the others.
- **The yard and its surroundings**: better level design, more to look at.
- **Effects**: redone once the style is chosen.
- Tools Phoenix has: PixelLab, Midjourney, ChatGPT images. They cost credits; ask first.

## A.8 Sound and music

- **ElevenLabs** sound effects to replace the code-made ones, chosen by ear.
- **A soundtrack** (Suno or ElevenLabs): cozy, childlike, in the game's key and tempo, so the playing blends into it.

## A.9 Other platforms

A phone version with its own layout and touch controls. Steam features: achievements, cloud saves, a title screen, more options (key rebinding, language, separate music volume), controller rumble on jackpots.

## A.10 Testing with people

Later: let a few people play without explaining anything. Watch what they repeat, where they hesitate and when they stop.

---

# Part B — Where every wish went

Phoenix's playtest notes (`docs/playtest-notes-2026-12-21.md`), the interview (`docs/interview-2026-12-22.md`) and the ideas from ChatGPT (`docs/chatgpt-ideas-2026-12-22.md`) are the sources. Each wish is listed once. Section numbers point into `GDD-v2.md`; "A.x" points into the idea bank above.

| Wish | Where |
|---|---|
| Simple and fun before anything else | 1.3 (1) |
| Cozy, colorful, happy, safe for kids, no violence | 1.2, 2.15 |
| Not too many restrictions; the document is a vision | 0 |
| Slot machine more like a slot machine: anticipation, "what if" | 2.3 |
| Jackpots more exciting, more for rarer fruit | 2.3 (6, 7) |
| Fruit with weight; see it in boxes and baskets | 2.4, 2.6, 3.1 |
| Coins thick and heavy; flow in one by one; flow out when paying | 2.7, 2.9, 3.2 |
| No plus signs on coin pickup | 2.7 |
| Coins fly straight to the player | 2.7 (TRY) |
| Big sales feel big | 2.6 |
| Customers show they are satisfied | 2.6 |
| Upgrade pads: visible progress, build-up, pop, visible change | 2.9, 3.6 |
| Know what an upgrade does | 2.9, 4.3 |
| More choice in upgrades | 2.9 (groups), A.5 |
| A better goal than the Golden Tree: build a house | 2.8, 2.14 |
| A reason to pay into the house during the game | 2.8 (places for kittens, pad groups) |
| Nothing to do after the end; prestige; endless mode | 2.14 (known gap), A.2 |
| Replayable game | A.2 |
| Walking away finishes the game | 2.11, A.6 |
| Surprises, ups and downs, less predictable | 2.3, 2.12, A.3 |
| Special customers | 2.12, A.3 |
| Truck, box orders, farmers market | A.3 |
| Sound and timing like ASMR; everything on one beat and key | Part 3 |
| Better sounds with ElevenLabs; soundtrack with Suno | 3.5, A.8 |
| The cutest kittens | 1.2, 2.10, A.7 |
| Rare fruit glows more clearly | 2.4 |
| Customer variety, expanded | 2.6, A.7 |
| Fruit stand as a shopkeeper game; juice stand; cooking; market | A.4 |
| Bigger game: farm, new land | A.2, A.4 |
| A story | A.2 |
| Progression wilder | 2.9 (bigger end sizes), 2.16 (higher growth target) |
| A bit more challenge | A.2 |
| A full game of three hours or more; run length | A.2 |
| Art style that stands out; pixel art; hand-made look | 1.3, 5.2, A.7 |
| 2.5D or 3D; thickness | 3.1, 5.2, A.7 |
| Eight directions for characters; characters redone | A.7 |
| Avocado | 2.4, A.7 |
| Better level design | A.7 |
| A computer game for Steam, not a phone game | Part 4, 5.4 |
| Want one more after every step | 1.2, 5.7 |
| Selling feels like getting rich | 2.6, 2.7 |
| Everything is physical and visible | 1.2, 1.3 |
| Sounds do not overpower each other | 3.4 |
| A house for you and your family | 2.8, 2.14 (the house); A.2 (the family, not in this run) |
| Upgrade pads thick, almost 3D | 2.9 |
| Lots of settings to play with | 4.5 |
| Review every part of the game | Part 2 as a whole; the idea bank |
| Start over with a fresh team; build in stages; heart first | 0, 5.6 |
| Ideas from the first design document | the idea bank |
| Ideas from ChatGPT | 1.4 (five kinds of fun), 2.3 (sticky reels, Giant Fruit, the pot, the tree's voice), 2.10 (the giant flies to the player), A.1, 5.7 |

---

# Part C — What Claude decided for you

Things the new document decides that you did not decide yourself. Each can be changed; most have a switch or a slider in the test menu.

**The slot machine**
1. The odds: 70% three different, 27% a pair, 3% a jackpot; a pair drops 7 fruit and a jackpot 18. (Before: 65 / 30 / 5 and 5 / 12.)
2. Vines lock 35% of pairs, and a locked spin hits 30% of the time. A miss pays the pair again.
3. On a near miss, the fruit you wanted often stops one step away from the line.
4. The Giant Fruit: only you carry it; it takes no room; at the stand it bursts straight into coins, with no customer. A second jackpot makes it grow.
5. The pot is full at 12 fruit and then tips over by itself.
6. No vines before the first jackpot, and the first locked spin always hits, so new players understand it.
7. The word "jackpot" never appears on screen.

**Coins and pads**
8. Every pad can be paid little by little, and what you paid stays paid. (Before: all or nothing. You asked for this only for the house.)
9. Big amounts: coins still fly one by one, but each flying coin is then a stack or a sack, so no payment takes longer than about four seconds.
10. The Cashier Cat throws the coins to you, so you keep seeing them. (Before: they went silently into the number.)
11. The upgrade sign also shows when you walk up to a pad, not only with the mouse.

**House, kittens, customers**
12. Seven house parts. Each of the first six gives a place for one kitten and a new group of upgrades.
13. The house is a little under half of all coins. A tested alternative makes it about 60%.
14. The Lever Cat and the Cashier Cat appear together when only one place is free, so you must choose.
15. The Lever Cat stays slower than you (as before). It calls you at most once a minute; your own pull then has a better chance.
16. Sleepy cats: "playing" means moving. Standing still on the spin spot does not count; your farmer falls asleep too.
17. The special customer waits at its own place until three baskets are full, then pays double. It comes only after the first kitten.
18. Bigger end sizes, for a wilder finish: carry 36, tree size 4, stand 150, kitten backpacks 14.

**The computer game**
19. No touch controls in this run. (You said "why not" when the joystick already existed; built from zero it costs work.)
20. Words only in menus, on pad signs and on the end card.
21. Saving is built last and may be left out of this run.

**The big run**
22. It stops and waits for you after stages 1, 2 and 3. Later stages keep going while you play.
23. At most six builders work at the same time; more effort goes into review.
24. The bot should finish in 15 to 20 minutes, so that a person lands near 20.

**Also decided**
25. The ending has no family: you move into the house with your kittens. (In the interview you said yes to "your family moving in". The family is saved as idea A.2, because the player's own look is not decided yet.)
26. The growth target is 50 times more coins per minute and a yard 5 times as busy. (Two reviewers asked for 100 times; the simulation reaches about 60.)
27. Which pad sits in which group, and every price. The Lever Cat now comes later (about minute 8), so you pull the lever yourself for the first third of the game.
28. The first spins are staged: spin 1 is a pair, no jackpot in the first four spins, a sure jackpot by spin 8.
29. The slow third reel plays on every spin where the first two reels match, also on the cat's spins.
30. Three time values: the Lever Cat waits about ten seconds for you, with no clock on screen; the yard falls asleep after about a minute without moving; the special customer comes every minute or two.

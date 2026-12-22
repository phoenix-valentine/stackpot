# 7

VERDICT: The design holds up as an economy: nothing can be lost, no player can get stuck, the new slot machine works with every TRY switch on or off, and the kitten and Giant Fruit choices are sound. But the numbers in 2.8 and 2.9 are far off. In my model the first guesses give a 28-minute game (target 17 to 23) with a 4-minute wait for the last house part. Tested prices fix this: house finished at 20:00 (17:35 to 22:15), careless bot 23:23, longest wait 1:22, coins per minute x64. The single most important problem after the prices is that "coins flow one by one" has no time limit: read literally, paying takes 10 minutes of standing on pads and the game runs 25 minutes. Note that the model runs about 7% slower than the first prototype's real bot, so real times should land a little earlier than the ones I report.

## 1. [critical] 2.8, 2.9, 2.16
PROBLEM: The first-guess prices do not meet the pacing table. Everything together costs 30,458 coins. Model result over 200 seeds: house finished 27:55 (25:24 to 31:13), careless bot 32:54 (target 30:00), Upper floor 14:18 (target 10:30), Roof 23:38 (target 16:30), longest wait 3:49 (target 1:30). In 82% of games the longest wait is the last part: Home costs 9,000 and nothing else is left to buy, so the player saves for about 3:52.
FIX: Replace the price tables with the tested ones in the report (sections B and C). Everything together then costs 17,656. Result: house finished 20:00 (17:35 to 22:15), careless bot 23:23, first sale 0:09, first upgrade 0:27, first kitten 2:20, second kitten 5:24, longest wait 1:22, coins per minute 36 in the first minute and 2,321 in the last (x64). For later tuning add to 5.5: "5% on all prices is about one minute of game length" (tested: x0.9 gives 17:48, x1.1 gives 21:56).

## 2. [critical] 2.7, 2.8, 2.9, 3.2
PROBLEM: "Coins flow out of you one by one" has no time limit. The fastest rhythm in 3.3 is a coin per quarter tick, about 30 a second. The game needs about 17,650 coins paid in, so that is about 10 minutes of standing on pads. Tested: the house is finished at 25:17 instead of 20:00, the longest wait grows to 2:06, and growth drops to x30 (target x40). A team that reads the sentence literally builds this.
FIX: Add to 2.9 "Paying a pad" and to 2.8: "Paying takes about 1 second for a small price and never more than about 3 seconds for the biggest. Later in the game one flying coin stands for many: single coins, then stacks, then sacks. The bar and the number are exact; the flying coins are the show." My tested numbers: 0.4 s wait on the pad, then 0.6 s plus a little more for bigger prices, at most 3 s.

## 3. [major] 2.8 table, 2.9 group table, 2.16
PROBLEM: The end of the game has too little in it. The Roof gives room 6 and no pads, so after it only Hauler 4 and Home are left. 2.16 wants the Roof at 16:30, the end near 20:00 and no wait over 90 seconds: that cannot hold with one purchase in 3.5 minutes. With the groups unchanged, my best prices put the Roof at 18:54 and the sixth kitten moves in at 19:26, about a minute before the end.
FIX: Let the Roof reveal one last group G, and move Oiled Reels 3 from F to G. Paste: Roof row "room 6 · pad group G"; group F "New Fruits 4, Second Counter"; new row "G | Roof | Oiled Reels 3". Tested: Roof 17:24, sixth kitten 18:06, Oiled Reels 3 18:42, Home 20:00, longest wait 1:22. Oiled Reels 3 fits here: it adds almost no income (+2%) but the fastest spins make the last minutes the busiest. If the groups must stay as they are, use the fallback prices in report section H (finish 20:35, longest wait 1:26).

## 4. [major] 2.9 last line ("No trap exists"), 2.15
PROBLEM: "Every pad raises income" is not true in this version. The tree makes about 6 fruit per spin (the first prototype: 4) but carrying is unchanged and rooms hold back the haulers, so the yard is short of carrying all game. Measured gain at the moment each pad is offered: Oiled Reels 1/2/3 +2% / +5% / +2%, Signboard +1%, Bigger Stand 2 +3%, Second Counter +2%. New Fruits 1 to 4 give +58% / +48% / +45% / +41%: always the obvious pick. Never buying New Fruits costs 29 minutes; never buying the whole Oiled Reels line costs 1:11. A bot that buys in random order needs 27:21 (worst tenth 47:41) instead of 20:10.
FIX: 1) Price by worth, as in my tables: inside a group the weak pads are cheap and New Fruits is the dearest, so "cheap ones first, or save for the big one?" is a real choice. 2) Replace the sentence with: "No pad is a dead end: nothing is lost, and a poor order only means slower progress. New Fruits is the strongest pad of its group and costs the most. Oiled Reels, the Signboard and the Second Counter are cheap, because they pay off only when the kittens can carry what the tree makes." 3) Optional, not tested: swap Oiled Reels 1 (group A) with Speedy Boots (group B), so all three starting pads help at once.

## 5. [major PHOENIX] 2.8, 2.16 (longest wait)
PROBLEM: Two wishes pull against each other. Phoenix said the house is "very expensive, very big, takes a while"; the first guess made it 63% of all coins. But 2.16 allows no wait over 90 seconds. With that rule a house part can cost at most about 65 seconds of income, and the house is 44% of all coins.
FIX: Put this choice to Phoenix. A (my tables, my pick for the first playtest): nothing takes longer than 90 seconds; house parts take 35 to 75 seconds each. B (tested): house prices x1.5 (80 / 230 / 570 / 1,280 / 1,650 / 3,300 / 4,500) and pad prices x0.75. The house is then 61% of all coins, each part takes 1:05 to 1:45, the longest wait is 1:56, the end stays at 19:46. B needs the half-built part to show steps while the bar fills. The test menu already has a "house prices" slider, so he can try both.

## 6. [major] 2.3 item 3 and last line, 2.9 Lucky Clover
PROBLEM: Lucky Clover has no numbers ("more pairs and jackpots, vines lock more often and hit more often"), and the text does not say whether a sticky spin can lock again. A team must invent both, and the jackpot rate decides a large part of income.
FIX: Paste the table in report section A: pair 27% to 34%, jackpot 3% to 5%, vines lock 35% to 50% of pairs, locked spin hits 30% to 40%. Counting sticky hits, a jackpot comes every 19 spins before the clover and every 10 after. Tested: the clover is worth +10% income when bought and about 50 seconds of game time. Add: "A spin with locked reels never locks again."

## 7. [major] 2.10, 2.6, 2.3 item 5, 5.5
PROBLEM: Some numbers the 20 minutes rest on are not in the document. Haulers are only "slower than the player" and "walk faster" with backpacks. A customer's serving time is missing; it sets how much one counter can sell. The Cashier works "every few seconds", the pot tips "within a few spins". The careless bot's idle time has no length; with long breaks the sleepy cats would change the result.
FIX: Add the numbers I tested with. Hauler: 3.5 s for the tree-to-stand walk, 2.8 s with backpacks (one hauler then carries about 40 fruit a minute, about 75 with backpacks; 20% slower haulers make the game 33 seconds longer). A customer is served in about 1 second, whatever the basket size. The Cashier Cat sweeps every 3 seconds. A full pot tips 1 or 2 spins later. The careless bot stands still in short stretches of 2 to 5 seconds.

## 8. [minor] 2.3 scripted moments, 2.16 first jackpot
PROBLEM: "A jackpot by spin 12 at the latest" is too late for "first jackpot by 1:15". Spins take 3.2 s now and each one drops more fruit to carry, so the bot makes only 7 or 8 spins in the first minute. Spin 12 comes at 1:00 to 1:11 in the median game and at 1:11 to 1:22 in the slow tenth. Also: spin 1 is a scripted pair and vines can lock it, so 1 game in 10 has its first jackpot on spin 2, at 0:05.
FIX: Change to "a jackpot comes by spin 8 at the latest". Tested: first jackpot at 0:46, slow tenth 0:49. If the very first seconds should stay small, add "no vines before the first jackpot" (lead designer's call; not needed for the economy).

## 9. [minor] 2.12
PROBLEM: "Up to three baskets" is unclear. In the model the boxes are empty 78% of the time, because fruit sells as fast as it arrives. A special customer who takes only what is in the boxes at that moment buys very little.
FIX: Write: "They stand at their own place beside the counter and stay until their three baskets are full, then pay double." Tested: the special customer then brings 5% of all coins; switching it off makes the game 1:01 longer. With "takes what is there" it is worth about half of that.

## 10. [minor] 2.9 (cat pads need a free room), 2.8 (pay a little at a time)
PROBLEM: The only way coins can sit useless: the player pours coins into a cat pad while no room is free. The pad cannot finish until the next house part is built.
FIX: Add one line to 2.9: "A cat pad with no free room is closed: it shows a small house sign and takes no coins." With that, nobody can get stuck: every coin stays where it was poured, income never stops, and even a bot that only ever pays the house finishes (in 2 hours 13 minutes, so the guide marker should point at the cheapest pad the player can pay, as 2.13 already says).

## 11. [minor] 2.10 Lever Cat calls you (TRY)
PROBLEM: No trap, but the numbers are worth knowing. The cat calls about once a minute, and about twice a minute after Lucky Clover (22 calls per game). The tree waits 72 seconds per game in total. Answering every call ends the game at 20:05, never answering at 20:42. With the call switched off the game is 36 seconds shorter.
FIX: No change needed for the economy. If two calls a minute feel like nagging in the playtest, two tested ways: Lucky Clover leaves the lock chance at 35% (19 calls, finish 20:18), or the cat waits 6 seconds instead of 10 (ignoring it then costs 8 seconds per game instead of 37).

## 12. [minor] 2.3, 2.16
PROBLEM: Luck moves the game length, though not wildly. Over 300 seeds: fastest 15:12, lucky tenth 17:37, median 19:57, unlucky tenth 22:22, slowest 25:09. Jackpot showers and Giant Fruit are 22% of what the tree makes (13% to 33% between seeds). One late legendary jackpot is 54 durians plus a giant, 4,500 coins: more than the price of Home.
FIX: Keep it: this is what makes it a slot machine, and all seeds between the lucky and unlucky tenth stay inside 17 to 23 minutes. Write the range into 2.16 so the build team does not treat a 22-minute seed as a bug: "House finished: 17:00 to 23:00 for the median game; single lucky or unlucky games may land 2 to 3 minutes outside."

STRENGTHS:
- The new slot machine is safe to experiment with. With the same prices, each TRY feature switched off moves the end by less than 2 minutes (sticky reels off 21:23, Giant Fruit off 21:32, pot off 20:15, special customer off 21:01), and with all of them off the game still ends at 24:53. Phoenix can flip switches freely.
- The Giant Fruit is clearly worth fetching: it brings 14% of all coins, and never fetching it makes the game 1 minute longer. The first one is worth 12 coins when the player has earned about 30.
- "Next kitten or Lever Cat" is a free choice with no wrong answer: Lever Cat first ends at 20:10, Hauler 2 first at 20:36. Only pushing the Lever Cat to the very end is clearly worse (24:15).
- Sleepy cats do their job. Five minutes away at minute 10 brings in 585 coins (about 3% of what is still to pay) instead of 1,566 without them.
- "Nothing is ever lost" plus paying a little at a time means no dead end exists. This is the strongest safety net in the document; keep it exact.
- Rooms and pad groups give the game a good rhythm: four quick purchases (25 to 55 seconds apart), then a house part (35 to 75 seconds). The house is never a bad buy: buying it as early as possible ends at 19:49, the same as cheapest-first.
- The growth target is met easily (x64 against x40), so "start small, end spectacular" is real in the numbers.
- Section 5.5 is right: one bot, many seeds, and one price factor is enough to move the whole game length. Keep it as written.

REPORT:
ALL NUMBERS BELOW ARE FROM MY MODEL, NOT FROM THE GAME. Calibration: with the first prototype's rules the model's bot finishes at 11:45; the real first prototype's bot finishes at 10:57. So the model is about 7% slow, evenly over the game. Expect real times a little earlier.

A. SLOT MACHINE (paste into 2.3)

| Result | Start | With Lucky Clover | Fruit |
|---|---|---|---|
| Three different | 70% | 61% | 3 x q |
| A pair | 27% | 34% | 7 x q |
| Jackpot (rolled) | 3% | 5% | 18 x q, plus one Giant Fruit |
| Vines lock a pair (TRY) | 35% of pairs | 50% of pairs | next spin: only reel 3 spins |
| A locked spin hits the jackpot | 30% | 40% | on a miss the pair pays again; it never locks again |

- Counting sticky hits: a jackpot every 19 spins at the start, every 10 with the clover.
- Scripted: spin 1 is a pair; a jackpot by spin 8 at the latest (was 12); first spin after New Fruits is a pair of a new fruit.
- Pot: +1 x q fruit per spin that is no jackpot; full at 30 x q; tips 1 or 2 spins after it is full, or at any jackpot. Keep 30.
- Giant Fruit: 12 x q fruit of its kind. Keep 12 (tested 6: finish 20:35; 20: finish 18:24).
- What the tree makes, by value: three different 19%, pairs 28%, sticky spins 21%, jackpot showers 8%, pot 10%, Giant Fruit 14%.

B. HOUSE PRICES (paste into 2.8)

| Part | Gives | Price | Built at (median) |
|---|---|---|---|
| 1 Foundation | room 1 · group B | 50 | 1:53 |
| 2 Ground floor | room 2 · group C | 150 | 4:49 |
| 3 Windows and porch | room 3 · group D | 380 | 8:13 |
| 4 Upper floor | room 4 · group E | 850 | 11:22 |
| 5 Upper walls | room 5 · group F | 1,100 | 14:46 |
| 6 Roof | room 6 · group G | 2,200 | 17:24 |
| 7 Home | the ending | 3,000 | 20:00 |

House total 7,730 (44% of all coins).

C. PAD PRICES (paste into 2.9)

| Group | Appears with | Pads and prices |
|---|---|---|
| A | first coins | Bigger Basket 1: 12 · Oiled Reels 1: 14 · New Fruits 1: 30 |
| B | Foundation | Hauler Cat: 40 · Signboard: 55 · Speedy Boots: 65 · Bushier Tree 1: 80 |
| C | Ground floor | Lever Cat: 100 · Bigger Stand 1: 110 · Bigger Basket 2: 130 · New Fruits 2: 180 |
| D | Windows and porch | Oiled Reels 2: 200 · Cat Backpacks: 300 · New Fruits 3: 400 · Cashier Cat: 480 |
| E | Upper floor | Bigger Stand 2: 450 · Lucky Clover: 550 · Bushier Tree 2: 700 |
| F | Upper walls | Second Counter: 700 · New Fruits 4: 1,200 |
| G | Roof | Oiled Reels 3: 1,600 |

Haulers cost 40, 230, 900, 1,400. Everything together: 17,656.

D. MILESTONES (200 seeds, sensible bot; median, then lucky tenth to unlucky tenth)

| Moment | Median | Range | Target in 2.16 |
|---|---|---|---|
| First sale | 0:09 | 0:09 to 0:10 | by 0:20 |
| First upgrade | 0:27 | 0:17 to 0:30 | by 0:45 |
| First jackpot | 0:46 | 0:05 to 0:49 | by 1:15 |
| Foundation | 1:53 | 1:40 to 2:03 | about 1:45 |
| First kitten | 2:20 | 2:01 to 2:33 | 2:00 to 3:30 |
| Ground floor | 4:49 | 4:15 to 5:20 | about 4:30 |
| Second kitten | 5:24 | 4:45 to 5:56 | by 6:30 |
| Upper floor | 11:22 | 10:21 to 12:31 | about 10:30 |
| Roof | 17:24 | 16:00 to 19:23 | about 16:30 |
| House finished | 20:00 | 17:35 to 22:15 | 17:00 to 23:00 |
| Careless bot | 23:23 | 20:49 to 25:46 | by 30:00 |
| Longest wait | 1:22 | 1:07 to 1:54 | at most 1:30 |

- The four "about" targets are 4% to 8% late in the model. That is the model's known slowness, so I suggest keeping the 2.16 targets as they are.
- Kittens 3 to 6 move in at 9:18, 12:31, 16:01, 18:06.
- Coins per minute, minute by minute: 36, 82, 110, 123, 165, 182, 226, 353, 423, 459, 753, 829, 901, 937, 1003, 1157, 1644, 1690, 1835, 1909; last minute before the end 2,321.
- Per game: 273 spins (61% by the Lever Cat), 21 jackpots. Coins: 82% sales, 14% Giant Fruit, 5% special customer.
- The player carries 40% of all fruit to the end. The tree is paused by the ground limit 8% of the time.

E. EACH TRY FEATURE OFF (same prices)

| Switched off | House finished | Coins in the first 20 minutes |
|---|---|---|
| nothing | 20:00 | |
| Sticky reels | 21:23 | -11% |
| Giant Fruit | 21:32 | -11% |
| Pot | 20:15 | -3% |
| Special customer | 21:01 | -9% |
| Dramatic third reel | 19:31 | +2% |
| Lever Cat call | 19:24 | +3% |
| All six | 24:53 | -43% |

F. WHAT EACH PAD ADDS WHEN IT IS OFFERED (yard frozen, one pad added, coins per minute)

- A: Bigger Basket 1 +20% · Oiled Reels 1 +2% · New Fruits 1 +58%
- B: Hauler Cat +22% · Signboard +1% · Speedy Boots +11% · Bushier Tree 1 +25%
- C: Lever Cat +18% · Bigger Stand 1 +6% · Bigger Basket 2 +14% · New Fruits 2 +48%
- D: Oiled Reels 2 +5% · Hauler 2 +11% · Cat Backpacks +16% · New Fruits 3 +45%
- E: Bigger Stand 2 +3% · Cashier Cat +7% · Lucky Clover +10% · Bushier Tree 2 +13%
- F: Second Counter +2% · Hauler 3 +10% · New Fruits 4 +41%
- G: Hauler 4 +3% · Oiled Reels 3 +2%

The selling pads (Signboard, Bigger Stand, Second Counter) look weak here because they are bought a minute or two before they are needed; the whole Bigger Stand line is worth 4:37 of game time.

G. TRAP CHECKS (other ways to buy; 60 seeds each)

| Bot | House finished | Longest wait |
|---|---|---|
| Cheapest first (the 5.5 bot) | 20:10 | 1:23 |
| Most expensive it can pay | 19:49 | 1:21 |
| Random order | 27:21 (worst tenth 47:41) | 3:07 |
| Only ever pays the house | 2 h 13 min | |
| Hauler 2 before Lever Cat | 20:36 | 1:27 |
| All haulers before Lever and Cashier | 24:15 | 2:36 |
| Never answers the Lever Cat | 20:44 | 1:30 |
| Never fetches the Giant Fruit | 21:09 | 1:37 |

H. FALLBACK: PAD GROUPS EXACTLY AS IN THE GDD (Oiled Reels 3 stays in F)

Same as B and C except: Upper floor 900, Upper walls 1,200, Roof 2,800, Home 3,000; Bigger Stand 2: 500, Cashier Cat 520, Lucky Clover 600, Bushier Tree 2: 750; Second Counter 800, Oiled Reels 3: 850, New Fruits 4: 1,300; haulers 40, 230, 1,000, 1,200. Result: Roof 18:54, sixth kitten 19:26, house finished 20:35 (18:18 to 22:42), careless 23:58, longest wait 1:26.

I. THE GDD'S FIRST GUESSES, FOR COMPARISON

House finished 27:55 (25:24 to 31:13), Foundation 2:02, Ground floor 5:37, Upper floor 14:18, Roof 23:38, careless 32:54, longest wait 3:49, random-order bot 42:12.

J. THE SIMULATION

Folder: /Users/phoenixvalentine/Library/Mobile Documents/com~apple~CloudDocs/Documents/Stackpot!/tools/econ-v2/
- config.js: every number. Presets: gdd (first guesses), tuned (my proposal), nomove (fallback H), v1 (first prototype, for calibration).
- sim.js: the model and the bot.
- run.js: plays many seeds and prints the tables.
- tune.js: finds prices for a wanted buying schedule.

Run from the project folder:
- node tools/econ-v2/run.js (tuned timeline, under 1 second)
- node tools/econ-v2/run.js gdd
- node tools/econ-v2/run.js nomove
- node tools/econ-v2/run.js v1
- node tools/econ-v2/run.js tuned all seeds=200 (switches, traps, pad worth, self-check; about 12 seconds)

What the model is: the yard is eight places with walking times, fruit on the ground is a count per rarity, each character does one timed action after another. It has no picture and no real positions.

Not tested, or assumed:
- A real person. The bot is faster and never hesitates.
- The yard layout. I assumed pads 2 to 3 seconds of walking from the tree and stand. A yard 1.5 times wider adds 40 seconds.
- Hauler walking time, customer serving time and Cashier interval are taken from the first prototype, because GDD-v2 does not give them.
- The special customer is assumed to stay until its three baskets are full.
- Swapping Oiled Reels 1 with Speedy Boots was not simulated.

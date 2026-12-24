# Stackpot! — Game Design Document, version 5

23 December 2026. This is the build brief for one thing only: **the core loop, polished.** Everything experimental was taken out after Phoenix's review of version 4 and waits in his ideas file. The numbers were tested in a simulation.

## 0. How to read this

A first prototype of this game was built, played and liked. This document keeps what worked, fixes what felt flat, and makes it a computer game. A new team builds it **from zero**, without seeing the first prototype.

- **To skim:** read only the lines in italics that start with "In short".
- **A vision, not a law.** You are the best builders there are; this document should guide you, not box you in. A better way to reach the feeling described here is welcome. That freedom belongs to the team, not to each builder alone: a change to what the game is (a rule, a left-out feature, another layout) is decided once, written in `DECISIONS.md` with the reason, and then everybody follows it. Adding or removing a step of the loop (2.1) is Phoenix's decision.
- **Every number is a starting value.** Speeds, prices, sizes, odds and timings are yours to tune, with a bot, until the game matches the feeling and the targets (2.15, 5.5). Report what you changed.
- **Do not add mechanics.** You may change how a thing in this document works, to reach the feeling better. You may not add a thing that is not in this document. An idea for a new feature goes into your notes for Phoenix, not into the game.
- **Three things are firm:**
  1. The heart comes first. The loop must feel wonderful before anything else exists.
  2. The feel is the product. Weight, timing and sound (Part 3) are the reason to play, not polish.
  3. The technical rules of Part 5 (5.3, and the safety rules of 5.6) are exact where separate people must fit their work together.
- **Parts 1 to 4 are the game. Part 5 is for the builders.**
- **Not in this run:** anything after the house is finished, more yards, a story, real art, recorded sounds and a real soundtrack, a phone version. Do not build them; do not block them.

---

# Part 1 — Vision

## 1.1 The game in one paragraph

A magic fruit tree stands in a sunny yard, with a slot machine built into its trunk. Pull the lever: the reels spin, fruit swells on the branches and rains down. You run through it and the fruit stacks into a wobbling tower on your head. You carry the tower to your fruit stand, customers buy it, gold coins pile up, and you spend them on upgrades, on kittens who help you, and above all on **your house**, which starts as a tent beside a building site and grows part by part. That is Stackpot: a slot machine you harvest, a stack you carry, a house you build.

**You play a farm girl**: a cute young woman with ginger braids, freckles, blue eyes, a straw hat and overalls. (A first idea, not final.)

## 1.2 The feeling

- **A celebration.** Bright, sunny, colorful. No violence, no stress. A child can play it. Everybody is happy.
- **Cozy and cute.** Adorable kittens. You want to stay in this yard.
- **Physical.** Every fruit and coin exists, has weight and moves. Nothing is only a number.
- **Like popping bubble wrap.** Stacking, unloading, collecting and paying are small pleasures by themselves, and sound almost like music.
- **A slot machine, not a conveyor belt.** Hope, almost-wins, and now and then a jackpot you remember.
- **One more.** After every spin, trip, sale and upgrade you want one more.

## 1.3 Principles

1. **Simple and fun beats complicated.** If something is harder to understand and not clearly more fun, leave it out.
2. **Movement is the only action.** You walk; everything else happens because of where you stand.
3. **Show, don't count.** Progress is seen in the yard: a taller stack, a bigger tree, a new part of the house, another kitten.
4. **Every upgrade is felt at once**, in something you see and hear. If the bot cannot measure what a pad changed, the pad is changed or cut (5.5).
5. **You understand a thing by looking at it.** What a kitten or a pad does must be clear from how it looks and what it visibly does, not from reading.
6. **Start small, end spectacular.** One apple at the start; a yard overflowing with fruit, kittens, customers and gold at the end.
7. **Nothing is ever lost.** No bets, no penalties, no timers that punish. The machine is a fruit tree with reels, never a casino.
8. **The game needs you.** The yard works only while you play. Nothing is earned while you are away.

## 1.4 What the first prototype taught us

| In the first prototype | The answer here |
|---|---|
| Stacking and unloading felt great | Keep it. Coins and paying get the same quality (2.7, 2.9) |
| The tree paid almost the same every spin | A wider spread: small spins, good pairs, huge jackpots (2.3) |
| One thing (carrying) held income back all game, so a third of the upgrades changed nothing | Growing, carrying and selling take turns as the limit (2.9, 2.15); a test for every pad (5.5) |
| One upgrade line (New Fruits) decided everything | Flatter fruit values (2.4) |
| The four helper kittens were the same kitten four times | Five helpers, each with its own way of working (2.10) |
| The stand was empty 40% of the time, with about three customers always waiting | Customers follow the stand (2.6) |
| The bot stood still for 41% of the game, and five minutes away from the keyboard finished half the game | Always something to pick up (2.5); sleepy cats (2.11) |
| A pointless goal (a golden tree); weightless coins; paying showed no progress | The house (2.8); 2.7; 2.9 |
| It looked and felt like a phone game | Part 4 |

How Phoenix plays: he never stands still. During a spin he looks at the reels for about a second, then runs for the fruit. Carrying more is more fun to him, not more work.

## 1.5 Later

This yard is the first step of a bigger game: more yards, new things to do in each, at least three hours of play. None of that is designed here or built now. Build this one yard so that it can be started again cleanly, and nothing more.

---

# Part 2 — The heart (this is what gets built)

## 2.1 The loop

**Spin → harvest → stack → carry → sell → collect → spend → build.**

1. Stand on the spot beside the tree. The lever pulls itself.
2. The reels spin and stop one by one.
3. Fruit swells on the branches and falls.
4. Walk over fruit: it hops onto your head and stacks.
5. Carry the stack to the stand. It unloads into the boxes, fruit by fruit.
6. Customers buy the fruit and leave gold coins.
7. Collect the coins: they flow to you one by one.
8. Stand on a pad or at the building site: coins flow out of you into an upgrade or the next part of your house.

From the first apple to the finished house takes a person about **20 minutes**.

## 2.2 The yard

*In short: One wide screen. A suggested layout: the tree in the middle, the stand at the bottom by the road, the house at one side, pads beside the things they change.*

```
+----------------------------------------------------------------------------+
|  scenery                 ( TREE )                      THE HOUSE           |
|   tree pads        [reel|reel|reel]=lever          (building site,         |
|                        trunk     (o) spin spot      tent beside it)        |
|          .  .  .  drop area  .  .  .                 [house pad]           |
|   player pads   .  .  .  .  .  .  .                                        |
|                                                                            |
|   stand pads      [  delivery zone  ]  (coin tray)                         |
|                   [===== STAND =====]                                      |
+------ road: customers walk in, queue in front of the stand, leave ---------+
```

| Word | Meaning |
|---|---|
| Spin spot | where you stand to pull the lever |
| Drop area | the ground in front of the tree where fruit lands |
| Delivery zone | the strip behind the stand where stacks unload |
| Coin tray | the place beside the stand where coins land |
| Counter | the place at the stand where one queue is served |
| Pad | a button on the ground that you stand on to pay (2.9) |

- **Use the whole width.** Tree, stand, house, pads and road are spread over the whole picture, not gathered in the middle. The picture shows 32 × 18 units; one unit is the player's width.
- The tree is the landmark in the middle. The house site is big and visible from the first second: wooden posts, string and a tent. It is a promise.
- The walk from the spin spot to the stand is about 8 units and about 2.5 seconds at the start. The economy rests on this number. No pad is more than about 3 seconds from the spin spot or the stand.
- The spin spot is beside the trunk, so the player and the stack do not cover the reels.
- **A tall stack grows sideways.** A column holds a fixed number of fruit, chosen so that it fits under the top edge of the picture from the spin spot. After that the stack continues in a second and then a third column beside the first. Kittens' stacks do the same.
- Pads sit beside the thing they change, never in the drop area or on the path between tree and stand. The Lever Cat's pad is at the lever, the Cashier Cat's at the coin tray, the Lucky Cat's at the tree, and the Cat Backpacks pad beside the building site.
- The player and the kittens work on the yard side of the stand. Customers stay on the road side and walk in from beyond the edge of the picture, at every screen width.
- Only the trunk, the stand and the house are solid. Characters pass through each other.

## 2.3 The slot machine tree

*In short: Every spin gives fruit. Three different fruits: a little. Two the same: more. Three the same: a jackpot, a fountain of fruit. No other slot mechanics in this run.*

- Three reels in the trunk, one row, facing the player. A lever on the side.
- Standing on the spin spot pulls the lever. Staying there pulls again when the tree is ready. Leaving never cancels a spin. One spin at a time.
- Spins are free and every spin gives fruit. Every symbol you see becomes real fruit.
- **The result is rolled first, at the lever pull; the reels only act it out.** Roll the outcome, then the fruits: a rarity by its share among the unlocked ones (2.4), then a fruit of that rarity. Which fruit, where it lands and when are fixed at that moment.

| Result | At the start | With the Lucky Cat (2.10) | Fruit |
|---|---|---|---|
| Three different | 70% | 61% | 3 × q (one per symbol) |
| A pair | 27% | 34% | 7 × q (three of each matching symbol, one of the other; the odd one on a random reel) |
| JACKPOT, three of a kind | 3% | 5% | a shower of 18 × q |

`q` is the tree's size: 1, later 2 and 4 (2.9).

- **The ground limit.** The tree starts no spin while more fruit lies on the ground than the limit (60 at the start; it grows with the tree, 2.9). The lever hangs down and the branches show ripe fruit as a picture of waiting; that fruit is not counted, and the next spin is rolled only when the tree starts again. A harvest always falls in full, so after a jackpot more than the limit can lie there. Nothing is ever deleted.
- **The dramatic third reel.** When the first two reels show the same fruit, the world holds its breath: other sounds get quieter, a drum roll rises, and the third reel moves very slowly for two extra beats (about one second), the same for a hit and a miss. On a miss, the fruit you wanted often stops one step above or below the line; then a short soft slide, then the pair's own happy sound and its fruit. The moment ends on a small win, never on a loss, never with a buzzer. It plays whoever pulled the lever, and everybody in the yard turns to look.
- **The tree's voice.** You know what happened without looking, because players watch the reels for a second and then run for the fruit. A reel that matches an earlier reel plays the next note up; a reel that matches none is a woody knock. So a pair is heard the moment its second reel stops, and a jackpot is three rising notes that run into a fanfare. The fanfare has five sizes, one per rarity. Each result also has its own look, for people who play with the sound off.
- **Jackpots are events.** The tree squashes and stretches, lights chase around the trunk, leaves and confetti fly, the fruit shoots up like a fountain, in waves. A legendary jackpot makes the whole yard celebrate. Celebrations never take control away and never block the next spin. If jackpots come close together, later ones play a short version. No word appears on screen.
- **The first spins are staged**, so nobody has bad luck in the first minute: spin 1 is a plain pair; no jackpot in the first four spins; one comes by spin 8 at the latest. The first spin after a New Fruits pad is bought shows a pair of a new fruit.

## 2.4 Fruit

*In short: Sixteen fruits in five rarities, worth 1 to 25 coins. Rarer fruit comes up less often and must look rarer.*

| Rarity | Coins each | How often | Fruits | Unlocked |
|---|---|---|---|---|
| Common | 1 | 60 | Apple, Pear, Orange, Plum, Lemon | Apple, Pear, Orange at the start; Plum from spin 8; Lemon from spin 20 |
| Uncommon | 3 | 25 | Peach, Mango, Avocado | New Fruits 1 |
| Rare | 6 | 12 | Pomegranate, Persimmon, Fig | New Fruits 2 |
| Epic | 12 | 6 | Starfruit, Mangosteen, Sugar Apple | New Fruits 3 |
| Legendary | 25 | 3 | Durian, Jackfruit | New Fruits 4 |

**"How often"** is how many tickets a rarity has in the draw, counted among the unlocked rarities only. With only common and uncommon unlocked, 60 of 85 picks are common. With everything unlocked, about 57% are common, 24% uncommon, 11% rare, 6% epic and 3% legendary. Value depends on rarity only.

- **Every fruit must be named at a glance** at its real size on screen, also in black and white. Design from the outline first.
- **Rarity shows clearly on the ground and in a stack**, never by color alone: for example a soft sparkle (uncommon), a twinkle (rare), a glowing halo (epic), a halo with tiny circling lights (legendary). Legendary fruits are drawn larger.
- The first harvest of each fruit is a small discovery moment: a big copy pops above the tree with its rarity effect and a chime. No word, no pause.
- **Fruit has weight.** It swells, pops off the branch, falls in an arc, bounces and settles, and casts a shadow. Thick and round, not a flat sticker.
- **The avocado is whole**: dark, bumpy, with its own shape, so nobody takes it for the pear. If it still cannot be told apart, draw it cut in half.

## 2.5 Stacking and carrying

*In short: Fruit hops onto your head as you walk over it, sways as a tower, and unloads by itself at the stand.*

Phoenix liked this part most. Make it feel great before anything else.

- Fruit within reach hops onto your head one at a time, nearest first, in a steady rhythm, each with a note that climbs as the stack fills.
- The stack is a chain: each fruit follows the one below with a little delay, so the tower leans when you run, swings out in turns and wobbles when you stop.
- You carry 6 at the start (2.9). A ring at your feet shows how full you are. When you are full, the rest stays on the ground.
- About one fruit in ten lands within reach of the spin spot; the rest needs a short walk. Standing still never collects everything.
- **There is always something to pick up.** The fruit of one spin is still landing and lying around when the next spin starts, so the player has no reason to stand and wait.
- At the delivery zone the stack unloads by itself, from the top, in a quick rhythm, each fruit arcing into a box. What does not fit stays on your head.

## 2.6 The stand and the customers

*In short: Customers buy from boxes you can see into. An empty stand has no line; a rich stand has a busy road.*

- **You see the fruit in the boxes.** They fill with the actual fruit, piled in layers, and empty as customers buy. A full stand looks rich; an empty one looks hungry.
- Storage is one shared stock (sizes in 2.9). Oldest fruit is sold first.
- **Customers follow the stand.**
  - They come slowly at first and faster as the stand grows: one every 4 seconds per counter at the start (2.9).
  - A new customer sets off only for fruit that nobody before them will take; customers in the queue and customers still walking in both count.
  - At an empty stand exactly one customer waits, happily, with a thought bubble: one in all, also with two counters.
  - At most four customers queue per counter.
- The customer at the counter takes up to one shopping basket of fruit (3 at the start). **You see each fruit hop into the basket.** Serving takes a short hello (about 0.4 seconds), then one tick per fruit (3.3). A customer leaves with what is there, at least one fruit, and never waits to fill up. They pay when they leave: the sum of their fruit.
- **Customers react.** A happy hop, a sparkle, a pleased little sound.
- **A big sale is a big moment.** A basket of apples is a few coins and a small chime. A basket of durians is a burst of gold, a rich ringing and a customer who jumps for joy. Scale the celebration with the value of the sale, in clear steps.
- Customers come in many looks: young and old, women and men, different skin colors, hair and clothes. Two in a row never look the same.

## 2.7 Coins

*In short: Coins are thick and heavy. They pile up on a tray and fly to you one by one.*

**The tree pays in fruit. The stand is where you get rich.** Every sale should feel like a small jackpot.

- **Thick, heavy, golden.** A coin has an edge you can see. Coins pile up: single coins, then stacks, then sacks.
- A sale pops its coins over the counter onto the coin tray, where they pile up and gleam.
- **Collecting is a flow.** Come near and the coins fly to you one after another, each with a bright tick, and your balance climbs with every coin that arrives. Walking away stops the flow; the rest waits.
- **Close to the stand, coins come straight to you.** When the player is near the stand, the coins of a sale skip the tray and fly to the player.
- **The coin stream** (the same rule for collecting and paying). Coins move at one steady rhythm, about fifteen a second, never faster: fast, but you can count along. A stream lasts about one bar at most (about two seconds); a house part may take two bars. For bigger amounts the rhythm stays and each flying object is worth more: a coin, then a stack, then a sack, each heavier to look at and fuller to hear. The balance is always exact and written in full.
- While coins flow in or out, the balance also shows as a small number beside the player.
- **No "+" signs.** Plus-shaped sparkles looked like healing.
- All amounts are whole numbers. Nothing is ever lost or doubled.

## 2.8 The house

*In short: The house is the goal: seven parts, paid little by little. Each of the first five parts brings a helper kitten, and each of the first six brings new pads.*

- At the start there is a tent, and next to it a big building site. It stays a building site until the last part: nobody lives in it yet.
- You build it **part by part**. Stand on the house pad and your coins flow into the site. You can pay a little at a time: whatever you have flows in and stays in.
- **It grows as the coins arrive**, in four or five steps per part that you can see (the Ground floor: corner posts, then the walls plank by plank, then the door). Even ten coins change something. The last coin sets off the pop that finishes the part: dust, hammering, a big visible change.
- **A finished part invites a kitten.** After each of the first five parts a helper kitten comes down the road with a little bundle and goes straight to work (2.10). Nobody is ever turned away.
- **A finished part reveals the next group of pads** (2.9).
- **New pads first.** After a part is finished, the house pad rests: it shows a small picture pointing at the new pads and takes no coins until you have bought one of them. Then it opens for the next part. The same holds at the very start: one pad of group A before the Foundation. Reason: a player who pours every coin into the house and never buys an upgrade earns almost nothing and gets stuck for hours. One upgrade per part prevents that, and a normal player never notices the rule.
- The last part finishes the house: lights in every window, smoke from the chimney, the tent packed away, the kittens on the porch. That is the ending (2.13).

| Part | What appears | Brings | Starting price |
|---|---|---|---|
| 1 Foundation | stone base, wooden floor | Biscuit · pad group B | 35 |
| 2 Ground floor | walls, a door | Pepper · group C | 100 |
| 3 Windows and porch | windows, a porch | Mochi · group D | 200 |
| 4 Upper floor | second floor frame | Pounce · group E | 725 |
| 5 Upper walls | walls, a balcony | Pip · group F | 790 |
| 6 Roof | roof, attic window | group G | 1,890 |
| 7 Home | chimney, paint, garden, lights | the ending | 2,700 |

The house is about half of everything you pay in the game.

## 2.9 Upgrade pads

*In short: Stand on a pad and your coins pour into it. When it is full it pops, and the thing it upgrades changes in front of you.*

Pads are thick buttons on the ground, shaped between a circle and a square (a square with very round corners), with thickness like the fruit and the coins.

**Reading a pad.** A picture of what it does, the price still missing, and a level of gold inside that shows how much is already paid. The picture must work alone. Its sign (the name and one line, like "Carry 14 fruit instead of 6") shows when you point at it with the mouse and when you walk up: the nearest pad within about two units shows its sign, also while you stand on it. A new pad pulses and shows its sign for a few seconds. A pad you can finish right now looks ready (a gentle bounce or glow) from across the yard.

**Paying a pad.** Stand on it. After about half a second (so that walking across costs nothing) your coins flow into it and its gold level rises. It shakes and grows as it fills, then pops: a burst, a sound, and the thing it upgrades changes in front of you.

- Coins in a pad stay there. There is no refund.
- After a pop, a pad (and the house pad) takes no more coins until you step off and on again.
- "You can pay it" always means: your balance covers the rest of the price. The guide marker uses this meaning. (Only the bot also counts the coins on the tray, 5.5.)

**Pads appear in groups**: one with your first coins, then one with each of the first six house parts. Inside a group you buy in any order. Everybody can buy everything; nothing is ever closed for good. The second level of a pad appears only when its first level is bought.

| Group | Appears when | Pads and starting prices |
|---|---|---|
| A | you collect your first coins | Bigger Basket 1: 8 · New Fruits 1: 20 · and the house pad |
| B | Foundation | Bigger Stand 1: 40 · Oiled Reels 1: 55 |
| C | Ground floor | Bushier Tree 1: 65 · New Fruits 2: 85 |
| D | Windows and porch | Lever Cat: 90 · Second Counter: 110 · Signboard: 290 · New Fruits 3: 345 |
| E | Upper floor | Speedy Boots: 320 · Bigger Basket 2: 380 · Lucky Cat: 410 · Bigger Stand 2: 465 |
| F | Upper walls | Bushier Tree 2: 365 · Oiled Reels 2: 550 · Cashier Cat: 790 |
| G | Roof | New Fruits 4: 915 · Cat Backpacks: 1,275 |

Everything together, with the house, costs about 13,000 coins.

| Pad | Effect | What you see |
|---|---|---|
| Bigger Basket (2 levels) | carry 6 → 14 → 36 | a bigger basket, a taller stack |
| New Fruits (4) | unlocks uncommon, rare, epic, legendary | a new blossoming branch, new symbols |
| Bigger Stand (2) | storage 15 → 50 → 150; shopping basket 3 → 5 → 10; a customer every 4 → 3.4 → 2.4 seconds per counter | a wider stand, more boxes, a busier road |
| Oiled Reels (2) | faster spins: 6 → 4 → 3 beats (3.3) | a quicker lever, a shinier machine |
| Bushier Tree (2) | `q` 1 → 2 → 4; ground limit 60 → 120 → 240 | the tree grows a size |
| Second Counter | a second queue | a second counter |
| Signboard | customers come faster (the time between two × 0.6) | a sign, little flags, a busier road |
| Speedy Boots | you walk faster (tree to stand in 1.8 s, not 2.5) | boots, dust puffs |
| Cat Backpacks | Biscuit, Pepper and Mochi carry three times as much; Pounce throws two at a time; Pip's stack is twice as tall | little backpacks |
| Lever Cat, Cashier Cat, Lucky Cat | a kitten moves in and takes that job (2.10) | the kitten at its place |

**Buy what the yard asks for.** At any moment one of three things holds your income back, and the yard shows which (2.14): carrying, selling or growing. A pad for the thing that is stuck is felt at once; a pad for something else is seen at once but pays later. This is the only choice in this version of the game, and it exists only if the three take turns (2.15).

## 2.10 The kittens

*In short: Eight kittens, and you get them all. Five helpers arrive with the house, and three have a job you buy: the lever, the cash box, luck.*

Kittens are the helpers and the charm of the game. What each one does must be clear from looking at it (1.3). The pause menu also has a kitten page: every kitten you have, with its picture and one line on what it does (4.4).

**Five helpers move fruit.** One arrives with each of the first five house parts, always in this order. Each has its own way of working, so they are five characters and not one kitten five times.

| Helper | Looks | How it works |
|---|---|---|
| **Biscuit** | big, ginger | Carries 8 fruit, but walks slowly (tree to stand in about 4.4 s) |
| **Pepper** | small, black | Carries only 3, but runs a little faster than you do at the start (2.4 s) |
| **Mochi** | round, white | Carries 5 (3.5 s) and always takes the most valuable fruit first |
| **Pounce** | Siamese | Sits under the tree and throws fruit straight into the boxes in high arcs, one every two beats (about one a second). It takes any fruit lying in the drop area, nearest first; at a full stand it waits, juggling one fruit |
| **Pip** | black and white | Follows you. Fruit within your reach hops onto your head and onto Pip's in turn, yours first, so picking up goes twice as fast. Pip carries a second stack as tall as yours and unloads beside you while you unload |

- Biscuit, Pepper and Mochi find fruit nobody else is fetching, stack it on their heads, carry it to the stand, unload, repeat. Two never chase the same fruit. With nothing to do they nap near the tree; at a full stand they wait with their stack.

**Three kittens have a job you buy** with a pad (2.9):

| Kitten | Looks | Its job |
|---|---|---|
| **Gizmo**, the Lever Cat | grey | Sits on a stool at the lever and pulls it whenever the tree is ready, at the same speed as you |
| **Penny**, the Cashier Cat | three-colored | Sits at the cash box. Every 3 seconds she throws the tray's coins to you in one short stream, wherever you are. You stop walking to the tray; you never stop seeing your gold |
| **Lucky**, the Lucky Cat | a beckoning cat like the lucky cat statues in shops: white, a red collar with a gold bell, one paw raised | Sits on top of the machine and waves its paw. More pairs and more jackpots (table in 2.3). On every pair and jackpot its paw waves faster and its bell rings, so you see that the luck comes from it |

- Names and coats are suggestions; Phoenix may change them. Each kitten must be told apart at a glance, by its outline and not only its color.
- A kitten arrives with a small entrance (it trots in, looks around, starts working) that makes you smile and takes nothing away from play.
- The kittens live in the yard and nap where they work.
- **The player stays useful to the end**: paying pads, building the house and carrying a big stack. Tune so that the kittens alone can never quite keep up, so there is always fruit waiting for you.

## 2.11 Sleepy cats

*In short: Stop moving for a minute and the whole yard falls asleep where it stands. The game never plays itself.*

**The kittens only work while you play.** "Playing" means moving: a movement key or the stick. The mouse does not count, and standing still does not count, also on the spin spot or on a pad.

After about a minute without moving, the yard goes to sleep step by step:

1. Everybody yawns for a few seconds, so one small step keeps them awake.
2. The lever stops: the Lever Cat falls asleep, and if you are the one on the spin spot, your farm girl sits down and falls asleep too.
3. Biscuit, Pepper and Mochi bring the fruit already on their heads to the stand. Pounce and Pip stop. Lucky dozes where it sits.
4. Customers buy until the stand is empty, and the Cashier Cat collects the last coins.
5. Everybody curls up and sleeps right where they are. From then on nothing is earned.

- The moment you move, everybody stretches, wakes up and is back at work at once. Nobody has to walk anywhere first.
- The yard really stops: a player who goes to lunch comes back to the yard exactly as it fell asleep. There are no earnings while the game is closed either.
- It is cozy, not a punishment: a sleeping yard should be a lovely picture.

## 2.12 The first minute

- No title screen is needed to start: the game is live. The player stands between tree and stand. One customer already waits at the empty stand.
- A small hint shows the movement keys until the player moves.
- **One guide marker at a time**: a bouncing arrow over the next thing to do, with a ring on the ground. In order: the spin spot, the fruit, the stand, the coins, the first pad once you can pay it, and once the house pad, the first time you can pay the Foundation. After that it prefers the pad closest to done. A pad the player can pay always comes before "collect coins".
- The marker fades once the Foundation is built. After that it comes back only when the player has not moved toward anything useful for a long while and a pad can be paid, and never after the Ground floor is built.
- The first pad group pops out of the ground when the first coins are collected.
- The world itself must explain the game: where fruit comes from, where it goes, where coins come from, where they go.

## 2.13 The ending

When the last part of the house is paid, a celebration of about ten seconds plays while the game keeps running: the house lights up, the kittens run to the porch, customers cheer, and the tree throws one enormous jackpot of the rarest fruit you have unlocked, so everybody sees the biggest celebration once.

- That jackpot is three times the normal size (54 × q fruit). Its fruit is real and may pass the ground limit. The coins that fountain from the stand are only a picture.
- Then a small card shows the time played, your best time, fruit sold and coins earned, with two choices: keep playing, or start again. The card pauses the game, opens with "keep playing" highlighted, and "start again" asks once more.
- During the celebration the kittens run to the porch with whatever is on their heads; when it ends they go back to work. If you keep playing, the yard simply keeps running.

## 2.14 Cozy rules

- No fail state, no countdowns, no patience meters, no penalties.
- Customers never get angry and never leave without fruit.
- Every blocked state has a calm picture: ripe fruit waiting on the branches, a kitten waiting beside a full stand, a kitten napping.
- **The yard shows what holds it back**, and these pictures must be clear, because they are how the player decides what to buy (2.9):

| You see | It means |
|---|---|
| Fruit piling up under the tree | carry more |
| You and the kittens waiting for fruit | grow more |
| A full stand | sell more |
| One customer waiting at an empty stand | not enough fruit arrives: carry more or grow more |

## 2.15 Pacing

*In short: First sale within 20 seconds, first kitten at about 2 minutes, house finished after about 20 minutes. The team tunes the numbers itself, with a bot, to get there.*

**The destination.** These are targets for a bot that plays sensibly (5.5); a person is a little slower. How you reach them is up to you: every number in this document may change.

| | Target |
|---|---|
| First sale | by 0:20 |
| First upgrade | by 0:45 |
| First kitten (the Foundation) | at about 2:00 |
| House finished | after 16 to 21 minutes |
| A careless player (lets go of the controls a third of the time) | still finishes, by about 26:00 |
| Longest wait for the next purchase or house part | about 90 seconds |
| The stand is empty | at most a quarter of the time, and never with more than one customer waiting |
| Growing, carrying and selling | each hold income back for at least 15% of the game |
| Every pad and every kitten | changes something the bot can measure at the moment it is bought |
| The bot stands still (not walking, not paying) | under a fifth of the time |
| Growth from the first minute to the last | coins per minute at least fifty times; the yard at least five times as busy |

- The last third must look like a different game from the first minute: a tower of 36, a tree grown twice, two full queues, eight kittens, sacks of gold.
- Late in the game the tree should rarely stand paused: if it does, the yard needs more carrying, not less fruit.
- Never reach a target by adding waiting.

**The starting numbers were tested** in a simple model of this economy (prices, sizes, odds and times; it is rough in small things, so trust your own bot more).

| In the model | Result |
|---|---|
| First sale / first upgrade / first kitten | 0:09 / 0:28 / 1:45 |
| Lever Cat / Lucky Cat / Cashier Cat | 6:36 / 11:16 / 14:41, so all eight kittens work together for the last four minutes |
| The bot finishes the house | at about 18:30 (lucky and unlucky games: 17:15 to 19:35) |
| The careless bot (short pauses, a third of the time) | about 20:25 |
| The stand is empty | 14% of the time |
| Growing / carrying / selling hold income back | 22% / 51% / 27% of the game |
| Coins per minute grow | almost seventy times |
| A bot that buys at random | needs about five minutes longer |
| A bot that pours everything into the house | needs over two hours without the rule "new pads first" (2.8), about 22 minutes with it |
| Under 10% more income at the moment they are bought | Bigger Basket 1 and 2, Bushier Tree 1, Lever Cat, Speedy Boots, Bigger Stand 2, Oiled Reels 2. Look at these first: do they change something else you can measure? |
| A flat stretch | income barely grew between minutes 8 and 12 |

---

# Part 3 — Feel, timing and sound

*In short: Things happen one at a time, on one beat and in one key, with a quiet tune underneath, so busy play sounds like music. Everything has weight.*

**This is the main juice of the game, and it belongs to the heart.** Phoenix: like ASMR, like popping bubble wrap, and when a lot happens at once it should sound almost like music.

## 3.1 Weight

Fruit and coins are thick, round objects with shadows. They squash when they land, stretch when they fly, go a little too far and come back. Stacks sway. Piles look like piles. Nothing important reads as a flat sticker.

## 3.2 Every count is a little event

Things happen **one at a time, in rhythm**, never all at once: fruit onto your head, fruit into the boxes, fruit into a customer's basket, coins into your pocket, coins out of it into a pad or the house. Each has a movement you can follow, a landing and a sound. Fast enough that it never feels like waiting; clear enough that you could count along.

**Six moments come first.** Four streams (fruit onto your head, fruit into the boxes, coins in, coins out) and two single moments (the pop at the end of a payment, the held breath of the third reel). If these six are a pleasure with nothing else on screen, the game works. Polish them before anything else.

## 3.3 The beat

**The whole game runs on one musical beat.** It lives in the rules of the game, not in the sound code, so it can be tested without ears.

- One **tick** is 8 steps of the rules (a step is 1/60 second; a tick is 133 ms). One **beat** is 4 ticks (112.5 beats per minute). One **bar** is 4 beats (2.133 seconds).
- Everything that lands, lands on the grid:

| What | Lands on | About |
|---|---|---|
| Fruit onto your head | ticks | 7 to 8 a second |
| Fruit into the boxes | half ticks | 15 a second |
| Fruit into a customer's basket | ticks | 7 to 8 a second |
| Coins, in and out | half ticks | 15 a second |
| Kittens picking up and unloading | ticks | quieter (3.4) |

- **Start now, land on the grid.** A thing starts to move in the same step the player causes it, and lands on the first grid point that leaves it a short flight. The eye gets its answer at once, the ear within a fifth of a second.
- Nothing is faster than half ticks. Pip makes more things land on the same grid points; it never makes the grid finer.
- The spin:

| Oiled Reels | Spin | Reels stop on beat | Fruit pops on beat |
|---|---|---|---|
| 0 | 6 beats | 2, 3, 4 | 5 |
| 1 | 4 beats | 1, 2, 3 | 3.5 |
| 2 | 3 beats | 1, 1.5, 2 | 2.5 |

  The lever swings at once; its clunk lands on the next half beat. The dramatic third reel adds exactly 2 beats before the third stop. The Lever Cat's spin is the same as yours.
- The player, the kittens and the customers share this clock, so ten things happening together fall into one rhythm instead of noise.
- Walking is never held back by the beat. Footsteps and fruit bouncing on the ground are soft, have no pitch and need no grid.

## 3.4 One key

- **Five notes.** Every pitched sound uses one five-note scale (start: C D E G A), so anything that sounds together is pleasant.
- **Each kind has its place**, like a small band: fruit is wood and soft plucks in the middle, coins are small bells above, the tree is low and woody, rewards are chimes and brass. Kittens and customers use the same sounds, lower and softer.
- **Pitch shows how full.** Climbing notes rise as a thing fills (your stack, a pad) and never span more than two octaves. The top note means full. The pop of a payment is the home note.
- **Four loudness steps**, each about half the level of the one above: (1) jackpot, house part, ending; (2) pair, upgrade pop, big sale; (3) your own streams, lever, reels; (4) kittens, customers, fruit hitting the ground.
- **Busy must not mean loud.** Several sounds of one kind on the same tick play as one, a little fuller. When too much sounds at once, step 4 gives way first; your own sounds and rewards never drop out. The last minute should not be much louder than the first.
- **Freshness**: two or three alternating takes of a sound and small changes in volume. Notes stay in tune and landings stay on the grid, but the sound itself may vary a little: the ASMR feeling is soft, close and slightly uneven.
- When other sounds get quieter for a big moment, it is gentle: about half, and back within a beat.
- **Chord changes (with a switch; Phoenix decides by ear).** Every two bars the harmony underneath moves to another chord, the way a song moves through its chords, and the climbing notes of play move with it. Without this, five notes on a strict beat for twenty minutes can sound like a toy xylophone; with it, play can sound like a tune.
- The later soundtrack will use the same key and the exact tempo, cut to whole bars.

## 3.5 The sounds in this run

- **The character**: soft, round, close and small. Wood blocks, marimba, water drops, bubble pops, little bells; not beeps. Frequent sounds are shorter than a fifth of a second, start softly and are never sharp.
- Sounds are made in code for now. Nobody on the build team can hear, so they check by measuring (5.8).
- **Three versions to choose from.** For each of the main sounds (fruit onto your head, fruit into the boxes, coins in, coins out, the pad pop, the reel stops) build three versions: A, B and C (for example wood, bells, bubbles). A is the one you believe is best, and it is the default. On the sound page of Phoenix's panel (4.5) he switches each sound between A, B and C while playing, and picks by ear.
- **One sound table.** Every sound is one entry: its name, its source (a code recipe or a sound file), its home note, its volume, its loudness step. Swapping a sound is changing that entry. For a file, the system tunes it to the key, trims it so its start lands on the tick and sets its loudness. The build step joins sound files into the game, because a game opened by double-click cannot load them from the folder.
- **A background tune, made in code.** Quiet, slow, in the same key and tempo, following the same chord changes, so that every sound, action and animation of play sits on top of it like a melody over a band. It has its own volume and an on/off switch, and it must never fight the sounds of play. It is a stand-in for the real soundtrack.
- **Later, with Phoenix:** sounds from ElevenLabs replace or join the code-made ones, several versions of each, chosen by ear.

## 3.6 Feedback for every action

| Action | It should feel like |
|---|---|
| Pulling the lever | a solid mechanical clunk; the lever really swings |
| Reels spinning | weight and rhythm; stops one by one with a bounce |
| Fruit growing | quick swelling, a playful pop |
| Fruit falling | arcs, bounces, soft thuds |
| Picking up | a magnetic hop and a rising note |
| Carrying | a swaying, living tower |
| Unloading | a rapid, rhythmic stream into the boxes |
| A sale | coins bursting out, a chime; bigger for bigger sales |
| Collecting coins | a stream of gold and a climbing run of ticks |
| Paying | coins pouring out, gold rising in the pad, tension, then a pop |
| An upgrade | the thing changes before your eyes |
| A house part | the biggest pop of all: dust, hammering, a new part of home |
| A kitten arriving | an entrance that makes you smile |
| A jackpot | the peak: fanfare, lights, a fountain of fruit |

- Comfort: camera shake only for jackpots and big moments, small and short. No full-screen flashes. Nothing ever blocks movement.
- **Only the juice the heart needs is built now**: movement, weight, timing, clear feedback, the sounds above.

---

# Part 4 — A computer game

*In short: A wide screen, keyboard and controller, no phone buttons, almost no words, and one small panel where Phoenix can try things.*

Stackpot is a game for the computer, to be sold on Steam. A player who paid for it must feel they are playing a real desktop game, not a phone game on a big screen.

## 4.1 Screen

- Designed for a wide monitor, 1920 × 1080 first. The yard is one fixed 16:9 picture, always shown whole, scaled to fit the window. A window of another shape (ultrawide, 16:10, any resized window) shows more scenery at the sides or at top and bottom: never black bars, never a cut-off yard. It must look right at 1280 × 720, 1280 × 800, 1920 × 1080, 2560 × 1440 and 3440 × 1440.
- **More world, things a little smaller, not tiny.** At 1920 × 1080 the picture shows 32 × 18 units; one unit is 60 pixels; the player is about 85 pixels tall, a fruit about 36, a pad about 90. At 1280 × 720 a fruit is still 24 pixels.
- **It must not behave like a web page.** No scrolling, no selecting text, no dragging pictures, no right-click menu. The picture is drawn sharp at the real pixel size of the window. The mouse pointer hides after a few seconds without mouse movement.
- The corners hold a small, quiet display: the coin balance (about 30 pixels tall at 1920 × 1080) and a small menu button (about 36); they scale with the window. Nothing that looks like a phone button, no joystick on screen.
- A fullscreen switch, and a window that can be resized.

## 4.2 Controls

- **Keyboard**: WASD and arrow keys. **Controller**: left stick or D-pad, with a dead zone so a worn stick does not walk by itself.
- Diagonal movement is not faster than straight. Movement starts and stops at once, with no sliding.
- **The mouse** is for menus and for pointing at things to read about them. No click-to-move.
- Menus and cards work with the keyboard alone, the controller alone or the mouse alone.
- Esc, P or the controller's Start button opens the menu. F switches fullscreen. M mutes. In a browser, Esc leaves fullscreen before the game sees it: treat leaving fullscreen as opening the menu. When the window loses focus, all held keys are let go.
- No touch controls in this run.

## 4.3 Words

Words appear in three places only: the menus, the small sign of a pad (2.9) and the end card. Everything else in the yard is pictures, numbers and sound: no floating labels, no fruit names, no tutorial text. All text sits in one list in the code, so it can be translated later. Numbers are written in full with a comma (1,400).

## 4.4 Menu

A small pause menu: continue, sound volume, fullscreen, start again (with a confirmation), the controls in one line, the kitten page, and Phoenix's panel. The game pauses while it is open.

**The kitten page** shows every kitten you have: its picture, its name and one line on what it does ("Biscuit carries a lot, slowly"). Kittens you do not have yet are shown as grey shapes.

## 4.5 Phoenix's panel

A small panel for trying things while playing. It must be easy and inviting, not a wall of numbers: a few clear controls with plain labels, grouped on three short pages. It opens with the ` key under Esc and from the pause menu (which then closes), sits at the side, and the game keeps running behind it.

**The team tunes the game itself, with its bot (5.5). The panel is for Phoenix's ear and taste afterwards, so keep it small.**

- **Play page.** Sliders for the few things that change the game most: walking speed, how much you carry, how long a spin takes, how often pairs and jackpots come, how fast customers come, all prices (one slider), the tempo (in steps per tick; it also changes spin lengths). Buttons: add coins; let the bot play; game speed ×1 ×2 ×4 ×8 (above ×2 the sound is off); make the next spin a pair or a jackpot; start again; back to defaults.
- **Sound page.** For each main sound, a choice of A, B or C (3.5), with a button to hear it. The background tune on or off, with its volume. The chord changes on or off. Volume sliders for my sounds, kittens and customers, the tree, coins. Three recorded scenes (the first minute, minute ten, the busiest moment) that play without playing the game.
- **Numbers page.** A read-out: time played, coins per minute, and what holds income back right now (growing, carrying or selling).
- Changed settings are remembered and can be copied as text, so Phoenix can tell the team what felt best. While any setting differs from the default, a small mark in the corner says so. The bot tests always use the defaults.

## 4.6 Saving

- The game saves by itself and continues where you stopped. A save is the whole state of the game exactly as it is between two steps, with the place of the random generator, so a loaded game goes on exactly as it would have.
- Starting again wipes the save but keeps the panel's settings and the best time. A broken or older save quietly starts a new game. A bot run never touches the real save.
- Saving is built late (stage 6). If it costs much, leave it out of this run and say so. The best time is remembered in any case.

## 4.7 The road to Steam

Not part of this run, but do not block it. The game goes onto Steam inside a desktop shell that turns it into a normal program. Electron is the planned shell: it carries its own Chrome, so the game looks and sounds the same on every computer, and ready-made tools connect it to Steam. So in this run: test in Chrome; no web server and no network; saving and fullscreen go through one small piece of code that the shell can replace later.

---

# Part 5 — Building it

*In short: Simple 2D shapes drawn in code; strict technical rules; the team tunes the numbers itself with a bot; seven stages, with a stop for Phoenix after each of the first three.*

## 5.1 What "done" means for this run

The loop of Part 2, with the feel of Part 3, as a computer game as in Part 4: playable from the first apple to the finished house, tuned by you to about 20 minutes for a person, tested, and handed back with notes. Then stop. Do not keep adding.

## 5.2 The look

**This run is about how the game plays and feels, not about art.** Use plain, clean shapes and simple animations that the real art can be built on later. Spend your effort on weight, timing and clarity, not on drawing.

- **2D**, seen from above at an angle: the ground from above, while things that stand (tree, stand, house, characters) face the viewer and are sorted by depth. Height is drawn as a shift upward on the screen.
- One canvas, drawn in code. No 3D library. There is no concept art for this run; this document is the only source.
- **Thickness is drawn, not modeled.** A coin shows its edge; fruit is shaded round, with a highlight; pads look like raised buttons. Everything that moves has a soft shadow on the ground, and a thing in the air has its shadow below it.
- Flat, warm colors, a darker outline around things you can use, one light direction for the whole yard.
- One person writes a short style sheet in stage 1 (colors as numbers, outline, light, proportions) and one style file in code that every drawing uses. Everybody else follows it, so many hands draw one look and the later art is a change in one place.
- What must be right even with plain shapes: every fruit can be named at a glance, every kitten can be told apart, and what each thing does can be seen (1.3).

## 5.3 Technical rules (firm)

- **Rules and picture are separate.** One part holds all rules and the whole state of the game as plain data. It never touches the screen, the sound, the clock or a random source of its own. It takes the movement input and a seeded random generator, moves forward in fixed steps of 1/60 second, and reports what happened as a list of events. Drawing and sound turn events into pictures and sounds and never change the state.
- **The same speed on every screen.** 60 rule steps per second of real time on 60, 120, 144 and 240 Hz monitors. The picture is drawn at the monitor's own rate and smoothed between steps. Never one rule step per picture.
- **The beat lives in the rules.** A tick is a step number that divides by 8. Anything that lands (a fruit on a head or in a box, a coin, a reel stop, a pop) is reported when its movement starts, with the step on which it will land. The sound system books each sound for that step ahead of time; it never plays a rhythmic sound "now" from the drawing loop.
- **The picture can be rebuilt from the state alone** at any moment (after loading, a restart, fast-forward). No events are replayed.
- **The rules run without a browser**, in Node with no downloaded packages, so a bot plays a whole game in about a second and hundreds for a test.
- **Every number lives in one config.** Numbers only one piece uses (particle counts, sound recipes) live in that piece's own file.
- **Nothing is lost or doubled.** Every fruit is on the tree, on the ground, on a head, in the stand, in a customer's basket or sold. Every coin is on the tray, in the balance, in a pad, in the house or spent. Something in flight counts in the place it left until it lands. A check for this can run after every step.
- **Same seed and same input, same game.** Picture and sound use their own random source.
- **Opening the game.** Double-click `index.html`: no server, no internet, no install, no network use while it runs. The code is JavaScript. Browsers refuse code modules from a double-clicked file, so a small build step joins the code into one page that needs no other file; `builds/stage-N.html` (5.6) is a copy of that page. The double-click start is checked at the end of stage 1.
- **Speed.** No dropped pictures in the busiest moment. Fruit on the ground (the ground limit, plus room for one full harvest and for the big shower of the ending), coin objects, particles and customers all have a limit. Late-game richness comes from full limits and faster flow, not from endless objects.
- **Errors show on screen**, never silently.
- The game pauses when the window is hidden. No offline earnings.
- Honor the system's "reduce motion" setting: no shake, fewer particles.
- **Agree first, then split, in every stage.** One person writes down what the stage shares: new numbers in the config, new state, new events, and who owns which file. A fresh reviewer checks it before anyone builds on it. Keep it short and in code where you can: the config, the state and the event list are the agreement. A piece (rules, picture, sound, screen and menus, bot and tests) keeps its owner through all stages; the rules and the config have one owner at a time. A change needed in someone else's file goes under "Requests" in your notes; work around it, and the person who joins the work applies it.

## 5.4 Lessons from the first prototype

Facts, not designs. The team has not seen the first prototype and should not rebuild it. See also 1.4.

**About the game**

- Lay the yard out across the whole width from the first sketch, or it looks like a phone game.
- The guide arrow never reached the first upgrade, because coins kept arriving and "collect coins" came first.
- A yellow or orange round fruit in a white thought bubble looked like a fried egg.
- On a wide screen you see where customers appear and vanish. Trees put there to hide it looked as if they grew on the road.
- Tall stacks covered the reels when a kitten walked past the tree. (Phoenix does not mind much; do not spend long on it.)
- The stand stood empty because customers came as fast at the start as at the end. The bot stood still at the lever, on pads and at the coin tray.
- Saving in the middle of a payment gave the price back twice, and loading left bought pads in a wrong state. Test saving and loading at many moments.
- The bot's walk from tree to stand includes picking fruit up on the way, so it is slower than the distance suggests. Tune the layout first, the prices second.
- A check can pass and miss the point: "two minutes without input, no errors" passed while walking away was finishing the game. For each check, ask what Phoenix would notice.

**About working**

- A usage limit can stop any worker in mid-work. Save working code early and often, and keep a short progress note (done, in progress, next). Whoever continues reads what is there and keeps what is sound: last time almost nothing inherited needed a rewrite.
- Two fresh reviewers found 34 mistakes in the first shared agreement before anyone built on it. It also grew three times as long as the design document. Review it before the split, and keep it short.
- People building at the same time each build and open their own copy of the game, never one shared file.
- A made-up busy scene with one sample of every event let picture and sound be built before the rules existed.
- A browser window that is not visible slows its animation. Drive the game step by step when checking it, and measure speed only in a visible window.
- The team's browser could not open the game from disk and used a tiny local server. Somebody must still really try the double-click start.
- Live sound tests played out loud on Phoenix's computer. Test with the volume at zero and measure sound without playing it.
- Tools that measure the game live in the project, not in a temporary folder.

## 5.5 How the numbers are tuned

**You tune the game yourselves.** Nobody can feel a 20-minute economy by thinking, and Phoenix should not have to find the right speeds and prices by hand. Build a bot that plays with the same input as a player, play hundreds of games, and change numbers until the game matches Part 1 and the targets of 2.15. Timings of the beat (3.3) can be tuned too, as long as everything stays on one grid. Write every change and its reason in `NOTES.md`.

**The bot** does the first of these that applies:

1. if balance plus tray cover the rest of the cheapest open pad or house part: collect, walk there and stand until it is bought;
2. if it carries fruit: deliver when the stack is full or no fruit is left on the ground;
3. pull the lever when the tree is ready and there is no Lever Cat;
4. pick up the nearest fruit.

It plays many seeds and prints when each moment of 2.15 happened.

**Trap bots** only have to finish the house with nothing stuck. If one needs more than twice the normal time, say so: that is a trap for real players.

- The careless bot: the same play, but it lets go of the controls a third of the time, in pauses from a few seconds up to half a minute. (It has a target, 2.15.)
- One pours its coins into the nearest pad, not the cheapest. One buys a random open thing. One pours everything into the house first.

**Measures**, all as the median over many seeds:

| Measure | How |
|---|---|
| Coins per minute | coins from sales in that minute |
| Busy | the most things in motion at once in that minute (fruit in the air or on a head, the player, kittens, customers; no particles) |
| Longest wait | the longest time between two finished purchases |
| Stand empty | the share of time with no fruit in the boxes |
| What holds income back (sampled every step) | selling, if the stand is more than 60% full; else growing, if fewer than 4 × q fruit lie on the ground; else carrying |

**The test for every pad and every kitten.** Freeze the yard as it is when the bot would buy the thing, and play six minutes with it and six without. Report the change in coins per minute. For things that change the hands and not the income (a bigger basket while the stand is the limit, a kitten that takes a job off you), report what they touch: trips per minute, fruit per trip, time spent waiting or walking. A thing that changes nothing measurable is moved to where it is needed, made stronger, or cut.

**If the times are off:** first check the walk from tree to stand; then multiply all prices by one factor (in the model, 5% on all prices is about one minute of game length); then move single prices only to remove a long wait with nothing to buy.

## 5.6 Stages

Do your best work. Use as many builders and reviewers as the work really needs, and no more: be a little careful with effort, and put extra effort into review and into the feel, not into more hands. Four rules keep the work safe.

1. **Order.** Finish a stage, leave a playable game, save it, then start the next.
2. **The last good game is never touched.** One copy always exists that passed the tests: `builds/stage-N.html`, one file that opens by double-click, saved in git under the same name. One person makes it, only when the tests are green. All other work happens beside it. If the work stops at any moment, that copy is the game.
3. **Small steps.** A stage is cut into steps one worker can finish in one sitting. Each step ends with: tests green, saved, `STATUS.md` updated (done, in progress, next, known problems). An unfinished feature stays switched off. A new start always begins by reading `STATUS.md`, never by starting over.
4. **Narrow, wide, narrow.** One person first extends the shared agreement. Then the builders work at the same time, each in files nobody else touches. Then one person joins the work, and fresh reviewers who built none of it play the result. At most two rounds of review and fixing per stage; what is still open goes into `STATUS.md`. Whether it feels right is Phoenix's call, not the team's.

| Stage | What exists at the end | Phoenix tests |
|---|---|---|
| 1 Ground | the shared agreement, the config, the rules skeleton with its test and the beat clock, a bot that can walk, the window, movement, the menu, the frame of Phoenix's panel, a plain yard with every landmark in its place, one style sample (a fruit, a coin, the farm girl, a kitten) | does it open by double-click? does it look like a computer game? is walking crisp? are the sizes right? |
| 2 The manual loop | spin (plain), fruit, stacking, carrying, the stand, customers following the stand, coins flowing, one pad to pay, the first minute (the key hint and the guide marker), the beat, the first sounds in versions A, B and C, the sound page; the bot plays the loop and the walk is measured | are stacking, unloading, collecting and paying a pleasure by themselves, for three minutes? |
| 3 The slot machine | the spread of results, the dramatic third reel, the tree's voice, jackpots as events, the staged first spins, the ground limit | do I want one more spin? |
| 4 House and pads | the house in parts and small steps, pad groups, every pad except the kittens' jobs and Cat Backpacks, pad signs, a first pacing run by the bot | do I want the next part? does the stand hold fruit? |
| 5 Kittens | the five helpers arriving with the house, the Lever Cat, the Cashier Cat, the Lucky Cat, Cat Backpacks, the kitten page, sleepy cats, a second pacing run | can I see what each kitten does? does the yard feel alive? |
| 6 Whole game | the ending, saving, the numbers tuned by the bot to the targets of 2.15, the test for every pad and kitten, Phoenix's panel finished, the chord changes and the background tune | a full 20-minute playthrough |
| 7 Proof | all the checks of 5.8; fresh reviewers try hard to break the rules, the feel and the screen; fixes; notes | the hand-back |

- Every stage teaches the bot the new part and extends the nothing-lost test.
- **Fresh eyes come three times:** on the shared agreement before anyone builds on it; at the end of every stage, by someone who built none of it and plays the build in a real browser; and the full round in stage 7.
- **Stops.** After stages 1, 2 and 3 the run stops and waits for Phoenix: these are the heart, and his verdict can change everything after them. Stages 4 and 5 leave a build to play but the work goes on. After stage 6 he plays the full game while stage 7 runs.
- **How a stage reaches Phoenix.** The team leaves `builds/stage-N.html` and a note of at most ten lines: what is new, what to try, the keys, what is known to be broken, and the stage's question. Phoenix plays and talks, and pastes the settings text from his panel. His words are saved in `docs/feedback/stage-N.md` and turned into a short list: fix now, or save as an idea. The fixes are the first step of the next stage.

## 5.7 How to tell if it is fun

These questions are Phoenix's. The team never answers them for him and never writes down a feeling nobody had. It measures (5.8) and says plainly what it could not judge.

- **One more:** after a spin, a trip, a sale, an upgrade, do I want another?
- **Skip:** if a button could skip this step for the same reward, would I press it? If yes, that step needs work.
- **No upgrades:** is the bare loop pleasant for three minutes?
- **Time:** am I surprised how much time went by?
- **Tolerating:** which part do I look forward to, and which do I only accept?
- **Tomorrow:** after closing the game, do I feel like playing again later?
- **Somebody else's game:** if another person had made this, would I keep playing?

## 5.8 Checks before handing the game back

Report measured numbers, and say plainly what failed. Checks that can already run, run at the end of every stage.

1. **The bot test**: the targets of 2.15, each with its measured value; the test for every pad and kitten (5.5) printed in full; every trap bot finishes; nothing lost or doubled; same seed same game.
2. **A clean run**: a full bot game in a real browser, start to finished house, with no errors and no network requests. Also started once by a real double-click.
3. **Screens**: pictures at 0:10, 3:00, 10:00 and the ending, at 1920 × 1080, 1280 × 720, 1280 × 800 and an ultrawide size. Each later one is clearly busier. Nothing important is hidden.
4. **The desktop check**, measured on those pictures: the working things reach into the left and the right quarter of the screen; the display in the corners covers less than 2% of the screen, and no button of the display or the menus is larger than about 40 pixels (pads do not count); no joystick or touch button is visible; at 1280 × 720 no text is under 14 pixels and no fruit under 24.
5. **Fruit and kitten sheet**: all sixteen fruits and all eight kittens at the size they have at 1920 × 1080, each one nameable, also in black and white.
6. **Keyboard-only walkthrough**: the first spin, sale and upgrade are reached, and the guide marker leads the way.
7. **Speed** with every limit full: no dropped pictures at the monitor's rate, and the same game speed at 60 and at 120 Hz or more, measured in a visible window.
8. **Rough handling**: resize, hide and show, lose focus with a key held, restart during a jackpot, mute; save and load at many moments, also in the middle of paying and while a kitten is arriving.
9. **Sound, measured**, with tools built in stage 2: every landing event is on its grid; a few seconds of real game events are rendered without speakers and every sound starts on its tick; every pitched sound is in the scale; loudness follows the four steps; the busiest ten seconds do not distort, and the last minute is not much louder than the first. Also a picture of ten seconds of early, middle and late game (time from left to right, tick lines, one row per kind of sound), so people who cannot hear can see whether it is a rhythm or a mess.
10. **Sleepy cats**: after a minute without movement the yard goes to sleep, and income stops once the stand is empty; one step wakes it at once.
11. **Controls**: keyboard and controller both work, in the yard, the menu and the end card; every pad can be read with the mouse and without it.

Hand back: the game, its source and tests, and `NOTES.md` on one page: how to run it, the keys, Phoenix's panel, the measured results, every number you changed and why, what was decided differently from this document and why (the short version of `DECISIONS.md`), known problems, and ideas for new features that you did not build.

# Stackpot! — Game Design Document, version 2

Written 22 December 2026, after the first prototype was built and played. Reviewed by eight people, and its numbers tested in a simulation.

## 0. How to read this

This document describes a game that already exists once: a first prototype was built, played and liked. Version 2 keeps what worked, changes what felt flat, and aims the game at the computer instead of the phone. A new team builds it **from zero**, without seeing the first prototype, so that the result is a new version and not a copy.

**It is a vision, not a law.** Phoenix, the designer, said it plainly: do not feel limited. If you see a better way to reach the feeling described here, take it. This freedom belongs to the team, not to each builder alone: a change to what the game is (a rule, a left-out feature, a different layout) is decided once, written in `DECISIONS.md` with the reason, and then everybody follows it. Adding or removing a step of the loop in 2.1 is Phoenix's decision. Numbers are starting values. Mechanics marked **TRY** are experiments with an on/off switch.

**Three things are firm**, because everything else rests on them:

1. **The heart comes first.** Build the core loop of Part 2 and make it feel wonderful before anything else exists.
2. **The feel is the product.** Weight, timing and sound (Part 3) are not polish. They are the reason to play.
3. **The technical rules of Part 5** are exact where separate people must fit their work together.

The parts: **1** vision · **2** the heart · **3** feel, timing and sound · **4** the computer game · **5** building it.

*Phoenix: Parts 1 to 4 are the game. Part 5 is for the builders.*

**Not in this run, on purpose:** anything after the house is finished (a restart with a bonus, an endless mode), events and more surprises, a second stand or cooking, a story, a bigger world, the final art style, music, a phone version. These ideas are saved elsewhere. Do not build them, and do not block them.

**Before the run starts** (this list must be empty on the day):

1. Phoenix confirms the slot machine (2.3); its status line then says "Confirmed by Phoenix."
2. Concept art is in `docs/concept/`, or Phoenix says "none for this run".

(Decided on 22 December: the look is 2D. See 5.2.)

---

# Part 1 — Vision

## 1.1 The game in one paragraph

A magic fruit tree stands in a sunny yard. A slot machine is built into its trunk. Pull the lever: the reels spin, fruit swells on the branches and rains down. You run through it and the fruit stacks into a wobbling tower on your head. You carry the tower to your fruit stand, customers buy it, gold coins pile up, and you spend them: on upgrades, on kittens who help you, and above all on **your house**, which starts as a tent beside a building site and grows part by part until it is finished. That is Stackpot: a slot machine you harvest, a stack you carry, a house you build.

You play a small, friendly farmer. How the farmer looks is free.

## 1.2 The feeling

- **A celebration.** Bright, sunny, green, full of color. No blood, no violence, no drama, no stress. A child can play it. Everybody in this world is happy.
- **Cozy and cute.** The kittens must be the cutest anyone has seen. The tree, the stand and the customers are charming. You want to stay in this yard.
- **Physical.** Every fruit and every coin exists, has weight and moves. Nothing is only a number.
- **Like popping bubble wrap.** Stacking, unloading, collecting coins and paying for things are small pleasures by themselves. The game sounds almost like music.
- **A roller coaster, not a conveyor belt.** The slot machine brings hope, almost-wins, surprise and now and then a moment you remember.
- **One more.** After every spin, every trip, every sale and every upgrade you want one more.

## 1.3 Principles

1. **Simple and fun beats complicated.** If a feature makes the game harder to understand and not clearly more fun, leave it out.
2. **Movement is the only action.** You walk; everything else happens because of where you stand.
3. **Show, don't count.** Progress is something you see in the yard: a taller stack, a bigger tree, a new part of the house, another kitten.
4. **Every upgrade is felt at once** and changes something you can see.
5. **Start small, end spectacular.** One apple falling at the start; a yard overflowing with fruit, kittens, customers and gold at the end.
6. **Nothing is ever lost.** No bets, no penalties, no timers that punish. (This also keeps a game about a slot machine safe for children: you never bet anything. The machine is a fruit tree with reels, never a casino.)
7. **It must not look machine-made.** One cohesive, charming style that looks drawn by a person with taste.

## 1.4 What the first prototype taught us

Phoenix played it and judged it by five kinds of fun. This is the starting point for version 2.

| Kind of fun | First prototype | What version 2 does |
|---|---|---|
| Satisfaction | Good. Stacking and unloading feel great | Keep it. Give coins and paying the same quality |
| Progression | Good, but not wild enough | Bigger end sizes (2.9) and a higher growth target (2.16) |
| Anticipation | Weak. A reliable fruit machine, not a slot machine | New slot machine (2.3) |
| Agency | Weak. Three pads in a fixed order | The house, free choice inside pad groups, which kitten to hire next (2.8, 2.9) |
| Curiosity | Weak. Predictable from the first minute | The house reveals new things; one surprise (2.12) |

Other verdicts: coins felt weightless; the progress of paying for an upgrade was invisible; the old goal (turning the tree gold) felt pointless; with cats working, five minutes away from the keyboard finished half the game; the whole thing looked and felt like a phone game.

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
8. Stand on a pad or at the building site: coins flow out of you into an upgrade, a kitten or the next part of your house.

One playthrough of the heart, from the first apple to the finished house, takes a person about **20 minutes**.

## 2.2 The yard

One wide picture, no scrolling, laid out for a monitor (Part 4). A suggestion, not a blueprint:

```
+----------------------------------------------------------------------------+
|  scenery                 ( TREE )                      THE HOUSE           |
|   tree pads        [reel|reel|reel]=lever          (building site,         |
|                        trunk     (o) spin spot      tent beside it)        |
|          .  .  .  drop area  .  .  .                 [house pad]           |
|   player pads   .  .  .  .  .  .  .                  cat pads              |
|                                                                            |
|   stand pads      [  delivery zone  ]  (coin tray)                         |
|                   [===== STAND =====]                                      |
+------ road: customers walk in, queue in front of the stand, leave ---------+
```

Words used from here on: the **spin spot** is where you stand to pull the lever. The **drop area** is the ground in front of the tree where fruit lands. The **delivery zone** is the strip behind the stand where stacks unload. The **coin tray** is the place beside the stand where coins land. A **counter** is the place at the stand where one queue of customers is served. A **pad** is a round button on the ground; you stand on it to pay for an upgrade (2.9).

- **Use the whole width.** The tree, the stand, the house, the pads and the road are spread over the whole wide picture, not gathered in a square in the middle. Starting values: the picture shows 32 × 18 units, where one unit is the player's width.
- The tree is the landmark in the middle. The house site is big and visible from the first second: wooden posts, string and a tent. It is a promise.
- The walk from the spin spot to the stand is about 8 units and takes about 2.5 seconds at the start. The economy rests on this number. No pad is more than about 3 seconds from the spin spot or the stand.
- The spin spot is beside the trunk, so the player and the stack never cover the reels. The tallest stack must still fit under the top edge of the picture: 36 full-size fruit would be taller than the picture itself, so fruit in a tall stack sit closer together, or the tower gets wider. The builders choose how.
- Pads sit beside the thing they change and never in the drop area or on the path between tree and stand.
- The player and the kittens work on the yard side of the stand; customers stay on the road side. Customers walk in from beyond the edge of the picture, at every screen width.
- Only the trunk, the stand and the house are solid. Characters pass through each other.

## 2.3 The slot machine tree

**Status: agreed in the interview of 22 December. Phoenix may still change it before the run.** It is the heart of the heart. Sticky reels, the Giant Fruit and the pot are tests with a switch (4.5); Phoenix is not yet sure about the Giant Fruit and the pot, so the game must feel complete with either switched off.

### The base

- Three reels in the trunk, one row, facing the player. A lever on the side.
- Standing on the spin spot pulls the lever. Staying there pulls again when the tree is ready. Leaving never cancels a spin. One spin at a time.
- Spins are free and every spin gives fruit. Every symbol you see becomes real fruit.
- **The result is rolled first, at the lever pull; the reels only act it out.** Roll the outcome (three different, a pair, a jackpot), then pick the fruits: a rarity by weight among the unlocked ones, then a fruit of that rarity. Everything about the harvest (which fruit, where it lands, when) is fixed at that moment. Reason: with independent reels, every new fruit would make matches rarer; and a fixed result can be tested.
- **The ground limit.** The tree does not start a spin while more fruit lies on the ground than the limit (40 at the start). The lever hangs down and the branches show ripe fruit as a picture of waiting (this fruit is not counted; the next spin is rolled only when the tree starts again). A harvest always falls in full, so after a jackpot more than the limit can lie there for a while. Nothing is ever deleted.

### What makes it a slot machine

**1. A wide spread.** Small normal spins, generous pairs, huge jackpots. `q` is the tree's size (1, later 2 and 4).

| Result | At the start | With Lucky Clover (an upgrade, 2.9) | Fruit |
|---|---|---|---|
| Three different | 70% | 61% | 3 × q (one per symbol) |
| A pair | 27% | 34% | 7 × q (three of each matching symbol, one of the other) |
| JACKPOT, three of a kind | 3% | 5% | a shower of 18 × q, plus the Giant Fruit |
| Vines lock a pair (point 3) | 35% of pairs | 50% of pairs | |
| A locked spin hits the jackpot | 30% | 40% | |

Counting locked spins that hit, a jackpot comes about every 19 spins at the start and every 10 with Lucky Clover. A pair puts its odd fruit on a random reel.

**2. The dramatic third reel.** When the first two reels show the same fruit (one pair in three), the world holds its breath: other sounds get quieter, a drum roll rises, and the third reel moves very slowly for two extra beats (about one second, 3.3), the same length for a hit and a miss. On a miss, the fruit you wanted often stops one step above or below the line; then comes a short soft slide, and after it the pair's own happy sound and its fruit, so the moment ends on a small win and never on a loss. Never a buzzer. This plays on every such spin, whoever pulled the lever, and everybody in the yard turns to look. It has a switch.

**3. Sticky reels (TRY).** After a pair, vines sometimes grow over the two matching reels and lock them. On the next spin only the free reel spins, with the full drama. It ends as a jackpot of the locked fruit, or as the same pair again with a new third fruit. For one whole spin you have something exact to hope for. Details: whether vines grow is rolled at the lever pull together with the result; a locked spin is a normal spin in every other way; vines never lock twice in a row; a locked pair waits as long as it must (through a paused tree, through a sleeping yard, 2.11).

**4. The Giant Fruit (TRY).** A jackpot keeps its big shower of fruit to run around and pick up, and in the middle of it lands one enormous fruit.
- Only the player can carry it. It rides on top of whatever is on your head and takes no room.
- It is worth as many coins as 12 × q fruit of its kind. At the delivery zone it sells by itself, with no customer and no room in the boxes needed: it bursts into a fountain of coins onto the tray, and everybody at the stand cheers. It is the biggest sale in the game.
- There is never more than one. A new jackpot makes the waiting giant grow: it adds the new value and takes the look of the rarer fruit. It waits forever and does not count toward the ground limit.

**5. The pot (TRY).** High in the tree hangs a big pot. Every spin that is not a jackpot drops one bonus fruit (× q) into it, a copy of one fruit from that spin, and you watch the pile grow. A jackpot tips the whole pot over on top of everything else. When the pot is full (start: 12 × q) it wobbles, and one or two spins later it tips over by itself. So there is always something growing, and at the start about every second time it pays off all by itself, between the jackpots (about one time in four once Lucky Clover brings more jackpots).

**6. The tree's voice.** You know what happened without looking. The reels speak as they stop: a reel that matches the one before plays the next note up, a reel that does not match is a woody knock. So a pair is heard the moment its second reel stops, and a jackpot is three rising notes that run into a fanfare. Vines locking: a creak and a chord that sounds unfinished, until the next spin finishes it. The pot tipping: a tumbling run. A giant landing: a deep boom and a bell. The fanfare has five sizes, one per rarity. Each result also has its own look, for people who play with the sound off.

**7. Jackpots are events.** The tree squashes and stretches, lights chase around the trunk, leaves and confetti fly, the fruit shoots up like a fountain, in waves. A legendary jackpot makes the whole yard celebrate. Celebrations never take control away and never block the next spin. If jackpots come close together, later ones play a short version. No word appears on screen: light, sound and fruit say it.

### New things come one at a time

So that nobody has bad luck and nobody is flooded in the first minute:

- Spin 1 is a plain pair.
- No jackpot in the first four spins; one comes by spin 8 at the latest. It brings the first Giant Fruit.
- Vines can lock only after the first jackpot, and the first locked spin always hits, so its meaning is clear.
- The first spin after a New Fruits pad is bought shows a pair of a new fruit. Plum and Lemon simply join the reels. If vines are locked or the first jackpot is due, that comes first and the new-fruit pair follows on the next spin.

## 2.4 Fruit

Sixteen tree fruits in five rarities. Value depends on rarity only.

| Rarity | Coins each | Fruits | Unlocked |
|---|---|---|---|
| Common | 1 | Apple, Pear, Orange, Plum, Lemon | Apple, Pear, Orange at the start; Plum from spin 8; Lemon from spin 20 |
| Uncommon | 3 | Peach, Mango, Avocado | New Fruits 1 |
| Rare | 8 | Pomegranate, Persimmon, Fig | New Fruits 2 |
| Epic | 20 | Starfruit, Mangosteen, Sugar Apple | New Fruits 3 |
| Legendary | 50 | Durian, Jackfruit | New Fruits 4 |

- Rarity weights among unlocked rarities: 60 / 25 / 12 / 6 / 3 (weights, not percent).
- **Every fruit must be named at a glance** at its real size on screen, also in black and white. Design from the outline first.
- **Rarity must show clearly on the ground and in a stack**, and never by color alone: for example a soft sparkle (uncommon), a twinkle (rare), a glowing halo (epic), a halo with tiny circling lights (legendary). Legendary fruits are drawn larger.
- The first time a fruit is harvested is a small discovery moment: a big copy pops above the tree with its rarity effect and a chime. No word. The game does not pause.
- **Fruit has weight.** It swells, pops off the branch, falls in an arc, bounces and settles. It casts a shadow. It looks thick and round, not like a flat sticker.
- The avocado: a whole one looks like a pear. The first prototype drew it cut in half, the only cut fruit, and Phoenix noticed. Try a whole one nobody can mistake for the pear (dark, bumpy, rounder), or swap it for another tree fruit of the same size. Note what you did.

## 2.5 Stacking and carrying

Phoenix liked this part most in the first prototype. Build it as described and make it feel great before anything else.

- Fruit within reach hops onto your head one at a time, nearest first, in a steady rhythm, each with a note that climbs higher as the stack fills.
- The stack is a chain: each fruit follows the one below with a little delay, so the tower leans when you run, swings out in turns and wobbles when you stop.
- You carry 6 at the start, then 14, then 36. A ring at your feet shows how full you are. When you are full, the rest stays on the ground.
- Some fruit lands within reach of the spin spot; most needs a short walk. Standing still never collects everything.
- At the delivery zone the stack unloads by itself, from the top, in a quick rhythm, each fruit arcing into a box. What does not fit stays on your head.

## 2.6 The stand and the customers

- **You see the fruit in the boxes.** They fill up with the actual fruit, piled in layers, and empty as customers buy. A full stand looks rich; an empty one looks hungry.
- Storage is one shared stock: 15 at the start, then 50, then 150. Oldest fruit is sold first.
- Customers walk in along the road (one every 2.8 seconds per counter at the start) and queue, at most four per counter. With no fruit they wait happily with a thought bubble.
- The customer at the counter takes up to one shopping basket of fruit (4, later 8 and 14). **You see each fruit hop into the basket** and the basket fill. Serving takes one tick per fruit (3.3): about half a second for a basket of 4, about two seconds for a basket of 14. A customer leaves with what is there, at least one fruit; they never wait to fill up.
- **Customers react.** A happy hop, a sparkle, a pleased little sound. Serving them should feel good.
- They pay when they leave: the sum of their fruit.
- **A big sale is a big moment.** A basket of apples is a few coins and a small chime. A basket of durians is a burst of gold, a rich ringing and a customer who jumps for joy. Scale the celebration with the value of the sale in clear steps.
- Customers come in many looks: young and old, women and men, different skin colors, hair and clothes. Two in a row never look the same.

## 2.7 Coins

**The tree pays in fruit. The stand is where you get rich:** sell, and boom, gold in your pocket. Every sale should feel like a small jackpot. Coins felt empty in the first prototype; they are a reward and must feel like one.

- **Thick, heavy, golden.** A coin has an edge you can see. Coins pile up: single coins, then stacks, then sacks.
- A sale pops its coins over the counter onto the coin tray, where they pile up and gleam. A growing pile is a pleasure to look at.
- **Collecting is a flow.** Come near and the coins fly to you one after another, each with a bright tick, and your balance climbs with every coin that arrives. Walking away stops the flow and the rest waits.
- **The coin stream** (collecting and paying use the same rule). Coins move at one steady rhythm, about fifteen a second, never faster: fast, but you can still count along. A stream lasts about one bar of the beat at most (about two seconds); a house part may take two. If the amount is bigger, the rhythm stays and each flying object is worth more: a coin, then a stack, then a sack, each heavier to look at and fuller to hear. The balance is always exact and written in full. The flying coins are the picture of the amount moving.
- While coins flow in or out, the balance also shows as a small number beside the player, so you can watch the coins and the number together.
- **No "+" signs.** In the first prototype, plus-shaped sparkles made it look like healing.
- TRY: when the player is close to the stand, the coins of a sale skip the tray and fly straight to the player. When the player is far away, they wait on the tray as usual.
- All amounts are whole numbers. Nothing is ever lost or doubled.

## 2.8 The house

**The house is the goal of the game.**

- At the start there is a tent, and next to it a big building site. From the first second you see what you are working toward.
- You build it **part by part**. Stand on the house pad and your coins flow into the site. **The part grows as the coins arrive**: stones, planks and bricks appear in step with what is paid, so every visit changes the house. The last coin sets off the pop that finishes the part: dust, hammering, a big visible change.
- **You can pay a little at a time.** Whatever you have flows in and stays in. So you run over with 40 coins, pour them in, and go back to work.
- **Each finished part gives one place for a kitten** (at first just a bed on the bare floor), and each place lets one more kitten move in. No free place, no new kitten. The house is where your helpers live.
- **Each finished part also reveals the next group of upgrade pads** (2.9). "What comes with the next part?" is a reason to build.
- The last part finishes the house: lights in the windows, smoke from the chimney, kittens on the porch, and you move out of the tent into your home. That is the ending (2.14).

| Part | What appears | Gives | Starting price |
|---|---|---|---|
| 1 Foundation | stone base, wooden floor | a place for kitten 1 · pad group B | 45 |
| 2 Ground floor | walls, a door | kitten 2 · group C | 130 |
| 3 Windows and porch | windows, a porch | kitten 3 · group D | 340 |
| 4 Upper floor | second floor frame | kitten 4 · group E | 850 |
| 5 Upper walls | walls, a balcony | kitten 5 · group F | 1,200 |
| 6 Roof | roof, attic window | kitten 6 · group G | 3,000 |
| 7 Home | chimney, paint, garden, lights | the ending | 3,200 |

The house is a little under half of everything you pay in the game. (Tested alternative, if the house should weigh more: house prices × 1.5 and pad prices × 0.75; then a part takes up to two minutes.)

## 2.9 Upgrade pads

Pads are thick round buttons on the ground, with thickness like the fruit and the coins, each beside the thing it changes.

**Reading a pad.** A picture of what it does, the price still missing, and a level of gold inside that shows how much is already paid. The picture must work alone. Its sign (the name and one line, like "Carry 14 fruit instead of 6") shows when you point at it with the mouse and when you walk up to it: the nearest pad within about two units shows its sign, also while you stand on it. When a new group appears, every new pad shows its sign for a few seconds. A pad you can finish right now looks ready (a gentle bounce or glow) from across the yard.

**Paying a pad.** Stand on it. After about half a second (so that walking across costs nothing) your coins flow into it and its gold level rises. It shakes and grows as it fills, then pops: a burst, a sound, and the thing it upgrades changes in front of you.

- Coins in a pad stay there. There is no refund.
- After a pop, a pad (and the house pad) takes no more coins until you step off and on again.
- "You can pay it" always means: your balance covers the rest of the price. The guide marker uses this meaning. (The bot also counts the coins on the tray, 5.5.)

**Groups give choice.** Pads appear in groups. Inside a group you buy in any order.

| Group | Appears when | Pads and starting prices |
|---|---|---|
| A | you collect your first coins | Bigger Basket 1: 10 · Oiled Reels 1: 15 · New Fruits 1: 30 · and the house pad |
| B | Foundation | Hauler Cat: 35 · Speedy Boots: 60 · Bushier Tree 1: 90 |
| C | Ground floor | Bigger Stand 1: 70 · New Fruits 2: 110 · Bigger Basket 2: 120 · Oiled Reels 2: 200 |
| D | Windows and porch | Lever Cat: 220 · Lucky Clover: 240 · New Fruits 3: 280 · Cashier Cat: 450 |
| E | Upper floor | Signboard: 450 · Cat Backpacks: 650 · Bushier Tree 2: 900 |
| F | Upper walls | Bigger Stand 2: 450 · Second Counter: 800 · New Fruits 4: 1,400 |
| G | Roof | Oiled Reels 3: 1,500 |

- The Hauler Cat pad stays and can be bought four times: 35, then 90, 650 and 1,800.
- **A cat pad with no free place is closed**: it shows a small house sign and takes no coins, and a kitten with a little bundle waits beside the building site until a place is ready. It explains the rule without a word.
- **Which kitten you hire next is your choice.** With group D, the Lever Cat and the Cashier Cat both stand there and usually only one place is free. The kitten finds its place by itself; there is no menu.
- Everything together costs about 19,400 coins. Inside a group the prices are spread wide, so "the cheap ones first, or save for the big one?" is a real choice.

**What the pads do**

| Pad | Effect | What you see |
|---|---|---|
| Bigger Basket (2 levels) | carry 6 → 14 → 36 | a bigger basket, a taller stack |
| Speedy Boots | walk faster (2.5 s → 2.0 s from tree to stand) | boots, dust puffs |
| Oiled Reels (3) | faster spins: 6 → 5 → 4 → 3 beats (3.3) | quicker lever, shinier machine |
| New Fruits (4) | unlocks uncommon, rare, epic, legendary | a new blossoming branch, new symbols |
| Bushier Tree (2) | `q` 1 → 2 → 4; ground limit 40 → 80 → 150 | the tree grows a size |
| Lucky Clover | more pairs and jackpots, more vines (table in 2.3) | a clover and chasing lights on the machine |
| Hauler Cat (up to 4) | a kitten that carries fruit | a kitten moves in |
| Lever Cat | a kitten that pulls the lever | a kitten on a stool at the lever |
| Cashier Cat | a kitten that throws you the coins | a kitten at the cash box |
| Cat Backpacks | haulers carry 4 → 14 and walk faster | little backpacks |
| Signboard | customers come faster (2.8 s → 1.8 s) | a sign, little flags, a busier road |
| Bigger Stand (2) | storage 15 → 50 → 150; shopping basket 4 → 8 → 14 | a wider stand, more boxes |
| Second Counter | a second queue | a second counter |

No pad is a dead end: nothing is lost, and a poor order only means slower progress.

## 2.10 The kittens

Kittens are the helpers and the charm of the game. Each one arrives with a little entrance: it runs to the house, looks into its place, then goes to work. Each has its own coat.

- **Hauler.** Finds fruit nobody else is fetching, stacks up to 4 on its head (14 with backpacks), carries it to the stand, unloads, repeats. It is slower than the player: about 3.5 seconds from tree to stand, 2.8 with backpacks. Two haulers never chase the same fruit. With nothing to do it naps near the tree; at a full stand it waits with its stack.
- **Lever Cat.** Sits at the lever and pulls whenever the tree is ready. Its pull is slow and sleepy, so its spins take about one and a half times as long (3.3). If the player is standing on the spin spot at the moment of the pull, the spin runs at full speed. So the player's own pull stays worth more.
- **The Lever Cat calls you (TRY).** When vines lock a pair on one of its spins, the cat may save that spin for you: it hops up and waves, a big bubble shows the locked reels, and the spin spot gets the same bouncing arrow and ring you learned in the first minute. One call sound; it does not repeat. Step on the spot and the pull is yours, and your own pull on a called pair hits more often (start: 45%, and 55% with Lucky Clover). The very first time, the cat waits until you come. After that it waits about ten seconds, with no clock on screen, then pulls itself. It calls at most about once a minute and pulls all other locked spins at once. If you already stand on the spot, there is no call.
- When a cat's spin hits a jackpot and no giant is waiting, the Giant Fruit flies in an arc and lands near the player.
- **Cashier Cat.** Every few seconds (start: 3) it throws the tray's coins to you in one short stream, wherever you are, with the same ticks. You stop walking to the tray; you never stop seeing your gold.

The player stays useful to the end: paying pads, building the house, pulling the lever in person, carrying the biggest stack and every Giant Fruit. Aim the tuning so that four haulers with backpacks can just carry what the cat-pulled tree makes; then the player's own pulls and trips are the extra.

## 2.11 Sleepy cats

**The kittens only work while you play.** In the first prototype, a player who walked away for five minutes came back to enough coins to finish the game. Now:

- "Playing" means moving: a movement key or the stick. The mouse does not count, and standing still does not count, also on the spin spot or on a pad.
- After about a minute without it, the yard goes to sleep step by step. First everybody yawns for a few seconds, so one small step keeps them awake. Then the lever stops: the Lever Cat falls asleep, and if you are the one standing on the spin spot, your farmer sits down and falls asleep too. The haulers carry the last fruit to the stand. Customers buy until the stand is empty and the Cashier Cat collects the last coins. Then everybody curls up and sleeps.
- The moment you move, everybody stretches, wakes up and goes back to work.
- It is cozy, not a punishment: the picture of a sleeping yard should be lovely. TRY: it has a switch.

## 2.12 One surprise: the special customer

To test what surprises do to the game, the heart has exactly one. Every minute or two, at a random moment, a special customer arrives: clearly different from everyone else (a glow, a little jingle, a handcart). They do not queue; they park at their own place beside the counter and stay until three shopping baskets are full, then pay double in one big burst and leave. There is no timer. It is a small job without a clock: "quick, bring fruit". One at a time, never before the first kitten is hired, none while the yard sleeps. TRY: it has a switch.

## 2.13 The first minute

- No title screen needed to start: the game is live. The player stands between tree and stand. One customer already waits at the empty stand.
- A small hint shows the movement keys until the player moves.
- **One guide marker at a time**: a bouncing arrow over the next thing to do, with a ring on the ground. Spin spot, then the fruit, then the stand, then the coins, then the first pad once you can pay it, and once the house pad, the first time you can pay the Foundation. After that it prefers the pad that is closest to done. It fades once the player has learned the loop and comes back only after a long pause, never after the first kitten is hired (the Lever Cat's call in 2.10 borrows the arrow; that is the one exception).
- The first pad group pops out of the ground when the first coins are collected. A newly appeared pad pulses for a few seconds.
- The world itself must explain the game: where fruit comes from, where it goes, where coins come from, where they go.

## 2.14 The ending

Finishing the house is the goal. When the last part is paid, a celebration of about ten seconds plays while the game keeps running: the house lights up, the kittens run to the porch, customers cheer, and the tree throws one enormous jackpot of the rarest fruit you have unlocked, so everybody sees the biggest celebration once. (Its fruit is real and may pass the ground limit. The coins that fountain from the stand are only a picture.) Then a small card shows the time played, fruit sold and coins earned, with two choices: keep playing or start again. The card pauses the game, opens with "keep playing" highlighted, and "start again" asks once more.

After that the yard keeps running with nothing left to buy. That is a known gap; what comes after is saved with the other ideas.

## 2.15 Cozy rules

- No fail state, no countdowns, no patience meters, no penalties.
- Customers never get angry and never leave without fruit.
- Every blocked state has a calm picture: ripe fruit waiting on the branches, a kitten waiting beside a full stand, a kitten napping.
- You can read every bottleneck from the yard: fruit piling up under the tree means "carry more"; kittens waiting for fruit means "grow more"; a full stand means "sell more"; customers waiting means "bring more".

## 2.16 Pacing

Targets for a bot that plays sensibly. A person is slower, so the bot should finish a little early. **Firm** rows must be met by the middle game of many seeds (the median), not by every single game; the others are a picture of a good run: report them, do not bend the game to hit them.

| Moment | Target | |
|---|---|---|
| First sale | by 0:20 | firm |
| First upgrade | by 0:45 | firm |
| First jackpot | by 1:15 | |
| Foundation built | about 1:45 | |
| First kitten | 1:30 to 3:30 | firm |
| Ground floor | about 4:00 | |
| Second kitten | by 6:30 | |
| Lever Cat or Cashier Cat | about 8:00 | |
| Upper floor | about 10:00 | |
| Roof | about 16:00 | |
| House finished | 15:00 to 20:00 | firm |
| Careless player (lets go of the controls a third of the time) | by 26:00 | firm |
| Longest wait for the next purchase or house part | about 90 seconds | |

The starting prices in 2.8 and 2.9 were tested in a simple model of this economy (prices, sizes, odds and times; not the first-minute spin rules, and not how busy the yard is): its bot finished the house at about 18:00, and single lucky or unlucky games landed two to three minutes either side. That spread is what makes it a slot machine; do not treat it as a bug.

Early things come fast. Income and prices grow together. From the first minute to the last, coins per minute should grow at least fifty times and the yard should be at least five times as busy (the first prototype reached forty and just under four). If the bot cannot reach this, report it; do not lower the target quietly. The last third must look like a different game from the first minute: a tower of 36, a tree grown twice, two full queues, six kittens, sacks of gold. Late in the game the tree should rarely stand paused: if it does, the yard needs more carrying, not less fruit.

---

# Part 3 — Feel, timing and sound

**This is the main juice of the game, and it belongs to the heart.** Phoenix's words: it should be like ASMR, like popping bubble wrap, and when a lot happens at once it should sound almost like music.

## 3.1 Weight

Fruit and coins are thick, round objects with shadows. They squash when they land, stretch when they fly, go a little too far and come back. Stacks sway. Piles look like piles. Whatever the look (5.2), nothing important should read as a flat sticker.

## 3.2 Every count is a little event

Things happen **one at a time, in rhythm**, never all at once:

- fruit onto your head, one by one;
- fruit into the boxes, one by one;
- fruit into a customer's basket, one by one;
- coins into your pocket, one by one;
- coins out of your pocket into a pad or the house, one by one.

Each one has a movement you can follow, a landing, and a sound. Fast enough that it never feels like waiting; clear enough that you could count along. When amounts are big, one coin on screen stands for a stack or a sack (2.7).

**Six moments come first.** Four streams, in Phoenix's own words: fruit onto your head, fruit into the boxes, coins in, coins out. Then two single moments: the pop at the end of a payment, and the held breath of the third reel. If these six are a pleasure with nothing else on screen, the game works. Polish them before anything else.

## 3.3 The beat

**The whole game runs on one musical beat.** The beat lives in the rules of the game, not in the sound code, so it can be tested without ears. Starting values:

- One **tick** is 8 steps of the rules (a step is 1/60 second, 5.3; a tick is 133 ms). One **beat** is 4 ticks (112.5 beats per minute). One **bar** is 4 beats (2.133 seconds).
- Everything that lands, lands on the grid:

| What | Lands on | About |
|---|---|---|
| Fruit onto your head | ticks | 7 to 8 a second |
| Fruit into the boxes | half ticks | 15 a second |
| Fruit into a customer's basket | ticks | 7 to 8 a second |
| Coins, in and out | half ticks | 15 a second |
| Kittens picking up and unloading | ticks | quieter (3.4) |

- **Start now, land on the grid.** A thing starts to move in the same step the player causes it, and lands on the first grid point that leaves it a short flight. The eye gets its answer at once, the ear within a fifth of a second. Nothing is faster than half ticks.
- The spin:

| Oiled Reels | Spin | Reels stop on beat | Fruit pops | Lever Cat's spin |
|---|---|---|---|---|
| 0 | 6 beats | 2, 3, 4 | 5 | 9 beats |
| 1 | 5 beats | 1, 2, 3 | 4 | 8 beats |
| 2 | 4 beats | 1, 2, 3 | 3.5 | 6 beats |
| 3 | 3 beats | 1, 1.5, 2 | 2.5 | 5 beats |

  The lever swings at once; its clunk lands on the next half beat. The dramatic third reel adds exactly 2 beats before the third stop. The Lever Cat's extra beats are its slow stretch and pull before the clunk; after that the reels run exactly as for the player.
- The player, the kittens and the customers share this clock. So when ten things happen together, they fall into one rhythm instead of making noise.
- Walking is never held back by the beat. Footsteps and fruit bouncing on the ground are soft, have no pitch and need no grid.

## 3.4 One key

- **Five notes.** Every pitched sound uses one five-note scale (start: C D E G A). Anything that sounds together is then pleasant.
- **Each kind has its place**, like a small band: fruit is wood and soft plucks in the middle, coins are small bells above, the tree is low and woody, rewards are chimes and brass. Kittens and customers use the same sounds, lower and softer.
- **Pitch shows how full.** Climbing notes rise as the thing fills (your stack, a pad) and never span more than two octaves. The top note means full. The pop of a payment is the home note.
- **Four loudness steps**, each about half the level of the one above: (1) jackpot, house part, ending; (2) pair, upgrade pop, big sale; (3) your own streams, lever, reels; (4) kittens, customers, fruit hitting the ground.
- **Busy must not mean loud.** Several sounds of one kind on the same tick play as one, a little fuller. When too much sounds at once, step 4 gives way first; your own sounds and rewards never drop out. The last minute of the game should not be much louder than the first.
- **Freshness** comes from two or three alternating takes of a sound and small changes in volume. Notes stay in tune.
- When other sounds get quieter for a big moment, it is gentle: about half, and back within a beat.
- TRY: a slow chord change every two bars, with the climbing notes following the chord, so that play itself sounds like a tune. It is the first thing to drop if time is short.
- The later soundtrack will use the same key and the exact tempo, cut to whole bars.

## 3.5 The sounds in this run

- **The character**: soft, round, close and small. Think wood blocks, marimba, water drops, bubble pops and little bells, not beeps. Frequent sounds are shorter than a fifth of a second, start softly and are never sharp.
- Sounds are made in code for now. Nobody on the build team can hear, so they check by measuring (5.8), and because they cannot judge beauty they build **two or three sound characters** for the four streams (for example wood, bells, bubbles). **Phoenix picks by ear.**
- Every sound is one entry in one sound table: its name, where it comes from (a code recipe or a sound file), its home note, its volume, its loudness step. Swapping a sound is changing that one entry. Later, with Phoenix, sounds from ElevenLabs replace or join the code-made ones; for a file, the system tunes it to the key, trims it so its start lands on the tick and sets its loudness. Sound files are joined into the game by the build step, because a game opened by double-click cannot load them from the folder.
- There is no background music in this run.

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
| A kitten moving in | an entrance that makes you smile |
| A jackpot | the peak: fanfare, lights, a fountain of fruit |

Comfort: camera shake only for jackpots and big moments, small and short. No full-screen flashes. Nothing ever blocks movement.

**Only the juice the heart needs is built now**: movement, weight, timing, clear feedback, the sounds above. Extra decoration, richer effects, new art and music come after the run.

---

# Part 4 — A computer game

The first prototype looked and felt like a phone game: its yard was a square in the middle of the monitor with scenery left and right, its buttons were finger-sized, and the mouse drove a joystick. Stackpot is a game for the computer, to be sold on Steam. A player who paid for it must feel they are playing a real desktop game.

## 4.1 Screen

- Designed for a wide monitor: 1920 × 1080 first. The yard is one fixed 16:9 picture that is always shown whole, scaled to fit the window. A window of another shape (ultrawide, 16:10, any resized window) shows more scenery at the sides or at top and bottom: never black bars, never a cut-off yard. It must look right at 1280 × 720, 1280 × 800, 1920 × 1080, 2560 × 1440 and 3440 × 1440.
- **More world, things a little smaller, not tiny.** Starting values at 1920 × 1080: the picture shows 32 × 18 units, one unit is 60 pixels, the player is about 85 pixels tall, a fruit about 36, a pad about 90. At 1280 × 720 a fruit is still 24 pixels.
- **It must not behave like a web page.** No scrolling, no selecting text, no dragging pictures, no right-click menu. The picture is drawn sharp at the real pixel size of the window. The mouse pointer hides after a few seconds without mouse movement.
- The corners hold a small, quiet display: the coin balance and a small menu button. Starting sizes at 1920 × 1080: balance about 30 pixels tall, the menu button about 36; they scale with the window. Nothing that looks like a phone button, no joystick on screen.
- A fullscreen switch, and a window that can be resized.

## 4.2 Controls

- **Keyboard: WASD and arrow keys.** A **controller**: left stick or D-pad, with a dead zone so a worn stick does not walk by itself. Diagonal movement is not faster than straight. Movement starts and stops at once, with no sliding.
- **The mouse** is for menus and for pointing at things to read about them. There is no click-to-move.
- Menus and cards work with the keyboard alone, the controller alone or the mouse alone.
- Esc, P or the controller's Start button opens the menu. F switches fullscreen. M mutes. In a browser, Esc leaves fullscreen before the game sees it: treat leaving fullscreen as opening the menu. When the window loses focus, all held keys are let go.
- No touch controls in this run. A phone version is its own later project.

## 4.3 Words

Words appear in three places only: the menus, the small sign of a pad (2.9) and the end card. Everything else in the yard is pictures, numbers and sound: no floating labels, no fruit names, no tutorial text. All text sits in one list in the code, so it can be translated later. Numbers are written in full with a comma (1,400).

## 4.4 Menu

A small pause menu: continue, sound volume, fullscreen, start again (with a confirmation), the controls in one line, and the test menu. The game pauses while it is open.

## 4.5 The test menu

Phoenix tunes the game by playing with it. Give him a panel (the ` key under Esc opens it, and so does the pause menu) with the settings that matter, not every number. It sits at the side, the game keeps running behind it, and it can stay open while he plays.

- **Switches** for every TRY feature: sticky reels, Giant Fruit, the pot, the dramatic third reel, the Lever Cat's call, sleepy cats, the special customer, coins flying straight to the player, the chord changes. A switch can be flipped at any time; what already exists plays out (the pot still tips, a waiting giant can still be sold, locked vines get their spin).
- **Sliders**: walking speed, carry size, pickup reach, spin length, pair and jackpot chance, pot size, how often the Lever Cat calls, one multiplier for all pad prices, one for all house prices, how often customers come, the tempo (in steps per tick; it also changes spin lengths).
- **Buttons**: add coins; let the bot play; game speed ×1 ×2 ×4 ×8 (above ×2 the sound is off); make the next spin a pair with vines or a jackpot of a chosen rarity; fill the pot; call the special customer; start again; back to defaults.
- **Sound board**: every sound on a button; each climbing run; three recorded scenes (the first minute, minute ten, the busiest moment) that play without playing the game; a switch between the sound characters; volume sliders for my sounds, kittens and customers, the tree, coins.
- A read-out: time played, coins per minute.

Changed settings are remembered and can be copied as text, so he can tell the team what felt best. While any setting differs from the default, a small mark in the corner says so. The bot tests always use the defaults.

## 4.6 Saving

The game saves by itself and continues where you stopped. A save is the whole state of the game exactly as it is between two steps, with the place of the random generator, so a loaded game goes on exactly as it would have. Starting again wipes the save but keeps the test-menu settings. A broken or older save quietly starts a new game. A bot run never touches the real save. Saving is the last thing built; if it costs much, leave it out of this run and say so.

## 4.7 The road to Steam

Not part of this run, but nothing built now should block it. A browser game goes onto Steam inside a desktop shell that turns it into a normal program with its own window. Electron is the planned shell: it carries its own Chrome, so the game looks and sounds the same on every computer, and ready-made tools connect it to Steam. So in this run: test in Chrome; no web server and no network; saving and fullscreen go through one small piece of code that the shell can replace later.

---

# Part 5 — Building it

## 5.1 What "done" means for this run

The heart of Part 2, with the feel of Part 3, as a computer game as in Part 4: playable from the first apple to the finished house, tuned to about 20 minutes for a person, tested, and handed back with notes. Then stop. Do not keep adding.

## 5.2 The look

- **Decided: 2D.** Phoenix compared three versions of the first prototype (flat 2D, 2D with thick 3D fruit and coins, and full low-poly 3D) and chose 2D.
- The yard is seen from above at an angle. The ground is seen from above; things that stand (the tree, the stand, the house, characters) face the viewer and are sorted by depth, so nearer things cover farther ones. Height is drawn as a shift upward on the screen.
- Everything is drawn on one canvas, in code. No 3D library.
- **Thickness is drawn, not modeled.** A coin shows its edge. Fruit is shaded round, with a highlight. Pads look like raised buttons. Everything that moves has a soft shadow on the ground, and a thing in the air has its shadow below it.
- Flat, warm colors, a darker outline around things you can use, and one light direction for the whole yard.
- **Concept art** is in `docs/concept/`: at most six pictures, each with one line from Phoenix saying what to take from it. It shows mood, colors and shapes. (If Phoenix said "none for this run", the style sheet is made from the lines above alone.) It never adds anything to the game: where a picture and this document disagree about what exists, this document wins. A rough likeness is enough; the real art comes after the run.
- **One person reads the pictures.** In stage 1 that person turns them into a short style sheet (the colors as numbers, outline, light, proportions) and one style file in code that every drawing uses. Everybody else follows the style sheet. So many hands draw one look, and a later change of style is a change in one place.
- All art is made in code, in one cohesive style. Do not spend the run on art beyond what the heart needs to feel right: clear shapes, weight, readable fruit, adorable kittens.

## 5.3 Technical rules (firm)

These are exact, because many hands build at once and because the game must be testable.

- **Rules and picture are separate.** One part holds all rules and the whole state of the game as plain data. It never touches the screen, the sound, the clock or a random source of its own. It takes the movement input and a seeded random generator, moves forward in fixed steps of 1/60 second, and reports what happened as a list of events. Drawing and sound turn those events into pictures and sounds, and never change the state.
- **The same speed on every screen.** The rules take 60 steps for every second of real time on 60, 120, 144 and 240 Hz monitors; the picture is drawn at the monitor's own rate and smoothed between steps. Never one rule step per picture.
- **The beat lives in the rules.** A tick is a step number that divides by 8. Anything that lands (a fruit on a head, a fruit in a box, a coin, a reel stop, a pop) is reported when its movement starts, and the event says on which step it will land. The sound system books each sound for that step ahead of time; it never plays a rhythmic sound "now" from the drawing loop.
- **The picture can be rebuilt from the state alone** at any moment: after loading, after a restart, after fast-forward. There are no events to replay then.
- **The same rules run without a browser**, so a bot can play a whole game in about a second and hundreds of games for testing.
- **Every number lives in one config.** Numbers only one piece uses (particle counts, sound recipes) live in that piece's own file.
- **Nothing is lost or doubled.** Every fruit is on the tree, on the ground, on a head, in the pot, in the stand, in a customer's basket or sold. Every coin is on the tray, in the balance, in a pad, in the house or spent. Something in flight counts in the place it left until it lands. The Giant Fruit is one object with a coin value. A check for this can run after every step.
- **Same seed and same input, same game.** Picture and sound use their own random source.
- **Opening the game.** Double-click `index.html` in the game folder and the game starts: no server, no internet, no install. While it runs it never uses the network. The code is JavaScript; the rules also run in Node for the tests, with no downloaded packages. Known trap: browsers refuse code modules from a double-clicked file, so a small build step joins the code into one page that needs no other file. `builds/stage-N.html` in 5.6 is a copy of that page. The double-click start is checked at the end of stage 1.
- **Speed.** No dropped pictures in the busiest moment. The limits are part of the design: fruit on the ground (the ground limit of 2.3, with room on top for one full harvest and one pot), coin objects, particles and customers all have a limit, and late-game richness comes from full limits and faster flow, not from endless objects.
- **The game shows its own errors**: anything that goes wrong appears on screen, never silently.
- When the window is hidden the game pauses. There are no offline earnings.
- Honor the system's "reduce motion" setting: no shake, fewer particles.
- **Agree first, then split, in every stage.** At the start of a stage one person writes down what this stage shares: new numbers in the config, new state, new events, and who owns which file. A fresh reviewer checks it before anyone builds on it. Keep the agreement short, and keep it in code where you can: the config, the state and the event list are the agreement. A piece (rules, picture, sound, screen and menus, bot and tests) keeps its owner through all stages; the rules and the config have one owner at a time. Need a change in someone else's file? Write it under "Requests" in your notes and work around it; the person who joins the work applies it.

## 5.4 Lessons from the first prototype

Facts, not designs. The new team has not seen the first prototype and should not rebuild it; these only save it from known mistakes.

**About the game**

- It came out looking like a phone game (see Part 4). Lay the yard out across the whole width from the first sketch.
- The guide arrow never pointed at the first upgrade, because coins kept arriving and "collect coins" came first. An upgrade the player can pay must come before the coins.
- A yellow or orange round fruit in a white thought bubble looked like a fried egg.
- On a wide screen you can see the spot where customers appear and vanish. Trees put there to hide it looked as if they grew on the road. Let customers walk in from beyond the edge of the picture.
- Tall stacks covered the reels when a kitten walked past the tree. Keeping only the player beside the trunk is not enough.
- Saving in the middle of a payment gave the price back twice. Loading a save left bought pads in a wrong state. Test saving and loading at many moments of a game.
- The bot's walk from tree to stand includes picking fruit up on the way, so it is slower than the plain distance suggests. Tune the layout first and the prices second.
- A check can pass and miss the point: "two minutes without input, no errors" passed while walking away was finishing the game. For each check, ask what Phoenix would notice.

**About working**

- A usage limit can stop any worker in mid-work. Everyone saves working code early and often and keeps a short progress note (done, in progress, next). Whoever continues reads what is there first and keeps what is sound: last time almost nothing inherited needed a rewrite.
- Two fresh reviewers found 34 mistakes in the first shared agreement before anyone built on it. Review it before the split.
- That agreement grew three times as long as the design document, and every worker had to read it. Keep it short; let the code be the agreement.
- People building at the same time each build and open their own copy of the game, never one shared file.
- A made-up busy scene with one sample of every event let picture and sound be built before the rules existed.
- A browser window that is not visible slows its animation down. Drive the game step by step when checking it, and measure speed only in a visible window.
- The team's browser could not open the game from disk; it looked at it through a tiny local server. The double-click start must still work, so somebody must really try it.
- Live sound tests played out loud on Phoenix's computer. Test with the volume at zero and measure sound without playing it.
- Tools that measure the game live in the project, not in a temporary folder.

## 5.5 How the numbers are tuned

Nobody can feel a 20-minute economy by thinking. A bot plays it.

- The bot moves like a player, with the same input. It does the first of these that applies: answer a Lever Cat call; fetch a Giant Fruit; if balance plus tray cover the rest of the cheapest open pad or house part, collect, walk there and stand until it is bought; deliver when the stack is full or no fruit is left on the ground; pull the lever when the tree is ready and no Lever Cat is hired; pick up the nearest fruit. It skips closed cat pads.
- The careless bot plays the same (cheapest first), but lets go of the controls for 30 seconds in every 90 and never answers a call. A third bot pours its coins into the nearest pad, not the cheapest: it has no time target and only has to finish the house with nothing stuck.
- Measures: coins per minute = coins from sales in that minute. Busy = the most things in motion at once in that minute (fruit in the air or on a head, the player, kittens, customers; no particles). Longest wait = the longest time between two finished purchases. All measures are the median over many seeds.
- It plays many seeds and prints when each moment of 2.16 happened.
- If the times are off: first check the walk from tree to stand; then multiply all prices by one factor (in the model, 5% on all prices is about one minute of game length); then move single prices only to remove a long wait with nothing to buy.
- Test with every TRY switch on, and check that the game still works and still ends with each one off. The prices are tuned with every switch on: in the model the game is about two minutes longer without the Giant Fruit and about 45 seconds longer without the pot. If one is removed for good, lower all prices to match.
- Never fix pacing by adding waiting.

## 5.6 Stages

Effort is not limited: review everything with fresh eyes and take a second round when it helps. Four rules keep the work safe.

1. **Order.** Finish a stage, leave a playable game, save it, then start the next.
2. **The last good game is never touched.** There is always one copy that passed the tests: `builds/stage-N.html`, one file that opens by double-click, saved in git under the same name. One person makes it, and only when the tests are green. All other work happens beside that copy. If the work stops at any moment, that copy is the game.
3. **Small steps.** A stage is cut into steps one worker can finish in one sitting. Each step ends with: tests green, saved, `STATUS.md` updated (done, in progress, next, known problems). A feature that is not finished stays switched off. A new start always begins by reading `STATUS.md`, never by starting over.
4. **Narrow, wide, narrow.** In each stage one person first extends the shared agreement; then at most six people build at the same time, each in files nobody else touches; then one person joins the work, and fresh reviewers who built none of it play the result. Put extra effort into review, not into more builders. At most two rounds of review and fixing per stage; what is still open goes into `STATUS.md`. Whether it feels right is Phoenix's call, not the team's.

| Stage | What exists at the end | Phoenix tests |
|---|---|---|
| 1 Ground | the shared agreement, the config, the rules skeleton with its test and the beat clock, a bot that can walk, the window, movement, the menu, the frame of the test menu, a plain yard in the chosen look with every landmark in its place, one style sample (a fruit, a coin, the player, a kitten) | does it open by double-click? does it look like a computer game? is walking crisp? are the sizes right? |
| 2 The manual loop | spin (plain), fruit, stacking, carrying, the stand, customers, coins flowing, one pad to pay, the beat and the first sounds; the bot plays the loop and the walk is measured | are stacking, unloading, collecting and paying a pleasure by themselves, for three minutes? |
| 3 The slot machine | the wide spread, the dramatic reel, sticky reels, the Giant Fruit, the pot, the tree's voice, jackpots as events | do I want one more spin? with each switch on and off |
| 4 House and pads | the house in parts, pad groups, every upgrade except the kittens, pad signs, a first rough pacing run | do I want the next part? |
| 5 Kittens | places in the house, haulers, Lever Cat and its call, Cashier Cat, sleepy cats, the special customer, a second pacing run | does automation change how I play? |
| 6 Whole game | the ending, saving, pacing tuned by the bot, the test menu finished | a full 20-minute playthrough |
| 7 Proof | all the checks of 5.8; fresh reviewers try hard to break the rules, the feel and the screen; fixes; notes | the hand-back |

Every stage adds its own switches and sliders to the test menu, teaches the bot the new part, and extends the nothing-lost test.

**Fresh eyes come three times:** on the shared agreement before anyone builds on it; at the end of every stage, by someone who built none of it and plays the build in a real browser; and the full round in stage 7.

**Stops.** After stages 1, 2 and 3 the run stops and waits for Phoenix: these are the heart, and his verdict can change everything after them. Stages 4 and 5 leave a build to play but the work goes on. After stage 6 he plays the full game while stage 7 runs.

**How a stage reaches Phoenix.** The team leaves `builds/stage-N.html` and a note of at most ten lines: what is new, what to try, the keys, what is known to be broken, and the stage's question. Phoenix plays and talks, and pastes the settings text from the test menu. His words are saved in `docs/feedback/stage-N.md` and turned into a short list: fix now, try behind a switch, or save as an idea. The fixes are the first step of the next stage.

## 5.7 How to tell if it is fun

These questions are Phoenix's. The team never answers them for him and never writes down a feeling nobody had. The team measures (5.8) and says plainly what it could not judge.

- **One more:** after a spin, a trip, a sale, an upgrade, do I want another?
- **Skip:** if a button could skip this step and give me the same reward, would I press it? If yes, that step needs work.
- **No upgrades:** is the bare loop pleasant for three minutes?
- **Time:** am I surprised how much time went by?
- **Tolerating:** which part am I looking forward to, and which part am I only accepting?
- **Tomorrow:** after closing the game, do I feel like playing again later?
- **Somebody else's game:** if another person had made this, would I keep playing?

After stage 2 and stage 6, also a score from 1 to 10 for: anticipation, satisfaction, movement, meaningful choices, progression, variety, pacing, wanting to continue. Below 5 means rethink; 7 and up means protect what works. Change one thing at a time, and try big differences before small ones. When comparing a switch on and off, keep the average income about the same, so the feeling is judged and not the money.

## 5.8 Checks before handing the game back

Report measured numbers, and say plainly what failed. The checks that can already run, run at the end of every stage.

1. **The bot test passes**: the firm rows of 2.16 are met by the middle game and the others are reported; nothing lost or doubled; same seed same game; every switch on and off.
2. **A clean run**: a full bot game in a real browser, start to finished house, with no errors and no network requests. Also started once by a real double-click.
3. **Screens**: pictures at 0:10, 3:00, 10:00 and the ending, at 1920 × 1080, 1280 × 720, 1280 × 800 and an ultrawide size. Each later one is clearly busier. Nothing important is hidden.
4. **The desktop check**, measured on those pictures: the working things reach into the left and the right quarter of the screen; the display in the corners covers less than 2% of the screen and no button of the display or the menus is larger than about 40 pixels (pads do not count); no joystick or touch button is visible; at 1280 × 720 no text is under 14 pixels and no fruit under 24.
5. **Fruit sheet**: all sixteen fruits at the size they have at 1920 × 1080, each one nameable, also in black and white.
6. **Keyboard-only walkthrough**: the first spin, sale and upgrade are reached, and the guide marker leads the way.
7. **Growth** from the first minute to the last: coins per minute at least fifty times, the yard at least five times as busy.
8. **Speed** with every limit full: no dropped pictures at the monitor's rate, and the same game speed at 60 and at 120 Hz or more, measured in a visible window.
9. **Rough handling**: resize, hide and show, lose focus with a key held, restart during a jackpot, mute; save and load at many moments, also in the middle of paying, with vines locked, with a giant waiting and with a cat calling.
10. **Sound, measured**, with tools built in stage 2: every landing event is on its grid; a few seconds of real game events are rendered without speakers and every sound starts on its tick; every pitched sound is in the scale; loudness follows the four steps; the busiest ten seconds do not distort and the last minute is not much louder than the first; and a picture of ten seconds of early, middle and late game, with time from left to right, tick lines, and one row per kind of sound. That picture lets people who cannot hear see whether it is a rhythm or a mess.
11. **Sleepy cats**: after a minute without movement the yard goes to sleep and income stops; one step wakes it.
12. **Controls**: keyboard and controller both work, in the yard, the menu and the end card; every pad can be read with the mouse and without it.

Hand back: the game, its source and tests, and `NOTES.md` on one page: how to run it, the keys, the test menu, the measured results, what was decided differently from this document and why, known problems, and the five numbers most worth playing with.

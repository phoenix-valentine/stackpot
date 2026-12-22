# Stackpot! — Game Design Document, version 2

Written 22 December 2026, after the first prototype was built and played.

## 0. How to read this

This document describes a game that already exists once: a first prototype was built, played and liked. Version 2 keeps what worked, changes what felt flat, and aims the game at the computer instead of the phone. A new team builds it **from zero**, without seeing the first prototype, so that the result is a fresh take and not a copy.

**It is a vision, not a law.** Phoenix, the designer, said it plainly: do not feel boxed in. If you see a better way to reach the feeling described here, take it and write down what you did. Numbers are starting values. Mechanics marked **TRY** are experiments with an on/off switch.

**Three things are firm**, because everything else rests on them:

1. **The heart comes first.** Build the core loop of Part 2 and make it feel wonderful before anything else exists. Nothing from the idea bank (Part 6) is built in this run.
2. **The feel is the product.** Weight, timing and sound (Part 3) are not polish. They are the reason to play.
3. **The technical rules of Part 5** are exact where separate people must fit their work together.

The parts: **1** vision · **2** the heart · **3** feel, timing and sound · **4** the computer game · **5** building it · **6** idea bank (do not build) · **7** where every wish went.

---

# Part 1 — Vision

## 1.1 The game in one paragraph

A magic fruit tree stands in a sunny yard. A slot machine is built into its trunk. Pull the lever: the reels spin, fruit swells on the branches and rains down. You run through it and the fruit stacks into a wobbling tower on your head. You carry the tower to your fruit stand, customers buy it, gold coins pile up, and you spend them: on upgrades, on kittens who help you, and above all on **your house**, which starts as a tent beside a building site and grows room by room until it is finished. That is Stackpot: a slot machine you harvest, a stack you carry, a house you build.

## 1.2 The feeling

- **A celebration.** Bright, sunny, green, full of color. No blood, no violence, no drama, no stress. A child can play it. Everybody in this world is happy.
- **Cozy and cute.** The kittens must be the cutest anyone has seen. The tree, the stand and the customers are charming. You want to stay in this yard.
- **Physical.** Every fruit and every coin exists, has weight and moves. Nothing is only a number.
- **Like popping bubble wrap.** Stacking, unloading, collecting coins and paying for things are small pleasures by themselves. The game sounds almost like music.
- **A roller coaster, not a conveyor belt.** The slot machine brings hope, near misses, surprise and now and then a moment you remember.
- **One more.** After every spin, every trip, every sale and every upgrade you want one more.

## 1.3 Principles

1. **Simple and fun beats complicated.** If a feature makes the game harder to understand and not clearly more fun, leave it out.
2. **Movement is the only action.** You walk; everything else happens because of where you stand.
3. **Show, don't count.** Progress is something you see in the yard: a taller stack, a bigger tree, a new room, another kitten.
4. **Every upgrade is felt at once** and changes something you can see.
5. **Start small, end spectacular.** One apple falling at the start; a yard overflowing with fruit, kittens, customers and gold at the end.
6. **Nothing is ever lost.** No bets, no penalties, no timers that punish. (This also keeps a game about a slot machine safe for children: you never wager anything.)
7. **It must not look machine-made.** One cohesive, charming style that looks drawn by a person with taste.

## 1.4 What the first prototype taught us

Phoenix played it and judged it by five kinds of fun. This is the starting point for version 2.

| Kind of fun | First prototype | What version 2 does |
|---|---|---|
| Satisfaction | Good. Stacking and unloading feel great | Keep it. Give coins and paying the same quality |
| Progression | Good, but not wild enough | Bigger contrast between start and end |
| Anticipation | Weak. "A reliable fruit machine", not a slot machine | New slot machine (2.3) |
| Agency | Weak. Three pads in a fixed order | The house and free choice inside pad groups (2.8, 2.9) |
| Curiosity | Weak. Predictable from the first minute | The house reveals new things; one surprise (2.12) |

Other verdicts: coins felt weightless; the progress of paying for an upgrade was invisible; the Golden Tree was a weak goal; with cats working, five minutes away from the keyboard finished half the game; the whole thing looked and felt like a phone game.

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
8. Stand on a pad or at the building site: coins flow out of you, one by one, into an upgrade, a kitten or the next part of your house.

One playthrough of the heart, from the first apple to the finished house, takes about **20 minutes**.

## 2.2 The yard

One wide screen, no scrolling, laid out for a monitor (Part 4). A suggestion, not a blueprint:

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

- The tree is the landmark in the middle. The house site is big and visible from the first second: stakes, string and a tent. It is a promise.
- The walk from the spin spot to the stand takes about 2.5 seconds at the start. The economy rests on this number.
- The spin spot is beside the trunk, so the player and the stack never cover the reels.
- Pads sit beside the thing they change and never in the drop area or on the path between tree and stand.
- The player and the cats work on the yard side of the stand; customers stay on the road side.
- Only the trunk, the stand and the house are solid. Characters pass through each other.

## 2.3 The slot machine tree

**Status: PLACEHOLDER. Phoenix is still thinking about this section and will confirm or change it before the run.** It is the heart of the heart. Every feature marked TRY has a switch in the test menu (4.5).

### What stays from before

- Three reels in the trunk, one row, facing the player. A lever on the side.
- Standing on the spin spot pulls the lever. Staying there pulls again when the tree is ready. Leaving never cancels a spin. One spin at a time.
- Spins are free and every spin gives fruit. Every symbol you see becomes real fruit.
- **The result is rolled first, at the lever pull; the reels only act it out.** Roll the outcome (standard, pair, jackpot), then pick the fruits: a rarity by weight among the unlocked ones, then a fruit of that rarity. Reason: with independent reels, every new fruit would make matches rarer.
- If too much fruit lies on the ground, the tree pauses: the lever droops and ripe fruit waits on the branches. Nothing is ever deleted.
- Scripted moments, so nobody has bad luck in the first minute: spin 1 is a pair; a jackpot comes by spin 12 at the latest; the first spin after new fruits are unlocked shows a pair of a new fruit.

### What is new

**1. A wider spread.** Small normal spins, generous pairs, huge jackpots. `q` is the tree's size multiplier (1, later 2 and 3).

| Result | Chance at start | Fruit |
|---|---|---|
| Three different | 70% | 3 × q (one per symbol) |
| A pair | 27% | 7 × q (three of each matching symbol, one of the other) |
| Three of a kind: JACKPOT | 3% (plus sticky hits, below) | a shower of 18 × q, plus one Giant Fruit |

**2. The dramatic third reel.** When the first two reels show the same fruit, the world holds its breath: other sounds duck, a drum roll rises, the third reel slows down and crawls for about a second. On a miss, the fruit you wanted often stops one step above or below the line. A miss ends with a soft falling sound, never a buzzer. This drama plays in full on the player's own pulls and may make that spin longer. It must never play only on jackpots, or it gives the result away.

**3. Sticky reels (TRY).** After a pair, vines sometimes grow over the two matching reels and lock them (start: 35% of pairs). On the next spin only the third reel spins. It completes the jackpot with a good chance (start: 30%); otherwise the vines fall away and you are paid the pair again. For one whole spin you have something precise to hope for.

**4. The Giant Fruit (TRY).** A jackpot keeps its big shower of fruit to run around and pick up, and in the middle of it lands one enormous fruit. Only the player can carry it: it rides on top of whatever is on your head and takes no room. At the stand it is a **big sale**: the crowd cheers and it bursts into a fountain of coins worth 12 × q fruit of its kind. If another jackpot comes before you fetch it, the waiting giant grows.

**5. The pot (TRY).** High in the tree hangs a big basket: the stackpot. Every spin that is not a jackpot drops one bonus fruit (× q) into it, and you watch the pile grow. A jackpot tips the whole pot over on top of everything else. When the pot is full (start: 30 × q) it starts to wobble, and within a few spins it tips over by itself. So there is always something growing, and it always pays off.

**6. The tree's voice.** Every result has its own sound, so you know what happened without looking: a short woody rattle for a normal spin; a two-note chime for a pair; a creak and an unresolved, hanging chord when vines lock; a soft fall for a near miss; a fanfare for a jackpot, bigger and richer for each rarity (five levels); a tumbling run when the pot tips; a deep boom and a bell when a giant lands.

**7. Jackpots are events.** The tree squashes and stretches, lights chase around the trunk, leaves and confetti fly, the fruit fountains out in waves. A legendary jackpot should make the whole yard celebrate. Celebrations never take control away and never block the next spin. If jackpots come close together, later ones play a short version.

Later upgrades change these odds (Lucky Clover, 2.9). All of them live in one config.

## 2.4 Fruit

Sixteen tree fruits in five rarities. Value depends on rarity only.

| Rarity | Coins each | Fruits | Unlocked |
|---|---|---|---|
| Common | 1 | Apple, Pear, Orange, Plum, Lemon | Apple, Pear, Orange at the start; Plum from spin 8; Lemon from spin 20 |
| Uncommon | 3 | Peach, Mango, Avocado | New Fruits 1 |
| Rare | 8 | Pomegranate, Persimmon, Fig | New Fruits 2 |
| Epic | 20 | Starfruit, Mangosteen, Sugar Apple | New Fruits 3 |
| Legendary | 50 | Durian, Jackfruit | New Fruits 4 |

- Rarity weights among unlocked rarities: 60 / 25 / 12 / 6 / 3.
- **Every fruit must be named at a glance** at its real size on screen, also in greyscale. Design from the silhouette first.
- **Rarity must show clearly on the ground and in a stack**, more clearly than in the first prototype, and never by color alone: for example a soft sparkle (uncommon), a twinkle (rare), a glowing halo (epic), a halo with circling motes (legendary). Legendary fruits are drawn larger.
- The first time a fruit is harvested is a small discovery moment: a big copy pops above the tree with its rarity and a chime. The game does not pause.
- **Fruit has weight.** It swells, pops off the branch, falls in an arc, bounces and settles. It casts a shadow. It looks thick and round, not like a flat sticker.

## 2.5 Stacking and carrying

This already feels good. Protect it.

- Fruit within reach hops onto your head one at a time, nearest first, in a steady rhythm, each with a note that climbs higher along the streak.
- The stack is a chain: each fruit follows the one below with a little delay, so the tower leans when you run, whips in turns and wobbles when you stop.
- Capacity: 6 at the start, then 12, then 24. A ring at your feet shows how full you are. When you are full, the rest stays on the ground.
- Some fruit lands within reach of the spin spot; most needs a short walk. Standing still never collects everything.
- At the stand's delivery zone the stack unloads by itself, from the top, in a quick rhythm, each fruit arcing into a box. What does not fit stays on your head.

## 2.6 The stand and the customers

- **You see the fruit in the boxes.** They fill up with the actual fruit, piled in layers, and empty as customers buy. A full stand looks rich; an empty one looks hungry.
- Storage is one shared stock: 15 at the start, then 40, then 100. Oldest fruit is sold first.
- Customers walk in along the road (one every 2.8 seconds per counter at the start) and queue, at most four per counter. With no fruit they wait happily with a thought bubble.
- The customer at the counter takes up to one basket (4 fruit, later 7 and 10). **You see each fruit hop into the basket** and the basket fill.
- **Customers react.** A happy hop, a sparkle, a pleased little sound. Serving them should feel good.
- They pay when they leave: the sum of their fruit.
- **A big sale is a big moment.** A basket of apples is a few coins and a small chime. A basket of durians is a burst of gold, a rich ringing and a customer who jumps for joy. Scale the celebration with the value of the sale in clear steps. The Giant Fruit is the biggest sale of all.
- Customers come in many looks: young and old, women and men, different skin colors, hair and clothes. Two in a row never look the same.

## 2.7 Coins

Coins felt empty in the first prototype. They are a reward and must feel like one.

- **Thick, heavy, golden.** A coin has an edge you can see. Coins pile up: single coins, then stacks, then sacks.
- A sale pops its coins over the counter onto a **coin tray** on the player's side, where they pile up and gleam. A growing pile is a pleasure to look at.
- **Collecting is a flow.** Come near and the coins fly to you one after another, fast but countable, each with a bright tick, and the number at the top climbs coin by coin. A big pile becomes a stream. A full tray takes about two and a half seconds; walking away stops the flow and the rest waits.
- **No "+" signs.** In the first prototype, plus-shaped sparkles made it look like healing. Show the coins themselves and, if anything, the amount as a number.
- TRY: coins fly straight to the player after each sale when the player is nearby, with no tray.
- All amounts are whole numbers. A coin is on the tray, in the balance or spent. Nothing is ever lost or doubled.

## 2.8 The house

**The house is the goal of the game.** It replaces the Golden Tree of the first prototype.

- At the start there is a tent, and next to it a big building site marked with stakes and string. From the first second you see what you are working toward.
- You build it **part by part**. Stand on the house pad and your coins flow into the site, one by one. The part's bar fills, the site shakes and dusts, and the part appears with a pop: foundation, walls, floors, roof. Each part is a big visible change.
- **You can pay a little at a time.** Whatever you have flows in and stays in. So you run over with 40 coins, pour them in, and go back to work.
- **Each finished part gives one room, and each room lets one more kitten move in.** No free room, no new kitten. The house is where your helpers live.
- **Each finished part also reveals the next group of upgrade pads** (2.9). "What comes with the next part?" is a reason to build.
- The last part finishes the house: lights in the windows, smoke from the chimney, kittens on the porch. That is the ending (2.14).

| Part | What appears | Gives | Starting price |
|---|---|---|---|
| 1 Foundation | stone base, wooden floor | room 1 · pad group B | 60 |
| 2 Ground floor | walls, a door | room 2 · pad group C | 250 |
| 3 Windows and porch | windows, a porch | room 3 · pad group D | 600 |
| 4 Upper floor | second storey frame and floor | room 4 · pad group E | 1,400 |
| 5 Upper walls | walls, a balcony | room 5 · pad group F | 2,800 |
| 6 Roof | roof, attic window | room 6 | 5,000 |
| 7 Home | chimney, paint, garden, lights | the ending | 9,000 |

Prices are a first guess. They are tuned with the bot (5.5).

## 2.9 Upgrade pads

Pads are round buttons on the ground, each beside the thing it changes.

**Reading a pad.** A picture of what it does, the price, and a bar that shows how much is already paid. **Point at it with the mouse, or stand beside it for a moment, and a small sign shows its name and one line** ("Carry 12 fruit instead of 6").

**Paying a pad.** Stand on it. After a short moment (so that walking across costs nothing) your coins flow into it one by one and its bar fills. It trembles and swells as it fills, then pops: a burst, a sound, and the thing it upgrades changes in front of you. Coins already paid stay paid if you step off. Big prices take a little longer and build more tension.

**Groups give choice.** Pads appear in groups. Inside a group you buy in any order.

| Group | Appears when | Pads |
|---|---|---|
| A | you collect your first coins | Bigger Basket 1, Oiled Reels 1, New Fruits 1, and the house pad |
| B | Foundation is built | Hauler Cat, Bushier Tree 1, Signboard, Speedy Boots |
| C | Ground floor | Lever Cat, Bigger Stand 1, New Fruits 2, Bigger Basket 2 |
| D | Windows and porch | Cashier Cat, Oiled Reels 2, New Fruits 3, Cat Backpacks |
| E | Upper floor | Bigger Stand 2, Lucky Clover, Bushier Tree 2 |
| F | Upper walls | New Fruits 4, Second Counter, Oiled Reels 3 |

A pad with several levels shows its next level when that level's group has appeared and the level before is bought. The cat pads need a free room: Hauler Cat can be bought up to four times, Lever Cat and Cashier Cat once. With six rooms and six kittens, **which kitten moves into which room is your choice.**

**What the pads do**

| Pad | Effect | What you see |
|---|---|---|
| Bigger Basket (2 levels) | carry 6 → 12 → 24 | a bigger basket, a taller stack |
| Speedy Boots | walk faster (2.5 s → 2.0 s tree to stand) | boots, dust puffs |
| Oiled Reels (3) | faster spins: 6 → 5 → 4 → 3 beats (3.3) | quicker lever, shinier machine |
| New Fruits (4) | unlocks uncommon, rare, epic, legendary | a new blossoming branch, new symbols |
| Bushier Tree (2) | `q` 1 → 2 → 3; more fruit may lie on the ground (40 → 70 → 100) | the tree grows a size |
| Lucky Clover | more pairs and jackpots, vines lock more often and hit more often | a clover and chasing lights on the machine |
| Hauler Cat (up to 4) | a kitten that carries fruit | a kitten moves into its room |
| Lever Cat | a kitten that pulls the lever | a kitten on a stool at the lever |
| Cashier Cat | a kitten that collects the coins | a kitten at the till |
| Cat Backpacks | haulers carry 4 → 10 and walk faster | little backpacks |
| Signboard | customers come faster (2.8 s → 1.8 s) | a sign, bunting, a busier road |
| Bigger Stand (2) | storage 15 → 40 → 100, basket 4 → 7 → 10 | a wider stand, more boxes |
| Second Counter | a second queue | a second counter |

Starting prices, to be tuned (5.5): group A 15 / 18 / 25 · group B 50 / 60 / 80 / 90 · group C 150 / 160 / 180 / 200 · group D 320 / 350 / 400 / 450 · group E 700 / 800 / 900 · group F 1,300 / 1,500 / 1,800. More haulers cost more each time (50, 200, 500, 1,100).

No trap exists: every pad raises income or removes a chore, and a poor order only means slower progress.

## 2.10 The kittens

Kittens are the helpers and the charm of the game. Each one arrives with a little entrance: it trots to the house, peeks into its room, then goes to work. Each has its own coat.

- **Hauler.** Finds fruit nobody else is fetching, stacks up to 4 on its head (10 with backpacks), carries it to the stand, unloads, repeats. It is slower than the player. Two haulers never chase the same fruit. With nothing to do it naps near the tree; at a full stand it waits with its stack.
- **Lever Cat.** Sits at the lever and pulls whenever the tree is ready. Its pulls are lazy: every beat of the spin takes one and a half times as long. If the player is standing on the spin spot at the moment of the pull, the spin runs at full speed. So the player's own pull stays worth more.
- **The Lever Cat calls you (TRY).** When vines lock a pair on one of its spins, the cat does not pull. It hops up and waves, with a big, unmistakable call sign over its head (a bubble showing the locked reels and an arrow to the spin spot), the machine glows, and a soft chime repeats. The exciting spin is saved for you. Step on the spot and you get the full dramatic third reel. If you do not come within about ten seconds, the cat pulls it itself. When a cat's spin hits a jackpot, the Giant Fruit flies in an arc and lands near the player.
- **Cashier Cat.** Sweeps the coin tray into your balance every few seconds.

The player stays useful to the end: paying pads, building the house, pulling the lever in person, carrying the biggest stack and every Giant Fruit.

## 2.11 Sleepy cats

**The cats only work while you play.** In the first prototype, a player who walked away for five minutes came back to enough coins to finish the game. Now:

- After about a minute with no input, the yard winds down in order. The Lever Cat yawns and stops pulling. The haulers carry the last fruit to the stand. The Cashier Cat collects the last coins. Then everybody curls up and sleeps.
- Customers keep buying until the stand is empty; those coins wait on the tray.
- The moment you touch the controls, everybody stretches, wakes up and goes back to work.
- It is cozy, not a punishment: the picture of a sleeping yard should be lovely. TRY: it has a switch.

## 2.12 One surprise: the special customer

To test what surprises do to the game, the heart has exactly one. Every minute or two, at a random moment, a special customer arrives: clearly different from everyone else (a glow, a little jingle, a handcart or a huge basket). They buy much more than a normal customer (up to three baskets) and pay double. If the stand is empty they wait; there is no timer. One at a time, never in the first two minutes. TRY: it has a switch.

## 2.13 The first minute

- No title screen needed to start: the game is live. The player stands between tree and stand. One customer already waits at the empty stand.
- A small hint shows the movement keys until the player moves.
- **One guide marker at a time**: a bouncing arrow over the next thing to do, with a ring on the ground. Spin spot, then the fruit, then the stand, then the coins, then the first pad once it can be paid. It fades once the player has learned the loop and comes back only after a long pause, never after the first kitten is hired.
- The first pad group pops out of the ground when the first coins are collected. A newly appeared pad pulses for a few seconds.
- The world itself must explain the game: where fruit comes from, where it goes, where coins come from, where they go.

## 2.14 The ending

Finishing the house is the goal. When the last part is paid, a celebration of about ten seconds plays while the game keeps running: the house lights up, the kittens run to the porch, customers cheer, the tree throws one enormous jackpot, coins fountain from the stand. Then a small card shows the time played, fruit sold and coins earned, with two choices: keep playing or start again.

After that the yard keeps running with nothing left to buy. That is a known gap; what comes after (a new goal, a restart with a bonus) is in the idea bank.

## 2.15 Cozy rules

- No fail state, no countdowns, no patience meters, no penalties.
- Customers never get angry and never leave without fruit.
- Every blocked state has a calm picture: ripe fruit waiting on the branches, a kitten waiting beside a full stand, a kitten napping.
- You can read every bottleneck from the yard: fruit piling up under the tree means "carry more"; kittens waiting for fruit means "grow more"; a full stand means "sell more"; customers waiting means "bring more".

## 2.16 Pacing

Targets for a bot that plays sensibly. A person is slower.

| Moment | Target |
|---|---|
| First sale | by 0:20 |
| First upgrade | by 0:45 |
| First jackpot | by 1:15 |
| Foundation built | about 1:45 |
| First kitten | 2:00 to 3:30 |
| Second kitten | by 6:30 |
| Ground floor | about 4:30 |
| Upper floor | about 10:30 |
| Roof | about 16:30 |
| House finished | 17:00 to 23:00 |
| Careless player (idle a third of the time) finishes | by 30:00 |
| Longest wait for the next purchase or house part | at most 90 seconds |

Early things come fast. Income and prices grow together. From the first minute to the last, coins per minute should grow at least forty times, and the yard should be at least three times as busy.

---

# Part 3 — Feel, timing and sound

**This is the main juice of the game, and it belongs to the heart.** Phoenix's words: it should be like ASMR, like popping bubble wrap, and when a lot happens at once it should sound almost like music.

## 3.1 Weight

Fruit and coins are thick, round objects with shadows. They squash when they land, stretch when they fly, overshoot and settle. Stacks sway. Piles look like piles. Whatever the look (5.2), nothing important should read as a flat sticker.

## 3.2 Every count is a little event

Things happen **one at a time, in rhythm**, never all at once:

- fruit onto your head, one by one;
- fruit into the boxes, one by one;
- fruit into a customer's basket, one by one;
- coins into your pocket, one by one;
- coins out of your pocket into a pad or the house, one by one.

Each one has a movement you can follow, a landing, and a sound. Fast enough that it never feels like waiting; clear enough that you could count along.

## 3.3 The beat

**The whole game runs on one musical beat.** A suggestion that fits a 60-steps-per-second simulation:

- One **tick** is 8 steps (133 ms). One **beat** is 4 ticks (about 112 beats per minute). One **bar** is 4 beats.
- Repeating actions land on ticks: a fruit lands on your head on a tick; a fruit lands in a box on a tick or half tick; coins arrive on half ticks, quarter ticks when the stream is big. An action starts moving at once and **lands** on the next tick, so nothing feels delayed.
- A spin is a whole number of beats: 6 at the start, then 5, 4 and 3 with Oiled Reels. The three reels stop on beats.
- The player, the kittens and the customers all share this clock. So when ten things happen together, they fall into one rhythm instead of making noise.
- Walking is never held back by the beat.

## 3.4 One key

- Every sound is tuned to one key. Notes that climb (stacking, unloading, coins) follow a scale.
- TRY: a slow chord change every bar or two, with the climbing notes following the chord, so that play itself sounds like a tune.
- The later soundtrack will use the same key and the same tempo, so the game and its music blend.
- Frequent sounds are short and soft. Rare rewards are the richest and loudest. Kittens' and customers' sounds are quieter than the player's own. Tiny random changes in pitch keep repeated sounds fresh. A limit on how many sounds play at once keeps it clean.

## 3.5 The sounds in this run

Sounds are made in code for now. Nobody on the build team can hear, so they check by measuring: every sound lands on the beat, every pitch is in the key, nothing clips, loudness is in the right order. **Phoenix then judges by ear.** Later, with him, sounds from ElevenLabs replace or join the code-made ones; build the sound system so that swapping a sound is one line. There is no background music in this run.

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
| Paying | coins pouring out, a bar filling, tension, then a pop |
| An upgrade | the thing changes before your eyes |
| A house part | the biggest pop of all: dust, hammering, a new part of home |
| A kitten moving in | an entrance that makes you smile |
| A jackpot | the peak: fanfare, lights, a fountain of fruit |

Comfort: camera shake only for jackpots and big moments, small and short. No full-screen flashes. Nothing ever blocks movement.

**Only the juice the heart needs is built now**: movement, weight, timing, clear feedback, the sounds above. Extra decoration, richer effects, new art and music come after the run, without a big team.

---

# Part 4 — A computer game

The first prototype looked and felt like a phone game. Stackpot is a game for the computer, to be sold on Steam. A player who paid for it must feel they are playing a real desktop game.

## 4.1 Screen

- Designed for a wide monitor: 1920 × 1080 first. It also works at 1280 × 720, at 2560 × 1440 and on ultrawide screens, where extra width shows more scenery.
- **More world, smaller things.** The player is small on screen (about a twentieth of the screen height), and the yard has room to breathe. The whole yard, the house site and the road are visible at once.
- A fullscreen switch, and a window that can be resized.
- The corners hold a small, quiet display: the coin balance, and a small button for the menu. Nothing big, nothing that looks like a phone button.

## 4.2 Controls

- **Keyboard: WASD and arrow keys.** A **controller**: the left stick. Movement starts and stops crisply, with no sliding.
- **The mouse** is for menus and for pointing at things to read about them. There is no click-to-move.
- Esc opens the menu. M mutes.
- A touch joystick may exist so the game also runs on a phone, but nothing is designed around it.

## 4.3 Words

Short English text is allowed in menus and tooltips. The yard itself stays wordless: no labels floating in the world, no tutorial paragraphs. Numbers are abbreviated (1.2K).

## 4.4 Menu

A small pause menu: continue, sound volume, fullscreen, start again (with a confirmation), and the test menu. The game pauses while it is open.

## 4.5 The test menu

Phoenix tunes the game by playing with it. Give him a panel (a key such as F1 opens it) with the settings that matter, not every number:

- **Switches** for every TRY feature: sticky reels, Giant Fruit, the pot, the dramatic third reel, the Lever Cat calling you, sleepy cats, the special customer, coins flying straight to the player, the chord changes.
- **Sliders**: walking speed, stack size, pickup reach, spin length, pair and jackpot chance, all prices, house prices, how often customers come, the tempo.
- **Buttons**: add coins, let the bot play, game speed ×1 ×2 ×4 ×8, start again, back to defaults.
- A read-out: time played, coins per minute.

Changed settings are remembered and can be copied as text, so he can tell the team what felt best.

## 4.6 Saving

The game saves by itself and continues where you stopped. Starting again wipes the save. A broken save quietly starts a new game.

## 4.7 The road to Steam

Not part of this run, but nothing built now should block it. A browser game goes onto Steam by wrapping it in a desktop shell (Electron or Tauri are the usual choices), which turns it into a normal program with its own window; Steam features such as achievements are added through that shell later. So: no dependence on a web server, no network requests, everything loaded from local files.

---

# Part 5 — Building it

## 5.1 What "done" means for this run

The heart of Part 2, with the feel of Part 3, as a computer game as in Part 4: playable from the first apple to the finished house, tuned to about 20 minutes, tested, and handed back with notes. Nothing from Part 6.

## 5.2 The look (to be filled in before the run)

**Open decision.** Phoenix is comparing three looks built from the first prototype: flat 2D, 2.5D (flat art with thickness, real shadows, a tilted view) and real low-poly 3D. He is also making concept art.

- Before the run starts, this section will say which look won, and the concept art will be in `docs/concept/`. Follow its mood, colors and shapes.
- Whatever wins: the game stays in the browser. 2D and 2.5D draw on a canvas. 3D uses the Three.js library, stored in the project, never loaded from the internet.
- For this run all art is made in code, in one cohesive style. The final art style is a separate step after the run, so do not spend the run on art beyond what the heart needs to feel right: clear shapes, weight, readable fruit, adorable kittens.

## 5.3 Technical rules (firm)

These are exact, because many hands build at once and because the game must be testable.

- **Rules and picture are separate.** One part holds all rules and the whole state of the game as plain data. It never touches the screen, the sound, the clock or a random source of its own. It takes the movement input and a seeded random generator, moves forward in fixed steps of 1/60 second, and reports what happened as a list of events. Drawing and sound turn those events into pictures and sounds, and never change the state.
- **The same rules run without a browser**, so a bot can play thousands of games in seconds for testing.
- **Every number lives in one config.**
- **Nothing is lost or doubled.** Every fruit is on the tree, on the ground, on a head, in the pot, in the stand or sold. Every coin is on the tray, in the balance, in a pad, in the house or spent. A check for this can run after every step.
- **Same seed, same game.**
- **No network, ever.** No libraries from the internet, no fonts or images fetched. The game starts by opening one file from the folder.
- **Speed.** Sixty pictures a second in the busiest moment. The limits are part of the design: fruit on the ground, coin objects, particles and customers are all capped, and late-game richness comes from full caps and faster flow, not from endless objects.
- **The game shows its own errors**: anything that goes wrong appears on screen, never silently.
- When the window is hidden the game pauses. There are no offline earnings.
- Honor the system's "reduce motion" setting: no shake, fewer particles.
- **Agree first, then split.** Before several people build at once, write down the shared things exactly: the config, the shape of the state, the list of events, the names of the pieces. After that, each person owns their own files and nobody edits another's.

## 5.4 Lessons from the first prototype

Facts, not designs. The new team has not seen the first prototype and should not rebuild it; these only save it from known mistakes.

- It came out looking like a phone game: big buttons, a layout built around a thumb. Design for a monitor from the first sketch.
- The guide arrow never pointed at the first upgrade, because coins kept arriving and "collect coins" came first. An upgrade the player can pay must outrank the coins.
- Plus-shaped sparkles on coin pickup looked like healing.
- Two identical customers in a row looked like a bug.
- A yellow or orange round fruit in a white thought bubble looked like a fried egg.
- Scenery at the edge of the road looked as if it grew on the road, and scenery must not hide the place where customers appear.
- Saving in the middle of a payment gave the price back twice. Loading a save left bought pads in a wrong state. Test saving and loading at many moments of a game.
- The bot's walk from tree to stand includes picking fruit up on the way, so it is slower than the plain distance suggests. Tune the layout first and the prices second.
- A browser window that is not visible slows its animation down. Drive the game step by step when checking it, and measure speed only in a visible window.
- People building at the same time must each build and open their own copy of the game, never one shared file.
- A usage limit can stop any worker in mid-work. Everyone saves working code early and often and keeps a short progress note at the top of their notes file (done, in progress, next), so that somebody else can continue.

## 5.5 How the numbers are tuned

Nobody can feel a 20-minute economy by thinking. A bot plays it.

- The bot moves like a player, with the same input. It buys the cheapest thing it can pay for (a pad or a house part) and otherwise spins, carries, sells and collects sensibly. A second, careless bot stands still a third of the time.
- It plays many seeds and prints when each moment of 2.16 happened.
- If the times are off: first check the walk from tree to stand; then multiply all prices by one factor; then move single prices only to remove a dead stretch.
- Test with every TRY switch on, and check that the game still works and still ends with each one off.
- Never fix pacing by adding waiting.

## 5.6 Stages

Effort is not limited: use as many people as a stage needs, review everything with fresh eyes, and repeat until it is right. The one rule is **order**: finish a stage, leave a playable game, save it, then start the next. If the work stops at any moment, what exists must run.

| Stage | What exists at the end | Phoenix can test |
|---|---|---|
| 1 Ground | the shared agreement, the config, the rules skeleton with its test, the window, movement, the menu and an empty test menu | walking around the yard |
| 2 The manual loop | spin (plain), fruit, stacking, carrying, the stand, customers, coins flowing, one pad to pay, the beat and the first sounds | the loop without upgrades: is it fun for three minutes? |
| 3 The slot machine | the wider spread, the dramatic reel, sticky reels, the Giant Fruit, the pot, the tree's voice, jackpots as events | do I want one more spin? |
| 4 House and pads | the house in parts, pad groups, every upgrade, tooltips | do I want the next part? |
| 5 Kittens | rooms, haulers, Lever Cat and its call, Cashier Cat, sleepy cats, the special customer | does automation change how I play? |
| 6 Whole game | the ending, saving, pacing tuned by the bot, the full test menu | a full 20-minute playthrough |
| 7 Proof | fresh reviewers attack the rules, the feel and the screen; fixes; the checks below; notes | the hand-back |

After each stage: the tests pass, the game is saved in git, and a short status note says what works and what does not.

## 5.7 How to tell if it is fun

After each stage, Phoenix plays and asks:

- **One more:** after a spin, a trip, a sale, an upgrade, do I want another?
- **Skip:** if a button could skip this step and give me the same reward, would I press it? If yes, that step needs work.
- **No upgrades:** is the bare loop pleasant for three minutes?
- **Time:** am I surprised how much time went by?
- **Tolerating:** which part am I looking forward to, and which part am I only putting up with?

And a score from 1 to 10 for: anticipation, satisfaction, movement, meaningful choices, progression, variety, pacing, wanting to continue. Below 5 means rethink; 7 and up means protect what works. Change one thing at a time, and try big differences before small ones.

## 5.8 Checks before the hand-back

Report measured numbers, and say plainly what failed.

1. The bot test passes: pacing inside the windows of 2.16, nothing lost or doubled, same seed same game, every switch on and off.
2. A full bot game in a real browser, start to finished house: no errors, no network requests.
3. Screenshots at 0:10, 3:00, 10:00 and the ending, at 1920 × 1080, 1280 × 720 and an ultrawide size. Each later one is clearly busier. Nothing important is hidden. It does not look like a phone game.
4. A sheet of all sixteen fruits at real size: each one nameable, also in greyscale.
5. A first-time player test without help: by keyboard only, the first spin, sale and upgrade are reached, and the guide marker leads the way.
6. Growth from the first minute to the last: coins per minute at least forty times, activity at least three times.
7. Speed with every cap full: steady sixty pictures a second, measured in a visible window.
8. Rough handling: resize, hide and show, restart during a jackpot, mute, save and load at many moments.
9. The beat: measured, every repeating sound lands on its tick and every pitch is in the key.
10. Sleepy cats: after a minute without input the yard winds down and income stops; input wakes it.
11. Controller and keyboard both work; every pad can be read with the mouse and without it.

Hand back: the game, its source and tests, and `NOTES.md` on one page: how to run it, the keys, the test menu, the measured results, what was decided differently from this document and why, known problems, and the five numbers most worth playing with.

---

# Part 6 — Idea bank (do not build in this run)

Everything here is saved on purpose and none of it is decided. Ideas marked **(heart)** would change the core loop, so they need a decision before they are tried.

## 6.1 The slot machine, more ideas

- **Cascading reels (heart).** Matching symbols pay and vanish, new ones drop in, another match pays again. Chains of wins. Risk: slows spins and turns into noise late in the game.
- **Echo branch.** A pair leaves two fruits waiting on a branch; any later reel with that fruit completes it for a bonus.
- **Fruit sandwich.** When the outer reels match, they squeeze the middle fruit and it multiplies.
- **Special symbols.** A rainbow fruit that matches anything, a golden fruit worth more, a ×2 symbol.
- **Fever.** Matches fill a meter; when full, ten seconds of fast lucky spins and faster music.
- **Feed the tree.** Pay coins for one golden spin with better odds.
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
- More reels, if they ever improve the machine.

## 6.2 The goal and what comes after

- **After the house.** The game is over when the house is done, and then it plays itself. Open question: an ending and done; an endless mode; or a restart with a bonus (prestige)?
- **Replay value.** Phoenix wants a game people start again and again, not one they finish once. What makes a second run different and better? Runs of 20 to 60 minutes, at least three hours of content in total.
- **Other goals**: a bigger house, a whole farm, a town; saving up for something; filling a collection.
- **The Golden Tree** could return as a late upgrade instead of the goal.
- **More reasons to build**: house parts with their own small perks; decorating the house; a garden.
- **A story at the start.** How did this family get a slot machine tree? One idea: a poor farming family, a strange seed. Open question: how much story does a wordless, cozy game want?
- **A little challenge.** The game may be too easy. Optional goals, trade-offs, orders with rewards, without breaking the cozy rules.

## 6.3 Surprises and events

- **The truck.** A truck pulls up; fill it in ten seconds for a bonus. (Open question: does a timer fit the cozy rules? A version without a clock: the truck waits, but the bonus is biggest when it is filled fast.)
- **Box orders.** A customer wants a certain mix of fruit, and pays extra for it.
- **Farmers market day**, fruit festivals, rare happenings in the yard.
- **More special customers**: characters with their own look and wishes, a wagon, a bulk buyer.
- **Seasons** as big chapters, each with its own fruit, look and twist.

## 6.4 More business

- **The stand as a shopkeeper game**: prices, displays, decoration, regulars.
- **A juice or smoothie stand** that pays more for certain fruit.
- **Cooking**, a kitten cook, dishes made to order, a small restaurant.
- **From stand to market to supermarket.**
- **Beyond the yard (heart)**: your own land, a full farm, new areas, with the first yard running on its kittens.
- **Processing**: jam, dried fruit, baskets.

## 6.5 More upgrades and more choice

- More kinds: pickup reach, pickup speed, unloading speed, jackpot size, fruit value, kitten speed, specialist kittens, more stations.
- Upgrades that work together. Branching paths. Rare, powerful upgrades.
- Let the player steer the odds: favor certain fruit.
- Rule to keep: one exciting upgrade beats ten small ones.

## 6.6 Walking away, other answers

If sleepy cats do not feel right: a limit on how many coins the tray holds; kittens that need a pat now and then; or accepting idle play and designing for it.

## 6.7 The look

- **The art style.** A screenshot must be recognized at once as Stackpot. Candidates to explore with concept art: chunky pixel art; pixel art with a 3D feel; soft low-poly 3D; hand-painted storybook; clay or toy-like.
- **Flat, 2.5D or 3D**: decided by the look tests (5.2).
- **Hand-made feel.** It must look as if a person with taste made it.
- **Characters redone**: the player, the customers, the kittens, with better animation; characters seen from eight directions instead of two.
- **More customer variety**, keeping the mix of ages, genders and skin colors.
- **The avocado.** It is drawn cut in half, because a whole one looks like a pear. Try a whole one, or swap it for another fruit.
- **The yard and its surroundings**: better level design, more to look at.
- **Effects**: redone once the style is chosen.
- Tools Phoenix has: PixelLab, Midjourney, ChatGPT images. They cost credits; ask first.

## 6.8 Sound and music

- **ElevenLabs** sound effects to replace the code-made ones, chosen by ear.
- **A soundtrack** (Suno or ElevenLabs): cozy, childlike, in the game's key and tempo, so the playing blends into it.

## 6.9 Other platforms

A phone version with its own layout. Steam features: achievements, cloud saves.

---

# Part 7 — Where every wish went

Phoenix's playtest notes (`docs/playtest-notes-2026-12-21.md`), the interview (`docs/interview-2026-12-22.md`) and the ideas from ChatGPT (`docs/chatgpt-ideas-2026-12-22.md`) are the sources. Each wish is listed once.

| Wish | Where |
|---|---|
| Simple and fun before anything else | 0, 1.3 |
| Cozy, colorful, happy, safe for kids, no violence | 1.2, 2.15 |
| Not too many restrictions; the document is a vision | 0 |
| Slot machine more like a slot machine: anticipation, "what if" | 2.3 |
| Jackpots more exciting, more for rarer fruit | 2.3 (6, 7) |
| Fruit with weight; see it in boxes and baskets | 2.4, 2.6, 3.1 |
| Coins thick and heavy; flow in one by one; flow out when paying | 2.7, 2.9, 3.2 |
| No plus signs on coin pickup | 2.7, 5.4 |
| Coins fly straight to the player | 2.7 (TRY) |
| Big sales feel big | 2.6 |
| Customers show they are satisfied | 2.6 |
| Upgrade pads: visible progress, build-up, pop, visible change | 2.9, 3.6 |
| Know what an upgrade does | 2.9, 4.3 |
| More choice in upgrades | 2.9 (groups), 6.5 |
| A better goal than the Golden Tree: build a house | 2.8, 2.14 |
| A reason to pay into the house during the game | 2.8 (rooms, pad groups) |
| Nothing to do after the end; prestige; endless mode | 2.14 (known gap), 6.2 |
| Replayable game | 6.2 |
| Walking away finishes the game | 2.11, 6.6 |
| Surprises, ups and downs, less predictable | 2.3, 2.12, 6.3 |
| Special customers | 2.12, 6.3 |
| Truck, box orders, farmers market | 6.3 |
| Sound and timing like ASMR; everything on one beat and key | Part 3 |
| Better sounds with ElevenLabs; soundtrack with Suno | 3.5, 6.8 |
| The cutest kittens | 1.2, 2.10, 6.7 |
| Rare fruit glows more clearly | 2.4 |
| Customer variety, expanded | 2.6, 6.7 |
| Fruit stand as a shopkeeper game; juice stand; cooking; market | 6.4 |
| Bigger game: farm, new land | 6.4 |
| A story | 6.2 |
| Progression wilder | 2.16, 1.4 |
| A bit more challenge | 6.2 |
| A full game of three hours or more; run length | 6.2 |
| Art style that stands out; pixel art; hand-made look | 1.3, 5.2, 6.7 |
| 2.5D or 3D; thickness | 3.1, 5.2, 6.7 |
| Eight directions for characters; characters redone | 6.7 |
| Avocado | 6.7 |
| Better level design | 6.7 |
| A computer game for Steam, not a phone game | Part 4, 5.4 |
| Lots of settings to play with | 4.5 |
| Review every part of the game | Part 2 as a whole; 6 |
| Start over with a fresh team; build in stages; heart first | 0, 5.6 |
| Ideas from the first design document | Part 6 |
| Ideas from ChatGPT | 2.3 (sticky reels, Giant Fruit, tree's voice), 6.1, 5.7 |

## Decisions Phoenix still owes before the run

1. **The slot machine** (2.3): confirm or change the placeholder.
2. **The look** (5.2): 2D, 2.5D or 3D, after the look tests.
3. **Concept art** in `docs/concept/`, including what the house looks like.

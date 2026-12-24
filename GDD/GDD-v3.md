# Stackpot! — Game Design Document, version 3

Written 22 December 2026, after the first prototype was built and played. Version 2 was reviewed by eight people. Then came one last harsh review, with measurements of the first prototype, and Phoenix's answers to it. Version 3 is the result. Its numbers were tested in a simulation.

## 0. How to read this

This document describes a game that already exists once: a first prototype was built, played and liked. This version keeps what worked, changes what felt flat, and aims the game at the computer instead of the phone. It also says how this one yard becomes a full game of many hours (1.5), so that nothing built now stands in the way. A new team builds it **from zero**, without seeing the first prototype, so that the result is a new version and not a copy.

**It is a vision, not a law.** Phoenix, the designer, said it plainly: do not feel limited. If you see a better way to reach the feeling described here, take it. This freedom belongs to the team, not to each builder alone: a change to what the game is (a rule, a left-out feature, a different layout) is decided once, written in `DECISIONS.md` with the reason, and then everybody follows it. Adding or removing a step of the loop in 2.1 is Phoenix's decision. Numbers are starting values. Mechanics marked **TRY** are experiments with an on/off switch.

**Three things are firm**, because everything else rests on them:

1. **The heart comes first.** Build the core loop of Part 2 and make it feel wonderful before anything else exists.
2. **The feel is the product.** Weight, timing and sound (Part 3) are not polish. They are the reason to play.
3. **The technical rules of Part 5** are exact where separate people must fit their work together.

The parts: **1** vision · **2** the heart · **3** feel, timing and sound · **4** the computer game · **5** building it.

*Phoenix: Parts 1 to 4 are the game. Part 5 is for the builders.*

**Not in this run, on purpose:** the full game around the heart (moving on to a new yard, the street of houses, seasons, events, a second business: all sketched in 1.5), a story, the final art style, recorded sounds and a real soundtrack, a phone version. These are planned or saved elsewhere. Do not build them, and do not block them.

**Before the run starts** (this list must be empty on the day):

1. Phoenix confirms the slot machine (2.3); its status line then says "Confirmed by Phoenix."
2. Concept art is in `docs/concept/`, or Phoenix says "none for this run".
3. Phoenix has read the list of what this version decided for him (it is in his own file, `IDEAS.md`, which the team does not get), and changed what he wants changed.

(Decided on 22 December: the look is 2D. See 5.2.)

---

# Part 1 — Vision

## 1.1 The game in one paragraph

A magic fruit tree stands in a sunny yard. A slot machine is built into its trunk. Pull the lever: the reels spin, fruit swells on the branches and rains down. You run through it and the fruit stacks into a wobbling tower on your head. You carry the tower to your fruit stand, customers buy it, gold coins pile up, and you spend them: on upgrades, on kittens who move in and help you, and above all on **your house**, which starts as a tent beside a building site and grows part by part until it is finished. That is Stackpot: a slot machine you harvest, a stack you carry, a house you build.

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
4. **Every upgrade is felt at once.** Something changes that you can see and hear: a thing looks different, moves faster, carries more, pays more. If the bot cannot measure what a pad changed, the pad is changed or cut (5.5).
5. **Start small, end spectacular.** One apple falling at the start; a yard overflowing with fruit, kittens, customers and gold at the end.
6. **Nothing is ever lost.** No bets, no penalties, no timers that punish. (This also keeps a game about a slot machine safe for children: you never bet anything. The machine is a fruit tree with reels, never a casino.)
7. **It must not look machine-made.** One cohesive, charming style that looks drawn by a person with taste.
8. **You cannot have everything in one yard.** More is offered than you can take: two kittens for one bed, three special pads for two places. What you leave behind is a reason to play again, and no two games are the same.
9. **The game needs you.** The yard works only while you play. Nothing is earned while you are away.

## 1.4 What the first prototype taught us

Phoenix played it and judged it by five kinds of fun. This is the starting point.

| Kind of fun | First prototype | What this version does |
|---|---|---|
| Satisfaction | Good. Stacking and unloading feel great | Keep it. Give coins and paying the same quality |
| Progression | Good, but not wild enough | Bigger end sizes (2.9) and a higher growth target (2.16) |
| Anticipation | Weak. A reliable fruit machine, not a slot machine | New slot machine (2.3) |
| Agency | Weak. Three pads in a fixed order, and no choice that mattered | Which kitten moves in (2.10), two special pads out of three (2.9), and buying what the yard asks for (2.9) |
| Curiosity | Weak. Predictable from the first minute | The house reveals new things; who comes down the road next; one surprise (2.12) |

Other verdicts: coins felt weightless; the progress of paying for an upgrade was invisible; the old goal (turning the tree gold) felt pointless; with cats working, five minutes away from the keyboard finished half the game; the whole thing looked and felt like a phone game.

**What the measurements showed.** Before this version was written, a bot played the first prototype and a model of the earlier version of this document. Six findings shaped this document:

| Finding | What this version does |
|---|---|
| The stand was empty 40% of the time, with about three customers always waiting. Phoenix felt it too: fruit was sold the second it arrived | Customers follow the stand (2.6) |
| The order of buying changed the length of a game by under half a minute. No choice mattered | Kittens and special pads you choose between; upgrades that only help when the yard needs them (2.9, 2.10) |
| A third of the upgrades changed nothing a bot could measure | Fewer pads, each placed where it is needed; a test for every pad (5.5) |
| One upgrade line (New Fruits) decided everything | Flatter fruit values (2.4) |
| Four of the six kittens were the same kitten | Ten kittens, each one of a kind (2.10) |
| A win paid only in more fruit to carry | Golden fruit (2.3). Phoenix likes the carrying, so the showers stay as big as they were |

Phoenix on how he plays: he never stands still; during a spin he looks at the reels for about a second and then runs to pick up fruit; a jackpot never felt like extra work to him, and carrying more is more fun, not less.

## 1.5 The full game: many yards

**This section is a plan, not part of this run.** It is here so that the heart is built to fit it. Phoenix decides its details after he has played the heart. The aim: at least three hours before a player has seen everything, and a reason to keep playing long after that.

**One yard is one game.** Building one house takes 20 to 40 minutes. The heart of Part 2 is the first yard.

**Moving on.** When the house is finished, kittens stay to live in it, and you can take one seed from the tree and move on to an empty yard down the road. There you plant the seed and start again: a small tree, a tent, a building site.

**The street.** Between yards you see a street with every house you have built, the kittens who live there sitting on the porch. The street is the progress of the whole game, and you see it grow from one cottage into a village. Show, don't count.

**What you keep.**
- **The street** and its houses.
- **The kitten album.** Every kitten you have ever lived with. New kittens join the ten as the street grows, so later yards offer kittens you have never seen.
- **Golden seeds.** Every finished house gives some. You spend them on the street, on things that stay: a head start for the next yard (a bigger basket from the first second, a kitten already waiting), so that every new yard starts faster than the last one and the slow first minutes are never repeated; a new special pad for the pool; a new kind of event.
- **Records**: your best time, your biggest sale, your tallest stack.

**What is new in every yard.**
- **Another draw.** Other kittens apply and the special pads come in other groups. This part is already in the heart (2.9, 2.10).
- **A season, with one new thing to do.** A first sketch:

| Yard | The new thing |
|---|---|
| 1 Spring | The heart of Part 2 |
| 2 Summer | Big buyers: a truck to fill, and customers who want a certain mix of fruit |
| 3 Autumn | A second step for the fruit, so the hands have more to do: for example a juice stand, where fruit you bring is pressed and sells for more |
| 4 Winter | A market day: for one minute the whole road comes at once |
| 5 and after | A new year: each yard draws two or three twists by chance (a windy year, where fruit flies far; a golden year; a year in which three kittens apply for every bed) |

- **A bigger house** to build each time, and bigger numbers to build it with.

**Rules for all of it.** A new yard never only takes things away. No waiting on clocks, and nothing is earned while the player is away. Every yard is 20 to 40 minutes. The first four yards are about two hours; the album, the street and the twists of later years carry the game far past three.

**What this run builds for it:** only the draw (a game can be started with other kittens and other special pads), an end card that offers "a new yard", and a best time. Nothing else.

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
|   player pads   .  .  .  .  .  .  .                 kitten pads            |
|                                                                            |
|   stand pads      [  delivery zone  ]  (coin tray)                         |
|                   [===== STAND =====]                                      |
+------ road: customers walk in, queue in front of the stand, leave ---------+
```

Words used from here on: the **spin spot** is where you stand to pull the lever. The **drop area** is the ground in front of the tree where fruit lands. The **delivery zone** is the strip behind the stand where stacks unload. The **coin tray** is the place beside the stand where coins land. A **counter** is the place at the stand where one queue of customers is served. A **pad** is a round button on the ground; you stand on it to pay for an upgrade (2.9).

- **Use the whole width.** The tree, the stand, the house, the pads and the road are spread over the whole wide picture, not gathered in a square in the middle. Starting values: the picture shows 32 × 18 units, where one unit is the player's width.
- The tree is the landmark in the middle. The house site is big and visible from the first second: wooden posts, string and a tent. It is a promise.
- The walk from the spin spot to the stand is about 8 units and takes about 2.5 seconds at the start. The economy rests on this number. No pad is more than about 3 seconds from the spin spot or the stand.
- The spin spot is beside the trunk, so the player and the stack never cover the reels. The tallest stack must still fit under the top edge of the picture: 36 full-size fruit would be taller than the picture itself, so fruit in a tall stack sit closer together, or the tower gets wider. The builders choose how. The same goes for the stack of a kitten (the tallest can reach 72, 2.10).
- Pads sit beside the thing they change and never in the drop area or on the path between tree and stand. Special pads (2.9) are the one exception: every group of three rises at the same place, a row of its own between the player pads and the stand pads.
- The player and the kittens work on the yard side of the stand; customers stay on the road side. Customers walk in from beyond the edge of the picture, at every screen width.
- Only the trunk, the stand and the house are solid. Characters pass through each other.

## 2.3 The slot machine tree

**Status: agreed in the interview of 22 December. After the harsh review Phoenix said: build all of it, and I will try each part with its switch. He may still change it before the run.** It is the heart of the heart. Sticky reels, golden fruit, the Giant Fruit and the pot are tests with a switch (4.5), so the game must feel complete with any of them switched off.

### The base

- Three reels in the trunk, one row, facing the player. A lever on the side.
- Standing on the spin spot pulls the lever. Staying there pulls again when the tree is ready. Leaving never cancels a spin. One spin at a time.
- Spins are free and every spin gives fruit. Every symbol you see becomes real fruit.
- **The result is rolled first, at the lever pull; the reels only act it out.** Roll the outcome (three different, a pair, a jackpot), then pick the fruits: a rarity by weight among the unlocked ones, then a fruit of that rarity. Everything about the harvest (which fruit, where it lands, when) is fixed at that moment. Reason: with independent reels, every new fruit would make matches rarer; and a fixed result can be tested.
- **The ground limit.** The tree does not start a spin while more fruit lies on the ground than the limit (40 at the start). The lever hangs down and the branches show ripe fruit as a picture of waiting (this fruit is not counted; the next spin is rolled only when the tree starts again). A harvest always falls in full, so after a jackpot more than the limit can lie there for a while. Nothing is ever deleted.

### What makes it a slot machine

**1. A wide spread.** Small normal spins, generous pairs, huge jackpots. `q` is the tree's size (1, later 2 and 4).

| Result | At the start | With Lucky (a kitten, 2.10) | Fruit |
|---|---|---|---|
| Three different | 70% | 61% | 3 × q (one per symbol) |
| A pair | 27% | 34% | 7 × q (three of each matching symbol, one of the other) |
| JACKPOT, three of a kind | 3% | 5% | a shower of 18 × q golden fruit, plus the Giant Fruit |
| Vines lock a pair (point 3) | 35% of pairs | 50% of pairs | |
| A locked spin hits the jackpot | 30% | 40% | |

**Golden fruit (TRY).** A win pays in better fruit, not only in more. Every fruit of a jackpot's shower is **golden**: the same fruit, gleaming, and worth double. You see the gold on the ground, in your stack and in the boxes; a customer who gets a golden fruit hops higher, and its coins are brighter. The shower stays as big as it was, because clearing it is fun. There is one rule for gold in the whole game: golden means double. (One kitten and one special pad also make golden fruit, 2.9 and 2.10.)

- Only the fruit of the shower is golden. The fruit a tipping pot adds is plain, and the Giant Fruit keeps its own value (point 4).
- The pot's bonus fruit is always plain, also when it copies a golden fruit.
- The switch turns off only the jackpot's gold. Sprout and Golden Pairs still make golden fruit.

Counting locked spins that hit, a jackpot comes about every 19 spins at the start and every 10 with Lucky. A pair puts its odd fruit on a random reel.

**2. The dramatic third reel.** When the first two reels show the same fruit (one pair in three), the world holds its breath: other sounds get quieter, a drum roll rises, and the third reel moves very slowly for two extra beats (about one second, 3.3), the same length for a hit and a miss. On a miss, the fruit you wanted often stops one step above or below the line; then comes a short soft slide, and after it the pair's own happy sound and its fruit, so the moment ends on a small win and never on a loss. Never a buzzer. This plays on every such spin, whoever pulled the lever, and everybody in the yard turns to look. It has a switch.

**3. Sticky reels (TRY).** After a pair, vines sometimes grow over the two matching reels and lock them. On the next spin only the free reel spins, with the full drama. It ends as a jackpot of the locked fruit, or as the same pair again with a new third fruit. For one whole spin you have something exact to hope for. Details: whether vines grow is rolled at the lever pull together with the result; a locked spin is a normal spin in every other way; vines never lock twice in a row; a locked pair waits as long as it must (through a paused tree, through a sleeping yard, 2.11).

**4. The Giant Fruit (TRY).** A jackpot keeps its big shower of fruit to run around and pick up, and in the middle of it lands one enormous fruit.
- Only the player can carry it. It rides on top of whatever is on your head and takes no room.
- It is worth as many coins as 12 × q fruit of its kind. At the delivery zone it sells by itself, with no customer and no room in the boxes needed: it bursts into a fountain of coins onto the tray, and everybody at the stand cheers. It is the biggest sale in the game.
- There is never more than one. A new jackpot makes the waiting giant grow: it adds the new value and takes the look of the rarer fruit. It waits forever and does not count toward the ground limit.

**5. The pot (TRY).** High in the tree hangs a big pot. Every spin that is not a jackpot drops one bonus fruit (× q) into it, a copy of one fruit from that spin, and you watch the pile grow. A jackpot tips the whole pot over on top of everything else. When the pot is full (start: 12 × q) it wobbles, and one or two spins later it tips over by itself. So there is always something growing, and at the start about every second time it pays off all by itself, between the jackpots (about one time in four once Lucky brings more jackpots).

**6. The tree's voice.** You know what happened without looking. This matters more than it seems: Phoenix looks at the reels for about a second and then runs for the fruit, and most players will do the same. So the ear tells the story of every spin, and the big moments are big enough to see from the corner of the eye, anywhere in the yard. The reels speak as they stop: a reel that matches the one before plays the next note up, a reel that does not match is a woody knock. So a pair is heard the moment its second reel stops, and a jackpot is three rising notes that run into a fanfare. Vines locking: a creak and a chord that sounds unfinished, until the next spin finishes it. The pot tipping: a tumbling run. A giant landing: a deep boom and a bell. The fanfare has five sizes, one per rarity. Each result also has its own look, for people who play with the sound off.

**7. Jackpots are events.** The tree squashes and stretches, lights chase around the trunk, leaves and confetti fly, the fruit shoots up like a fountain, in waves. A legendary jackpot makes the whole yard celebrate. Celebrations never take control away and never block the next spin. If jackpots come close together, later ones play a short version. No word appears on screen: light, sound and fruit say it.

### New things come one at a time

So that nobody has bad luck and nobody is flooded in the first minute:

- Spin 1 is a plain pair.
- No jackpot in the first four spins; one comes by spin 8 at the latest. It brings the first Giant Fruit.
- Vines can lock only after the first jackpot, and the first locked spin always hits, so its meaning is clear.
- The first spin after a New Fruits pad is bought shows a pair of a new fruit. Plum and Lemon simply join the reels. If vines are locked or the first jackpot is due, that comes first and the new-fruit pair follows on the next spin.

## 2.4 Fruit

Sixteen tree fruits in five rarities. Value depends on rarity only, and a golden fruit of any kind is worth double (2.3).

| Rarity | Coins each | Fruits | Unlocked |
|---|---|---|---|
| Common | 1 | Apple, Pear, Orange, Plum, Lemon | Apple, Pear, Orange at the start; Plum from spin 8; Lemon from spin 20 |
| Uncommon | 3 | Peach, Mango, Avocado | New Fruits 1 |
| Rare | 6 | Pomegranate, Persimmon, Fig | New Fruits 2 |
| Epic | 12 | Starfruit, Mangosteen, Sugar Apple | New Fruits 3 |
| Legendary | 25 | Durian, Jackfruit | New Fruits 4 |

- Rarity weights among unlocked rarities: 60 / 25 / 12 / 6 / 3 (weights, not percent).
- The values are flatter than they were (1, 3, 8, 20, 50 before). With the old values New Fruits was worth more than every other upgrade together.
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
- Some fruit lands within reach of the spin spot (about one in ten); most needs a short walk. Standing still never collects everything.
- **There is always something to pick up.** The fruit of one spin is still landing and lying around when the next spin starts, so the player has no reason to stand and wait. (The first prototype's bot stood still for 41% of the game. Phoenix never did, and nobody should have to.)
- At the delivery zone the stack unloads by itself, from the top, in a quick rhythm, each fruit arcing into a box. What does not fit stays on your head.

## 2.6 The stand and the customers

- **You see the fruit in the boxes.** They fill up with the actual fruit, piled in layers, and empty as customers buy. A full stand looks rich; an empty one looks hungry.
- Storage is one shared stock: 15 at the start, then 50, then 150. Oldest fruit is sold first.
- **Customers follow the stand (TRY).** In the first prototype the stand was empty most of the time and a line of customers stood waiting: the road kept saying "you are too slow", and fruit was gone the second it arrived. Now the road grows with the stand:
  - Customers come slowly at first and faster as the stand grows: one every 4 seconds per counter at the start, then every 3.4 and every 2.4 seconds (Bigger Stand, 2.9).
  - A new customer sets off only for fruit that nobody before them will take (customers in the queue and customers still walking in both count). At an empty stand exactly one customer waits, happily, with a thought bubble: one in all, also with two counters. Nobody else comes until there is fruit to show.
  - So early in the game the road is quiet and the boxes hold fruit for a while. Late in the game the road is busy because the stand is rich. At most four customers queue per counter.
- The customer at the counter takes up to one shopping basket of fruit (3, later 5 and 10). **You see each fruit hop into the basket** and the basket fill. Serving takes a short hello (about 0.4 seconds) and then one tick per fruit (3.3): under a second for a basket of 3, under two seconds for a basket of 10. A customer leaves with what is there, at least one fruit; they never wait to fill up.
- The aim: the boxes hold fruit most of the time, and sometimes the stand is full (targets in 2.16). A full stand is the yard saying "sell more".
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
- **It grows in small steps.** Each part is built in four or five steps you can see: for the Ground floor first the corner posts, then the walls plank by plank, then the door. The steps follow the coins, so even ten coins change something.
- **Each of the first five parts gives one bed**, and each bed lets one kitten move in (2.10). No free bed, no new kitten. The house is where your helpers live.
- **Each finished part also reveals the next group of pads** (2.9). "What comes with the next part?" is a reason to build.
- **Try what is new first.** The house pad opens for the next part once you have bought one thing of the newest group (a pad or a kitten). Until then it shows a small picture pointing at the new pads, and takes no coins. Reason: in the model a player who poured every coin into the house and bought nothing else needed two hours. With this rule the same player finishes in about 21 minutes, and a sensible player never notices the rule.
- **The house is alive.** It is not a progress bar with a picture:
  - Kittens live in it. Each has its own bed and its own window. They come out of the door to go to work, and go home when the yard falls asleep (2.11).
  - It answers the yard: at a jackpot the kittens at home look out of the windows; at a big sale the door bell rings.
  - Small things move in as it grows: a lamp, a flower box, a doormat, laundry on a line. The tent gets emptier as your things move over, and is packed away at the ending.
  - When the Roof is on, the light in the yard turns to early evening and the windows are lit.
- The last part finishes the house: lights in every window, smoke from the chimney, kittens on the porch, and you move out of the tent into your home. That is the ending (2.14).

| Part | What appears | Gives | Starting price |
|---|---|---|---|
| 1 Foundation | stone base, wooden floor | bed 1 · pad group B | 55 |
| 2 Ground floor | walls, a door | bed 2 · group C, with the first special pads | 135 |
| 3 Windows and porch | windows, a porch | bed 3 · group D | 350 |
| 4 Upper floor | second floor frame | bed 4 · group E, with the second special pads | 560 |
| 5 Upper walls | walls, a balcony | bed 5 · group F | 1,000 |
| 6 Roof | roof, attic window | group G, with the third special pads | 1,750 |
| 7 Home | chimney, paint, garden, lights | the ending | 3,000 |

The house is a little under half of everything you pay in the game.

## 2.9 Upgrade pads

Pads are thick round buttons on the ground, with thickness like the fruit and the coins, each beside the thing it changes.

**Reading a pad.** A picture of what it does, the price still missing, and a level of gold inside that shows how much is already paid. The picture must work alone. Its sign (the name and one line, like "Carry 14 fruit instead of 6") shows when you point at it with the mouse and when you walk up to it: the nearest pad within about two units shows its sign, also while you stand on it. When a new group appears, every new pad shows its sign for a few seconds. A pad you can finish right now looks ready (a gentle bounce or glow) from across the yard.

**Paying a pad.** Stand on it. After about half a second (so that walking across costs nothing) your coins flow into it and its gold level rises. It shakes and grows as it fills, then pops: a burst, a sound, and the thing it upgrades changes in front of you.

- Coins in a pad stay there. There is no refund. (One exception: a special pad that sinks gives its coins back, see below.)
- After a pop, a pad (and the house pad) takes no more coins until you step off and on again.
- "You can pay it" always means: your balance covers the rest of the price. The guide marker uses this meaning. (The bot also counts the coins on the tray, 5.5.)

**Two kinds of pads.**

- **Core pads** are the backbone. Everybody buys all of them. They appear in groups, and inside a group you buy in any order.
- **Special pads (TRY)** come in threes, and you can take only two.

| Group | Appears when | Core pads and starting prices | Also |
|---|---|---|---|
| A | you collect your first coins | Bigger Basket 1: 8 · New Fruits 1: 20 | the house pad |
| B | Foundation | Bigger Stand 1: 60 · Oiled Reels 1: 70 | kitten 1: 45 |
| C | Ground floor | Bushier Tree 1: 130 · New Fruits 2: 165 | kitten 2: 100 · three special pads: 115 each |
| D | Windows and porch | Bigger Basket 2: 215 · New Fruits 3: 265 · Second Counter: 345 · Oiled Reels 2: 450 | kitten 3: 195 |
| E | Upper floor | Bushier Tree 2: 615 | kitten 4: 370 · three special pads: 465 each |
| F | Upper walls | Bigger Stand 2: 760 | kitten 5: 725 |
| G | Roof | New Fruits 4: 980 | three special pads: 1,020 each |

Everything together costs about 15,600 coins.

**Buy what the yard asks for.** At any moment one of three things holds your income back, and the yard shows which (2.15): fruit piling up under the tree means carry more; a full stand means sell more; you and the kittens waiting for fruit means grow more. A pad for the thing that is stuck is felt at once. A pad for something else is seen at once but pays later. This is the everyday choice of the game, and it only exists if the three take turns: in the model each of them is the limit for at least a quarter of the game, and a player who buys at random needs about four minutes longer than one who reads the yard.

**What the core pads do**

| Pad | Effect | What you see |
|---|---|---|
| Bigger Basket (2 levels) | carry 6 → 14 → 36 | a bigger basket, a taller stack |
| New Fruits (4) | unlocks uncommon, rare, epic, legendary | a new blossoming branch, new symbols |
| Bigger Stand (2) | storage 15 → 50 → 150; shopping basket 3 → 5 → 10; customers every 4 → 3.4 → 2.4 seconds | a wider stand, more boxes, a busier road |
| Oiled Reels (2) | faster spins: 6 → 4 → 3 beats (3.3) | a quicker lever, a shinier machine |
| Bushier Tree (2) | `q` 1 → 2 → 4; ground limit 40 → 80 → 150 | the tree grows a size |
| Second Counter | a second queue | a second counter |

**Special pads: three rise, you take two.** With the Ground floor, the Upper floor and the Roof, three special pads rise out of the ground side by side, always at the same place (2.2). All three cost the same. When you have bought two, the third sinks back into the ground with a little wave: not in this yard. (Coins you had already poured into it fly back to you.) So no game has all nine, and the next game can be played another way.

| Special pad | Effect | What you see |
|---|---|---|
| Speedy Boots | you walk faster (tree to stand in 1.8 s, not 2.5) | boots, dust puffs |
| Fruit Magnet | fruit hops onto your head from twice as far | fruit flying to you in arcs |
| Quick Hands | fruit hops onto your head twice as fast (on half ticks), and unloads two at a time | a blur of fruit |
| Cat Backpacks | Biscuit, Pepper and Mochi carry three times as much; Pounce throws two at a time; Pip's stack is twice as tall as yours | little backpacks |
| Fish Snacks | kittens walk much faster (their walking times × 0.6), Pounce throws on every beat, Penny collects every 2 seconds. Picking up and unloading stay on ticks | a snack bowl by the house, kittens that zoom |
| Signboard | customers come faster (the time between two × 0.6) | a sign, little flags, a busier road |
| Golden Pairs | the matching fruit of every pair is golden | gold on two reels |
| Jackpot Bell | jackpots come more often (4 points more: 3% → 7%) | a bell on the tree that rings them in |
| Shopping Carts | customers take half as much again (3, 5, 10 → 5, 8, 15) | customers with little carts |

- In the very first game the groups are fixed: **Speedy Boots, Fruit Magnet, Golden Pairs** · **Cat Backpacks, Signboard, Quick Hands** · **Jackpot Bell, Shopping Carts, Fish Snacks**. Every later game shuffles the nine into three new groups.
- With the switch off, all three pads of a group can be bought.
- More special pads can join the nine later (1.5).

**No pad is a dead end.** Nothing is lost, and a poor order only means slower progress (the one real trap is closed in 2.8). No pick is wrong either: in the model every special pad is worth within about a minute of the others over a whole game. (Golden Pairs came out strongest and Fruit Magnet weakest. Look at those two first.)

## 2.10 The kittens

Kittens are the helpers and the charm of the game, and choosing them is its biggest choice. In the first prototype four of the six kittens were the same hauler, bought four times. Now there are **ten kittens, each one of a kind**: its own coat, its own name, its own talent. A yard has five beds, so in one game you live with five of them.

**Two apply, one moves in.** When a part of the house gives a bed, two kittens come down the road with little bundles and sit down beside the building site, each on its own small pad. Their signs say who they are and what they do. Both pads cost the same and share their coins: pay into either one and both fill. The kitten whose pad you are standing on when the price is paid moves in. The other waves and walks on down the road; you may meet it again in another yard.

- Every one of the ten applies exactly once in a game, in pairs drawn by chance. Five of them move fruit (Biscuit, Pepper, Mochi, Pip, Pounce); the first pair is always two of these five, because hands are what you need first.
- The very first game uses a fixed, friendly order: Biscuit or Pepper · Gizmo or Pounce · Penny or Honey · Lucky or Mochi · Sprout or Pip. Every later game shuffles.
- Starting prices of the five beds: 45, 100, 195, 370, 725.
- A kitten arrives with a little entrance: it runs to the house, looks into its bed, then goes to work.

| Kitten | Looks | Talent |
|---|---|---|
| **Biscuit** | big, ginger | Carries 8 fruit, but walks slowly (tree to stand in about 4.4 s) |
| **Pepper** | small, black | Carries only 3, but runs a little faster than you do at the start (2.4 s) |
| **Mochi** | round, white | Carries 5 (3.5 s) and always takes the most valuable fruit first |
| **Pip** | black and white | Follows you. Fruit within your reach hops onto your head and onto Pip's in turn, yours first, so picking up goes twice as fast. Pip carries a second stack as tall as yours and unloads beside you while you unload |
| **Pounce** | Siamese | Sits under the tree and throws fruit straight into the boxes in high arcs, one every two beats (about one a second). It takes any fruit lying in the drop area, nearest first; at a full stand it waits, juggling one fruit |
| **Gizmo** | grey | The Lever Cat: sits on a stool and pulls the lever whenever the tree is ready |
| **Penny** | three-colored | The Cashier Cat: every 3 seconds throws the tray's coins to you in one short stream, wherever you are |
| **Lucky** | white, red collar, one paw raised | Sits on top of the machine: more pairs, more jackpots, more vines (table in 2.3) |
| **Honey** | cream | Sits on the counter: every customer leaves a tip, a quarter on top (rounded to whole coins, at least one) |
| **Sprout** | tabby, a leaf on its head | Tends the tree: the best fruit of every spin grows golden (× q; not on a jackpot, which is golden already) |

Names and coats are suggestions; Phoenix may change them. Each kitten must be told apart at a glance, by its outline and not only by its color.

- **Biscuit, Pepper and Mochi** find fruit nobody else is fetching, stack it on their heads, carry it to the stand, unload, repeat. Two never chase the same fruit. With nothing to do they nap near the tree; at a full stand they wait with their stack.
- **Gizmo pulls at the same speed as you.** (In the earlier version of this document the Lever Cat's pull was slower, to keep your own pull worth more. But that made standing on the spin spot the best way to play. Nobody should park at the lever.)
- **Gizmo calls you (TRY).** When vines lock a pair on one of its spins, the cat may save that spin for you: it hops up and waves, a big bubble shows the locked reels, and the spin spot gets the same bouncing arrow and ring you learned in the first minute. One call sound; it does not repeat. Step on the spot and the pull is yours, and your own pull on a called pair hits more often (start: 45%, and 55% with Lucky). The very first time, the cat waits until you come. After that it waits about ten seconds, with no clock on screen, then pulls itself. It calls at most about once a minute and pulls all other locked spins at once. If you already stand on the spot, there is no call. A missed call costs nothing: the spin still happens, with the usual odds. It is the one place in the game where being quick earns a bonus. (The better odds and the once-a-minute limit were not in the model; the bot must check them.)
- When Gizmo's spin hits a jackpot and no giant is waiting, the Giant Fruit flies in an arc and lands near the player.
- **With Penny** you stop walking to the tray; you never stop seeing your gold.
- **No kitten is the right answer.** In the model each of the ten is worth within about half a minute of the others over a whole game, and a game without the Lever Cat is about half a minute longer, not broken: you pull the lever yourself to the end, and it plays differently.

The player stays useful to the end: paying pads, building the house, choosing kittens, carrying a big stack and every Giant Fruit. Aim the tuning so that the kittens alone can never quite keep up, so there is always fruit waiting for you. In the model the player still carries about half of all fruit.

## 2.11 Sleepy cats

**The kittens only work while you play.** In the first prototype, a player who walked away for five minutes came back to enough coins for half the game. Now:

- "Playing" means moving: a movement key or the stick. The mouse does not count, and standing still does not count, also on the spin spot or on a pad.
- After about a minute without it, the yard goes to sleep step by step. First everybody yawns for a few seconds, so one small step keeps them awake. Then the lever stops: the Lever Cat falls asleep, and if you are the one standing on the spin spot, your farmer sits down and falls asleep too. Biscuit, Pepper and Mochi bring the fruit already on their heads to the stand, Pounce and Pip stop, and Lucky, Honey and Sprout doze where they sit. Customers buy until the stand is empty and the Cashier Cat collects the last coins. Then the kittens walk home and everybody curls up and sleeps. From then on nothing is earned.
- The moment you move, everybody stretches, wakes up and goes back to work.
- It is cozy, not a punishment: the picture of a sleeping yard should be lovely. TRY: it has a switch.
- Phoenix's rule: the yard really stops. A player who goes to lunch comes back to the yard exactly as it fell asleep. There are no earnings while the game is closed either.

## 2.12 One surprise: the special customer

To test what surprises do to the game, the heart has exactly one. Every minute or two, at a random moment, a special customer arrives: clearly different from everyone else (a glow, a little jingle, a handcart). They do not queue; they park at their own place beside the counter and stay until three shopping baskets are full, then pay double in one big burst and leave. There is no timer. It is a small job without a clock: "quick, bring fruit". One at a time, never in the first two minutes, never before the first kitten is hired, none while the yard sleeps. TRY: it has a switch.

## 2.13 The first minute

- No title screen needed to start: the game is live. The player stands between tree and stand. One customer already waits at the empty stand.
- A small hint shows the movement keys until the player moves.
- **One guide marker at a time**: a bouncing arrow over the next thing to do, with a ring on the ground. Spin spot, then the fruit, then the stand, then the coins, then the first pad once you can pay it, and once the house pad, the first time you can pay the Foundation. After that it prefers the pad that is closest to done. It fades once the player has learned the loop and comes back only after a long pause, never after the first kitten is hired (the Lever Cat's call in 2.10 borrows the arrow; that is the one exception).
- The first pad group pops out of the ground when the first coins are collected. A newly appeared pad pulses for a few seconds.
- The world itself must explain the game: where fruit comes from, where it goes, where coins come from, where they go.

## 2.14 The ending

Finishing the house is the goal. When the last part is paid, a celebration of about ten seconds plays while the game keeps running: the house lights up, the kittens run to the porch, customers cheer, and the tree throws one enormous jackpot of the rarest fruit you have unlocked, so everybody sees the biggest celebration once: a normal jackpot of three times the size (54 × q golden fruit), with no Giant Fruit; the pot tips as usual. (Its fruit is real and may pass the ground limit. The coins that fountain from the stand are only a picture.) Then a small card shows the time played and your best time, fruit sold, coins earned and the kittens who live here, with two choices: keep playing, or **a new yard**. The card pauses the game, opens with "keep playing" highlighted, and "a new yard" asks once more.

**A new yard** starts the game again with another draw: other pairs of kittens apply, and the special pads come in other groups. So the second game is not the first one again.

If you keep playing, the yard keeps running. In the full game this is the moment you move on down the road (1.5).

## 2.15 Cozy rules

- No fail state, no countdowns, no patience meters, no penalties.
- Customers never get angry and never leave without fruit.
- Every blocked state has a calm picture: ripe fruit waiting on the branches, a kitten waiting beside a full stand, a kitten napping.
- You can read every bottleneck from the yard: fruit piling up under the tree means "carry more"; kittens waiting for fruit means "grow more"; a full stand means "sell more"; one customer waiting at an empty stand means "bring more". These pictures must be clear, because they are how the player decides what to buy (2.9).

## 2.16 Pacing

Targets for a bot that plays sensibly. A person is slower, so the bot should finish a little early. **Firm** rows must be met by the middle game of many seeds (the median), not by every single game; the others are a picture of a good run: report them, do not bend the game to hit them.

| Moment | Target | |
|---|---|---|
| First sale | by 0:20 | firm |
| First upgrade | by 0:45 | firm |
| First jackpot | by 1:15 | |
| Foundation built | about 1:40 | |
| First kitten | 1:30 to 3:30 | firm |
| Ground floor | about 4:00 | |
| Second kitten | by 6:00 | |
| Third kitten | about 8:30 | |
| Upper floor | about 11:30 | |
| Fifth kitten | about 15:00 | |
| Roof | about 17:00 | |
| House finished | 16:00 to 21:00 | firm |
| Careless player (lets go of the controls a third of the time) | by 27:00 | firm |
| Longest wait for the next purchase or house part | about 90 seconds | |

**The health of the yard.** These came out of the harsh review. They matter as much as the times.

| Measure, over a whole game | Target | |
|---|---|---|
| The stand is empty | at most a quarter of the time (first prototype: 40%) | firm |
| Customers waiting at an empty stand | never more than one | firm |
| Growing, carrying and selling each hold income back | for at least 15% of the game each | firm |
| Every pad and every kitten | changes something the bot can measure at the moment it is bought (5.5) | firm |
| Two sensible ways to play (other kittens, other special pads, another order) | give different games, no more than about three minutes apart | |
| The bot stands still (not walking, not paying) | under a fifth of the time (first prototype: 41%) | |

The starting prices in 2.8, 2.9 and 2.10 were tested in a simple model of this economy (prices, sizes, odds and times; not the first-minute spin rules, and not how busy the yard is). Its bot finished the house at about 19:00, and single lucky or unlucky games landed two to three minutes either side. That spread is what makes it a slot machine; do not treat it as a bug. The model is rough in small things: its coin streams, its unloading and its payments run at slightly other speeds than Part 3 says. Build what this document says and let the bot tune the prices again. In the same model the stand was empty 24% of the time (62% with the numbers of the earlier version), growing, carrying and selling held income back for 26%, 46% and 28% of the game, and the fixed first game ended at about 18:50.

Early things come fast. Income and prices grow together. From the first minute to the last, coins per minute should grow at least fifty times and the yard should be at least five times as busy (the first prototype reached forty and just under four; the model of this version reaches almost seventy). If the bot cannot reach this, report it; do not lower the target quietly. The last third must look like a different game from the first minute: a tower of 36, a tree grown twice, two full queues, five kittens, sacks of gold. Late in the game the tree should rarely stand paused: if it does, the yard needs more carrying, not less fruit.

## 2.17 Two experiments

Two ideas from the harsh review that Phoenix wants to try for himself. They are built last (stage 7), each behind a switch that is off at the start, and the prices are not tuned for them.

- **Big fruit.** A pair drops its matching fruit as big fruit. One big fruit is worth three, looks three times as heavy, and takes one place on a head and in the boxes. (A win that means less carrying, not more. Phoenix likes the carrying, so this may well lose. The switch is there to find out.)
- **Catch it.** Fruit that lands on your head before it touches the ground turns golden. It gives the hands something to do during a spin, and a reason to stand under the tree and look up.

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

- **Start now, land on the grid.** A thing starts to move in the same step the player causes it, and lands on the first grid point that leaves it a short flight. The eye gets its answer at once, the ear within a fifth of a second. Nothing is faster than half ticks. (Quick Hands and Pip make more things land on the same grid points; they never make the grid finer.)
- The spin:

| Oiled Reels | Spin | Reels stop on beat | Fruit pops |
|---|---|---|---|
| 0 | 6 beats | 2, 3, 4 | 5 |
| 1 | 4 beats | 1, 2, 3 | 3.5 |
| 2 | 3 beats | 1, 1.5, 2 | 2.5 |

  The lever swings at once; its clunk lands on the next half beat. The dramatic third reel adds exactly 2 beats before the third stop. The Lever Cat's spin is the same as yours.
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
- TRY: a slow chord change every two bars, with the climbing notes following the chord, so that play itself sounds like a tune. Five notes on a strict beat for twenty minutes can turn into a toy xylophone; the chord changes are what may turn them into music. It has a switch, and it is built.
- A strict grid is not the whole of the ASMR feeling, which is soft, close and a little uneven. The landing stays on the grid; the sound itself may vary in small ways (3.5).
- The later soundtrack will use the same key and the exact tempo, cut to whole bars.

## 3.5 The sounds in this run

- **The character**: soft, round, close and small. Think wood blocks, marimba, water drops, bubble pops and little bells, not beeps. Frequent sounds are shorter than a fifth of a second, start softly and are never sharp.
- Sounds are made in code for now. Nobody on the build team can hear, so they check by measuring (5.8), and because they cannot judge beauty they build **two or three sound characters** for the four streams (for example wood, bells, bubbles). **Phoenix picks by ear.**
- Every sound is one entry in one sound table: its name, where it comes from (a code recipe or a sound file), its home note, its volume, its loudness step. Swapping a sound is changing that one entry. Later, with Phoenix, sounds from ElevenLabs replace or join the code-made ones; for a file, the system tunes it to the key, trims it so its start lands on the tick and sets its loudness. Sound files are joined into the game by the build step, because a game opened by double-click cannot load them from the folder.
- **A simple background tune, made in code (TRY).** Quiet, slow, in the same key and tempo, following the same chord changes, so the playing sits on top of it like a melody over a band. It has its own switch and its own volume, and it must never fight the sounds of play. It is a stand-in: the real soundtrack comes later.
- **Later, with Phoenix:** sounds from ElevenLabs, several versions of each, and he chooses by ear. The sound table above is what makes that a small job.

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

**Only the juice the heart needs is built now**: movement, weight, timing, clear feedback, the sounds above. Extra decoration, richer effects, new art and the real soundtrack come after the run.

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

- **Switches** for every TRY feature: sticky reels, golden fruit, Giant Fruit, the pot, the dramatic third reel, the Lever Cat's call, sleepy cats, the special customer, customers following the stand, special pads two out of three, coins flying straight to the player, the chord changes, the background tune. And, off at the start, the two experiments of 2.17. A switch can be flipped at any time; what already exists plays out (the pot still tips, a waiting giant can still be sold, locked vines get their spin).
- **Sliders**: walking speed, carry size, pickup reach, spin length, pair and jackpot chance, pot size, how often the Lever Cat calls, one multiplier for all pad prices, one for all house prices, how often customers come, how much a golden fruit is worth, the tempo (in steps per tick; it also changes spin lengths).
- **Buttons**: add coins; let the bot play; game speed ×1 ×2 ×4 ×8 (above ×2 the sound is off); make the next spin a pair with vines or a jackpot of a chosen rarity; fill the pot; call the special customer; choose which two kittens apply next; shuffle the draw or use the first-game order; start again; back to defaults.
- **Sound board**: every sound on a button; each climbing run; three recorded scenes (the first minute, minute ten, the busiest moment) that play without playing the game; a switch between the sound characters; volume sliders for my sounds, kittens and customers, the tree, coins.
- A read-out: time played, coins per minute, and what holds income back right now (growing, carrying or selling).

Changed settings are remembered and can be copied as text, so he can tell the team what felt best. While any setting differs from the default, a small mark in the corner says so. The bot tests always use the defaults.

## 4.6 Saving

The game saves by itself and continues where you stopped. A save is the whole state of the game exactly as it is between two steps, with the place of the random generator, so a loaded game goes on exactly as it would have. Starting again wipes the save but keeps the test-menu settings. A broken or older save quietly starts a new game. A bot run never touches the real save. Saving is built late (stage 6); if it costs much, leave it out of this run and say so. Two small facts are kept apart from the save and are always remembered, also after "start again" and also if saving is left out: whether a house has ever been finished, and the best time. Until a house has been finished once, every new game uses the fixed first-game order of kittens and special pads; after that, "a new yard" and "start again" both shuffle.

## 4.7 The road to Steam

Not part of this run, but nothing built now should block it. A browser game goes onto Steam inside a desktop shell that turns it into a normal program with its own window. Electron is the planned shell: it carries its own Chrome, so the game looks and sounds the same on every computer, and ready-made tools connect it to Steam. So in this run: test in Chrome; no web server and no network; saving and fullscreen go through one small piece of code that the shell can replace later.

---

# Part 5 — Building it

## 5.1 What "done" means for this run

The heart of Part 2, with the feel of Part 3, as a computer game as in Part 4: playable from the first apple to the finished house, tuned to about 20 minutes for a person, with a second game that is not the first one again (another draw), tested, and handed back with notes. Then stop. Do not keep adding.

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
- Tall stacks covered the reels when a kitten walked past the tree. Keeping only the player beside the trunk is not enough. (Phoenix does not mind much. Do not spend long on it.)
- The stand stood empty 40% of the time with about three customers waiting, because customers came as fast at the start as at the end.
- The order of buying made under half a minute of difference, because one thing (carrying) held income back from the first minute to the last. Then every pad for anything else did nothing.
- The bot stood still for 41% of the game: waiting at the lever, on pads and at the coin tray.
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

- The bot moves like a player, with the same input. It does the first of these that applies: answer a Lever Cat call; fetch a Giant Fruit; if balance plus tray cover the rest of the cheapest open pad, bed or house part, collect, walk there and stand until it is bought; deliver when the stack is full or no fruit is left on the ground; pull the lever when the tree is ready and no Lever Cat is hired; pick up the nearest fruit. Of two kittens it takes one by chance, and of three special pads two by chance, so that many games cover every draw.
- Other bots look for traps. The careless bot plays the same, but lets go of the controls for 30 seconds in every 90 and never answers a call. One pours its coins into the nearest pad, not the cheapest. One buys a random open thing. One takes a kitten that moves fruit whenever one applies; one takes the other kind whenever it can. One pours everything into the house first. None of these has a time target; each has to finish the house with nothing stuck. If one of them needs more than twice the normal time, say so: that is a trap for real players. (In the model the house-first bot was such a trap, at about two hours, until the rule "try what is new first" of 2.8 closed it.)
- Measures: coins per minute = coins from sales in that minute. Busy = the most things in motion at once in that minute (fruit in the air or on a head, the player, kittens, customers; no particles). Longest wait = the longest time between two finished purchases. Stand empty = the share of time with no fruit in the boxes. **What holds income back**, sampled every step: selling, if the stand is more than 60% full; else growing, if fewer than 4 × q fruit lie on the ground; else carrying. All measures are the median over many seeds.
- **The test for every pad and every kitten.** Freeze the yard as it is when the bot would buy the thing, and play six minutes with it and six without. Report the change in coins per minute, and for things that change the hands and not the income (a bigger basket while the stand is the limit), the change in what they touch: trips per minute, fruit per trip, time spent waiting. A thing that changes nothing measurable is moved to where it is needed, made stronger, or cut. In the model two pads failed on income alone at the moment they appear: Bigger Basket 1 and Oiled Reels 1. Look at them first.
- **The test for every choice.** Over many games with random draws, compare the games that had a kitten or a special pad with the games that did not. No pick should be worth more than about a minute over the others.
- It plays many seeds and prints when each moment of 2.16 happened.
- If the times are off: first check the walk from tree to stand; then multiply all prices by one factor (in the model, 5% on all prices is about one minute of game length); then move single prices only to remove a long wait with nothing to buy.
- Test with every TRY switch on, and check that the game still works and still ends with each one off. The prices are tuned with every switch on. In the model the game is longer by about two and a half minutes without golden fruit, a minute and a half without sticky reels or without the special customer, forty seconds without the Giant Fruit and half a minute without the pot. If one is removed for good, lower all prices to match. Letting the player buy all three special pads of a group changed almost nothing in the model, and so did customers who do not follow the stand: those two switches are about how the game feels, not about its length.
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
| 2 The manual loop | spin (plain), fruit, stacking, carrying, the stand, customers, coins flowing, one pad to pay, the beat and the first sounds in two or three sound characters, the sound board; the bot plays the loop and the walk is measured | are stacking, unloading, collecting and paying a pleasure by themselves, for three minutes? |
| 3 The slot machine | the wide spread, golden fruit, the dramatic reel, sticky reels, the Giant Fruit, the pot, the tree's voice, jackpots as events | do I want one more spin? with each switch on and off |
| 4 House and pads | the house in parts and small steps, pad groups, the core pads, the special pads (three rise, two are taken; Cat Backpacks and Fish Snacks get their effect in stage 5), customers following the stand, pad signs, a first rough pacing run | do I want the next part? does the stand hold fruit? |
| 5 Kittens | beds, the ten kittens, two applying for each bed, the Lever Cat's call, sleepy cats, the house coming alive, the special customer, a second pacing run | is choosing a kitten a real choice? does automation change how I play? |
| 6 Whole game | the ending, a new yard with another draw, saving, pacing tuned by the bot, the tests for every pad and every choice, the test menu finished, the chord changes and the background tune | a full 20-minute playthrough, then a second one that feels different |
| 7 Experiments | the two experiments of 2.17, behind switches that are off | each one on and off |
| 8 Proof | all the checks of 5.8; fresh reviewers try hard to break the rules, the feel and the screen; fixes; notes | the hand-back |

Every stage adds its own switches and sliders to the test menu, teaches the bot the new part, and extends the nothing-lost test.

**Fresh eyes come three times:** on the shared agreement before anyone builds on it; at the end of every stage, by someone who built none of it and plays the build in a real browser; and the full round in stage 8.

**Stops.** After stages 1, 2 and 3 the run stops and waits for Phoenix: these are the heart, and his verdict can change everything after them. Stages 4 and 5 leave a build to play but the work goes on. After stage 6 he plays the full game while stages 7 and 8 run.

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

1. **The bot test passes**: the firm rows of both tables in 2.16 are met by the middle game and the others are reported; the test for every pad and kitten and the test for every choice (5.5) are printed in full; every trap bot finishes; nothing lost or doubled; same seed same game; every switch on and off.
2. **A clean run**: a full bot game in a real browser, start to finished house, with no errors and no network requests. Also started once by a real double-click.
3. **Screens**: pictures at 0:10, 3:00, 10:00 and the ending, at 1920 × 1080, 1280 × 720, 1280 × 800 and an ultrawide size. Each later one is clearly busier. Nothing important is hidden.
4. **The desktop check**, measured on those pictures: the working things reach into the left and the right quarter of the screen; the display in the corners covers less than 2% of the screen and no button of the display or the menus is larger than about 40 pixels (pads do not count); no joystick or touch button is visible; at 1280 × 720 no text is under 14 pixels and no fruit under 24.
5. **Fruit sheet**: all sixteen fruits at the size they have at 1920 × 1080, each one nameable, also in black and white.
6. **Keyboard-only walkthrough**: the first spin, sale and upgrade are reached, and the guide marker leads the way.
7. **Growth** from the first minute to the last: coins per minute at least fifty times, the yard at least five times as busy.
8. **Speed** with every limit full: no dropped pictures at the monitor's rate, and the same game speed at 60 and at 120 Hz or more, measured in a visible window.
9. **Rough handling**: resize, hide and show, lose focus with a key held, restart during a jackpot, mute; save and load at many moments, also in the middle of paying, with vines locked, with a giant waiting, with a cat calling, with two kittens applying and with a special pad half paid.
10. **Sound, measured**, with tools built in stage 2: every landing event is on its grid; a few seconds of real game events are rendered without speakers and every sound starts on its tick; every pitched sound is in the scale; loudness follows the four steps; the busiest ten seconds do not distort and the last minute is not much louder than the first; and a picture of ten seconds of early, middle and late game, with time from left to right, tick lines, and one row per kind of sound. That picture lets people who cannot hear see whether it is a rhythm or a mess.
11. **Sleepy cats**: after a minute without movement the yard goes to sleep, and income stops once the stand is empty; one step wakes it.
12. **Controls**: keyboard and controller both work, in the yard, the menu and the end card; every pad can be read with the mouse and without it.
13. **Two games**: two full bot games with different draws, side by side: which kittens lived there, which special pads were taken, the two finish times, and pictures of both yards at minute 15. They must look like two different yards.

Hand back: the game, its source and tests, and `NOTES.md` on one page: how to run it, the keys, the test menu, the measured results, what was decided differently from this document and why, known problems, and the five numbers most worth playing with.

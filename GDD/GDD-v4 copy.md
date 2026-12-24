
## 0. How to read this

A first prototype of this game was built, played and liked. This document keeps what worked, fixes what felt flat, and makes it a computer game. A new team builds it **from zero**, without seeing the first prototype.

- **A vision, not a law.** A better way to reach the feeling described here is welcome. That freedom belongs to the team, not to each builder alone: a change to what the game is (a rule, a left-out feature, another layout) is decided once, written in `DECISIONS.md` with the reason, and then everybody follows it. Changing the steps of the loop (2.1) is Phoenix's decision.
- **Numbers are starting values. TRY** marks an experiment with an on/off switch (4.5); the game must still work and still end with each one off.
- **Three things are firm:**
  1. The heart comes first. The loop of Part 2 must feel wonderful before anything else exists.
  2. The feel is the product. Weight, timing and sound (Part 3) are the reason to play, not polish.
  3. The technical rules of Part 5 (5.3, and the four safety rules of 5.6) are exact where separate people must fit their work together.
- **Parts 1 to 4 are the game. Part 5 is for the builders.**
- **To skim:** read only the lines in italics that start with "In short". They tell the whole game in a few minutes.
- **Not in this run:** the full game around the heart (1.5), a story, the final art style, recorded sounds and a real soundtrack, a phone version. Do not build them; do not block them.
- **Before the run starts** (all three must be done on the day): Phoenix confirms the slot machine, and the status line of 2.3 then says "Confirmed by Phoenix". Concept art is in `docs/concept/`, or he says "none for this run". He has gone through the list of what this document decided for him (his own file `IDEAS.md`, which the team does not get) and changed what he wants changed.

---

# Part 1 — Vision

## 1.1 The game in one paragraph

A magic fruit tree stands in a sunny yard. A slot machine is built into its trunk. Pull the lever: the reels spin, fruit swells on the branches and rains down. You run through it and the fruit stacks into a wobbling tower on your head. You carry the tower to your fruit stand, customers buy it, gold coins pile up, and you spend them: on upgrades, on kittens who move in and help you, and above all on **your house**, which starts as a tent beside a building site and grows part by part until it is finished. That is Stackpot: a slot machine you harvest, a stack you carry, a house you build.

You play a small, friendly farmer. The Farmer looks like a cute young girl.

## 1.2 The feeling

- **A celebration.** Bright, sunny, colorful. No violence, no stress. A child can play it. Everybody is happy.
- **Cozy and cute.** The cutest kittens anyone has seen. You want to stay in this yard.
- **Physical.** Every fruit and coin exists, has weight and moves. Nothing is only a number.
- **Like popping bubble wrap.** Stacking, unloading, collecting and paying are small pleasures by themselves, and sound almost like music.
- **A roller coaster, not a conveyor belt.** The slot machine brings hope, almost-wins, surprise, and now and then a moment you remember.
- **One more.** After every spin, trip, sale and upgrade you want one more.

## 1.3 Principles

1. **Simple and fun beats complicated.** If a feature is harder to understand and not clearly more fun, leave it out.
2. **Movement is the only action.** You walk; everything else happens because of where you stand.
3. **Show, don't count.** Progress is seen in the yard: a taller stack, a bigger tree, a new part of the house, another kitten.
4. **Every upgrade is felt at once**, in something you see and hear. If the bot cannot measure what a pad changed, the pad is changed or cut (5.5).
5. **Start small, end spectacular.** One apple at the start; a yard overflowing with fruit, kittens, customers and gold at the end.
6. **Nothing is ever lost.** No bets, no penalties, no timers that punish. The machine is a fruit tree with reels, never a casino.
7. **It must not look machine-made.** One charming style that looks drawn by a person with taste.
8. ==🟠**You cannot have everything in one yard.** Two kittens apply for one bed; three special pads rise for two places. What you leave is a reason to play again.
9. **The game needs you.** The yard works only while you play. Nothing is earned while you are away.

## 1.4 What the first prototype taught us

| In the first prototype                                                                                                                   | The answer here                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Stacking and unloading felt great                                                                                                        | Keep it. Coins and paying get the same quality (2.7, 2.9)                                                                     |
| A reliable fruit machine, not a slot machine. A win paid only in more fruit                                                              | A new slot machine; golden fruit (2.3). Showers stay big: Phoenix likes clearing them                                         |
| No choice mattered: pads came in a fixed order, a third of them changed nothing measurable, and one line (New Fruits) decided everything | ==🟠Kittens and special pads you choose between; fewer pads, each where it is needed; flatter fruit values (2.4, 2.9, 2.10)== |
| Four of the six kittens were the same kitten                                                                                             | Ten kittens, each one of a kind (2.10)                                                                                        |
| The stand was empty 40% of the time, with about three customers always waiting                                                           | Customers follow the stand (2.6)                                                                                              |
| The bot stood still for 41% of the game, and five minutes away from the keyboard finished half the game                                  | Always something to pick up (2.5); nobody parks at the lever (2.10); sleepy cats (2.11)                                       |
| A pointless goal (a golden tree); predictable from the first minute; weightless coins; progress not wild enough                          | The house (2.8); one surprise (2.12); 2.7; a high growth target (2.16)                                                        |
| It looked and felt like a phone game                                                                                                     | Part 4                                                                                                                        |

How Phoenix plays: he never stands still. During a spin he looks at the reels for about a second, then runs for the fruit. A jackpot never felt like extra work to him: carrying more is more fun.

## 1.5 The full game: many yards

*In short: One yard is one game. Finish the house, then move on to a new yard with other kittens and one new thing to do, ==🟠while a street of your houses grows behind you==. A plan: this run builds only the new draw, the "a new yard" card and a best time.*

**A plan, not part of this run.** It is here so the heart is built to fit it. Phoenix decides the details after playing the heart. The aim: at least three hours before a player has seen everything, and a reason to keep playing long after.

- **One yard is one game** of 20 to 40 minutes. The heart of Part 2 is the first yard.
- **Moving on.** When the house is finished, kittens stay to live in it. You take one seed from the tree and move on to an empty yard down the road: a small tree, a tent, a building site.
- ==🟠**The street.** Between yards you see a street with every house you have built, its kittens on the porch. It grows from one cottage into a village. This is the progress of the whole game.
- **What you keep:** the street; the **kitten album** (every kitten you ever lived with; new kittens join the ten as the street grows); **golden seeds** from every finished house, spent on things that stay (a head start for the next yard, such as a bigger basket from the first second or a kitten already waiting, so the slow first minutes are never repeated; a new special pad for the pool; a new kind of event); and **records** (best time, biggest sale, tallest stack).
- **What is new in every yard:** another draw of kittens and special pads (already in the heart, 2.9 and 2.10); a bigger house and bigger numbers; and a season with one new thing to do:

| Yard | The new thing (a first sketch) |
|---|---|
| 1 Spring | The heart of Part 2 |
| 2 Summer | Big buyers: a truck to fill, customers who want a certain mix of fruit |
| 3 Autumn | A second step for the fruit, so the hands have more to do: for example a juice stand, where fruit is pressed and sells for more |
| 4 Winter | A market day: for one minute the whole road comes at once |
| 5 and after | A new year: each yard draws two or three twists by chance (a windy year where fruit flies far; a golden year; a year in which three kittens apply for every bed) |

- **Rules for all of it.** A new yard never only takes things away. No waiting on clocks. Nothing is earned while the player is away. The first four yards are about two hours; the album, the street and the twists carry the game far past three.
- **What this run builds for it:** only the draw (a game can start with other kittens and other special pads), an end card that offers "a new yard", and a best time.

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

One playthrough, from the first apple to the finished house, takes a person about **20 minutes**.

## 2.2 The yard

*In short: One wide screen. A suggested layout: the tree in the middle, the stand at the bottom by the road, the house at one side, pads beside the things they change.*

One wide picture, no scrolling, laid out for a monitor (Part 4). A suggestion, not a blueprint:

```
+----------------------------------------------------------------------------+
|  scenery                 ( TREE )                      THE HOUSE           |
|   tree pads        [reel|reel|reel]=lever          (building site,         |
|                        trunk     (o) spin spot      tent beside it)        |
|          .  .  .  drop area  .  .  .                 [house pad]           |
|   player pads   .  .  .  .  .  .  .                 kitten pads            |
|   special pads                                                             |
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
| Pad | a round button on the ground that you stand on to pay (2.9) |

- **Use the whole width.** Tree, stand, house, pads and road are spread over the whole picture, not gathered in a square in the middle. The picture shows 32 × 18 units; one unit is the player's width.
- The tree is the landmark in the middle. The house site is big and visible from the first second: wooden posts, string and a tent. It is a promise.
- The walk from the spin spot to the stand is about 8 units and takes about 2.5 seconds at the start. The economy rests on this number. No pad is more than about 3 seconds from the spin spot or the stand.
- The spin spot is beside the trunk, so the player and the stack never cover the reels.
- The tallest stack must fit under the top edge of the picture. 36 full-size fruit would be taller than the picture, so fruit in a tall stack sit closer together, or the tower gets wider; the builders choose. The same goes for a kitten's stack (up to 72 with Cat Backpacks, 2.9).
- Pads sit beside the thing they change, never in the drop area or on the path between tree and stand. ==🟠One exception: every group of special pads rises at the same place, a row of its own between the player pads and the stand pads.
- The player and the kittens work on the yard side of the stand; customers stay on the road side and walk in from beyond the edge of the picture, at every screen width.
- Only the trunk, the stand and the house are solid. Characters pass through each other.

## 2.3 The slot machine tree

*In short: Every spin gives fruit. Three different: a little. A pair: more. Three of a kind: a golden jackpot shower and a ==🟠Giant Fruit. Vines can lock a pair for one hopeful spin, and a pot fills up and tips over.*

==🟠**Status: agreed with Phoenix on 22 December. He wants all of it built, each part with its switch, and may still change it before the run.** It is the heart of the heart. Sticky reels, golden fruit, the Giant Fruit and the pot are tests, so the game must feel complete with any of them switched off.

### The base

- Three reels in the trunk, one row, facing the player. A lever on the side.
- Standing on the spin spot pulls the lever. Staying there pulls again when the tree is ready. Leaving never cancels a spin. One spin at a time.
- Spins are free and every spin gives fruit. Every symbol you see becomes real fruit.
- **The result is rolled first, at the lever pull; the reels only act it out.** Roll the outcome (three different, a pair, a jackpot), then the fruits: a rarity by weight among the unlocked ones, then a fruit of that rarity. Which fruit, where it lands and when are all fixed at that moment. 
- **The ground limit.** ==🟡The tree starts no spin while more fruit lies on the ground than the limit (40 at the start). The lever hangs down and the branches show ripe fruit as a picture of waiting; that fruit is not counted, and the next spin is rolled only when the tree starts again. A harvest always falls in full, so after a jackpot more than the limit can lie there. Nothing is ever deleted.

### What makes it a slot machine

**1. A wide spread.** Small normal spins, generous pairs, huge jackpots. `q` is the tree's size (1, later 2 and 4).

| Result                               | At the start | With Lucky (a kitten, 2.10) | Fruit                                                                     |
| ------------------------------------ | ------------ | --------------------------- | ------------------------------------------------------------------------- |
| Three different                      | 70%          | 61%                         | 3 × q (one per symbol)                                                    |
| A pair                               | 27%          | 34%                         | 7 × q (three of each matching symbol, one of the other, on a random reel) |
| JACKPOT, three of a kind             | 3%           | 5%                          | a shower of 18 × q ==🟠golden fruit, plus the Giant Fruit                 |
| ==🟠Vines lock a pair (point 3)==    | 35% of pairs | 50% of pairs                |                                                                           |
| ==🟠A locked spin hits the jackpot== | 30%          | 40%                         |                                                                           |

Counting locked spins that hit, a jackpot comes about every 19 spins at the start and every 10 with Lucky.

==🟠**Golden fruit (TRY).** A win pays in better fruit, not only in more. Every fruit of a jackpot's shower is **golden**: the same fruit, gleaming, worth double. You see the gold on the ground, in your stack and in the boxes; a customer who gets one hops higher, and its coins are brighter. One rule for gold in the whole game: golden means double.

- ==🟠Only the shower is golden. Fruit from a tipping pot is plain, the pot's bonus fruit is always plain (also when it copies a golden fruit), and the Giant Fruit keeps its own value.
- The switch turns off only the jackpot's gold. Sprout (2.10) and Golden Pairs (2.9) still make golden fruit.

**2. The dramatic third reel (switch).** When the first two reels show the same fruit (one pair in three), the world holds its breath: other sounds get quieter, a drum roll rises, and the third reel moves very slowly for two extra beats (about one second, 3.3), the same length for a hit and a miss. On a miss, the fruit you wanted often stops one step above or below the line; then a short soft slide, then the pair's own happy sound and its fruit. The moment ends on a small win, never on a loss, and never with a buzzer. It plays on every such spin, whoever pulled the lever, and everybody in the yard turns to look.

==🟠**3. Sticky reels (TRY).** After a pair, vines sometimes grow over the two matching reels and lock them. On the next spin only the free reel spins, with the full drama. It ends as a jackpot of the locked fruit, or as the same pair again with a new third fruit. For one whole spin you have something exact to hope for.

- Whether vines grow is rolled at the lever pull, together with the result.
- A locked spin is a normal spin in every other way. Vines never lock twice in a row.
- A locked pair waits as long as it must: through a paused tree, through a sleeping yard (2.11).

==🟠**4. The Giant Fruit (TRY).** A jackpot keeps its shower to run around in, and in the middle of it lands one enormous fruit.

- Only the player can carry it. It rides on top of whatever is on your head and takes no room.
- It is worth as many coins as 12 × q fruit of its kind. At the delivery zone it sells by itself, with no customer and no room in the boxes needed: it bursts into a fountain of coins onto the tray and everybody at the stand cheers. It is the biggest sale in the game.
- There is never more than one. A new jackpot makes the waiting giant grow: it adds the new value and takes the look of the rarer fruit. It waits forever and does not count toward the ground limit.

==🟠**5. The pot (TRY).** High in the tree hangs a big pot. Every spin that is not a jackpot drops one bonus fruit (× q) into it, a copy of one fruit from that spin, and you watch the pile grow. A jackpot tips the whole pot over on top of everything else. A full pot (start: 12 × q) wobbles, and one or two spins later tips over by itself. So something is always growing. At the start it pays off by itself about every second time (about one time in four once Lucky brings more jackpots).

**6. The tree's voice.** You know what happened without looking. Players watch the reels for a second and then run for the fruit, so the ear tells the story of every spin, and the big moments are big enough to see from the corner of the eye anywhere in the yard.

- A reel that matches the one before plays the next note up; a reel that does not match is a woody knock. So a pair is heard the moment its second reel stops, and a jackpot is three rising notes that run into a fanfare. The fanfare has five sizes, one per rarity.
- ==🟠Vines locking: a creak and a chord that sounds unfinished, until the next spin finishes it. The pot tipping: a tumbling run. A giant landing: a deep boom and a bell.
- Each result also has its own look, for people who play with the sound off.

**7. Jackpots are events.** The tree squashes and stretches, lights chase around the trunk, leaves and confetti fly, the fruit shoots up like a fountain, in waves. A legendary jackpot makes the whole yard celebrate. Celebrations never take control away and never block the next spin. If jackpots come close together, later ones play a short version. No word appears on screen: light, sound and fruit say it.

### New things come one at a time

So nobody has bad luck and nobody is flooded in the first minute:

- Spin 1 is a plain pair.
- No jackpot in the first four spins; one comes by spin 8 at the latest. It brings the first ==🟠Giant Fruit.
- ==🟠Vines can lock only after the first jackpot, and the first locked spin always hits, so its meaning is clear.
- The first spin after a New Fruits pad is bought shows a pair of a new fruit. (Plum and Lemon simply join the reels.) If vines are locked or the first jackpot is due, that comes first and the new-fruit pair follows on the next spin.

## 2.4 Fruit

*In short: Sixteen fruits in five rarities, worth 1 to 25 coins. Rarer fruit must look rarer.*

Sixteen tree fruits in five rarities. Value depends on rarity only. A golden fruit of any kind is worth double.

| Rarity    | Coins each | ==🟠Weight== | Fruits                             | Unlocked                                                               |
| --------- | ---------- | ------------ | ---------------------------------- | ---------------------------------------------------------------------- |
| Common    | 1          | 60           | Apple, Pear, Orange, Plum, Lemon   | Apple, Pear, Orange at the start; Plum from spin 8; Lemon from spin 20 |
| Uncommon  | 3          | 25           | Peach, Mango, Avocado              | New Fruits 1                                                           |
| Rare      | 6          | 12           | Pomegranate, Persimmon, Fig        | New Fruits 2                                                           |
| Epic      | 12         | 6            | Starfruit, Mangosteen, Sugar Apple | New Fruits 3                                                           |
| Legendary | 25         | 3            | Durian, Jackfruit                  | New Fruits 4                                                           |

The weights (not percent) apply among the unlocked rarities.

- **Every fruit must be named at a glance** at its real size on screen, also in black and white. Design from the outline first.
- **Rarity must show clearly on the ground and in a stack**, never by color alone: for example a soft sparkle (uncommon), a twinkle (rare), a glowing halo (epic), a halo with tiny circling lights (legendary). Legendary fruits are drawn larger.
- The first time a fruit is harvested is a small discovery moment: a big copy pops above the tree with its rarity effect and a chime. No word. The game does not pause.
- **Fruit has weight.** It swells, pops off the branch, falls in an arc, bounces and settles. It casts a shadow. It looks thick and round, not like a flat sticker.
- ==🟠The avocado: a whole one looks like a pear, and the first prototype drew it cut in half, the only cut fruit. Try a whole one nobody can mistake for the pear (dark, bumpy, rounder), or swap it for another tree fruit of the same size. Note what you did.

## 2.5 Stacking and carrying

*In short: Fruit hops onto your head as you walk over it, sways as a tower, and unloads by itself at the stand.*

Phoenix liked this part most in the first prototype. Build it as described and make it feel great before anything else.

- Fruit within reach hops onto your head one at a time, nearest first, in a steady rhythm, each with a note that climbs as the stack fills.
- The stack is a chain: each fruit follows the one below with a little delay, so the tower leans when you run, swings out in turns and wobbles when you stop.
- You carry 6 at the start (more with Bigger Basket, 2.9). A ring at your feet shows how full you are. When you are full, the rest stays on the ground.
- About one fruit in ten lands within reach of the spin spot; the rest needs a short walk. Standing still never collects everything.
- **There is always something to pick up.** The fruit of one spin is still landing and lying around when the next spin starts, so the player has no reason to stand and wait.
- At the delivery zone the stack unloads by itself, from the top, in a quick rhythm, each fruit arcing into a box. What does not fit stays on your head.

## 2.6 The stand and the customers

*In short: Customers buy from boxes you can see into. They come slowly at first and faster as the stand grows, and they never crowd an empty stand.*

- **You see the fruit in the boxes.** They fill with the actual fruit, piled in layers, and empty as customers buy. A full stand looks rich; an empty one looks hungry.
- Storage is one shared stock (15 at the start; sizes in 2.9). Oldest fruit is sold first.
- ==🟢**Customers follow the stand (TRY).** The road grows with the stand:
  - Customers come slowly at first and faster as the stand grows: one every 4 seconds per counter at the start (2.9).
  - A new customer sets off only for fruit that nobody before them will take; customers in the queue and customers still walking in both count. At an empty stand exactly one customer waits, happily, with a thought bubble: one in all, also with two counters. Nobody else comes until there is fruit to show.
  - So early the road is quiet and the boxes hold fruit for a while; late the road is busy because the stand is rich. At most four customers queue per counter.
- The customer at the counter takes up to one shopping basket of fruit (3 at the start). **You see each fruit hop into the basket.** Serving takes a short hello (about 0.4 seconds), then one tick per fruit (3.3): under a second for a basket of 3, under two seconds for a basket of 10. A customer leaves with what is there, at least one fruit; they never wait to fill up. They pay when they leave: the sum of their fruit.
- The aim: the boxes hold fruit most of the time, and sometimes the stand is full (2.16). A full stand is the yard saying "sell more".
- **Customers react.** A happy hop, a sparkle, a pleased little sound. Serving them should feel good.
- **A big sale is a big moment.** A basket of apples is a few coins and a small chime. A basket of durians is a burst of gold, a rich ringing and a customer who jumps for joy. Scale the celebration with the value of the sale, in clear steps.
- Customers come in many looks: young and old, women and men, different skin colors, hair and clothes. Two in a row never look the same.

## 2.7 Coins

*In short: Coins are thick and heavy. They pile up on a tray and fly to you one by one.*

**The tree pays in fruit. The stand is where you get rich.** Every sale should feel like a small jackpot. Coins are a reward and must feel like one.

- **Thick, heavy, golden.** A coin has an edge you can see. Coins pile up: single coins, then stacks, then sacks (if the stack gets too high)
- A sale pops its coins over the counter onto the coin tray, where they pile up and gleam.
- **Collecting is a flow.** Come near and the coins fly to you one after another, each with a bright tick, and your balance climbs with every coin that arrives. Walking away stops the flow; the rest waits.
- **The coin stream** (collecting and paying use the same rule). Coins move at one steady rhythm, about fifteen a second, never faster: fast, but you can still count along. A stream lasts about one bar of the beat at most (about two seconds); a house part may take two bars. For bigger amounts the rhythm stays and each flying object is worth more: a coin, then a stack, then a sack, each heavier to look at and fuller to hear. The balance is always exact and written in full; the flying coins are the picture of the amount moving.
- While coins flow in or out, the balance also shows as a small number beside the player.
- **No "+" signs.** Plus-shaped sparkles made it look like healing.
- ==🟢TRY: when the player is close to the stand, the coins of a sale skip the tray and fly straight to the player.
- All amounts are whole numbers. Nothing is ever lost or doubled.

## 2.8 The house

*In short: The house is the goal: seven parts, paid little by little. Parts bring beds for kittens and new pads.*

**The house is the goal of the game.**

- At the start there is a tent, and next to it a big building site. From the first second you see what you are working toward.
- You build it **part by part**. Stand on the house pad and your coins flow into the site. You can pay a little at a time: whatever you have flows in and stays in.
- **It grows as the coins arrive**, in four or five steps per part that you can see (for the Ground floor: corner posts, then the walls plank by plank, then the door). Even ten coins change something. The last coin sets off the pop that finishes the part: dust, hammering, a big visible change.
- ==🟠**Each of the first five parts gives one bed**, and each bed lets one kitten move in (2.10). No free bed, no new kitten.
- **Each finished part reveals the next group of pads** (2.9). "What comes with the next part?" is a reason to build.
- ==🟠**Try what is new first.** The house pad opens for the next part once you have bought one thing of the newest group (a pad or a kitten). Until then it shows a small picture pointing at the new pads and takes no coins. (This stops a player from pouring everything into the house and getting stuck with no upgrades. A sensible player never notices the rule.)
- **The house is alive**, not a progress bar with a picture:
  - ==🟠Kittens live in it. Each has its own bed and its own window. They come out of the door to go to work and go home when the yard falls asleep (2.11).
  - ==🟠It answers the yard: at a jackpot the kittens at home look out of the windows; at a big sale the door bell rings.
  - Small things move in as it grows: a lamp, a flower box, a doormat, laundry on a line. The tent gets emptier as your things move over.
	  - When the Roof is on, the light in the yard turns to early evening and the windows are lit.
- The last part finishes the house: lights in every window, smoke from the chimney, kittens on the porch, the tent packed away, and you move into your home. That is the ending (2.14).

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

*In short: Stand on a pad to pay for an upgrade. Core pads everybody buys. ==🟠Special pads come in threes, and you take two.*

Pads are thick ==🟠round buttons== on the ground, with thickness like the fruit and the coins.

**Reading a pad.** A picture of what it does, the price still missing, and a level of gold inside that shows how much is already paid. The picture must work alone. Its sign (the name and one line, like "Carry 14 fruit instead of 6") shows when you point at it with the mouse and when you walk up: the nearest pad within about two units shows its sign, also while you stand on it. A new pad pulses and shows its sign for a few seconds. A pad you can finish right now looks ready (a gentle bounce or glow) from across the yard.

**Paying a pad.** Stand on it. After about half a second (so that walking across costs nothing) your coins flow into it and its gold level rises. It shakes and grows as it fills, then pops: a burst, a sound, and the thing it upgrades changes in front of you.

- Coins in a pad stay there. No refund (one exception below).
- After a pop, a pad (and the house pad) takes no more coins until you step off and on again.
- "You can pay it" always means: your balance covers the rest of the price. The guide marker uses this meaning. (Only the bot also counts the coins on the tray, 5.5.)

**Two kinds.** **Core pads** are the backbone: everybody buys all of them, in any order inside their group. ==🟠**Special pads (TRY)** come in threes, and you can take only two.

| Group | Appears when                 | Core pads and starting prices                                                       | Also                                         |
| ----- | ---------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------- |
| A     | you collect your first coins | Bigger Basket 1: 8 · New Fruits 1: 20                                               | the house pad                                |
| B     | Foundation                   | Bigger Stand 1: 60 · Oiled Reels 1: 70                                              | kitten 1: 45                                 |
| C     | Ground floor                 | Bushier Tree 1: 130 · New Fruits 2: 165                                             | kitten 2: 100 · three special pads: 115 each |
| D     | Windows and porch            | Bigger Basket 2: 215 · New Fruits 3: 265 · Second Counter: 345 · Oiled Reels 2: 450 | kitten 3: 195                                |
| E     | Upper floor                  | Bushier Tree 2: 615                                                                 | kitten 4: 370 · three special pads: 465 each |
| F     | Upper walls                  | Bigger Stand 2: 760                                                                 | kitten 5: 725                                |
| G     | Roof                         | New Fruits 4: 980                                                                   | three special pads: 1,020 each               |

Everything together costs about 15,600 coins.

**Buy what the yard asks for.** At any moment one of three things holds your income back, and the yard shows which (2.15): carrying, selling or growing. A pad for the thing that is stuck is felt at once; a pad for something else is seen at once but pays later. This is the everyday choice of the game, and it exists only if the three take turns (2.16).

**Core pads**

| Pad | Effect | What you see |
|---|---|---|
| Bigger Basket (2 levels) | carry 6 → 14 → 36 | a bigger basket, a taller stack |
| New Fruits (4) | unlocks uncommon, rare, epic, legendary | a new blossoming branch, new symbols |
| Bigger Stand (2) | storage 15 → 50 → 150; shopping basket 3 → 5 → 10; a customer every 4 → 3.4 → 2.4 seconds per counter | a wider stand, more boxes, a busier road |
| Oiled Reels (2) | faster spins: 6 → 4 → 3 beats (3.3) | a quicker lever, a shinier machine |
| Bushier Tree (2) | `q` 1 → 2 → 4; ground limit 40 → 80 → 150 | the tree grows a size |
| Second Counter | a second queue | a second counter |

==🟠**Special pads: three rise, you take two.** With the Ground floor, the Upper floor and the Roof, three special pads rise out of the ground side by side, always at the same place (2.2). All three cost the same. When you have bought two, the third sinks back into the ground with a little wave: not in this yard. Coins already poured into it fly back to you. So no game has all nine.

| Special pad | Effect | What you see |
|---|---|---|
| Speedy Boots | you walk faster (tree to stand in 1.8 s, not 2.5) | boots, dust puffs |
| Fruit Magnet | fruit hops onto your head from twice as far | fruit flying to you in arcs |
| Quick Hands | fruit hops onto your head twice as fast (on half ticks) and unloads two at a time | a blur of fruit |
| Cat Backpacks | Biscuit, Pepper and Mochi carry three times as much; Pounce throws two at a time; Pip's stack is twice as tall as yours | little backpacks |
| Fish Snacks | kittens walk much faster (walking times × 0.6); Pounce throws on every beat; Penny collects every 2 seconds. Picking up and unloading stay on ticks | a snack bowl by the house, kittens that zoom |
| Signboard | customers come faster (the time between two × 0.6) | a sign, little flags, a busier road |
| Golden Pairs | the matching fruit of every pair is golden | gold on two reels |
| Jackpot Bell | jackpots come more often (4 points more: 3% → 7%) | a bell on the tree that rings them in |
| Shopping Carts | customers take half as much again (3, 5, 10 → 5, 8, 15) | customers with little carts |

- In the very first game the groups are fixed: **Speedy Boots, Fruit Magnet, Golden Pairs** · **Cat Backpacks, Signboard, Quick Hands** · **Jackpot Bell, Shopping Carts, Fish Snacks**. Later games shuffle the nine into three new groups (4.6).
- With the switch off, all three pads of a group can be bought.
- More special pads can join the nine later (1.5).
- No pad is a dead end: nothing is lost, and a poor order only means slower progress.

## 2.10 The kittens

*==🟠In short: Ten kittens, each one of a kind, and five beds. Two apply for every bed and you choose one.*

Kittens are the helpers and the charm of the game, and choosing them is its biggest choice. There are **ten kittens, each one of a kind**: its own coat, name and talent. A yard has five beds, so in one game you live with five of them.

==🟠**Two apply, one moves in.** When a part of the house gives a bed, two kittens come down the road with little bundles and sit down beside the building site, each on its own small pad. Their signs say who they are and what they do. Both pads cost the same and share their coins: pay into either one and both fill. The kitten whose pad you are standing on when the price is paid moves in, with a little entrance: it runs to the house, looks into its bed, then goes to work. The other waves and walks on down the road.

- Every one of the ten applies exactly once in a game, in pairs drawn by chance. Five of them move fruit (Biscuit, Pepper, Mochi, Pip, Pounce); the first pair is always two of these five, because hands are what you need first.
- The very first game uses a fixed order: Biscuit or Pepper · Gizmo or Pounce · Penny or Honey · Lucky or Mochi · Sprout or Pip. Later games shuffle (4.6).
- Starting prices of the five beds: 45, 100, 195, 370, 725.
- Names and coats are suggestions; Phoenix may change them. Each kitten must be told apart at a glance, by its outline and not only its color.

| Kitten | Looks | Talent |
|---|---|---|
| **Biscuit** | big, ginger | Carries 8 fruit, but walks slowly (tree to stand in about 4.4 s) |
| **Pepper** | small, black | Carries only 3, but runs a little faster than you do at the start (2.4 s) |
| **Mochi** | round, white | Carries 5 (3.5 s) and always takes the most valuable fruit first |
| **Pip** | black and white | Follows you. Fruit within your reach hops onto your head and onto Pip's in turn, yours first, so picking up goes twice as fast. Pip carries a second stack as tall as yours and unloads beside you while you unload |
| **Pounce** | Siamese | Sits under the tree and throws fruit straight into the boxes in high arcs, one every two beats (about one a second). It takes any fruit lying in the drop area, nearest first; at a full stand it waits, juggling one fruit |
| **Gizmo** | grey | The Lever Cat: sits on a stool and pulls the lever whenever the tree is ready, at the same speed as you |
| **Penny** | three-colored | The Cashier Cat: every 3 seconds throws the tray's coins to you in one short stream, wherever you are. You stop walking to the tray; you never stop seeing your gold |
| **Lucky** | white, red collar, one paw raised | Sits on top of the machine: more pairs, more jackpots, more vines (table in 2.3) |
| **Honey** | cream | Sits on the counter: every customer leaves a tip, a quarter on top (rounded to whole coins, at least one) |
| **Sprout** | tabby, a leaf on its head | Tends the tree: the best fruit of every spin grows golden (× q; not on a jackpot, which is golden already) |

- **Biscuit, Pepper and Mochi** find fruit nobody else is fetching, stack it on their heads, carry it to the stand, unload, repeat. Two never chase the same fruit. With nothing to do they nap near the tree; at a full stand they wait with their stack.
- **Nobody parks at the lever.** Gizmo's pull is as fast as yours, so standing on the spin spot is never the best way to play.
- **==🟠Gizmo calls you (TRY).** When vines lock a pair on one of its spins, the cat may save that spin for you: it hops up and waves, a big bubble shows the locked reels, and the spin spot gets the bouncing arrow and ring of the first minute. One call sound; it does not repeat.
  - Step on the spot and the pull is yours, and it hits more often (start: 45%; 55% with Lucky).
  - The very first time, the cat waits until you come. After that it waits about ten seconds, with no clock on screen, then pulls itself.
  - It calls at most about once a minute and pulls all other locked spins at once. If you already stand on the spot, there is no call.
  - A missed call costs nothing: the spin still happens, with the usual odds. It is the one place in the game where being quick earns a bonus.
- When Gizmo's spin hits a jackpot and no giant is waiting, the Giant Fruit flies in an arc and lands near the player.
- **The player stays useful to the end**: paying pads, building the house, choosing kittens, carrying a big stack and every Giant Fruit. Tune so that the kittens alone can never quite keep up, so there is always fruit waiting for you.

## 2.11 Sleepy cats (TRY)

*==🟢In short: Stop moving for a minute and the whole yard falls asleep. Once the stand has sold out, nothing more is earned until you move again.*

**The kittens only work while you play.** "Playing" means moving: a movement key or the stick. The mouse does not count, and standing still does not count, also on the spin spot or on a pad.

After about a minute without moving, the yard goes to sleep step by step:

1. Everybody yawns for a few seconds, so one small step keeps them awake.
2. The lever stops: the Lever Cat falls asleep, and if you are the one on the spin spot, your farmer sits down and falls asleep too.
3. Biscuit, Pepper and Mochi bring the fruit already on their heads to the stand. Pounce and Pip stop. Lucky, Honey and Sprout doze where they sit.
4. Customers buy until the stand is empty, and the Cashier Cat collects the last coins.
==🟠5. The kittens walk home and everybody curls up and sleeps. From then on nothing is earned.

- The moment you move, everybody stretches, wakes up and goes back to work.
- The yard really stops: a player who goes to lunch comes back to the yard exactly as it fell asleep. There are no earnings while the game is closed either.
- It is cozy, not a punishment: a sleeping yard should be a lovely picture.

## ==🟠2.12 One surprise: the special customer (TRY)

The heart has exactly one surprise, to test what surprises do. Every minute or two, at a random moment, a special customer arrives: clearly different from everyone else (a glow, a little jingle, a handcart). They do not queue. They park at their own place beside the counter and stay until three shopping baskets are full, then pay double in one big burst and leave. No timer: it is a small job without a clock, "quick, bring fruit". One at a time; never in the first two minutes; never before the first kitten is hired; none while the yard sleeps.

## 2.13 The first minute

- No title screen is needed to start: the game is live. The player stands between tree and stand. One customer already waits at the empty stand.
- A small hint shows the movement keys until the player moves.
- **One guide marker at a time**: a bouncing arrow over the next thing to do, with a ring on the ground. In order: the spin spot, the fruit, the stand, the coins, the first pad once you can pay it, and once the house pad, the first time you can pay the Foundation. After that it prefers the pad closest to done. A pad the player can pay always comes before "collect coins".
- The marker fades once the player has learned the loop. It comes back only after a long pause, and never after the first kitten is hired (Gizmo's call borrows the arrow; that is the one exception).
- The first pad group pops out of the ground when the first coins are collected.
- The world itself must explain the game: where fruit comes from, where it goes, where coins come from, where they go.

## 2.14 The ending

When the last part of the house is paid, a celebration of about ten seconds plays while the game keeps running: the house lights up, the kittens run to the porch, customers cheer, and the tree throws one enormous jackpot of the rarest fruit you have unlocked, so everybody sees the biggest celebration once.

- That jackpot is a normal one of three times the size (54 × q golden fruit), with no Giant Fruit; the pot tips as usual. Its fruit is real and may pass the ground limit. The coins that fountain from the stand are only a picture.
- Then a small card shows the time played and your best time, fruit sold, coins earned and the kittens who live here, with two choices: keep playing, or **a new yard**. The card pauses the game, opens with "keep playing" highlighted, and "a new yard" asks once more.
- **A new yard** starts the game again with another draw: other pairs of kittens apply, and the special pads come in other groups.
- If you keep playing, the yard keeps running. In the full game this is the moment you move on (1.5).

## 2.15 Cozy rules

- No fail state, no countdowns, no patience meters, no penalties.
- Customers never get angry and never leave without fruit.
- Every blocked state has a calm picture: ripe fruit waiting on the branches, a kitten waiting beside a full stand, a kitten napping.
- **The yard shows what holds it back**, and these pictures must be clear, because they are how the player decides what to buy (2.9):

| You see | It means |
|---|---|
| Fruit piling up under the tree | carry more |
| You and the kittens waiting for fruit | grow more |
| A full stand | sell more |
| One customer waiting at an empty stand | bring more |

## 2.16 Pacing

*In short: First sale within 20 seconds, first kitten between 1:30 and 3:30, house finished after about 20 minutes (the bot: 16 to 21). The stand is empty at most a quarter of the time, and growing, carrying and selling take turns holding you back.*

Targets for a bot that plays sensibly. A person is slower, so the bot should finish a little early. **Firm** rows must be met by the middle game of many seeds (the median), not by every game. The others are a picture of a good run: report them, do not bend the game to hit them.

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

**The health of the yard** matters as much as the times.

| Measure, over a whole game | Target | |
|---|---|---|
| The stand is empty | at most a quarter of the time | firm |
| Customers waiting at an empty stand | never more than one | firm |
| Growing, carrying and selling each hold income back | for at least 15% of the game each | firm |
| Every pad and every kitten | changes something the bot can measure at the moment it is bought (5.5) | firm |
| Two sensible ways to play (other kittens, other special pads, another order) | give different games, no more than about three minutes apart | |
| The bot stands still (not walking, not paying) | under a fifth of the time | |

**Growth.** Early things come fast; income and prices grow together. From the first minute to the last, coins per minute grow at least fifty times and the yard is at least five times as busy. If the bot cannot reach this, report it; do not lower the target quietly. The last third must look like a different game from the first minute: a tower of 36, a tree grown twice, two full queues, five kittens, sacks of gold. Late in the game the tree should rarely stand paused: if it does, the yard needs more carrying, not less fruit.

**What the model showed.** The starting prices of 2.8 to 2.10 were tested in a simple model of this economy (prices, sizes, odds and times; not the first-minute spin rules, and not how busy the yard is). It is rough in small things: its coin streams, unloading and payments run at slightly other speeds than Part 3 says. Build what this document says and let the bot tune the prices again.

- The bot finished the house at about 19:00 (the fixed first game: about 18:50). Luck moved single games two to three minutes either side. That spread is the slot machine, not a bug.
- The stand was empty 24% of the time. Growing, carrying and selling held income back for 26%, 46% and 28% of the game. Coins per minute grew almost seventy times. The player carried about half of all fruit.
- A bot that buys at random needed about four minutes longer. A bot that pours everything into the house needed two hours without "try what is new first" (2.8) and about 21 minutes with it.
- Each kitten was worth within about half a minute of the others (without the Lever Cat a game is about half a minute longer, not broken). Each special pad was worth within about a minute of the others; Golden Pairs was strongest and Fruit Magnet weakest, so look at those two first.
- Not in the model: the better odds of Gizmo's call and its once-a-minute limit. The bot must check them.

## 2.17 Two experiments

Two ideas Phoenix wants to try for himself. They are built last (stage 7), each behind a switch that is off at the start, and the prices are not tuned for them.

- **Big fruit.** A pair drops its matching fruit as big fruit. One big fruit is worth three, looks three times as heavy, and takes one place on a head and in the boxes. (A win that means less carrying, not more. Phoenix likes the carrying, so this may well lose.)
- **Catch it.** Fruit that lands on your head before it touches the ground turns golden. It gives the hands something to do during a spin, and a reason to stand under the tree and look up.

---

# Part 3 — Feel, timing and sound

*In short: Things happen one at a time, on one beat and in one key, so busy play sounds like music. Everything has weight.*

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
- Nothing is faster than half ticks. Quick Hands and Pip make more things land on the same grid points; they never make the grid finer.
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
- **Chord changes (TRY, and built).** A slow chord change every two bars, with the climbing notes following the chord, so that play sounds like a tune and not like a toy xylophone.
- The later soundtrack will use the same key and the exact tempo, cut to whole bars.

## 3.5 The sounds in this run

- **The character**: soft, round, close and small. Wood blocks, marimba, water drops, bubble pops, little bells; not beeps. Frequent sounds are shorter than a fifth of a second, start softly and are never sharp.
- Sounds are made in code for now. Nobody on the build team can hear, so they check by measuring (5.8), and they build **two or three sound characters** for the four streams (for example wood, bells, bubbles). **Phoenix picks by ear.**
- **One sound table.** Every sound is one entry: its name, its source (a code recipe or a sound file), its home note, its volume, its loudness step. Swapping a sound is changing that entry. For a file, the system tunes it to the key, trims it so its start lands on the tick and sets its loudness. The build step joins sound files into the game, because a game opened by double-click cannot load them from the folder.
- **A simple background tune, made in code (TRY).** Quiet, slow, in the same key and tempo, following the same chord changes, so the playing sits on top of it like a melody over a band. Its own switch, its own volume; it must never fight the sounds of play. It is a stand-in for the real soundtrack.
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
| A kitten moving in | an entrance that makes you smile |
| A jackpot | the peak: fanfare, lights, a fountain of fruit |

- Comfort: camera shake only for jackpots and big moments, small and short. No full-screen flashes. Nothing ever blocks movement.
- **Only the juice the heart needs is built now**: movement, weight, timing, clear feedback, the sounds above. Extra decoration, richer effects, new art and the real soundtrack come after the run.

---

# Part 4 — A computer game

*In short: A wide screen, keyboard and controller, no phone buttons, almost no words, and a test menu for Phoenix.*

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

A small pause menu: continue, sound volume, fullscreen, start again (with a confirmation), the controls in one line, and the test menu. The game pauses while it is open.

## 4.5 The test menu

Phoenix tunes the game by playing with it. Give him a panel (opened by the ` key under Esc, and from the pause menu) with the settings that matter, not every number. It sits at the side, the game keeps running behind it, and it can stay open while he plays.

- **Switches** for every TRY feature: sticky reels, golden fruit, Giant Fruit, the pot, the dramatic third reel, the Lever Cat's call, sleepy cats, the special customer, customers following the stand, special pads two out of three, coins flying straight to the player, the chord changes, the background tune. And, off at the start, the two experiments of 2.17. A switch can be flipped at any time; what already exists plays out (the pot still tips, a waiting giant can still be sold, locked vines get their spin).
- **Sliders**: walking speed, carry size, pickup reach, spin length, pair and jackpot chance, pot size, how often the Lever Cat calls, one multiplier for all pad prices, one for all house prices, how often customers come, how much a golden fruit is worth, the tempo (in steps per tick; it also changes spin lengths).
- **Buttons**: add coins; let the bot play; game speed ×1 ×2 ×4 ×8 (above ×2 the sound is off); make the next spin a pair with vines or a jackpot of a chosen rarity; fill the pot; call the special customer; choose which two kittens apply next; shuffle the draw or use the first-game order; start again; back to defaults.
- **Sound board**: every sound on a button; each climbing run; three recorded scenes (the first minute, minute ten, the busiest moment) that play without playing the game; a switch between the sound characters; volume sliders for my sounds, kittens and customers, the tree, coins.
- **A read-out**: time played, coins per minute, and what holds income back right now (growing, carrying or selling).
- Changed settings are remembered and can be copied as text, so Phoenix can tell the team what felt best. While any setting differs from the default, a small mark in the corner says so. The bot tests always use the defaults.

## 4.6 Saving

- The game saves by itself and continues where you stopped. A save is the whole state of the game exactly as it is between two steps, with the place of the random generator, so a loaded game goes on exactly as it would have.
- Starting again wipes the save but keeps the test-menu settings. A broken or older save quietly starts a new game. A bot run never touches the real save.
- Saving is built late (stage 6). If it costs much, leave it out of this run and say so.
- **Two small facts are always remembered**, apart from the save, also after "start again" and also if saving is left out: whether a house has ever been finished, and the best time. Until a house has been finished once, every new game uses the fixed first-game order of kittens and special pads. After that, "a new yard" and "start again" both shuffle.

## 4.7 The road to Steam

Not part of this run, but do not block it. The game goes onto Steam inside a desktop shell that turns it into a normal program. Electron is the planned shell: it carries its own Chrome, so the game looks and sounds the same on every computer, and ready-made tools connect it to Steam. So in this run: test in Chrome; no web server and no network; saving and fullscreen go through one small piece of code that the shell can replace later.

---

# Part 5 — Building it

*In short: 2D drawn in code; strict technical rules; a bot tunes the numbers; eight stages, with a stop for Phoenix after each of the first three.*

## 5.1 What "done" means for this run

The heart of Part 2, with the feel of Part 3, as a computer game as in Part 4: playable from the first apple to the finished house, tuned to about 20 minutes for a person, with a second game that is not the first one again (another draw), tested, and handed back with notes. Then stop. Do not keep adding.

## 5.2 The look

- **Decided: 2D.** 
- The yard is seen from above at an angle: the ground from above, while things that stand (tree, stand, house, characters) face the viewer and are sorted by depth. Height is drawn as a shift upward on the screen.
- One canvas, drawn in code. No 3D library.
- **Thickness is drawn, not modeled.** A coin shows its edge; fruit is shaded round, with a highlight; pads look like raised buttons. Everything that moves has a soft shadow on the ground, and a thing in the air has its shadow below it.
- Flat, warm colors, a darker outline around things you can use, one light direction for the whole yard.
- **Concept art** (`docs/concept/`): at most six pictures, each with one line from Phoenix on what to take from it. It shows mood, colors and shapes and never adds anything to the game: where a picture and this document disagree about what exists, this document wins. A rough likeness is enough. With "none for this run", the style sheet is made from the lines above alone.
- **One person reads the pictures** and, in stage 1, makes a short style sheet (colors as numbers, outline, light, proportions) and one style file in code that every drawing uses. Everybody else follows the style sheet. Many hands then draw one look, and a later change of style is a change in one place.
- Do not spend the run on art beyond what the heart needs: clear shapes, weight, readable fruit, adorable kittens.

## 5.3 Technical rules (firm)

- **Rules and picture are separate.** One part holds all rules and the whole state of the game as plain data. It never touches the screen, the sound, the clock or a random source of its own. It takes the movement input and a seeded random generator, moves forward in fixed steps of 1/60 second, and reports what happened as a list of events. Drawing and sound turn events into pictures and sounds and never change the state.
- **The same speed on every screen.** 60 rule steps per second of real time on 60, 120, 144 and 240 Hz monitors. The picture is drawn at the monitor's own rate and smoothed between steps. Never one rule step per picture.
- **The beat lives in the rules.** A tick is a step number that divides by 8. Anything that lands (a fruit on a head or in a box, a coin, a reel stop, a pop) is reported when its movement starts, with the step on which it will land. The sound system books each sound for that step ahead of time; it never plays a rhythmic sound "now" from the drawing loop.
- **The picture can be rebuilt from the state alone** at any moment (after loading, a restart, fast-forward). No events are replayed.
- **The rules run without a browser**, in Node with no downloaded packages, so a bot plays a whole game in about a second and hundreds for a test.
- **Every number lives in one config.** Numbers only one piece uses (particle counts, sound recipes) live in that piece's own file.
- **Nothing is lost or doubled.** Every fruit is on the tree, on the ground, on a head, in the pot, in the stand, in a customer's basket or sold. Every coin is on the tray, in the balance, in a pad, in the house or spent. Something in flight counts in the place it left until it lands. The Giant Fruit is one object with a coin value. A check for this can run after every step.
- **Same seed and same input, same game.** Picture and sound use their own random source.
- **Opening the game.** Double-click `index.html`: no server, no internet, no install, no network use while it runs. The code is JavaScript. Browsers refuse code modules from a double-clicked file, so a small build step joins the code into one page that needs no other file; `builds/stage-N.html` (5.6) is a copy of that page. The double-click start is checked at the end of stage 1.
- **Speed.** No dropped pictures in the busiest moment. Fruit on the ground (the ground limit, plus room for one full harvest and one pot), coin objects, particles and customers all have a limit. Late-game richness comes from full limits and faster flow, not from endless objects.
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
- Tall stacks covered the reels when a kitten walked past the tree. Keeping only the player beside the trunk is not enough. (Phoenix does not mind much; do not spend long on it.)
- The stand stood empty because customers came as fast at the start as at the end. Buying order did not matter because carrying alone held income back all game. The bot stood still at the lever, on pads and at the coin tray.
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

Nobody can feel a 20-minute economy by thinking. A bot plays it, with the same input as a player.

**The bot** does the first of these that applies:

1. answer a Lever Cat call;
2. fetch a Giant Fruit;
3. if balance plus tray cover the rest of the cheapest open pad, bed or house part: collect, walk there and stand until it is bought;
4. deliver when the stack is full or no fruit is left on the ground;
5. pull the lever when the tree is ready and no Lever Cat is hired;
6. pick up the nearest fruit.

Of two kittens it takes one by chance, and of three special pads two by chance, so that many games cover every draw. It plays many seeds and prints when each moment of 2.16 happened.

**Trap bots** only have to finish the house with nothing stuck. They have no time target, except the careless bot (by 27:00, firm, 2.16). If one needs more than twice the normal time, say so: that is a trap for real players.

- The careless bot: the same play, but it lets go of the controls for 30 seconds in every 90 and never answers a call.
- One pours its coins into the nearest pad, not the cheapest. One buys a random open thing. One pours everything into the house first.
- One takes a kitten that moves fruit whenever one applies; one takes the other kind whenever it can.

**Measures**, all as the median over many seeds:

| Measure | How |
|---|---|
| Coins per minute | coins from sales in that minute |
| Busy | the most things in motion at once in that minute (fruit in the air or on a head, the player, kittens, customers; no particles) |
| Longest wait | the longest time between two finished purchases |
| Stand empty | the share of time with no fruit in the boxes |
| What holds income back (sampled every step) | selling, if the stand is more than 60% full; else growing, if fewer than 4 × q fruit lie on the ground; else carrying |

**The test for every pad and every kitten.** Freeze the yard as it is when the bot would buy the thing, and play six minutes with it and six without. Report the change in coins per minute. For things that change the hands and not the income (a bigger basket while the stand is the limit), report what they touch: trips per minute, fruit per trip, time spent waiting. A thing that changes nothing measurable is moved to where it is needed, made stronger, or cut. In the model, Bigger Basket 1 and Oiled Reels 1 failed on income alone at the moment they appear. Look at them first.

**The test for every choice.** Over many games with random draws, compare the games that had a kitten or a special pad with the games that did not. No pick should be worth more than about a minute over the others.

**If the times are off:** first check the walk from tree to stand; then multiply all prices by one factor (in the model, 5% on all prices is about one minute of game length); then move single prices only to remove a long wait with nothing to buy. Never fix pacing by adding waiting.

**Switches.** Prices are tuned with every TRY switch on. Check that the game still works and still ends with each one off. In the model the game gets longer by this much without:

| Golden fruit | Sticky reels | The special customer | The Giant Fruit | The pot |
|---|---|---|---|---|
| about 2:30 | about 1:30 | about 1:30 | about 0:40 | about 0:30 |

If one is removed for good, lower all prices to match. Two switches changed almost nothing in the model and are about feel, not length: buying all three special pads of a group, and customers who do not follow the stand.

## 5.6 Stages

Effort is not limited: review everything with fresh eyes and take a second round when it helps. Four rules keep the work safe.

1. **Order.** Finish a stage, leave a playable game, save it, then start the next.
2. **The last good game is never touched.** One copy always exists that passed the tests: `builds/stage-N.html`, one file that opens by double-click, saved in git under the same name. One person makes it, only when the tests are green. All other work happens beside it. If the work stops at any moment, that copy is the game.
3. **Small steps.** A stage is cut into steps one worker can finish in one sitting. Each step ends with: tests green, saved, `STATUS.md` updated (done, in progress, next, known problems). An unfinished feature stays switched off. A new start always begins by reading `STATUS.md`, never by starting over.
4. **Narrow, wide, narrow.** One person first extends the shared agreement. Then at most six people build at the same time, each in files nobody else touches. Then one person joins the work, and fresh reviewers who built none of it play the result. Put extra effort into review, not into more builders. At most two rounds of review and fixing per stage; what is still open goes into `STATUS.md`. Whether it feels right is Phoenix's call, not the team's.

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

- Every stage adds its own switches and sliders to the test menu, teaches the bot the new part, and extends the nothing-lost test.
- **Fresh eyes come three times:** on the shared agreement before anyone builds on it; at the end of every stage, by someone who built none of it and plays the build in a real browser; and the full round in stage 8.
- **Stops.** After stages 1, 2 and 3 the run stops and waits for Phoenix: these are the heart, and his verdict can change everything after them. Stages 4 and 5 leave a build to play but the work goes on. After stage 6 he plays the full game while stages 7 and 8 run.
- **How a stage reaches Phoenix.** The team leaves `builds/stage-N.html` and a note of at most ten lines: what is new, what to try, the keys, what is known to be broken, and the stage's question. Phoenix plays and talks, and pastes the settings text from the test menu. His words are saved in `docs/feedback/stage-N.md` and turned into a short list: fix now, try behind a switch, or save as an idea. The fixes are the first step of the next stage.

## 5.7 How to tell if it is fun

These questions are Phoenix's. The team never answers them for him and never writes down a feeling nobody had. It measures (5.8) and says plainly what it could not judge.

- **One more:** after a spin, a trip, a sale, an upgrade, do I want another?
- **Skip:** if a button could skip this step for the same reward, would I press it? If yes, that step needs work.
- **No upgrades:** is the bare loop pleasant for three minutes?
- **Time:** am I surprised how much time went by?
- **Tolerating:** which part do I look forward to, and which do I only accept?
- **Tomorrow:** after closing the game, do I feel like playing again later?
- **Somebody else's game:** if another person had made this, would I keep playing?

After stages 2 and 6, also a score from 1 to 10 for: anticipation, satisfaction, movement, meaningful choices, progression, variety, pacing, wanting to continue. Below 5 means rethink; 7 and up means protect what works. Change one thing at a time, and try big differences before small ones. When comparing a switch on and off, keep the average income about the same, so the feeling is judged and not the money.

## 5.8 Checks before handing the game back

Report measured numbers, and say plainly what failed. Checks that can already run, run at the end of every stage.

1. **The bot test**: the firm rows of both tables in 2.16 are met by the middle game and the others are reported; the test for every pad and kitten and the test for every choice (5.5) are printed in full; every trap bot finishes; nothing lost or doubled; same seed same game; every switch on and off.
2. **A clean run**: a full bot game in a real browser, start to finished house, with no errors and no network requests. Also started once by a real double-click.
3. **Screens**: pictures at 0:10, 3:00, 10:00 and the ending, at 1920 × 1080, 1280 × 720, 1280 × 800 and an ultrawide size. Each later one is clearly busier. Nothing important is hidden.
4. **The desktop check**, measured on those pictures: the working things reach into the left and the right quarter of the screen; the display in the corners covers less than 2% of the screen, and no button of the display or the menus is larger than about 40 pixels (pads do not count); no joystick or touch button is visible; at 1280 × 720 no text is under 14 pixels and no fruit under 24.
5. **Fruit sheet**: all sixteen fruits at the size they have at 1920 × 1080, each one nameable, also in black and white.
6. **Keyboard-only walkthrough**: the first spin, sale and upgrade are reached, and the guide marker leads the way.
7. **Growth**: the two targets of 2.16 (coins per minute at least fifty times, the yard at least five times as busy).
8. **Speed** with every limit full: no dropped pictures at the monitor's rate, and the same game speed at 60 and at 120 Hz or more, measured in a visible window.
9. **Rough handling**: resize, hide and show, lose focus with a key held, restart during a jackpot, mute; save and load at many moments, also in the middle of paying, with vines locked, with a giant waiting, with a cat calling, with two kittens applying and with a special pad half paid.
10. **Sound, measured**, with tools built in stage 2: every landing event is on its grid; a few seconds of real game events are rendered without speakers and every sound starts on its tick; every pitched sound is in the scale; loudness follows the four steps; the busiest ten seconds do not distort, and the last minute is not much louder than the first. Also a picture of ten seconds of early, middle and late game (time from left to right, tick lines, one row per kind of sound), so people who cannot hear can see whether it is a rhythm or a mess.
11. **Sleepy cats**: after a minute without movement the yard goes to sleep, and income stops once the stand is empty; one step wakes it.
12. **Controls**: keyboard and controller both work, in the yard, the menu and the end card; every pad can be read with the mouse and without it.
13. **Two games**: two full bot games with different draws, side by side: which kittens lived there, which special pads were taken, the two finish times, and pictures of both yards at minute 15. They must look like two different yards.

Hand back: the game, its source and tests, and `NOTES.md` on one page: how to run it, the keys, the test menu, the measured results, what was decided differently from this document and why, known problems, and the five numbers most worth playing with.

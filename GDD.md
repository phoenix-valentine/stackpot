# Fruit Tree Slots — Game Design Document & Prototype Build Brief

## 0. Read First

This document is both the design and the build brief.

- **Part A** is the vision: why the game exists and what every decision must serve.
- **Part B** is the prototype, decided rule by rule: build exactly this.
- **Part C** is how to build it, check it and hand it back.
- **Part D** points to the full game beyond the prototype: context only, do not build it.

If parts disagree, Part B wins.

Working rules:

- The build runs unattended; nobody will answer questions. Where something is unspecified, choose the simplest option that serves the six pillars, note it in `NOTES.md`, and continue.
- Rules here come with reasons. If a rule turns out to work against its own reason, follow the reason and log the deviation (what, why, how to revert).
- Every number is a starting value and lives in one central `CONFIG`. The economy numbers were tuned in an abstract simulation, not in the real game. Retune them only with the procedure in §17, never by feel.
- Deliver a working, playable prototype, not merely a development plan, mockup, or technical explanation.

---

# Part A — Vision

## 1. Game Vision

Create a cozy, highly satisfying incremental game that combines:

- Incremental progression
- Slot machine mechanics
- Fruit harvesting and commerce
- Physical resource transportation
- Worker automation
- Business expansion

The central concept is a magical fruit tree with a slot machine integrated into its trunk. The player spins the machine, harvests fruits, physically carries them to a fruit stand, sells them for gold coins, and reinvests the profits into upgrades and automation.

Combine the anticipation, randomness, jackpots, and audiovisual spectacle of casino slot machines with the exponential growth of incremental games and the charm of cozy farming games.

All slot machine mechanics use fictional in-game rewards. No real-money wagering or paid randomized rewards.

The experience begins with one character, one small tree, and a handful of fruits, eventually escalating into a colorful, chaotic, highly automated fruit-selling empire.

**The defining feature is that incremental progression is physically manifested in the game world rather than primarily represented through menus and numbers.**

## 2. Core Design Pillars

Every design decision should support these six principles.

### 2.1. Simplicity

- Extremely easy to learn and start playing.
- Minimal text, menus, buttons, and tutorials.
- Mechanics communicated through visual cues, animation, and environmental design.
- Movement should be the primary way the player interacts with the world.
- The player should understand what to do within seconds of starting.

### 2.2. Physicality

Everything important should physically exist and move within the game world.

Fruits grow, fall, bounce, accumulate, stack, travel, and sell. Coins appear, scatter, accumulate, and flow into upgrades. Customers arrive, wait, purchase goods, and leave. Cats visibly perform their jobs.

Avoid abstract production systems where resources simply disappear from one number and appear in another.

### 2.3. Satisfaction

Every repeated interaction should feel rewarding, even without progression.

Spinning, harvesting, collecting, stacking, transporting, selling, spending, and upgrading should all be enjoyable through responsive animations, sound effects, particles, and movement.

The core gameplay should be satisfying enough to enjoy before automation or major upgrades are introduced.

### 2.4. Escalation

Create a dramatic contrast between the beginning and end of the game.

Progression should increase not only numbers but also the speed, scale, density, complexity, and spectacle of everything happening on screen.

Start slow and simple. End fast, abundant, chaotic, and spectacular.

### 2.5. Discovery

Regularly introduce new fruits, mechanics, upgrades, visual transformations, and automation systems.

The player should frequently discover something they have not seen or experienced before.

### 2.6. Accessible Depth

The game should be easy to understand but offer opportunities for optimization.

Better decisions should produce better results, without requiring spreadsheets, complicated calculations, or extensive strategic planning.

**Fun and accessibility always take priority over complexity.**

## 3. Ultimate Design Principle

The game should be enjoyable even if the player temporarily ignores progression and simply watches the system operate.

The pleasure should come from both doing things and watching things happen.

Every spin creates activity.
Every fruit has a destination.
Every sale produces a reward.
Every upgrade visibly changes something.
Every new system increases the scale and excitement of the world.

**Start with a single fruit falling from a tree. End with an entire world overflowing with fruits, cats, customers, and gold coins.**

---

# Part B — The Prototype (build exactly this)

## 4. Scope

The prototype is the whole arc of the game, from one falling fruit to a small automated empire, compressed into 10–15 minutes inside one yard. Its purpose is to validate the core gameplay loop, game feel, visual progression, and automation.

**In the prototype**

- One yard: the tree with its three-reel slot machine, the fruit stand, a cat house, and the player.
- All 16 fruits in five rarities (§7).
- 14 upgrade pads with 25 purchases, ending in the Golden Tree finale (§10, §14).
- Up to 4 Hauler Cats, a Lever Cat (this is "automatic spinning") and a Cashier Cat (§11).
- Customers, physical coins, wordless onboarding, synthesized sound, touch and keyboard control.

**Should** (only after everything above passes §17): autosave, reduced-motion support, haptics (§16).

**Won't** (not even with time left): anything from Part D or `GDD-full-game-notes.md`; background music; menus, settings screens or tutorial text; offline earnings; pressure mechanics (§12, Cozy rules); any network request.

## 5. Core Gameplay Loop

1. Approach the fruit tree.
2. Automatically pull the slot machine lever.
3. Watch the reels spin and reveal fruit combinations.
4. Fruits rapidly grow on the branches and fall onto the ground.
5. Walk over fruits to collect them.
6. Fruits visibly stack above the player's head.
7. Carry the fruits to the fruit stand.
8. Automatically unload them into boxes.
9. Customers purchase the fruit and pay with gold coins.
10. Collect the coins.
11. Spend coins at physical upgrade pads.
12. Repeat with greater speed, rewards, capacity, and automation.

**Spin → Harvest → Collect → Transport → Sell → Upgrade → Automate → Expand**

Each stage should naturally lead to the next, creating a continuous flow of activity without unnecessary interruptions.

## 6. Fruit Tree & Slot Machine

The fruit tree is the visual and mechanical centerpiece of the game.

### Activation

A three-reel slot machine is physically integrated into the tree trunk, with a visible lever on its side. The reels show one row of three symbols and face the camera.

Standing on the **spin spot** (a marked ring beside the lever) automatically pulls the lever and initiates a spin. Remaining on the spot starts the next spin as soon as the current cycle ends. Leaving the spot never cancels a spin. Only one spin runs at a time.

No separate interaction button is required.

### Slot Machine Mechanics

Every spin produces fruits. There are no completely losing spins or required coin wagers.

| Result | Reward |
|---|---|
| Three different fruits | Standard harvest |
| Two matching fruits | Bonus harvest |
| Three matching fruits | Jackpot harvest |

Every displayed fruit symbol should correspond to an actual fruit reward.

**Spin resolution.** The result is rolled once, at the lever pull; the reels only animate toward it.

1. Roll the outcome: Jackpot 5%, Pair 30%, Standard 65% (after the Lucky Clover upgrade: 12% / 40% / 48%).
2. Pick each fruit: choose a rarity by weight among the unlocked rarities (Common 60, Uncommon 25, Rare 12, Epic 6, Legendary 3), then a random unlocked fruit of that rarity. Jackpot is one fruit three times. Pair is one fruit twice plus a different fruit on a random reel. Standard is three different fruits.

Reason: with three independent reels, every new fruit would make matches rarer (jackpots would fall from 1 in 9 with 3 fruits to 1 in 256 with 16). Rolling the outcome first keeps the odds the same however many fruits are unlocked.

**Payout.** Fruit per displayed symbol = `q` × match multiplier, where `q` is 1 at the start (raised by Bushier Tree) and the multiplier is 1 for a single symbol, 2 for each symbol of a pair, 4 for each symbol of a triple:

- Apple + Pear + Orange = 3 fruits.
- Apple + Apple + Pear = 4 apples and 1 pear.
- Apple + Apple + Apple = 12 apples.

Higher-rarity fruits are worth more, while matching combinations increase harvest quantity. Fruit rarity, match odds, match multipliers, spin speed and `q` are separate `CONFIG` variables; no upgrade changes more than one of them.

**Scripted moments** (the only exceptions to the random roll):

- Spin 1 is always a Pair, so the first harvest shows that matching gives more.
- If no Jackpot has happened yet, spin 12 is a Jackpot.
- The first spin after each New Fruits purchase is a Pair of a fruit from the new rarity.

### Spin Cycle & Back-Pressure

- A spin cycle runs from the lever pull until the tree is ready again: 3.0 s at the start, down to 1.5 s (Oiled Reels). It covers lever, reels, fruit growing and fruit detaching. The tree does not wait for fruit to stop bouncing.
- Spins are free. Production is limited only by cycle time, by someone working the lever, and by the ground cap.
- **Ground cap.** While more than 40 fruits lie on the ground (+30 per Bushier Tree level), the tree starts no new spin: the lever droops and ripe fruit waits on the branches (decoration only: not counted, never dropped). A harvest already started always drops in full, so the ground may hold the cap plus one harvest. This is the visible sign that transport is the bottleneck, and it bounds the number of objects.
- Nothing is ever deleted to make room. Fruit never rots or despawns. Each stage pushes back on the one before: full stand → carriers wait with their stacks → fruit stays on the ground → the tree pauses.

### Harvest Animation

After the reels resolve:

1. Corresponding fruits rapidly grow on the tree.
2. The branches shake.
3. Fruits detach and fall.
4. Fruits bounce and settle on the ground.

Large rewards should create increasingly spectacular fruit showers.

When the reels resolve, each symbol sends a quick spark up to the branch where its fruit grows, so the link between symbols and fruit is visible.

### Jackpot Experience

Jackpots should feel dramatically different from ordinary harvests through:

- Brief anticipation before the final reel stops
- Distinctive sounds and musical accents
- Tree shaking and visual effects
- Fruit explosions and showers
- Increasingly impressive reward quantities

Keep ordinary spins fast enough to remain enjoyable after hundreds of repetitions.

Staging:

- **Tease.** Whenever reels 1 and 2 show the same fruit (every Jackpot and a third of Pairs), reel 3 spins about 0.6 s longer, visibly slowing, with a rising tone. A miss ends with a soft downward slide, never a buzzer. Never play the tease only on Jackpots: that would give the result away. The tease never lengthens the spin cycle: its time comes out of the fruit-growing beat, and the fruit may still be falling when the next spin starts.
- **Pair.** The two matching reels pulse together with a two-note chime and a bigger branch shake.
- **Jackpot** (about 3 s; the player keeps full control): a 60 ms freeze on the last stop, all reels pulse while lights chase around the trunk, fanfare, the tree squashes and stretches with one camera shake, then fruit bursts out in three waves as a fountain, higher and wider than a normal fall, with leaf confetti. Higher rarity adds more particles and a second fanfare phrase. If Jackpots land less than 4 s apart, play a 0.6 s short version.
- Celebrations never block movement, collection or the next spin.

## 7. Fruits

Fruits are both physical resources and recognizable slot machine symbols.

### Roster

| Rarity | Color | Coin value | Fruits | Unlocked |
|---|---|---|---|---|
| Common | Gray | 1 | Apple, Pear, Orange, Plum, Lemon | Apple, Pear, Orange from the start; Plum joins at spin 8, Lemon at spin 20 |
| Uncommon | Green | 3 | Peach, Mango, Avocado | New Fruits 1 |
| Rare | Blue | 8 | Pomegranate, Persimmon, Fig | New Fruits 2 |
| Epic | Purple | 20 | Starfruit, Mangosteen, Sugar Apple | New Fruits 3 |
| Legendary | Gold | 50 | Durian, Jackfruit | New Fruits 4 |

In the prototype, rarity changes only coin value, how often a fruit appears, and the strength of its audiovisual feedback; Legendary fruits are also drawn larger (below).

### Visual Identity

- Apple — red, rounded
- Pear — light green, teardrop-shaped
- Orange — bright orange, spherical
- Plum — deep purple, oval
- Lemon — bright yellow, pointed oval
- Peach — pink-orange, visible crease
- Mango — golden yellow, asymmetrical
- Avocado — dark green, textured
- Pomegranate — crimson, distinctive crown
- Persimmon — orange, large green calyx
- Fig — purple, bulb-shaped
- Starfruit — yellow, angular ridges
- Mangosteen — dark purple, green crown
- Sugar Apple — light green, segmented surface
- Durian — yellow-green, sharp spikes
- Jackfruit — green, large elongated body

Prioritize visual distinctions in color, shape, silhouette, and texture. Most fruits should be reasonably similar in size to support believable physical stacking; the two Legendary fruits are drawn 1.3× larger.

Preserve the natural appearance of fruits. Communicate rarity through outlines, backgrounds, particles, sounds, and glow effects rather than recoloring the fruits themselves. Rarity must never rest on color alone: reel frames and the discovery pop show 0–4 pips; on the ground and in stacks Rare fruit twinkle, Epic add a halo, Legendary add orbiting motes.

### Discovery

Unlocking a new fruit should feel like discovering something exciting, not merely obtaining a new numerical multiplier. The first time each fruit is harvested, a large copy pops above the tree for about 1.2 s with rays, its rarity pips and a chime. The game does not pause.

## 8. Collecting & Carrying

The player physically moves around a compact environment. Movement is the only input (§15).

### Collection

Walking near fruits automatically collects them.

Collected fruits fly toward the player and form a visible vertical stack above their head.

The stack should:

- Grow with every collected fruit.
- Preserve recognizable fruit shapes and colors.
- Sway and bounce during movement.
- Become increasingly impressive as carrying capacity increases.

When carrying capacity is reached, remaining fruits stay on the ground.

Rules:

- A fruit can be picked up from its first ground contact. Fruit within the pickup radius (1.2 u) hop onto the stack one at a time, nearest first, one every 0.12 s, each with a pop whose pitch rises along the streak.
- The stack is a chain: every fruit follows the one below it with a slight delay, so the tower leans back while running, whips on turns and settles with a wobble. Spacing tightens as the stack grows so that it is never taller than about 4 u. Above about 12 fruits heavy overlap is intended: the stack reads as a striped tower with only the top fruit whole.
- Capacity cue: a ring at the player's feet fills as the stack grows; when full it turns solid and the stack does one bump.
- Fruit lands across the drop area in front of the tree. The spin spot is at its edge, so a little fruit lands within reach but most needs a short walk: standing still never collects everything.

### Transportation

Walking into the fruit stand's delivery zone automatically unloads the player's fruits.

Fruits physically travel from the stack into the stand's boxes.

Unloading should be fast, rhythmic, and visually satisfying: one fruit every 0.10 s from the top of the stack, each arcing into a box, only while the stand has room. What does not fit stays on the head, and unloading resumes by itself when room appears.

This is the stack-and-carry mechanic of arcade-idle mobile games (as seen in advertisements for games such as Whiteout Survival).

Avoid unnecessary clicking, inventory screens, or manual item management.

## 9. Fruit Stand, Customers & Coins

The fruit stand converts harvested fruits into gold coins.

### Sales Process

1. The player or a helper delivers fruits.
2. Fruits visibly accumulate inside boxes.
3. Customers arrive and form queues.
4. Customers purchase available fruit.
5. Customers receive their goods and leave.
6. Physical gold coins appear.
7. Coins are collected and added to the player's balance.

Different fruits generate different monetary rewards.

Customers should behave as visible participants in the economy rather than abstract timers.

If no fruit is available, customers wait. If the stand is full, additional deliveries wait until space becomes available.

### Stand & Customer Rules

- Storage is one shared stock for all fruit types (15 at the start), drawn as boxes filling up with the actual fruits. Fruit is sold oldest first.
- A customer walks in from the road for each counter every 2.8 s (±20%) and joins that counter's queue. At most 4 wait per counter; while a queue is full, no new customer comes to it. Walking-in time must not slow the arrival rate. One customer is already waiting when the game starts.
- The customer at the counter takes up to one basket (4 fruits at the start) of whatever is in stock, each fruit hopping into their basket. Service takes 1.0 s per customer whatever the basket size. With no stock they wait.
- On leaving they pay the summed value of their fruit and walk off with it.
- Sales capacity = counters × basket ÷ interval, about 1.4 fruits per second at the start. This is deliberately more than one player can deliver by hand, so the first upgrades and the first cat are felt immediately.
- Sales grow through three things only: customer interval (Signboard), basket and storage together (Bigger Stand), and counters (Second Counter). Reason: storage alone is only a buffer; in simulation a storage-only upgrade changed nothing.

The player should be able to see the difference between a struggling business and a successful one. Struggling means quiet, not unhappy: empty boxes and a few customers waiting with fruit thought-bubbles. Successful means full boxes, customers streaming through with full baskets, and a gleaming pile of coins.

### Gold Coins

Gold coins are a major part of the game's visual identity.

They should physically appear, bounce, accumulate, and fly toward the player when collected.

As income increases, isolated coins become increasingly impressive streams of gold.

The currency balance must remain accurate regardless of how many visual coin objects are displayed.

Rules:

- All amounts are integers. Each sale pops 1–5 coin objects over the counter onto the **coin mat** beside the stand, on the player's side. Their values add up exactly to the sale.
- At most 60 coin objects lie on the mat. Beyond that, new income is added to existing objects, which grow in look: coin, coin stack, coin sack.
- Coins never expire. Their value joins the balance only when they are collected: walking onto the mat pulls the whole pile to the player in under a second.
- Before the Cashier Cat is hired, only the player collects coins.

## 10. Upgrade Pads

Upgrades are purchased through physical pads located throughout the environment.

The player walks onto an upgrade pad and gold coins visibly flow from their balance into it.

Once the required amount is paid, the upgrade activates and physically transforms the relevant object or system.

### Upgrade Pad Design

Each pad should communicate:

- What it upgrades
- How much it costs
- Whether it is affordable
- Whether the upgrade has been completed

Use recognizable icons, simple visual previews, colors, numbers, and progress indicators rather than descriptive text.

Prevent accidental purchases by requiring the player to remain on the pad briefly.

### Pad Rules

- **Placement.** Each pad sits in its zone, beside the thing it changes (Tree, Player, Cats, Stand), never in the drop area or on the straight path between tree and stand.
- **Order.** Purchases open in the order of the table below. Until the first purchase only pad 1 is open; after that the 3 lowest-numbered unbought purchases are open at once, and buying one opens the next. A pad sells its levels in order: a level whose previous level is still unbought does not count among the 3, and the next purchase in the order opens instead. The Golden Tree opens only when the other 24 are bought. Reason: the player chooses by bottleneck among a few pads and never faces a wall of choices.
- A pad pops out of the ground with a bounce and a sound when it opens. A pad whose next level is not open yet sinks away with a check mark and rises again later.
- **Reading a pad.** Icon, price, and a ring showing balance ÷ price. Affordable: bright and gently bouncing. Not affordable: dimmed and still. Never by color alone.
- **Paying is all-or-nothing.** Standing on an affordable pad fills a dwell ring for 0.4 s; stepping off cancels and nothing is spent. Then the price leaves the balance, coins stream from the player into the pad for about 0.8 s (the same for every price) and the upgrade happens. To buy the next level the player steps off and on again. Reason: no accidental drain and no coins stranded across half-paid pads.
- **No traps.** Costs never decrease along the order, so the cheapest open pad is always a sound buy. Every pad raises income or visibly automates a chore. Poor optimization should result in slower progress, not irreversible mistakes or lost progress.

### The 14 Pads

| Pad | Zone | Effect per level | What visibly changes |
|---|---|---|---|
| Bigger Basket | Player | stack 6 → 12 → 24 | bigger basket, taller stack |
| Speedy Boots | Player | tree-to-stand walk 2.5 s → 2.0 s | boots, dust puffs |
| Oiled Reels | Tree | spin cycle 3.0 → 2.4 → 1.9 → 1.5 s | faster lever and reels, shinier machine |
| New Fruits | Tree | unlocks Uncommon, Rare, Epic, Legendary | a new blossoming branch, new reel symbols |
| Bushier Tree | Tree | `q` 1 → 2 → 3; ground cap 40 → 70 → 100 | the tree grows one size, wider drop area |
| Lucky Clover | Tree | Jackpot 5% → 12%, Pair 30% → 40% | clover and chasing lights on the machine |
| Lever Cat | Tree | a cat pulls the lever nonstop | cat on a stool at the lever |
| Golden Tree | Tree | finale (§14) | the tree turns gold |
| Hauler Cat | Cats | +1 hauler, up to 4 | a cat walks out of the cat house |
| Cat Backpacks | Cats | all haulers: stack 4 → 10, walk 3.5 s → 2.8 s | backpacks on every hauler |
| Signboard | Stand | customer interval 2.8 s → 1.8 s | sign and bunting, busier road |
| Bigger Stand | Stand | storage 15 → 40 → 100, basket 4 → 7 → 10 | wider stand, more boxes, bigger baskets |
| Cashier Cat | Stand | a cat collects the coin mat every 3 s | cat at the till |
| Second Counter | Stand | second counter with its own queue and arrivals | a second counter |

### Purchase Order & Starting Costs

| # | Purchase | Cost | | # | Purchase | Cost |
|---|---|---|---|---|---|---|
| 1 | Bigger Basket 1 | 15 | | 14 | Hauler Cat 3 | 175 |
| 2 | Oiled Reels 1 | 18 | | 15 | Cashier Cat | 190 |
| 3 | New Fruits 1 | 25 | | 16 | New Fruits 3 | 210 |
| 4 | Hauler Cat 1 | 50 | | 17 | Cat Backpacks | 250 |
| 5 | Bushier Tree 1 | 50 | | 18 | Bigger Stand 2 | 300 |
| 6 | Signboard | 70 | | 19 | Lucky Clover | 340 |
| 7 | Speedy Boots | 75 | | 20 | Bushier Tree 2 | 380 |
| 8 | Lever Cat | 100 | | 21 | New Fruits 4 | 440 |
| 9 | Hauler Cat 2 | 100 | | 22 | Hauler Cat 4 | 500 |
| 10 | Bigger Stand 1 | 100 | | 23 | Second Counter | 560 |
| 11 | New Fruits 2 | 110 | | 24 | Oiled Reels 3 | 600 |
| 12 | Bigger Basket 2 | 130 | | 25 | Golden Tree | 1200 |
| 13 | Oiled Reels 2 | 150 | | | | |

25 purchases, 6,138 coins in total. Every upgrade should have a noticeable impact, and important upgrades should visually transform the world. Prefer one exciting upgrade over ten nearly identical statistical improvements.

## 11. Cat Helpers

Cats are the player's primary workers and a major source of charm and personality.

Initially, the player performs all tasks manually.

After hiring a Hauler Cat, it automatically:

1. Searches for available fruits.
2. Approaches and collects them.
3. Stacks fruits above its head.
4. Travels to the fruit stand.
5. Unloads the fruits.
6. Returns to collect more.

Cats must physically perform their tasks rather than generate abstract passive income.

Their behavior should remain visually understandable, including when they are collecting, transporting, unloading, waiting, or unable to find work.

Cats should distribute themselves efficiently instead of constantly competing for the same fruit.

### Cat Rules

- **Hauler Cat.** Stack 4; walks tree to stand in 3.5 s (the player: 2.5 s); picks up and unloads one fruit every 0.15 s. It claims the nearest landed fruit nobody has claimed, picks it up, claims the next, until its stack is full or nothing is left; then it delivers and repeats. One fruit can be claimed by one cat only. The player claims nothing and may take any fruit; a cat whose fruit is gone claims another.
- **Idle states.** Nothing to carry: the cat naps near the tree ("zzz") until fruit lands. Stand full: it waits at the delivery zone with its stack.
- **Lever Cat.** Sits at the lever and pulls it whenever the tree is ready. A spin's speed is fixed at its lever pull: if the player is on the spin spot at that moment it runs at the current cycle; otherwise the cat pulls and every beat is stretched 1.5× (a slow, lazy pull and slower reels). Reason: the player's own pull stays worth +50% harvest. There is no invisible timer and no toggle.
- **Cashier Cat.** Every 3 s it sweeps the coin mat into the balance.
- Each cat arrives with a playful introduction: it walks out of the cat house to its post. Cats differ in coat color.
- Characters never block each other: the player, cats and customers pass through one another. Only the trunk and the stand are solid.

### Automation Philosophy

Automation should gradually replace repetitive manual labor and shift the player's role from worker to business owner.

The progression should feel like:

- Initially, the player does everything.
- Later, the player and cats work together.
- Eventually, the player manages and expands a largely automated system.

The player remains useful to the end: paying pads, pulling the lever in person for faster spins, and out-carrying any cat with the biggest stack.

## 12. World, Camera & First Minute

### Layout

Three-quarter top-down view: the ground is seen from above, objects and characters face the camera and are sorted by depth. Height is drawn as an upward offset and is used for falling fruit, bounces, stacks and coin arcs. Unit: 1 u = the player's width.

The environment should be compact and immediately readable, organized to minimize unnecessary walking. One yard of 12 × 12 u plus a road strip 2 u deep along which the queues run, the same in portrait and landscape:

```
   +--------------------------------------------+
   |  [cat house]       ( TREE CANOPY )         |
   |  cat pads         [reel|reel|reel]==lever  |
   |  tree pads            trunk      (o) spin spot
   |           .  .  .  drop area  .  .  .      |
   |           .  .  .  .  .  .  .  .  .        |   player pads
   |                                            |
   |  stand pads   [   delivery zone   ]  (coin mat)
   |               [====== STAND ======]        |
   +--- road: customers arrive, queue south of the stand, leave ---+
```

- The spin spot is beside the trunk, so the player and their stack never cover the reels.
- The economy depends on walking time: spin spot to delivery zone takes 2.5 s at starting speed (about 7 u at 2.8 u/s), and a detour to a pad about 1.5 s each way (about 4 u).
- The player and cats work north of the stand; customers exist only south of it.
- The yard does not grow. Expansion happens inside it: the tree grows, the stand widens, cats and customers multiply. Reason: every bottleneck stays visible at once.

The player should easily recognize where fruits are produced, collected and delivered, where coins are earned and where upgrades are purchased.

### Camera

Zoom so the yard plus road (12 × 14 u) fits the screen in either orientation; extra screen shows more scenery. In portrait keep the bottom 20% of the screen as plain ground (thumb zone). Only if the yard would fall below 26 CSS px per u, hold that zoom and follow the player smoothly, clamped to that rectangle.

### First Minute (wordless onboarding)

- No title screen, menu or instruction text: the game is live on load. The player starts between tree and stand, facing the tree. One customer already waits at the empty stand with a fruit thought-bubble. No pads exist yet.
- Move hint: after 2 s without input, an animated ghost thumb dragging appears near the player; where `matchMedia('(pointer: fine)')` matches, arrow-key glyphs are shown beside it. It leaves after half a second of movement.
- Guide marker, exactly one at a time: a bouncing arrow over the next target with a pulsing ground ring. Target, first match wins: carrying fruit while the stack is full or no fruit lies on the ground → delivery zone; coins on the mat → coin mat; an affordable pad → that pad; fruit on the ground → the drop area; otherwise → spin spot. It stays on until the first upgrade is bought, then returns only after 8 s without a pickup, delivery, coin collection or purchase, and never once the first cat is hired. Separately, for the whole game, each newly opened pad pulses its own ground ring for 3 s.
- The first pad (Bigger Basket) pops up when the first coins are collected.

### Cozy Rules

- No fail state, no countdowns, no patience meters, no penalties. Nothing is ever lost.
- Customers never get angry and never leave without fruit. With no stock they wait contentedly showing a fruit thought-bubble.
- Every blocked state has a calm, visible idle: a full tree holds ripe fruit on its branches, carriers wait beside a full stand, idle cats nap.

### Reading Bottlenecks

Create depth naturally through the interaction of simple systems. The economy consists of four production stages, **Harvesting → Transportation → Storage → Sales**. Each has its own capacity and speed, and improving one reveals the limits of another. The player should understand what to upgrade simply by observing the world.

| Visible problem | Solution |
|---|---|
| Fruits accumulate beneath the tree; the tree pauses | Improve transportation or hire cats |
| Cats wait for fruits | Upgrade fruit production |
| Carrying stacks fill too quickly | Increase carrying capacity |
| Fruit stand is overflowing, carriers wait to unload | Signboard, Bigger Stand, Second Counter |
| Customers wait at an empty stand | Produce and deliver more |

These bottlenecks create meaningful decisions without requiring complicated interfaces. A thoughtful player should progress faster by identifying bottlenecks, prioritizing effective upgrades, balancing production and sales, combining complementary upgrades, choosing when to invest in automation, and using active gameplay efficiently. Avoid punishing casual players for imperfect decisions.

## 13. Game Feel, Sound & Look

Treat game feel as a core mechanic, not decorative polish.

Use responsive animations, squash and stretch, anticipation, momentum, particles, sound layering, and rhythmic feedback.

| Interaction | Desired feedback |
|---|---|
| Pulling the lever | Mechanical click and satisfying movement |
| Spinning reels | Rhythmic mechanical sounds and sequential stops |
| Growing fruits | Rapid expansion and playful popping sounds |
| Falling fruits | Natural arcs, bouncing, and soft impacts |
| Collecting fruits | Quick magnetic movement and ascending sounds |
| Carrying fruits | Swaying and bouncing stacks |
| Unloading fruits | Rapid, rhythmic transfers into boxes |
| Completing sales | Coin bursts and metallic chimes |
| Collecting coins | Flowing streams and satisfying counting sounds |
| Purchasing upgrades | Coin absorption, transformation, and celebratory effects |
| Hiring cats | Playful introduction animation |
| Winning jackpots | Distinctive fanfare and spectacular fruit showers |

Feedback should escalate alongside progression.

Use increasingly impressive effects for increasingly impressive accomplishments, while maintaining readability.

Provide audio controls and avoid excessive screen shaking or repetitive, irritating sounds.

### Timing Targets

Beats of the 3.0 s starting spin cycle; with Oiled Reels all beats shrink in proportion.

| Beat | Start | Rule |
|---|---|---|
| Lever | begins within 0.1 s of stepping on the spot; 0.3 s down and spring back | |
| Reel stops | at 0.9 / 1.3 / 1.7 s | each with a clunk and small overshoot; never less than 0.1 s apart |
| Result highlight | 0.2 s | matched symbols pulse together |
| Fruit grows | within 0.6 s | each pops with overshoot, staggered; stagger shrinks for big harvests |
| Fall and bounce | 0.5 s fall, two bounces | may overlap the next spin |
| Tease | +0.6 s on reel 3 | never shorter than 0.35 s; taken from the growing beat, the cycle stays the same |
| Movement | full speed within 0.1 s, stop within 0.08 s | no sliding |
| Coin pickup | whole mat in under 1 s | staggered stream |
| Upgrade bought | 0.25 s pop, 0.6 s transformation | |

No animation ever blocks movement or collection.

### Sound

All sound is synthesized with the Web Audio API. The builder cannot hear, so follow this recipe.

- One key for everything: C major pentatonic, so overlapping sounds stay musical.
- Collect: a soft 60–90 ms pluck, one scale step higher per fruit, resetting after 0.6 s without a pickup. Unload: the same ladder with a woodblock-like blip, ending in a two-note "done". Coins: a bright bell on a higher ladder.
- Lever: a mechanical click. Reels: a quiet tick per passing symbol, three stop clunks rising in pitch, a rising tone for the tease.
- Fruit: a soft pop when it grows, a soft thud when it lands (at most three per harvest). Sale: a metallic chime.
- Jackpot: the only brass-like sound, a rising arpeggio and held chord of about 1.2 s; everything else ducks while it plays.
- Upgrade: an upward sweep and chord. Cat hired: a two-note pitch-bend "meow".
- Against fatigue: ±3% random pitch on every repeated sound; frequent sounds stay short and soft.
- Against chaos: at most 16 voices; each sound type at most once per 40 ms; extra events are dropped, never queued; sounds caused by cats and customers play quieter than the player's own.
- One mute toggle (speaker icon in the HUD, key M). No background music.

### Comfort

- Camera shake only for Jackpots and major upgrades: at most 6 px and 0.3 s, at most once per 3 s. Ordinary harvests shake the tree, not the camera.
- No full-screen flashes; nothing blinks faster than three times per second.

### Look

The game should feel cozy, colorful, playful, organic, relaxing, juicy, rewarding, energetic and increasingly chaotic.

Combine the charm of a peaceful orchard with the colorful spectacle of a slot machine.

- All art is drawn in code with canvas paths in one cohesive style: flat fills, a darker outline, a soft ground shadow under everything that moves. This is the final look of the prototype, not a placeholder. No emoji or font glyphs as art: they differ per device and most of the roster has none.
- The fruit tree should remain the primary landmark and visual centerpiece.
- Important interactive objects should stand out from decorative elements: gameplay objects are outlined, scenery is not and has lower contrast. The player has a unique silhouette so they are easy to find among cats.
- Fruits, coins, customers, helpers, upgrade pads, and other gameplay objects should remain distinguishable even during late-game chaos. Draw order: ground markings and shadows → ground fruit and coins → depth-sorted bodies (tree, stand, characters) → carried stacks → flying fruit and coins → particles → guide marker → HUD. Effects never cover pads or the HUD.
- Use a minimal HUD containing only essential information: the coin balance (top center in portrait; top left, beside the yard, when the screen is wider than tall, so it never covers the tree), mute and restart (top right). Communicate as much information as possible through the environment itself.
- Text is limited to numbers. Large values are abbreviated (1.2K).

## 14. Pacing & Finale

Targets in game time. The focused column is a player who keeps working sensibly; the careless column idles 35% of the time and buys whatever is cheapest. Both come from the design simulation; a first-time player is slower than the focused column.

| Milestone | Focused | Careless |
|---|---|---|
| Understand how to activate the tree | first 10 s | first 10 s |
| First sale | by 0:15 | by 0:25 |
| First upgrade (Bigger Basket) | 0:35 | 0:50 |
| First Jackpot | by 1:00 | by 1:20 |
| Uncommon fruits | 1:20 | 1:55 |
| First Hauler Cat | 1:50 | 2:45 |
| Lever Cat (automatic spinning) | 4:00 | 5:40 |
| Rare fruits | 5:25 | 7:35 |
| 3 Hauler Cats and the Cashier Cat | 7:05 | 9:40 |
| Epic fruits | 7:30 | 10:10 |
| Legendary fruits | 9:30 | 12:25 |
| Golden Tree (finale) | 11:00 | 14:05 |

Principles:

- Early upgrades should arrive quickly.
- Progression should accelerate as systems improve.
- Upgrade costs should grow alongside income.
- Important milestones should introduce new gameplay.
- Avoid prolonged periods of waiting or repetitive grinding: for a player who keeps working, the longest wait for the next purchase or discovery is about 45 s, and never much more than a minute.
- Expensive upgrades should feel worth saving for.
- Automation should create new opportunities rather than eliminate all meaningful interaction.

### Finale

The Golden Tree is the last purchase and the goal of the prototype. Buying it plays a wordless celebration of about 10 s while the game keeps running:

1. The tree turns gold and grows one more size.
2. A guaranteed mega Jackpot of the most valuable unlocked fruit fountains out, ignoring the ground cap.
3. Cats and customers jump and cheer, and coins fountain from the stand.
4. A small end card slides in with icons and numbers only (time played, fruit sold, coins earned) and two icon buttons: keep playing and restart.

Afterwards the world keeps running with nothing left to buy, so the player can watch the empire work.

---

# Part C — Building & Checking It

## 15. Deliverable & Platform

- **Deliverable: one file, `index.html`,** in the project root, with inline CSS and JavaScript, Canvas 2D only. No libraries, frameworks, WebGL, images, fonts, audio files or network requests. It must work when double-clicked and when uploaded to itch.io as a single HTML file, in current Chrome, Firefox and Safari on phones and computers. Not minified; comments kept; `CONFIG` is the first thing in the script. Include `<link rel="icon" href="data:,">` so the browser requests no favicon.
- **Source.** Write plain script files in `src/` and generate `index.html` with a zero-dependency `node build.js` that inlines them in order. Suggested files: `config.js`, `sim.js`, `render.js`, `audio.js`, `input.js`, `main.js`, `shell.html`. Reason: the rules can run under Node for testing, and several agents can work without editing one file at once. Agree on `config.js`, the state shape and the event list first; after that each agent owns separate files.
- **Phones and computers are equal targets.** Design for a 390 × 844 portrait phone with touch only, then check landscape and desktop.

### Controls

The only gameplay input is one movement vector; everything else is proximity.

- Touch and mouse: a floating joystick. Press anywhere outside the HUD buttons and drag: the base appears under the finger, speed is analog (dead zone 8 px, full speed at 56 px), release stops. Only the first pointer steers. Use Pointer Events with pointer capture; touch and mouse are handled the same way, with no device detection.
- Keyboard: WASD and arrow keys, diagonals normalized.
- Clear held input on blur, tab hide and pointer cancel, so movement can never stick.
- The page never scrolls, zooms, selects text or opens a context menu, and arrow keys and Space never scroll the itch.io page.
- HUD buttons are at least 44 × 44 CSS px and win over the joystick. Restart needs a 1.2 s hold with a filling ring. Never use `alert`, `confirm` or `prompt`.

### Screen

- The canvas fills the window at any size and aspect ratio and re-lays out on every resize and rotation. No fixed resolution, no letterboxing, no "rotate your device" screen.
- Backing store = CSS size × min(devicePixelRatio, 2).
- Minimum sizes on a 360 px wide phone: ground fruit 16 CSS px, any number 13 CSS px. Keep the HUD 12 px from the edges and inside the safe-area insets.

## 16. Technical Rules

Decided here: the platform contract and the rules that make the build checkable. Left to the builder: data structures, particle and tween code, exact sound recipes, HUD drawn in canvas or DOM, joystick look, file names.

### Simulation is separate from presentation

- `sim.js` holds all rules and state as plain data. It never touches the DOM, canvas, audio, timers, the clock or `Math.random`. Its only inputs are the movement vector and a seeded random generator. Each step it reports what happened as events (for example spin started, reel stopped, fruit landed, fruit collected, fruit stored, sale, coins collected, upgrade bought, jackpot); rendering and audio turn events into animation, particles and sound.
- Counts change at the moment of the simulation event. Flights, bursts and particles are cosmetic and may be merged or skipped freely.
- Keep economy values, fruit definitions, probabilities, and upgrade costs centrally configurable for rapid balancing.
- Ensure resources cannot be duplicated, sold twice, or silently lost. Every fruit is in exactly one place: on the tree, on the ground, in a stack, in the stand, or sold. Every coin is on the mat, in the balance, or spent.
- Prevent overlapping spins and conflicting helper actions.

### Game loop

- The simulation advances in fixed steps of 1/60 s from `requestAnimationFrame` with an accumulator: at most 5 steps per frame, the rest of any backlog is dropped. Rendering interpolates between steps, so the game runs at the same speed on 60, 120 and 144 Hz screens.
- All gameplay timing counts simulation steps. No `setTimeout`, `setInterval` or wall-clock time in game rules.
- When the tab is hidden the game pauses and goes silent. On return it continues where it stopped: no catch-up, no offline earnings.

### Performance (60 fps on a mid-range phone in the late game)

- Maintain smooth performance as the number of fruits, coins, and characters increases. The caps are part of the design: ground fruit by the ground cap, coin objects 60, particles 250, customers by the queues. Late-game abundance comes from full caps, faster flow and more valuable objects, not from unlimited object counts.
- Draw every fruit, coin, character and prop once into an offscreen sprite (rebuilt on resize) and stamp it with `drawImage`.
- Never use `shadowBlur`, `ctx.filter` or per-object gradients in the per-frame path: 300 sprites with `shadowBlur` measured 90 ms per frame. Bake glows, outlines and shadows into the sprites.
- Falling fruit uses a faked height with bounce and then sleeps: no physics engine, no fruit-to-fruit collision.
- Pool fruits, coins and particles; no per-frame allocation in hot loops. At the particle cap, reuse the oldest.

### Audio

- Create and resume the single `AudioContext` on the first input, and call `resume()` again on every `pointerup`, `touchend`, `click` and `keydown` while it is not running (a held joystick does not count as a gesture on touch screens; iOS suspends audio after backgrounding).
- Chain: voices → master gain → `DynamicsCompressor` → output. Silence audio while the tab is hidden.

### Debug hooks (always present; harmless in a single-player prototype)

- `window.__game = { state, config, setSpeed(n), advance(seconds), bot(on), grant(coins), stress(on), stats(), check(), audioSelfTest(), reset() }`. URL flags: `?seed=N`, `?speed=N`, `?bot=1`, `?debug=1` (on-screen frame interval and object counts).
- `bot` plays with the same movement input a person has. It heads for the first of these that applies: the cheapest open pad, when the balance covers it; the coin mat, when coins lie there and would make that pad affordable or no pad has opened yet; the delivery zone, when the stack is full; the spin spot, when the tree is ready for a pull; otherwise the nearest ground fruit (if there is none, the spin spot). `advance` runs the simulation with the bot without drawing.
- `check()` asserts the conservation rules and runs every step in debug. `stats()` returns the time of every milestone and purchase, coins per minute and peak object counts.
- Any uncaught error or promise rejection shows a red on-screen banner; the game never fails silently.

### Should: saving, reduced motion, haptics

- Autosave progression to `localStorage` under the single key `fruitTreeSlots.save.v1` every 10 s and when the tab is hidden: balance (coins on the mat are added to it), purchases, unlocked fruits, stand stock, play time, mute. Do not save individual objects or positions; rebuild the world from the purchases. Wrap every storage access in `try/catch` (storage can be blocked inside the itch.io frame); a missing or unreadable save silently starts a new game. Debug runs neither load nor save. Restart wipes the save.
- Honor `prefers-reduced-motion`: no camera shake, half the particles, steady glows.
- Haptics where the browser supports vibration: a short tick on an upgrade, a pattern on a Jackpot; off when muted.

## 17. Verification

The builder cannot feel the game, so it must measure it.

### Headless test: `node test/sim.test.js`

The bot plays the same `config.js` and `sim.js` that are built into `index.html`, for 20 game minutes on at least 10 seeds, and prints the milestone timeline per seed. It asserts:

- **Pacing** (each a median over the seeds): first sale by 0:30; first upgrade by 1:00; first Hauler Cat 1:30–3:00; Lever Cat 3:30–6:00; Golden Tree 10:00–13:30; longest gap between two purchases at most 75 s. A person is slower than the bot, so bot times belong in the early half of each window.
- **Careless bot** (idles 35% of the time): Golden Tree by 18:00.
- **Conservation**, after every step: per fruit type, produced = on tree + on ground + carried + in stand + sold; coins earned = on the mat + balance + spent.
- **Sanity:** no negative or NaN value; no cap exceeded (ground fruit may reach the ground cap plus one harvest; the finale burst is exempt); at most one spin in progress; the same seed gives the same final state.

### Tuning procedure

1. Run the headless test and read the median milestone times.
2. If they are off: first make sure spin spot to delivery zone takes 2.5 s; then multiply all pad costs by one factor (in the design simulation ×1.25 moved the finale about +2.5 min, ×0.8 about −2 min).
3. Change single numbers only to remove a dead stretch, or to stop the stand staying full for minutes (move Signboard or Bigger Stand one place earlier).
4. If a window still cannot be met, ship the closest version and report the measured times. Never fix pacing by adding waiting or by cutting feedback.

### Acceptance tests (all must pass before hand-back; report the measured numbers)

1. **Headless test passes.**
2. **Clean run.** A full bot playthrough in a real browser from start to finale: zero console errors or warnings, zero network requests.
3. **Screens.** Screenshots at game time 0:10, 3:00, 8:00 and after the finale, at 390 × 844, 844 × 390 and 1280 × 720. Look at them: the whole loop is visible at the start without moving; nothing important is off-screen or under the HUD; a full stack on the spin spot leaves the reels uncovered; each later screenshot is clearly busier than the one before.
4. **Fruit sheet.** One screenshot of all 16 fruits at in-game size: each nameable at a glance, also in greyscale.
5. **Touch only.** With touch emulation at 390 × 844 and no keyboard, the first spin, first sale and first upgrade are reached by pointer drags alone, and the guide marker visits spin spot → drop area → delivery zone → coin mat on the first trip, leads back to the tree, and points at the first pad once it is affordable.
6. **Escalation.** The last minute before the finale against the first minute, from `stats()`: coins per minute at least 20×, fruit sold per minute at least 5×, peak objects in motion (fruit in the air or in a stack, plus characters; no particles) at least 2.5×.
7. **Performance.** With `__game.stress(true)` (every cap full and the scene drawn 4 times per frame as a stand-in for a phone) the average interval over 120 animation frames is 17 ms or less. Measure frame intervals, not JavaScript time around the draw calls, which hides rasterization cost.
8. **Robustness.** Rotate and resize mid-game; hide the tab for 60 s and return (no catch-up burst, nothing lost); restart during a Jackpot (clean reset, no leftover sounds); mute silences everything.
9. **Idle.** After the Lever Cat and two Hauler Cats, 2 minutes without input: fruit keeps being harvested, carried and sold, with no errors.
10. **Embed.** Load `index.html` inside a plain `<iframe>` on a local host page, as itch.io does: one click gives keyboard control, arrow keys and touch drags do not scroll the host page, resizing the frame re-lays out the game.
11. **Audio.** After the first input `AudioContext.state` is `running`; `__game.audioSelfTest()` renders every sound through an `OfflineAudioContext` and confirms it is non-silent and peaks below 1.0; the voice count never exceeds 16 during a Jackpot at full caps.

### Look-and-feel review

Play three minutes by hand in the browser and study your own screenshots against this list. Fix what fails; list what you could not fix. The prototype is successful if:

- A new player understands what to do without written instructions.
- The core loop is enjoyable before automation.
- Spinning, harvesting, collecting, selling, and upgrading feel individually satisfying.
- Jackpots feel noticeably more exciting than ordinary spins.
- Fruits are immediately distinguishable.
- Every important upgrade produces a noticeable improvement.
- The player can identify production bottlenecks by observing the world.
- Hiring the first cat feels like a meaningful milestone.
- Automation changes how the player interacts with the game.
- Late-game activity feels dramatically different from early-game activity.
- The player regularly looks forward to the next upgrade, discovery, or expansion.
- The economy progresses without frustrating stagnation or technical errors.

## 18. Priorities, Risks & Hand-Back

### Implementation Priorities

When making trade-offs, prioritize in this order:

1. Functional and enjoyable core gameplay loop
2. Responsive controls and intuitive interaction
3. Satisfying audiovisual feedback
4. Meaningful incremental progression
5. Physical automation
6. Visual polish
7. Additional content and complexity

Do not sacrifice the fundamental gameplay experience to implement unnecessary features.

Make reasonable creative decisions where implementation details are unspecified.

### Build order

Keep the game playable after every step: (1) simulation skeleton, debug hooks, and movement on phone and desktop; (2) the complete manual loop with final feel: spin, drop, collect, carry, sell, coins, one pad; (3) all pads except the cat pads; (4) cats and their pads; (5) finale; (6) tune pacing with the headless test: the §17 windows decide pass or fail, the §14 table is the aim; (7) Should items.

### If time runs short

Drop the Should items first. Then reduce the roster to one fruit per rarity beyond Common (Peach, Pomegranate, Starfruit, Durian); the economy barely changes, because value depends on rarity only. Never cut the feel of the manual loop, touch control, cats, the finale, or the tests on what remains. A small finished game beats a large rough one.

### Top risks (deal with these early, not at the end)

1. **Phone steering feels bad.** Build and try the joystick at 390 × 844 before anything else.
2. **Late-game slowdown.** Caps and sprite stamping from the start.
3. **Fruit or coins lost or doubled** when a carrier is interrupted, on restart or on resize. `check()` runs every step in debug.
4. **Economy stalls or ends in four minutes.** Tune only through `CONFIG` with the bot, on many seeds.
5. **Sound.** Silent on iOS before a touch; crackling from stacked notes. Follow the audio rules and run the self-test.
6. **Unreadable chaos on a small screen.** Fixed draw order; check the late-game screenshots at phone size.

### Hand-back

**Done** = everything in §4 built, every acceptance test passing (or its failure reported with numbers), one look-and-feel pass made, `NOTES.md` written. Then stop; do not keep adding.

- `index.html` — the game. `src/`, `build.js`, `test/` — its source and checks.
- `NOTES.md`, one page: how to run and rebuild; the debug flags; itch.io settings (upload `index.html`, kind of project HTML, "This file will be played in the browser", Mobile friendly, fullscreen button); the acceptance results with measured numbers; decisions and deviations; known issues; the five `CONFIG` numbers most worth tweaking.
- Final message: what works, what failed or was cut, measured milestone times. State failures plainly.

---

# Part D — Later (context only, do not build)

## 19. The Full Game

Not part of this build. The full game stretches the same arc over 2–3 hours at least, ideally 4–6, in five stages (manual harvesting → growing business → automation → fruit empire → endgame), and may add seasons as major chapters, special customer orders, fruit festivals, more helper roles, new marketplace areas and optional prestige. A finite, polished experience is preferable to endless but repetitive progression.

The full notes are in `GDD-full-game-notes.md`: stages, fruit selection rules, further upgrade ideas, deeper mechanics, the seasonal system and other sources of novelty. Read them only to understand where the design is heading. Every future feature should reinforce the central gameplay loop rather than distract from it.

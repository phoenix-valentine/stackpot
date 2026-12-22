# Stackpot! plan after the first playtest

From Phoenix's voice notes, 2026-12-21. Ordered from the core of the game to the surface.

**Labels**
- **FIX**: clear and small. Can be done without more talk.
- **TRY**: build a quick version, look at it, keep or drop.
- **BRAINSTORM**: we talk and pick a direction first. Nothing gets built before that.

---

## 0. Rules for everything

- Simple and fun beats complicated. Fun comes first, before any new feature.
- Cozy, bright, happy. No blood, no violence, no drama. A child can play it.
- Everything is physical: you see and feel every fruit and every coin move.
- Sound and animation timing is a core part of the game, not decoration.
- It must look handmade, not AI-made.
- The design document is a set of ideas, not a rulebook.

**What already works (keep it):** stacking fruit, unloading at the stand, upgrades you can notice, the mix of customers, the cozy mood.

---

## 1. The heart: how each step feels

The test for every step: after doing it, do you want **one more**?

### Slot machine
- **BRAINSTORM** It feels like a reliable fruit machine, not a slot machine. There is too little waiting, hoping and "is the third one coming?". How do we add real slot-machine excitement and keep it simple?
- **FIX** Jackpots are not exciting enough. Rarer fruit = bigger show (effects and sound).

### Coins
- **FIX** Coins flow into you one by one, like fruit does, not all at once.
- **FIX** When you pay for an upgrade, coins flow out one by one.
- **FIX** Remove the "+" signs when collecting. They look like healing.
- **FIX** A big sale is a big moment. A stack of durian must feel like a jackpot of coins; a stack of apples stays small.
- **TRY** Coins fly straight to the player after a sale, with no coin mat.

### Fruit
- **FIX** You can see the fruit pile up in the stand's boxes and in customers' baskets.
- **FIX** Customers react clearly when they get fruit: a happy move and a sound.

### Upgrade pads
- **FIX** A progress bar you can watch fill while you stand on the pad.
- **FIX** Paying has a build-up: coins pour in, the pad shakes and grows, then pops.
- **FIX** Every upgrade changes something you can see (bigger basket, new tree look).
- **FIX** A way to learn what an upgrade does (small info sign or a menu). Needs one small choice, because the game has no text now.

### Timing
- **FIX** All pick-up, unload and coin sounds follow one shared beat, in one key. When a lot happens at once it should sound like music, not noise. Cats, customers and the player all follow the same beat.

Note: the *behavior* fixes above (flow, timing, build-up) survive any art style. How **thick and 3D** fruit and coins look belongs to the look decision in part 4.

---

## 2. The game around the heart

All of this is **BRAINSTORM**. These are the biggest open questions, and they shape everything after them.

1. **The goal.** The Golden Tree is a weak goal. Idea: build a house step by step (foundation, pillars, walls, roof), or tent → shack → stone house → modern house. Open problem: why pay into the house *during* the game, and not buy all upgrades first and the house last?
2. **After the goal.** Once everything is bought, the game plays itself and there is nothing to do. Options: an ending, an endless mode, or a restart with a bonus (prestige). A restart must give something new to see and do.
3. **Walking away.** With cats working, 5 minutes away from the game skips half of it. How do we keep automation but stop the game from finishing itself?
4. **Choice.** Only about 3 upgrades are open at a time, in a fixed order. Decisions do not feel like decisions.
5. **Surprise.** The game is predictable: A to B, repeat. It should go up and down like a roller coaster. Ideas: a truck to fill in 10 seconds, box orders, a farmers market day, special customers who buy more or pay more.
6. **Growth.** Progress is fine but not "crazy" the way good incremental games are. It needs bigger numbers and bigger changes.
7. **Challenge.** It may be too easy. How much challenge fits a cozy game?
8. **Length.** Target: at least 3 hours of play, with runs of maybe 30 to 60 minutes. To research: how long runs are in successful incremental games.

---

## 3. More content

All **BRAINSTORM**, and only after part 2 is decided. Pick one or two; do not build all of them.

- The fruit stand as a small shopkeeper game.
- A juice or smoothie stand. Cooking. A cat cook. Orders. Growing toward a small market.
- Leaving the yard: a full farm, a new plot of land.
- A short story at the start: how did the family get a slot machine tree?
- Go through every part (tree, machine, player, cats, stand, customers, upgrades) and ask: improve, add or remove?

---

## 4. Look

- **BRAINSTORM** Art style. A screenshot must be recognized at once as this game. Claude proposes a few styles, Phoenix makes concept art (PixelLab, Midjourney, ChatGPT). Pixel art is the first candidate.
- **BRAINSTORM** Flat, fake 3D (2.5D) or real 3D? This also decides if the game stays in the current code or moves to Phaser or Godot. Decide this before any art is redone.
- **TRY** Stronger glow or effect on rare fruit.
- **TRY** Avocado: whole, removed, or kept cut in half.
- **TRY** Characters seen from 8 directions, not only front and back.
- Later: redo all characters and animations. Cats must be the cutest kittens anyone has seen. Keep the mix of customers and add more.
- Later: better level design and surroundings.
- Later: redo all effects once the style is chosen.

---

## 5. Sound and music

- Better sound effects made with ElevenLabs.
- A cozy, childlike soundtrack made with Suno or ElevenLabs.
- Sounds and music share one key, so the whole game sounds like one piece.

PixelLab, ElevenLabs and Suno cost money or credits. Claude asks before using any of them.

---

## Suggested order

1. **Brainstorm the slot machine** (part 1). It is the heart, and Phoenix's biggest complaint about the core.
2. **Do the FIX batch** from part 1, then Phoenix plays again.
3. **Brainstorm the goal, the ending and walking away** (part 2, points 1 to 3). They belong together.
4. **Brainstorm choice, surprise, growth, length** (part 2, points 4 to 8).
5. **Decide the look**: style and flat / 2.5D / 3D (part 4).
6. Pick one or two ideas from part 3.
7. Art, sound and music production.

One warning: the notes hold many additions (juice stand, cooking, farm, shop sim, story, prestige, events). Together they would bury the simple loop. Steps 3 and 4 decide which few of them the game really needs.

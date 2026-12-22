# 0

VERDICT: Part 3 has the right ideas and the right tone, and it is the first brief I have seen that puts "one at a time, in rhythm" at the centre. But as written it will not reliably produce the ASMR, almost-music feeling, because the numbers that carry it do not add up. The single most important problem: "coins one by one" cannot work for real prices (9,000 coins takes 5 to 10 minutes at the rates in 3.3; even 250 takes 8 to 17 seconds), and the escape hatch offered ("quarter ticks", 30 a second) is a buzz, not a count. Second: the document never says that the beat lives in the rules and that sounds are scheduled ahead for their landing step, so a team will fire sounds from the drawing loop and get a sloppy rhythm that no deaf test catches. Third: the spin arithmetic breaks its own rule (Lever Cat spins of 7.5 and 4.5 beats, a 3-beat spin with no room for three stops on beats, a "one second" crawl of 7.5 ticks). All of this is fixable with about 25 extra lines and three cuts; ready-to-paste text is in the report.

## 1. [critical] 2.7, 2.8, 2.9, 3.2, 3.3 (second bullet), 4.3
PROBLEM: "Coins one by one" has no rule for big amounts, and the numbers cannot work. At half ticks (15 a second) the 60-coin Foundation takes 4 s, a 250 part 17 s, the 1,400 part 93 s, the 9,000 Home 10 minutes. At "quarter ticks" (30 a second) it is still 5 minutes, and 30 clicks a second is a buzz that nobody can count, which breaks "fast but countable" in 2.7 and 3.2. "A full tray takes about two and a half seconds" also has no cap behind it. A team that sees only this text will either build literal one-by-one (long waiting, the opposite of 5.5 "never add waiting") or each invent their own shortcut. Also 4.3 says numbers are abbreviated (1.2K): an abbreviated balance cannot visibly "climb coin by coin".
FIX: Cut "quarter ticks when the stream is big" from 3.3. Add one rule to 2.7 and point 2.8 and 2.9 at it: "**The coin stream (collecting and paying use the same rule).** Coins move at one steady rhythm: one coin object every half tick (15 a second), never faster. A stream is at most one bar long (32 objects, about 2 seconds); a house part may take two bars (64 objects, about 4 seconds). If the amount is bigger, the rhythm stays and each object is worth more: it is drawn as a coin (worth under 10), a stack (10 to 99) or a sack (100 and up), each heavier to look at and lower and fuller to hear. The balance rolls up or down with every object and is never abbreviated. A sale pops 1 to 6 objects. The tray holds at most 32 objects; when it is full, small ones merge into stacks and sacks. The pop at the end of a payment lands on a beat." Change "A full tray takes about two and a half seconds" to "about two seconds". Add a test-menu slider "longest coin stream". Result: 15 coins = 1.0 s one by one; 60 (Foundation) = 4.0 s one by one; 250 = 2.1 s of stacks; 9,000 = 4.3 s of sacks.

## 2. [critical] 3.3, 5.3 (first bullet and "Agree first"), 5.6 Stage 1
PROBLEM: The document does not say where the beat lives or how a sound gets onto it. 5.3 says the rules "report what happened" as events and sound turns events into sound. If sound is played "now" when the drawing loop sees an event, every sound is late by 0 to 17 ms (more on any hitch) on a 67 ms grid. That is audible as a loose, nervous rhythm, and the team cannot hear it. Also "starts moving at once and lands on the next tick" only works if the landing step is known when the movement starts. This is one of the few places where separate people's work must fit exactly, and it is missing from the firm rules.
FIX: Add to 5.3: "**The beat lives in the rules.** A tick is a step number that divides by 8. Anything that lands (fruit on a head, fruit in a box, a coin, a reel stop, a pop) is reported when its movement starts, and the event carries the step on which it will land, at least 4 steps ahead. The sound system books each sound for that step on the audio clock, ahead of time. It never plays a rhythmic sound 'now' from the drawing loop." In 5.6 Stage 1 add "the beat clock and one test sound" to what exists, so the event shape is agreed before people split.

## 3. [major] 3.3 (spin bullet), 2.3 item 2, 2.3 item 3, 2.9 (Oiled Reels), 2.10 (Lever Cat)
PROBLEM: The spin breaks its own rule. (a) Lever Cat "every beat one and a half times as long" gives spins of 9, 7.5, 6 and 4.5 beats: two of four are not whole beats, and any inner moment that sits on an odd tick lands between ticks. It also forces two versions of the whole spin timeline. (b) A 3-beat spin cannot have three reel stops on beats and still grow and drop fruit: only beats 1 and 2 are free. (c) The dramatic reel "crawls for about a second" = 7.5 ticks, off the grid, and the text does not say it is the same length for hit and miss. (d) The sticky spin has no length. (e) It is not said what the spin start snaps to. Snapping to the next beat means up to 0.58 s (average 0.33 s) between stepping on the spot and the clunk, on a spin that is only 1.6 s long late in the game; that will feel laggy.
FIX: Replace the spin bullet in 3.3 with this table (starting values) and one paragraph: | Oiled Reels | Spin | Reels stop on beat | Fruit pops | Lever Cat's spin | / | 0 | 6 beats | 2, 3, 4 | 5 | 9 beats | / | 1 | 5 | 1, 2, 3 | 4 | 8 | / | 2 | 4 | 1, 2, 3 | 3.5 | 6 | / | 3 | 3 | 1, 1.5, 2 | 2.5 | 5 |. "The lever swings at once; its clunk (beat 0) lands on the next half beat, so at most a quarter of a second later. The dramatic third reel adds exactly 2 beats before the third stop, the same for a hit and a miss. A sticky spin is 4 beats: clunk, two beats of crawl, stop, fruit. The Lever Cat's extra beats are its slow stretch and pull before the clunk; after the clunk the reels run exactly as for the player." In 2.10 change "every beat of the spin takes one and a half times as long" to "its pull is slow and sleepy, so its spins take about one and a half times as long (3.3)". In 2.3 item 2 change "for about a second" to "for two beats".

## 4. [major] 3.4 (last bullet), 2.3 item 2 ("other sounds duck")
PROBLEM: The mix rules are too thin for the late game, and one shared grid makes the problem worse before it makes it better. My estimate for the end (q = 3, 3-beat spins): about 10 fruit a second, about 60 sound events a second, about 8 landing on the very same tick. Sounds that start on the same sample add up into a loud spike 7.5 times a second: a machine, not music. Missing: which scale (a 7-note scale has clashing neighbours; five notes do not), what happens when several of one kind land together, who gives way at the limit, loudness as numbers, a ceiling on climbing notes (a 24-fruit climb up a five-note scale is almost five octaves: shrill), and how hard ducking is. "Tiny random changes in pitch" contradicts "every pitch is in the key": the first prototype measured that 3% is half a semitone.
FIX: Replace the last bullet of 3.4 with these short bullets: "**Five notes.** Every pitched sound uses one five-note scale (start: C D E G A). Anything that sounds together is then pleasant. / **Each kind has its place**, like a small band: fruit is wood and soft plucks in the middle, coins are small bells above, the tree is low and woody, rewards are chimes and brass. Kittens and customers use the same sounds, lower and softer. / **Pitch shows how full.** Climbing notes rise as the thing fills (your stack, a pad's bar) and never span more than two octaves. The top note means full. The pop of a payment is the home note. / **Four loudness steps**, each about half the level of the one above: (1) jackpot, house part, ending; (2) pair, upgrade pop, big sale; (3) your own streams, lever, reels; (4) kittens, customers, fruit hitting the ground. / **Busy must not mean loud.** Several sounds of one kind on the same tick play as one, a little fuller. At the limit, step 4 gives way first; your own sounds and rewards never drop out. / **Freshness** comes from two or three alternating takes and small changes in volume. Notes stay in tune. / Ducking is gentle: other sounds drop to about half and are back within a beat."

## 5. [major] 3.5, 3.6, 4.5
PROBLEM: "Sounds are made in code" by people who cannot hear will, by default, come out as beeps: plain electronic tones, the opposite of ASMR and bubble wrap. Nothing in Part 3 says what the sounds should be like, and no measurement can tell a pleasant pluck from an ugly one. Phoenix's ear is the only judge, and the document gives him one take of each sound and no tool to compare. The test menu (4.5) has many sliders for the economy and almost nothing for the thing called "the main juice".
FIX: Add to 3.5: "**The character**: soft, round, close and small. Think wood blocks, marimba, water drops, bubble pops and little bells, not beeps. Frequent sounds are shorter than a fifth of a second, start softly and are never shrill. Because the team cannot judge beauty, it builds **two or three sound characters** for the four streams (for example wood, bells, bubbles) and Phoenix picks by ear." Add to 4.5: "**Sound board**: every sound on a button; each climbing run; three recorded scenes (first minute, minute 10, the busiest moment) that play without playing the game; a switch between the sound characters; volume sliders for my sounds / kittens and customers / the tree / coins."

## 6. [major] 3.5, 5.8 check 9, 5.6
PROBLEM: "They check by measuring" names four things but not how, so check 9 can be passed by a test that proves nothing (for example, checking that the code asked for a sound on a tick, not that the sound's attack is there). Loudness "in the right order" has no numbers. Nothing checks the thing that makes a mix tiring: the late game being much louder and brighter than the start. And the check only happens at the hand-back (Stage 7), although the beat is built in Stage 2.
FIX: Replace 5.8 check 9 with: "**Sound, measured** (tools built in Stage 2, run after every stage): (a) in full bot games every landing event is on its grid (step divides by 8, or by 4 for half ticks); (b) a few seconds of real game events are rendered to an audio buffer without speakers, and every attack found in it is within 3 ms of its tick; (c) each pitched sound, rendered alone, is within 10 cents of a note of the scale; (d) a table of peak and average level per sound follows the four steps of 3.4; (e) the busiest ten seconds of a late bot game stay under full level before the limiter, and the last minute is at most about twice as loud as the first; (f) every sound starts and ends at silence, no clicks; (g) a **time-sheet picture** of ten seconds of early, middle and late game: time from left to right with tick lines, one row per kind of sound, a dot per sound." The picture is the "time sheet" Phoenix asked for in his notes, and it lets people who cannot hear see whether it is a rhythm or a mess. The first prototype already rendered and measured all its sounds this way, so this is proven to be buildable.

## 7. [major] 3.5 ("swapping a sound is one line"), 5.3 ("No network", "opening one file")
PROBLEM: One line is realistic only if the sound system does four jobs that the document does not ask for. A sample from ElevenLabs arrives at a random pitch (breaks "one key"), with a little silence or a slow start before its attack (breaks "lands on the tick"), at a random loudness (breaks the loudness order), and as a file. And a hard trap: a game opened as a local file cannot read sound files from its folder at run time (browsers block it), so "one line" silently fails unless samples are packed in when the game is built.
FIX: Replace the sentence in 3.5 with: "Every sound is one entry in one sound table: its name, where it comes from (a code recipe or a sound file), its home note, its volume, its loudness step. Swapping a sound is changing that one entry. For a file the system tunes it to the key from its home note, trims it so the attack lands on the tick, sets it to its loudness step, and can alternate two or three takes. A small tool measures a new file and proposes home note, trim and volume. Sound files are packed into the game when it is built, because a game opened as a file cannot load them from the folder."

## 8. [major] 3.3 (second bullet), 3.2, 2.5
PROBLEM: "Starts moving at once and lands on the next tick" is the right idea but is missing one number, and without it the team must choose between two bad results. If the next tick is 1 step away, a 17 ms hop is a teleport; if they wait for a comfortable tick before moving, it is lag. Also "a box on a tick or half tick" leaves the unload rate open: on ticks a 24-stack takes 3.2 s standing still at the stand, which fails "never feels like waiting"; on half ticks it is 1.6 s.
FIX: Replace the second bullet of 3.3 with a small table and one rule: | What | Lands on | About | / | Fruit onto your head | ticks | 7 a second | / | Fruit into the boxes | half ticks | 15 a second | / | Fruit into a customer's basket | ticks | 7 a second | / | Coins, in and out | half ticks | 15 a second | / | Kittens picking up and unloading | ticks | quieter (3.4) |. "**Start now, land on the grid.** The thing starts to move in the same step the player causes it, and lands on the first grid point that leaves it a short flight (about 6 steps for a hop, more for an arc). The eye gets its answer at once, the ear within a fifth of a second. Nothing is faster than half ticks. Footsteps and fruit bouncing on the ground are soft, have no pitch and need no grid." Measured worst case with a 6-step minimum: pick-up sound 100 to 217 ms after contact, with motion from the first frame.

## 9. [major] 3.6, 5.6 Stage 2, 5.7
PROBLEM: The feedback table lists 14 actions as equals, and Stage 2 says only "the beat and the first sounds". Phoenix was specific in his notes: the timing of picking up fruit, unloading fruit, picking up money and unloading money is the core. A big team will spread its care evenly, and a jackpot fanfare is more fun to build than the 200th coin tick. The table itself is fine as it is: loose, evocative, not a cage. It only lacks an order.
FIX: Add above the table in 3.6: "**Six moments come first.** Four streams, in Phoenix's own words: fruit onto your head, fruit into the boxes, coins in, coins out. Then two single moments: the pop at the end of a payment, and the held breath of the third reel. If these six are a pleasure with nothing else on screen, the game works. Polish them before anything else in the table." Change the Stage 2 test in 5.6 to: "the loop without upgrades: are stacking, unloading, collecting and paying a pleasure by themselves, for three minutes?"

## 10. [major PHOENIX] 2.10 (Cashier Cat), 2.7, 1.4
PROBLEM: 1.4 promises coins "the same quality" as stacking, and Phoenix wanted every sale to feel like "coins in your pocket, gold, you're rich". But the Cashier Cat (group D, around the middle of the game) "sweeps the coin tray into your balance every few seconds". From then on the player never again gets the coin stream, one of the four core pleasures, for the whole second half. The stacking stream survives the haulers, because the player still carries; the coin stream does not survive the cashier.
FIX: Decision for Phoenix, three options. (A, my pick) The Cashier Cat throws the coins to you: every few seconds a short stream (at most one bar) flies from the till to the player wherever he stands, with the player's own coin sound. The walk to the tray is gone, the pleasure stays. (B) Keep it as written: coins go silently into the balance; accept the loss. (C) The Cashier only tidies the tray into stacks and sacks and you still collect; simplest, but then the cat removes no chore. Wording for A in 2.10: "**Cashier Cat.** Every few seconds it throws the tray's coins to you in one short stream, wherever you are."

## 11. [minor] 2.3 item 2 and item 6
PROBLEM: The tree's voice has a small contradiction. A near miss (reels 1 and 2 match, reel 3 misses) IS a pair and pays 7 fruit, the second-best result. Item 6 gives a pair "a two-note chime" and a near miss "a soft fall". Which one plays, and when? As written the player wins a pair and hears a losing sound. It is also not said when in the spin each sound plays.
FIX: Add one sentence to item 6: "The reels speak as they stop: a reel that matches the one before plays the next note up, a reel that does not match is a woody knock. So a pair is heard the moment its second reel stops, and a jackpot is three rising notes that run into the fanfare. After a near miss the soft fall is short, and the pair's fruit still rains down with its own happy sound." (2.3 is Phoenix's placeholder section, so show him the sentence with the rest of 2.3.)

## 12. [minor] 3.3 (first bullet), 3.4 (chord TRY, soundtrack bullet), 4.5 (tempo slider, game speed), 4.2
PROBLEM: Small things that will bite later. (a) The tempo is 112.5 beats per minute, not 112; a later soundtrack made at "112" drifts by a full tick every 30 seconds. (b) A tempo slider must move in whole steps per tick (6 to 10 steps = 150 / 128.6 / 112.5 / 100 / 90 beats per minute), and it also changes every spin length, so it changes the economy. (c) Nothing says what sound does at game speed x4 and x8 (a tick becomes 33 or 17 ms: noise). (d) The chord TRY does not say which chords, so it cannot be checked. (e) In a browser, sound may only start after a key press or click; a player who starts with the controller only may hear nothing.
FIX: (a) Write "112.5 beats per minute; one bar is 2.133 s" in 3.3 and "the soundtrack is cut to whole bars of this exact length" in 3.4. (b) In 4.5 change "the tempo" to "the tempo (steps per tick, 6 to 10; this also changes spin lengths)". (c) Add to 4.5: "above x2 the sound is off". (d) In the chord TRY add: "start with four chords of the key, two bars each (I, vi, IV, V); it is the first thing to drop if time is short". (e) Add to 5.8 check 11: "sound starts with the first input, also when that input is the controller; if the browser refuses, say so in the notes".

STRENGTHS:
- 3.2 "Every count is a little event" is the best paragraph in Part 3: five streams, one at a time, each with a movement, a landing and a sound, "fast enough that it never feels like waiting; clear enough that you could count along". Keep it word for word; it is the test every rate should be held to.
- Putting feel in the three firm things ("The feel is the product... not polish") and building the beat in Stage 2, not at the end. This order is right.
- "An action starts moving at once and lands on the next tick" is the correct principle for a quantised game: the eye is answered at once, the ear on the grid. It only needs the minimum-flight number.
- "Walking is never held back by the beat": the one exception that keeps the controls crisp. The walks between tree and stand also give the sound its natural rests.
- The tree's voice (2.3 item 6): one sound per result so you know what happened without looking, the unresolved chord when vines lock, "never a buzzer", and the rule that the drama must not play only on jackpots.
- 3.6 as a table of "it should feel like" is loose in the right way: it describes the feeling and leaves the build free. Do not add numbers to it.
- The comfort rules: shake only for big moments, no full-screen flashes, nothing blocks movement, short version when jackpots come close together.
- Honesty in 3.5 that nobody on the team can hear and that Phoenix judges by ear, and the 5.3 split of rules and picture with fixed 1/60 steps: this is exactly what makes a testable beat possible.
- Coins: "thick, heavy, golden", coin / stack / sack, no plus signs, payments that stay paid when you step off, a bar that fills, trembles and pops. The picture is right; it only lacks the rate rule.
- "Only the juice the heart needs is built now": the right limit. None of my proposals adds decoration; they fix timing, mix and checks.

REPORT:
ROLE: game-feel and audio designer. Review only; no project file was changed. Arithmetic script: /private/tmp/claude-501/s/337030842089/scratchpad/review/game-feel-audio/beat.js

## 1. The beat, measured (60 steps a second)

| Unit | Steps | Time | Rate |
|---|---|---|---|
| quarter tick | 2 | 33 ms | 30 a second (a buzz; cut) |
| half tick | 4 | 67 ms | 15 a second |
| tick | 8 | 133 ms | 7.5 a second |
| beat | 32 | 533 ms | 112.5 beats per minute (not 112) |
| bar | 128 | 2.133 s | |

What lands off the grid in the current text:

| Thing | As written | Result |
|---|---|---|
| Lever Cat spin, 6 / 5 / 4 / 3 beats x 1.5 | 9 / 7.5 / 6 / 4.5 beats | two of four are not whole beats; contradicts "a spin is a whole number of beats" |
| Inner moments of a cat spin | every time x 1.5 | anything on an odd tick lands between ticks |
| 3-beat spin, "reels stop on beats" | stops on 1, 2, 3 | no time left for fruit; needs half beats |
| Dramatic reel "about a second" | 60 steps | 7.5 ticks; should be 2 beats (1.07 s) |
| Sticky spin | no length given | undefined |
| Spin start | not said | next beat = 67 to 583 ms wait, average 325 ms; next half beat = 67 to 317 ms, average 192 ms; next tick = 67 to 183 ms |

Delay of "starts at once, lands on the next tick" (sound at landing, motion from the first frame):

| Minimum flight | Sound after contact |
|---|---|
| none | 17 to 133 ms (a 17 ms hop is a teleport) |
| 6 steps (my pick for hops) | 100 to 217 ms, average 158 ms |
| 8 steps | 133 to 250 ms |

Verdict on lag: pick-ups, the first unload and coins are fine if motion starts in the same step and a minimum flight is set. The only place a real lag can appear is the lever, if it snaps to whole beats; snap it to half beats.

Streams:

| Stream | On ticks | On half ticks |
|---|---|---|
| 6 fruit | 0.8 s | 0.4 s |
| 12 fruit | 1.6 s | 0.8 s |
| 24 fruit | 3.2 s (too long to stand at the stand) | 1.6 s |

Paying one by one, as the text reads today: 15 coins 1.0 s / 60 coins 4.0 s / 250 coins 16.7 s / 1,400 coins 93 s / 9,000 coins 600 s at half ticks; half of that at quarter ticks.

Paying with the proposed coin stream rule (one object per half tick, at most 32 objects, 64 for a house part):

| Amount | Objects | Each worth | Drawn as | Time |
|---|---|---|---|---|
| 15 (pad) | 15 | 1 | coins | 1.0 s |
| 25 (pad) | 25 | 1 | coins | 1.7 s |
| 60 (Foundation) | 60 | 1 | coins | 4.0 s |
| 90 (pad) | 32 | 2 to 3 | coins | 2.1 s |
| 250 (house part) | 64 | 3 to 4 | coins | 4.3 s |
| 1,400 (house part) | 64 | about 22 | stacks | 4.3 s |
| 1,800 (pad) | 32 | about 56 | stacks | 2.1 s |
| 9,000 (Home) | 64 | about 141 | sacks | 4.3 s |

Value per object = amount to move now, divided by the object limit, rounded up; the last object takes the rest. Whole numbers, adds up exactly. A partial payment ("run over with 40 coins") uses the same rule on the 40.

Late-game density (q = 3, 3-beat spins, odds of 2.3, pot on): about 16.5 fruit per spin, 10 fruit a second, about 60 sound events a second, about 8 on the same tick. This is why "one sound of each kind per tick" and "busy must not mean loud" are needed.

## 2. Is one global grid musical or mechanical?

Musical, on three conditions, all in the proposed 3.4: (1) each kind of thing has its own register and sound, like instruments; (2) sounds of the same kind on the same tick merge into one; (3) the world (kittens, customers) is clearly quieter than the player. Without these it is a metronome with eight things clicking at once. The walks between tree and stand are the rests; that is good and should not be filled. Optional experiment for the test menu, not for the document: a "swing" slider that makes every second tick 1 step late (9 + 7 steps); it often makes a rigid grid feel cozier.

What would make it tiring after 20 minutes: endless climbing into shrill notes; bright coin ticks at 15 a second at full level; the late game simply being louder; exact repeats of one sample; hard ducking every few seconds once Lucky Clover makes dramatic spins common; a limiter pumping on every tick. The proposed 3.4 covers each.

## 3. Ready-to-paste text

### 3.3 The beat (replacement, about 8 lines longer than today)

**The whole game runs on one musical beat.** The beat lives in the rules, so it can be tested without ears.

- One **tick** is 8 steps (133 ms). One **beat** is 4 ticks (112.5 beats per minute). One **bar** is 4 beats (2.133 s).
- Everything that lands, lands on the grid:

| What | Lands on | About |
|---|---|---|
| Fruit onto your head | ticks | 7 a second |
| Fruit into the boxes | half ticks | 15 a second |
| Fruit into a customer's basket | ticks | 7 a second |
| Coins, in and out | half ticks | 15 a second |
| Kittens picking up and unloading | ticks | quieter (3.4) |

- **Start now, land on the grid.** The thing starts to move in the same step the player causes it, and lands on the first grid point that leaves it a short flight (about 6 steps for a hop, more for an arc). The eye gets its answer at once, the ear within a fifth of a second.
- Nothing is faster than half ticks. When there is more to move, each object is worth more (2.7); the rhythm stays.
- The spin (starting values):

| Oiled Reels | Spin | Reels stop on beat | Fruit pops | Lever Cat's spin |
|---|---|---|---|---|
| 0 | 6 beats | 2, 3, 4 | 5 | 9 beats |
| 1 | 5 beats | 1, 2, 3 | 4 | 8 beats |
| 2 | 4 beats | 1, 2, 3 | 3.5 | 6 beats |
| 3 | 3 beats | 1, 1.5, 2 | 2.5 | 5 beats |

  The lever swings at once; its clunk (beat 0) lands on the next half beat. The dramatic third reel adds exactly 2 beats before the third stop, the same for a hit and a miss. A sticky spin is 4 beats: clunk, two beats of crawl, stop, fruit. The Lever Cat's extra beats are its slow stretch and pull before the clunk; after that the reels run exactly as for the player.
- The player, the kittens and the customers share this clock.
- Walking is never held back by the beat. Footsteps and fruit bouncing on the ground are soft, have no pitch and need no grid.

### 3.4 One key (replacement)

- **Five notes.** Every pitched sound uses one five-note scale (start: C D E G A). Anything that sounds together is then pleasant.
- **Each kind has its place**, like a small band: fruit is wood and soft plucks in the middle, coins are small bells above, the tree is low and woody, rewards are chimes and brass. Kittens and customers use the same sounds, lower and softer.
- **Pitch shows how full.** Climbing notes rise as the thing fills (your stack, a pad's bar) and never span more than two octaves. The top note means full. The pop of a payment is the home note.
- **Four loudness steps**, each about half the level of the one above: (1) jackpot, house part, ending; (2) pair, upgrade pop, big sale; (3) your own streams, lever, reels; (4) kittens, customers, fruit hitting the ground. (Starting peaks for the team: about -6, -12, -18, -24 dB below full level.)
- **Busy must not mean loud.** Several sounds of one kind on the same tick play as one, a little fuller. At the limit on sounds, step 4 gives way first; your own sounds and rewards never drop out.
- **Soft and round.** Wood blocks, marimba, water drops, bubble pops, little bells; not beeps. Frequent sounds are shorter than a fifth of a second and never shrill.
- **Freshness** comes from two or three alternating takes and small changes in volume. Notes stay in tune.
- Ducking is gentle: other sounds drop to about half and are back within a beat.
- TRY: a slow chord change every two bars (start: I, vi, IV, V), with the climbing notes following the chord. First thing to drop if time is short.
- The later soundtrack uses the same key and the exact tempo, cut to whole bars.

### 3.5 additions

- The sound table and what it must do for a swapped-in file (issue 7).
- Two or three sound characters for the four streams, chosen by Phoenix (issue 5).
- Checks moved to 5.8 check 9 (issue 6), so 3.5 itself stays short.

## 4. What the sound system must provide (for the lead; not all of it belongs in the document)

1. Events with a landing step, booked on the audio clock ahead of time (firm rule, 5.3).
2. One sound table: name, source (recipe or file), home note, volume, loudness step, takes.
3. For files: tuning by playback speed from the home note (keep within about an octave), an attack trim so the peak sits on the tick, level matching, packing into the build.
4. A measuring tool that renders without speakers: per-sound peak, average level, pitch, attack time; and the scene render with attack detection and the time-sheet picture. The first prototype already did the rendering part (27 sounds measured, peak 0.59, at most 16 voices), so this is known to be buildable.
5. Merge per kind per tick, priority by loudness step, a safety limiter that almost never works.
6. Silence when the window is hidden and no burst of queued sounds when it returns; sound off above x2 game speed.
7. Sound starts on the first key press or click. A controller-only start may stay silent in a browser; check it and note the result.

## 5. Assumptions I made

- The spin table and stream rates are starting values, to be tuned by Phoenix's ear and the bot; only the grid rule and the landing-step rule are firm.
- Unloading at 15 a second and collecting at 15 a second can overlap at the stand; with separate registers (wood below, bells above) that is a pleasant two-voice pattern, not a clash.
- Kitten rates are left to the team (every tick, or every second tick for a lazier feel); the bot retunes prices either way.
- Net growth of GDD-v2 from all proposals: roughly 30 lines, with three cuts (quarter ticks, the 1.5 stretch, random pitch changes).

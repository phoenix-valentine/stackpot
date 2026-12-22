# 4

VERDICT: As a brief for the feeling of the game, GDD-v2 is strong: a cold reader knows what to build, in what order, and why. As a brief for many builders working at once it is not ready. Part 5 has the right principles, but "agree first, then split" is one sentence, and the plan splits the work by stage while every stage changes every piece and every shared file. That is the most important problem: the document does not say who owns what across stages, who may change the config, state and events after stage 1, or which questions the first stage must answer. Close behind it: the document does not say whether the run stops for Phoenix after the bare loop, the way the game is opened cannot work as written if 3D wins, and several mechanics cannot yet be tested by a bot (coin flows for big amounts, sticky reels, the two bots, "activity").

## 1. [critical] 5.3 (last bullet), 5.6
PROBLEM: "Agree first, then split" is one sentence. The first prototype needed a long written contract for its builders, and it split the work by piece (rules, picture, sound, screen). GDD-v2 splits by stage, and every stage (slot machine, house, kittens) changes every piece plus the three shared things (config, state, events). The document does not say who owns a file across stages, who may change the shared files after stage 1, how someone asks for a change in a file they do not own, who saves to git, or which questions the agreement must answer. A team that sees only this will agree once in stage 1 and collide in stage 3, or let everyone edit the one config.
FIX: Replace the last bullet of 5.3 with:

- **Agree first, then split.** Stage 1 writes one short shared file for the whole heart (all stages) and the same things as code: the config, the shape of the state, the list of events, the names of the pieces, and who owns which file. It must answer at least:
  1. How the game is put together and opened (see "Opening the game").
  2. The yard as the rules see it: a flat map in its own units, with the place of every landmark and pad in the config. Height, arcs, bounces, wobble and particles are picture only, whatever look wins.
  3. Time: the rules count steps; ticks and beats are counted from steps. An event that starts a movement says on which step it lands, so picture and sound can get ready and land together.
  4. The picture can be rebuilt from the state alone at any moment (after loading, a restart or fast-forward).
  5. One owner for every reaction, so nothing is shown or heard twice.
  6. A test door: one small object a testing tool can call to set the seed, step the game, switch the bot on, fill every cap, read the state and run the "nothing lost" check.
  7. What a save holds.
- **Owners stay, stages move.** A piece (rules, picture, sound, screen and menus, bot and tests) keeps its owner through all stages. Every stage starts with a short agree step that adds what the stage needs to the shared file. One keeper edits the shared files and does the git saves; everyone else writes a request in their own notes file. Numbers only one piece uses (particle counts, sound recipes) live in that piece's own file and are joined into the one config.

## 2. [critical PHOENIX] 0 (firm thing 1), 5.6, 5.7
PROBLEM: Two parts pull in different directions. Section 0 says: make the loop "feel wonderful before anything else exists". 5.7 says Phoenix plays after each stage. But 5.6 says: finish a stage, save it, "then start the next". The builders cannot hear and cannot feel, so only Phoenix can say the loop is good. As written, a team will run all seven stages without stopping, and stages 4 to 7 (most of the cost) are built on a loop and a slot machine nobody has played. Three smaller gaps in the stage table: the bot first appears in stage 6, so Phoenix plays stages 4 and 5 with untuned prices; the test menu is "empty" until stage 6, but he needs the slot switches after stage 3; saving arrives in stage 6 although it caused the worst bugs last time.
FIX: Decision for Phoenix. A (my pick): the run stops after stage 2 and again after stage 3; he plays and says go, change or stop. B: the run goes through all seven stages and tags each one in git so he can play them afterwards. Text for A, in 5.6: "The run stops after stage 2 and after stage 3. Phoenix plays and says go, change or stop. Stages 4 to 7 then run through. Every stage is tagged in git, so any of them can be played later." Also add under the table: "The bot, the test menu and the save test grow with every stage: each stage adds its own bot skills, its own switches and sliders, and a write-and-read-back test of the state. Prices get a rough bot pass at the end of stages 4 and 5; stage 6 does the fine tuning."

## 3. [major] 5.2, 5.3 ("No network, ever"), 4.7, 5.4
PROBLEM: "The game starts by opening one file from the folder" is not enough to build on. (1) Browsers refuse to load code modules from a double-clicked file. Three.js has shipped only as a module since its release 160, so "3D uses Three.js" and "open one file" do not fit together without a build step. The document never mentions a build step, yet 5.4 says everyone must "build and open their own copy", which a cold reader cannot understand. (2) The language and tools are never named (JavaScript? Node for the tests? installed packages allowed?). (3) "No libraries from the internet" does not say whether fetching Three.js once at build time is allowed. (4) The first team could not check the double-click start at all, because its browser tool could not open file addresses. A later desktop shell is not a problem: a page that starts by double-click is the easiest thing to wrap. Two things should be prepared now: saving behind one small door, and later sound files joined into the page by the build (a double-clicked page cannot read sound files from disk).
FIX: Replace the "No network, ever" bullet in 5.3 with:

- **Opening the game.** Double-click `index.html` in the game folder and the game starts: no server, no internet, no install. While the game runs it never uses the network. The code is JavaScript. The rules also run in Node for the tests, with nothing installed.
- Known trap: browsers refuse code modules from a double-clicked file. The first prototype used plain script files and a small Node script that joined them into the page. Any way that passes the double-click test is fine. If 3D wins, Three.js is one file kept in the project (fetched once, before the run) and joined into the page the same way.
- Saving goes through one small piece (read text, write text), so a Steam shell can later keep the save in a file. Later sound files are joined into the page by the same build step.

Add to check 2 in 5.8: "...also started once by a real double-click, not only through a test server. If the team's tools cannot do that, say so and Phoenix does it." In 5.3 Speed, add: "measured at 1920 × 1080 on Phoenix's Mac".

## 4. [major] 2.7, 2.8, 2.9, 3.2
PROBLEM: "One by one" cannot work with the prices in the document. At one coin per half tick, the last house part (9,000) takes 600 seconds of standing on the pad; at one per quarter tick, 300 seconds. Upper floor (1,400) takes 47 to 93 seconds. The text pushes the literal reading: "the number at the top climbs coin by coin", "clear enough that you could count along", "a coin is on the tray, in the balance or spent". It also does not say whether the flying coin is part of the rules or only a picture, and "a full tray takes about two and a half seconds" names a tray size that does not exist (a tray limit is only an idea in 6.6). Different builders will decide this differently.
FIX: Add to 2.7, after "Collecting is a flow":

"**Big amounts.** One by one is how it looks and sounds, not a rule about counting. The rules move whole coins at a speed that makes any collection or payment last about 1 to 4 seconds, however big. When amounts get big, one flying coin stands for several coins (a coin, a stack, a sack) and the number jumps by that much. The balance changes in the rules; the flying coins are picture. The tray has no limit in coins, only in how many coin objects it shows."

In 2.7 change "A full tray takes about two and a half seconds" to "Even the biggest pile is collected in about two and a half seconds". In 2.9 change "Big prices take a little longer" to "Big prices take a little longer (up to about 4 seconds)".

## 5. [major] 3.3, 2.10 (Lever Cat), 2.3 (2), 4.5 (tempo), 5.3
PROBLEM: Four timing points do not fit. (1) 3.3 calls the beat "a suggestion", but 2.9, 2.10 and check 9 use its numbers, and nobody is named as its owner: the rules (steps) or the sound code (a clock). If the sound code owns it, the bot test and the real game differ. (2) The Lever Cat's spin is "one and a half times as long": 6, 5, 4, 3 beats become 9, 7.5, 6, 4.5 beats. That breaks "a spin is a whole number of beats" and "the reels stop on beats". (3) The dramatic third reel "may make that spin longer" by "about a second": not a whole number of beats, and unclear for the cat's spins. (4) The rules step 60 times a second, but nothing says the picture may run at another rate. Phoenix's Mac and many players' monitors run at 120 or 144 pictures a second; a team that takes one step per picture ships a game that runs twice as fast there.
FIX: In 3.3 change "A suggestion that fits a 60-steps-per-second simulation" to "Starting values. The beat belongs to the rules: ticks and beats are counted in rule steps, never by a clock in the sound code." Add: "The tempo slider changes the steps per tick in whole steps (7, 8, 9). Spin length follows the tempo, so pacing tests run at the standard tempo." In 2.10 change the lazy pull to: "Its spins are lazy: 9, 8, 6 and 5 beats instead of 6, 5, 4 and 3." In 2.3 (2) change "crawls for about a second" to "crawls for 2 extra beats" and add "On a cat's spin the crawl is 1 beat." In 5.3 add to the first bullet: "The rules take 60 steps for every second of real time on any screen (60, 120 or 144 pictures a second); the picture smooths between steps. Never one step per picture."

## 6. [major] 5.5, 2.16, 2.11, 5.8 (checks 1, 6, 10)
PROBLEM: The bots are the measuring tools, and they are not defined well enough to give the same numbers twice. (1) "Spins, carries, sells and collects sensibly" replaced an exact one-sentence order from the first prototype. (2) Pads and the house now take part payments: does the bot pour in what it has, or wait until it can pay the whole price? (3) Does the bot answer the Lever Cat's call? By my count 8.6% of cat spins end in a call, one every 30 to 55 seconds late in the game. A bot that ignores calls loses 15% to 25% of the tree's output, so pacing depends heavily on this choice. (4) "Stands still a third of the time": in short pauses (the first prototype used 2 to 5 seconds) the sleepy cats never trigger; in long ones they trigger every time. Finishing "by 30:00" means different things. (5) "Activity" (2.16, check 6) and "longest wait" have no definition. (6) "No input" for sleepy cats is not defined: the mouse? A player who stands on the spin spot for a minute pulling the lever is playing, but gives no input.
FIX: Replace the first bullet of 5.5 with:

- The bot moves like a player, with the same input. It does the first of these that applies: answer a Lever Cat call; fetch a Giant Fruit; if balance plus tray cover the rest of the cheapest open pad or house part, collect, walk there and stand until it is bought; deliver when the stack is full or no fruit is left on the ground; pull the lever when the tree is ready and no Lever Cat is hired; pick up the nearest fruit. It never pays part of a price.
- The careless bot plays the same, but lets go of the controls for 30 seconds in every 90, wherever it stands, and never answers a call.
- A short extra test covers what the bots skip: pay part of a price, walk off, save, load, finish paying; and three minutes without input (sleepy cats).
- Measures: coins per minute = coins from sales in that minute. Activity = the most things in motion at once in that minute (fruit in the air or on a head, the player, kittens, customers; no particles). Longest wait = the longest time between two finished purchases.

In 2.11 add: "Input means the movement keys or the stick, not the mouse. Standing still on the spin spot or on a pad is not input." (Assumption: only real input keeps the cats awake; otherwise parking on the spin spot brings the walk-away problem back.)

## 7. [major] 2.3 (1, 2, 3), 2.9 (Lucky Clover), 2.10 (the call)
PROBLEM: Sticky reels cannot be built or tested from the text. Open points: when the 35% is rolled (the document's own rule is "rolled first, at the lever pull"); which reels a pair sits on (the drama needs reels 1 and 2 to match, but then "only the third reel spins" is wrong for a pair on reels 1 and 3); how often the drama plays (the first prototype said every jackpot and a third of pairs; that sentence was lost); whether the locked spin counts as a spin for the pot, for "jackpot by spin 12" and for the fruit unlocks; whether vines can lock twice in a row; what wins when a scripted spin (pity jackpot, new fruits) meets locked vines; what the call does when the player already stands on the spot or the tree is paused. Lucky Clover has no numbers at all. All of this sits in a section still marked PLACEHOLDER.
FIX: Add to 2.3 (3):

"Exactly: whether vines grow is rolled at the lever pull, together with the result. A third of pairs sit on reels 1 and 2 (those play the dramatic reel); the others sit on any two reels. Vines lock the two matching reels, and next time only the free reel spins, with the full drama. A locked spin is a normal spin in every other way: full length, it counts as a spin, the pot gets its fruit. It ends as a jackpot of the locked fruit or as the same pair with a new third fruit. Vines never lock twice in a row. Scripted results wait until the vines are gone. If the feature is switched off while vines are locked, that one spin still plays."

Add to 2.10 (the call): "The ten seconds count only while the tree is ready. If the player is on the spin spot when vines lock, there is no call: the next pull is the player's." Give Lucky Clover start values in 2.9, for example: pairs 27% → 32%, jackpot 3% → 6%, vines lock 35% → 50%, vines hit 30% → 40%. Phoenix confirms all of this together with 2.3.

## 8. [major] 2.16, 2.8 and 2.9 (prices), 2.3 (scripted moments), 5.8 (check 1)
PROBLEM: Some targets cannot be met together, and the table is tighter than a loose document needs. (1) Customers are the hard limit on income (counters × basket ÷ arrival time × fruit value). Even if the stand never ran empty for one second, the starting prices give a finished house at 24:41, outside the 17:00 to 23:00 window; at a more real 70% it is 35 minutes. One price factor of about 0.55 to 0.65 fixes this, which is the document's own method, so no harm, but say it. (2) No factor fixes the last part: Roof and Home are 46% of all coins and nothing else is left to buy. At the highest possible income (about 3,150 coins a minute) Home takes 171 seconds and Roof 95, against "longest wait at most 90 seconds". (3) "A jackpot by spin 12 at the latest" and "first jackpot by 1:15": one spin gives about 6.6 fruit and the player carries 6, so a sensible player pulls about once per trip of 9 to 10 seconds. Twelve pulls take about 80 to 110 seconds (my estimate; the bot should confirm). (4) Check 1 demands all twelve rows as windows, with a slot machine and a house economy nobody has tuned. The team would spend the run bending prices to hit rows that do not matter.
FIX: In 2.16 mark four rows as firm: first sale, first upgrade, first kitten, house finished (and the careless finish). Add under the table: "The other rows are a picture of a good run. Report them; do not bend the game to hit them." Change the last row to: "Longest wait for the next purchase or house part: at most 90 seconds. The Roof and the last part may take up to 3 minutes each: there the player pours in bit by bit and watches the bar grow." In 2.3 change "by spin 12 at the latest" to "by spin 8 at the latest". In 2.8 add after the price table: "Expect the bot to land on clearly lower prices (a first estimate: about 0.6 times these)." In 5.8 check 1 change "pacing inside the windows of 2.16" to "the firm rows of 2.16 are met; the others are reported".

## 9. [major] 4.6, 4.5, 5.3, 5.4 (save lesson), 5.6 (stage 6)
PROBLEM: Saving is three sentences, and the lesson in 5.4 says saving caused the worst bugs. Not decided: what a save holds (the whole state, or only progress with the world rebuilt, as in the first prototype); that the picture must be rebuilt from the state after a load (after a load there are no events to replay; this is how "bought pads in a wrong state" happened); whether a bot run or a test-menu run may overwrite Phoenix's real save (in the first prototype they never touched it); what happens to things that exist when a TRY switch is flipped mid-game (fruit in the pot, a waiting giant, locked vines), which is a direct way to lose fruit; whether "start again" also wipes the test-menu settings. Part payments now sit inside pads and the house, so there is more to get wrong than last time.
FIX: Replace 4.6 with:

"The game saves by itself and continues where you stopped. A save is the whole state exactly as it is between two steps, with the place of the random generator and a version number. Loading puts it back and works nothing out again; the picture is rebuilt from the state. A broken or older save quietly starts a new game. Starting again wipes the save but keeps the test-menu settings. A bot run never touches the real save."

Add to 4.5 under Switches: "A switch can be flipped at any time. What already exists plays out: the pot still tips, a waiting giant can still be sold, locked vines get their spin." Add to 5.8 check 8: "...save and load at many moments, also in the middle of paying, with vines locked, with a giant waiting and with a cat calling."

## 10. [minor] 2.8, 2.9, 2.6
PROBLEM: Small points where a builder has to guess. (1) "Which kitten moves into which room is your choice" describes a choice with no way to make it (movement is the only action). A team may build a room-picking screen. (2) Hauler Cat levels 2 to 4 belong to no group, so the rule "shows its next level when that level's group has appeared" does not cover them. (3) A cat pad with no free room: is it shown, and does it take coins? With part payments, coins could get stuck in it. (4) The price lists do not say which price goes with which pad. (5) A customer at the counter when the stand has 2 fruit and the basket holds 4: do they leave with 2 or wait? This changes income, and the first team had to guess it too. (6) "Basket" means two things: the player's (Bigger Basket, carry 6 → 12 → 24) and the customer's (4 → 7 → 10). In a shared config this causes mix-ups.
FIX: (1) Replace with: "With six rooms and six kittens, the order you hire them in is your choice." (2)+(3) Add to 2.9: "The Hauler Cat pad stays as long as fewer than four haulers are hired. A cat pad with no free room shows a small 'needs a room' picture and takes no coins." (4) Add: "Prices are listed in the same order as the pads." (5) Add to 2.6: "A customer leaves as soon as their basket is full or the stand is empty and they hold at least one fruit. They never wait to fill up." (6) Use "carry size" for the player everywhere in the numbers (the pad keeps its name Bigger Basket) and "basket" only for customers.

## 11. [minor] 5.3 (nothing lost), 2.3 (4, 5), 2.14
PROBLEM: The "nothing lost or doubled" list has holes, and this is the check that runs after every step. Missing places: fruit in a customer's basket (customers pay when they leave), anything in flight, the Giant Fruit. Also open: what a growing giant is worth when the second jackpot is another fruit ("12 × q fruit of its kind" has no answer); whether the giant needs a customer or storage room; which fruit the pot's bonus fruit is (a pot of 90 legendary fruit is 4,500 coins, a mixed pot about 425); whether the pot keeps filling while it wobbles; whether the ending's "enormous jackpot" and "coins fountain" are real fruit and coins or only a show (2.3 says every symbol you see becomes real fruit). The ground limit also needs one clear sentence: a full pot at tree size 3 is 90 fruit and a jackpot 54, against a limit of 100.
FIX: In 5.3: "Every fruit is on the tree, on the ground, on a head, in the pot, in the stand, in a customer's basket or sold. Something in flight counts in the place it left until it lands. The Giant Fruit is not counted as fruit: it is one object with a coin value." In 2.3 (4): "...worth as many coins as 12 × q fruit of its kind. A waiting giant that grows adds the new value and takes the look of the rarer fruit. It is sold the moment the player reaches the delivery zone: no customer and no room in the stand needed." In 2.3 (5): "The bonus fruit is a copy of one symbol of that spin. A wobbling pot keeps filling." In 2.3 (what stays): "The ground limit is hard. Fruit that does not fit waits ripe on the branches and falls when there is room; no new spin starts while fruit is waiting." In 2.14: "The ending jackpot is real fruit and may pass the ground limit once." (Assumptions; any clear answer works.)

## 12. [minor] Parts 6 and 7, 5.3, 4.5, 4.2, 1.4, 5.8 (check 4)
PROBLEM: Cuts and loosening. (1) Parts 6 and 7 are about 140 of 680 lines. The build team cannot use them: Part 7 points to files it will never see, and Part 6 is a list of things not to build. Phoenix himself says that what the builders see, they copy. (2) "A bot can play thousands of games in seconds": a 20-minute game is 72,000 steps; hundreds of games in a few minutes is realistic. Read as a rule, it would bend the design. (3) "A key such as F1": on Phoenix's Mac, F1 is the brightness key. (4) "Esc opens the menu" plus a fullscreen switch: in a browser, Esc first leaves fullscreen. The controller has no menu button at all. (5) "The Golden Tree" is named four times; the new team has never seen it. (6) Check 4 wants all sixteen fruits nameable in greyscale "at real size". With the player at a twentieth of the screen height, a fruit is about 20 pixels at 1920 × 1080 and about 13 at 1280 × 720. That cannot pass at the small size.
FIX: (1) Move Parts 6 and 7 into their own file (for example `GDD-v2-ideas.md`) that stays with Phoenix; the build copy ends after Part 5 with one line: "Other ideas exist and are saved elsewhere. Build only what is here." Change firm thing 1 in section 0 to match. The three owed decisions move to the top of the build copy until they are filled in. (2) Change to: "so a bot can play a whole game in about a second, and hundreds of games for testing." (3) "a key such as the one left of 1 (`)". (4) In 4.2: "Esc or the Start button opens the menu. Leaving fullscreen with Esc also opens it." (5) Say "the old goal" or drop the name. (6) In check 4: "...at the size they have at 1920 × 1080. At 1280 × 720 the rarity and the color family must still read."

STRENGTHS:
- The three firm things in section 0, and the rule "loose on what the game is, exact where work must fit together". Keep this split; my additions all belong to the exact side.
- 5.3 already has the right core: rules and picture apart, plain-data state, fixed steps, a seeded generator, events out, the same rules run without a browser, one config, nothing lost or doubled, same seed same game. This is what made the first prototype testable. Do not soften it.
- "The result is rolled first, at the lever pull; the reels only act it out", with the reason given. One sentence that removes a whole class of bugs and makes the slot machine testable.
- The stage table leaves a playable game after every stage and gives each stage one plain question for Phoenix. "If the work stops at any moment, what exists must run" is the right rule for a run that can hit a limit.
- The tuning order in 5.5: check the walk first, then one factor on all prices, then single prices, and never fix pacing by adding waiting. It is short and it is right.
- The TRY switches. Every risky mechanic can be turned off, and the test "the game still works and still ends with each one off" is exactly what a builder needs.
- 5.4 as "facts, not designs". The guide-arrow lesson, the save lessons and the hidden-window lesson each save real hours. Keep the form; I list a few lost facts worth adding in the report.
- Part 3: one beat, one key, things happen one at a time. Because the beat is given in steps, a team that cannot hear can still check it by measuring.
- 2.15 "you can read every bottleneck from the yard" and "every blocked state has a calm picture". These tell the rules what states must exist and tell the picture what to show for each, without a single extra rule.
- The limits as part of the design (5.3 Speed): late-game richness from full caps and faster flow, not from endless objects.

REPORT:
Reviewed: /Users/phoenixvalentine/Library/Mobile Documents/com~apple~CloudDocs/Documents/Stackpot!/GDD-v2.md. Read cold first; the other files only afterwards. No project file was changed. My two arithmetic scripts are in /private/tmp/claude-501/s/337030842089/scratchpad/review/tech-lead/ (calc.py, ceiling.py). They use only numbers from the document. No game was run.

## A. Answers to the four questions

1. **Is Part 5 enough for many builders at once?** Not yet. The principles are right; the working rules are missing (issue 1). What stage 1 must settle, and what the document should name: how the game is put together and opened; the flat map and its units; who owns the beat; that movement events say when they land; that the picture rebuilds from the state; one owner per reaction; a test door; what a save holds; who keeps the shared files and does the git saves; one notes file per person.
2. **"One file opened from the folder" with Three.js and a desktop shell?** With a desktop shell: yes, no problem. With Three.js: only with a build step that joins it into the page, because browsers refuse code modules from a double-clicked file and Three.js is a module (issue 3).
3. **Can a bot test every mechanic of Part 2?** No. Not testable as written: sticky reels (issue 7), coin flows for big amounts (issue 4), the Lever Cat's spin length (issue 5), the call, the careless bot, "activity", "longest wait", sleepy "input" (issue 6), the giant and the pot in the "nothing lost" check (issue 11).
4. **Too tight?** Three things: the twelve pacing rows as pass-or-fail windows (issue 8); "thousands of games in seconds"; "one file". Everything else that looks exact is a starting value and says so.

## B. What must be exact, and whether the document has it

| Must be exact | In the document? |
|---|---|
| Rules and picture apart, fixed steps, events | Yes. Missing: events say when a movement lands; picture rebuilds from state; 60 steps a second on any screen |
| One config | Yes. Missing: who may edit it |
| Nothing lost or doubled | Yes, but the list of places has holes (basket, flight, giant) |
| Same seed, same game | Yes. Add: "and the same input"; picture and sound use their own random source |
| How the game is opened and built | No. "One file" and the Three.js line do not fit together |
| The beat: numbers and owner | Numbers yes (called "a suggestion"); owner no; the cat's spin breaks it |
| How a spin result is made | Mostly. Sticky reels and Lucky Clover are not |
| Coin counting for big amounts | No |
| The measuring tools (two bots, three measures) | Vague |
| What a save holds | No |
| Stage order, and when the run stops | Order yes; stopping no |
| Who owns which file, across stages | No |

Everything else can stay loose.

## C. Numbers I checked

- Tick 133 ms, beat 533 ms, 112.5 beats a minute. Spins: 3.2 / 2.67 / 2.13 / 1.6 s. Lever Cat at 1.5 times: 9 / 7.5 / 6 / 4.5 beats.
- With sticky reels on, 8.6% of spins are locked spins and a jackpot comes about once in 19 spins (5.3%, not 3%).
- Average fruit per spin at tree size 1: about 5.0 from the reels, 0.95 from the pot, 0.64 as giant value: 6.6 in all. That is 2.1 fruit a second at the start. One customer line takes 1.4 a second, and the player carries 6 per trip. So carrying is the limit from the first second, and Oiled Reels 1 (group A) saves only about half a second per trip. It will hardly be felt, against principle 4.
- Rarity weights add up to 106, not 100. Fine as weights; say "weights, not percent". Average coins per fruit with 1 to 5 rarities open: 1.0 / 1.59 / 2.38 / 3.41 / 4.73.
- Highest possible income at the end (2 counters, basket 10, a customer every 1.8 s): 11.1 fruit a second, about 3,150 coins a minute. Special customers and giants add roughly 13%.
- All prices together: house 19,110 + pads 11,348 = 30,458 coins.
- Best case, stand never empty, cheapest first: Foundation 1:07, Ground floor 4:07, Upper floor 11:32, Roof 21:28, Home 24:41. At 70% of that: 35:16. At 50%: 49:22.
- Home (9,000) takes at least 171 s, Roof (5,000) at least 95 s.
- Literal one coin at a time: 250 coins take 8 to 17 s, 1,400 take 47 to 93 s, 9,000 take 300 to 600 s.
- Calls: about one per 12 cat spins, so every 30 to 55 seconds when the tree is running. An ignored call stalls the tree for up to 10 s: 15% to 25% less fruit. With Lucky Clover it gets more frequent. Worth a look by whoever reviews fun: this may feel like nagging.

## D. Cold read: every place I had to guess

**2.2** The 2.5-second walk: from where to where exactly, in a straight line or with pickups? (The pad table says "tree to stand", 2.2 says "spin spot to the stand".) "Drop area" is never explained. Is the empty building site solid?
**2.3** Which reels a pair sits on, and how often the drama plays. When vines are rolled. How much longer the drama makes a spin, and whether it plays on a cat's spin. What "within a few spins" is for the pot. Whether "spin 12" counts cat spins and locked spins. Whether "the first spin after new fruits" also means Plum and Lemon. Whether spin 1 (a scripted pair) may lock.
**2.5** The rhythm of the hop (one per tick?). Pickup reach has a slider but no starting number.
**2.6** What happens to new customers when the queue of four is full. Whether a special customer stands in the normal queue.
**2.7** "Nearby" for coins that fly straight to the player.
**2.9** How long "a short moment" on a pad is (the first prototype used 0.4 s). Whether the house pad is one pad for all seven parts.
**2.10** Hauler speed ("slower than the player"; "walk faster" with backpacks) has no number. "Every few seconds" for the Cashier Cat.
**2.11** With the switch off: do the cats simply never sleep?
**2.13** "Once it can be paid": with part payments, I read it as "the balance covers the whole rest of the price".
**2.14** Does the end card stop the game or block movement? (3.6 says nothing ever blocks movement.) Is "time played" game time or real time when the speed button is on ×8?
**3.3 / 3.5** What sounds do at game speed ×4 and ×8. How a team that cannot hear measures "nothing clips" and loudness: this needs a browser tool; say "from the sound system's own list of planned sounds and a silent render".
**4.5** Where settings are remembered. Whether sliders multiply or replace the numbers.
**5.3** Which machine the 60 pictures a second are measured on.
**5.4** "Build their own copy": build what? "Their notes file": which file?
**5.6** Who the "fresh reviewers" are. How many builders share one git folder.
**5.8** Check 5: who is the first-time player (I read: a fresh builder who has not seen the document, pressing real keys). Check 7: needs a way to fill every cap at once.
**Terms used before they are explained:** beats (2.9, 2.10, explained in 3.3), coin tray (2.2 drawing, explained in 2.7), drop area (never), Golden Tree (never), counter (2.6, never said that the stand has counters).

## E. Facts from the first prototype that were lost (candidates for 5.4, one line each)

1. The first team never checked the double-click start: its browser tool could not open file addresses. Someone must really double-click.
2. Bot runs and test runs never loaded or saved. A real save was never overwritten by a test.
3. After a load or a restart there are no events to replay. The picture had to rebuild itself from the state.
4. The whole harvest (which fruit, where, on which step it lands) was fixed at the lever pull. The picture only played a schedule. This made spins testable and kept sound and picture together.
5. The balance changed in the rules at once; coin streams were picture only.
6. The drama played on every jackpot and on a third of pairs.
7. Numbers only one piece needed lived in that piece's own file, so the config had one editor. Requests for someone else's file went into a notes file, and one pass applied them.
8. A made-up busy scene with one sample of every event let picture and sound be built before the rules existed.
9. Inside one step the order mattered in two places: a spin that ends and the next pull happen in the same step, and the player on the spot wins a tie with the cat.
10. "Activity" was: the most objects in motion at once (fruit in the air or in a stack, plus characters, no particles). The first prototype reached 3.8 times.
11. Tall stacks covered the reels when a cat walked past. Keeping only the player beside the trunk is not enough.
12. Every use of browser storage was wrapped so that a blocked storage only meant "no saving", not a crash.

## F. Assumptions I made (nobody to ask)

- The builders are AI agents with Node and a browser tool, as last time.
- JavaScript in the browser stays, whichever look wins.
- Only real movement input keeps the cats awake.
- The scripted first pair may lock like any other pair.
- The ending jackpot is real fruit.
- My trip time of 9 to 10 seconds at the start is an estimate from the document's numbers, not a measurement.

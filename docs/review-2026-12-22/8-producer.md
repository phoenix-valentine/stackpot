# 5

VERDICT: As a build plan, Part 5 has the right skeleton: stages cut by feature (each ends in something to play), rules kept apart from the picture, "agree first, then split", and progress notes. Those are exactly the things that rescued the first run. The single most important problem is that "if the work stops at any moment, what exists must run" is only a wish: nothing in 5.6 makes it true, and "effort is not limited, as many people as a stage needs, repeat until it is right" invites the same 10-to-14-wide wave that was cut off twice and left every file half-written at once. Second: the run cannot start while 2.3 says PLACEHOLDER and 5.2 is open, because 2D versus 3D decides everything except the rules. Third: review, the test menu, the bot and the checks are all parked in stages 6 and 7, so Phoenix cannot flip the TRY switches when he tests stage 3 and mistakes are found last instead of first. All of it is fixable with about 30 lines of changed text and two cuts; the document does not need to grow.

## 1. [critical] 5.6 (first paragraph), 0
PROBLEM: "If the work stops at any moment, what exists must run" has no mechanism behind it. The only rule given is order between stages. Inside a stage, several people have files half-written, and the game file in the folder is whatever the last build made. That is exactly the state the first run was left in, twice (docs/notes: "the first was cut off without notes", "a 1020-line hud.js ... nothing verified"). A team that sees only this text will believe a stage boundary is the only save point; stage 2 alone is the longest stretch of the whole run.
FIX: Replace the first paragraph of 5.6 with:

"Effort is not limited. Three rules keep the work safe.
1. **Order.** Finish a stage, leave a playable game, save it, then start the next.
2. **The last good game is never touched.** There is always one copy that passed the tests: `builds/stage-N.html` (one file, opens by double-click), saved in git under the same name. One person, the integrator, makes it, and only when the tests are green. Only the integrator saves to git. All other work happens beside that copy. If the work stops at any moment, that copy is the game.
3. **Small steps.** A stage is cut into steps that one worker can finish in one sitting. Each step ends with: tests green, saved, `STATUS.md` updated (done, in progress, next, known problems). A feature that is not finished stays switched off. A new start always begins by reading `STATUS.md`, never by starting over."

## 2. [critical PHOENIX] 2.3 (status line), 5.2, end of Part 7, 5.3
PROBLEM: The document still says "PLACEHOLDER. Phoenix is still thinking" (2.3) and "Open decision" (5.2). A blind team will either wait, or treat the heart of the heart as optional. And the look cannot be left open at start: 2D, 2.5D or 3D decides the drawing code, the layout (a tilted view changes what covers what), how screens are checked, and how the game becomes one file. Only the rules survive a late change; everything drawn is thrown away. There is also a hidden trap for 3D: to my knowledge today's Three.js ships only as script modules, and a page opened by double-click cannot load modules, so "the game starts by opening one file from the folder" silently fails unless the build packs everything into one file. Last time the team's browser could not open a file from disk at all (docs/notes/architect.md: "Not verified: opening index.html from file://"), so nobody would notice until Phoenix double-clicks.
FIX: Hard gate: the run does not start until (a) 2.3 is confirmed and its status line deleted, (b) 5.2 names the look and gives five lines on how the winning look test did it (camera angle, how thickness is drawn, shadow, outline, light), (c) the list "Decisions Phoenix still owes" is empty and deleted. If 3D wins, the Three.js file is put in the folder before the start (the team may not download). Add to 5.3 after "No network, ever": "Tools: Node, with no downloaded packages. A build step that packs the game into the one file is fine, and it is needed if the code uses modules: a page opened by double-click cannot load modules. The double-click start is checked at the end of stage 1." If Phoenix wants to use the time before the look is decided, the only safe early start is stage 1 and 2 rules without a picture (agreement, config, rules, bot, tests); my pick is to wait, because nothing would be playable.

## 3. [major PHOENIX] 5.6 (first paragraph), 5.1
PROBLEM: "Use as many people as a stage needs, review everything with fresh eyes, and repeat until it is right" has no width and no end. Width is what killed the first run: 10 to 14 people at once all hit the limit in the same minute, so every file was half-done at the same time. A narrow team that is cut off leaves one file half-done. And "until it is right" cannot be judged by a team that cannot feel or hear; it will loop reviewers and fixers until the limit hits. "Don't limit it" (Phoenix, interview) was about quality, and this keeps quality: it moves the effort from more builders to more review.
FIX: Add to 5.6 after the three rules: "**Narrow, wide, narrow.** In each stage one person first extends the shared agreement; then at most six people build at the same time, each in files nobody else touches; then one person joins the work, and fresh reviewers who built none of it play the result. Put extra effort into review and a second round, not into more builders. At most two rounds of review and fixing per stage: what is still open goes into `STATUS.md`. Whether it feels right is Phoenix's call, not the team's." Add to 5.1: "Then stop. Do not keep adding." Decision for Phoenix: accept a cap of six builders at a time (my pick) or keep it open.

## 4. [major] 5.3 (last bullet), 5.6
PROBLEM: "Agree first, then split ... each person owns their own files and nobody edits another's" comes from the first run, where the split was by layer and happened once. Now there are seven feature stages and every stage touches the same rules, picture and sound files. The document does not say how the two fit. The likely outcomes: one giant agreement for all seven stages written in stage 1 (last time it grew to 164 KB, three times the design document, and every worker had to read it; and it would be wrong as soon as Phoenix changes the slot machine after stage 3), or several people editing the rules file at once. It also gives no way to ask for a change in somebody else's file, which two workers needed last time and had to work around.
FIX: Replace the last bullet of 5.3 with: "**Agree first, then split, in every stage.** At the start of a stage one person writes down what this stage shares: new numbers in the config, new state, new events, and who owns which file in this stage. A fresh reviewer checks it before anyone builds on it. Keep the agreement short, and keep it in code where you can: the config, the state and the event list are the agreement. After that each person owns their files for this stage and nobody edits another's. Need a change in someone else's file? Write it under 'Requests' in your notes and work around it; the integrator applies it. The rules and the config have one owner at a time."

## 5. [major] 5.6 (stage table), 4.5, 5.5
PROBLEM: Four things sit in the wrong stage. (1) The test menu is "empty" in stage 1 and "full" in stage 6, but Phoenix needs the TRY switches in stage 3 to answer "do I want one more spin?" with and without sticky reels, the pot and the Giant Fruit. (2) The bot appears only in stage 6, yet "the tests pass" after every stage, and the walk of 2.5 s ("the economy rests on this number", 2.2) should be measured in stage 2 when the layout is cheap to move (lesson in 5.4: layout first, prices second). (3) The beat is listed under stage 2 sounds, but 3.3 makes it a rule of the game (things land on ticks, a spin is a whole number of beats); if it is not in the rules skeleton of stage 1 it will be added as a sound effect and everything is redone later. (4) Stage 4 says "every upgrade" but the kittens come in stage 5; group B opens with Hauler Cat, so the stage 4 build has holes and its pacing means nothing. Also stage 1 gives Phoenix only "walking around the yard", which wastes the cheapest moment to catch "it looks like a phone game".
FIX: Replace the table rows and add one line under it:

| 1 Ground | the shared agreement, the config, the rules skeleton with its test and the beat clock, a bot that can walk, the window, movement, the menu, the test menu frame, a grey yard in the chosen look with every landmark in its place, one style sample (a fruit, a coin, the player, a kitten) | does it open by double-click? does it look like a computer game? is walking crisp? |
| 2 The manual loop | (as now), the bot plays the loop, the walk from tree to stand is measured | (as now) |
| 3 The slot machine | (as now) | (as now), with each switch on and off |
| 4 House and pads | the house in parts, pad groups, every upgrade except the kittens (cat pads stay hidden, rooms stay empty), tooltips, a first rough pacing run | do I want the next part? |
| 5 Kittens | (as now), second pacing run | (as now) |
| 6 Whole game | the ending, saving, pacing tuned by the bot, the test menu finished (copy as text) | (as now) |

"Every stage adds its own switches and sliders to the test menu, teaches the bot the new part, and extends the nothing-lost test. Test menu settings are remembered from stage 2 on."

## 6. [major] 5.6 (stage 7), 5.8
PROBLEM: Independent review is a stage of its own at the very end. "Review everything with fresh eyes" in the first line names no place. Last time the review that paid most was the earliest one: two fresh readers found 34 problems in the shared agreement before the wide wave built on it (docs/notes/foundation-fixer.md). A review after stage 6 finds problems when they cost the most, and all eleven checks of 5.8 are first run when there is no time left to act on them.
FIX: Add to 5.6 under the table: "Fresh eyes come three times. (1) On the shared agreement, before anyone builds on it. (2) At the end of every stage, by someone who built none of it, who plays the build in a real browser and checks it against Part 2 and the table in 3.6. (3) The full attack in stage 7. The checks of 5.8 that can already run (1, 2, 3, 7) run at the end of every stage on what exists; all eleven run at the end." Change the stage 7 row to start with "all eleven checks; fresh reviewers attack ...".

## 7. [major PHOENIX] 5.7, 5.6
PROBLEM: 5.7 says what Phoenix asks himself, but not how a build reaches him, where his verdict goes, or whether the team waits. Without that, either the run stalls at every stage, or it runs through all seven and his verdict on the bare loop arrives after the house and the kittens are built on top of it. Also: five questions plus eight scores, six times, is 78 answers; for someone who dislikes long reading that will not happen, and the team will get nothing.
FIX: Add to 5.7:

"**How a stage reaches Phoenix.** The team leaves `builds/stage-N.html` and a note of at most ten lines: what is new, what to try, the keys, what is known to be broken, and the stage's question. Phoenix plays, talks, and pastes the settings text from the test menu. His words are saved in `docs/feedback/stage-N.md`. The lead turns them into a short list: fix now, try behind a switch, or idea bank. The fixes are the first step of the next stage.
**Stops.** After stages 1, 2 and 3 the run stops and waits for him: these are the heart, and his verdict can change everything after them. Stages 4 and 5 leave a build to play but the work goes on; his notes are picked up at the next stage start. After stage 6 he plays the full game while stage 7 runs."

And shorten the scoring: "After each stage: the stage's question, plus One more, Skip and Tolerating. The eight scores only after stage 2 and stage 6." Decision for Phoenix: which stops are hard (my pick: 1, 2, 3).

## 8. [major PHOENIX] 5.2 (concept art), 6.7, 1.3 point 7
PROBLEM: The document says two things about concept art: "Follow its mood, colors and shapes" (5.2) and "the final art style is a separate step after the run" (5.2, 6.7 in the do-not-build part). A team handed pictures will chase them, and art was a third of the workers last time (four of them). Three more risks with pictures: each worker who opens them reads them differently, so ten hands draw ten looks; AI concept art shows things that are not in the game (buttons, extra buildings, features) and the team may build them; and if the pictures arrive after the start, work already drawn does not match.
FIX: Replace the first two bullets of 5.2 with:

"- **Decided: [2D / 2.5D / 3D].** [five lines from the look test]
- **Concept art** is in `docs/concept/`: at most six pictures, each with one line from Phoenix saying what to take from it. It shows mood, colors and shapes. It never adds anything to the game: where a picture and this document disagree about what exists, this document wins. A rough likeness is enough; the real art comes after the run.
- **One person reads the pictures.** In stage 1 the art lead turns them into a short style sheet (the colors as numbers, outline, light, proportions) and one style file in code that every drawing uses. Everybody else follows the style sheet, not the pictures. So many hands draw one look, and a later change of style is a change in one place.
- Stage 1 ends with a style sample. Phoenix says yes before more is drawn. Pictures that arrive later are taken in only between stages, through the style sheet."

Phoenix must supply the pictures with their one-line captions, or say plainly "no concept art for this run".

## 9. [major] 5.4
PROBLEM: The lessons about the game are good, but the lessons about working are thin, and those are the ones that cost the weekend. Missing: review the agreement before the split (34 findings); keep the agreement short (164 KB last time); a successor should read and keep inherited work (every second-wave worker found the inherited file sound, none needed a rewrite); the team's browser could not open the game from disk; live sound tests played out loud on Phoenix's computer (docs/notes/audio.md); measuring tools were written in a temporary folder and are gone; a check can pass and miss the point ("Idle 2 minutes: Pass: the cats sold 175 fruit alone" was the walk-away problem, reported as a pass). One lesson is worded the wrong way round: "scenery must not hide the place where customers appear". In the first prototype the trees were put there on purpose to hide it; the trouble was that they looked as if they grew on the road. With ultrawide screens now required (4.1) this matters. Two lessons only repeat 2.6 and 2.7 (identical customers, plus signs) and can go, so the list does not grow much.
FIX: Replace the list in 5.4 with:

"**About the game**
- It came out looking like a phone game: big buttons, a layout built around a thumb. Design for a monitor from the first sketch.
- The guide arrow never pointed at the first upgrade, because coins kept arriving and 'collect coins' came first. An upgrade the player can pay must outrank the coins.
- A yellow or orange round fruit in a white thought bubble looked like a fried egg.
- On a wide screen you can see the spot where customers appear and vanish. Trees put there to hide it looked as if they grew on the road. Let customers walk in from beyond the edge of the picture at every screen width.
- Saving in the middle of a payment gave the price back twice. Loading a save left bought pads in a wrong state. Test saving and loading at many moments of a game.
- The bot's walk from tree to stand includes picking fruit up on the way, so it is slower than the plain distance suggests. Tune the layout first and the prices second.
- A check can pass and miss the point: 'two minutes without input, no errors' passed while walking away was finishing the game. For each check, ask what Phoenix would notice.

**About working**
- A usage limit can stop any worker in mid-work. Everyone saves working code early and often and keeps a short progress note (done, in progress, next). Whoever continues reads what is there first and keeps what is sound: last time almost nothing inherited needed a rewrite.
- Two fresh reviewers found 34 mistakes in the first shared agreement before anyone built on it. Review it before the split.
- That agreement grew three times as long as the design document, and every worker had to read it. Keep it short; let the code be the agreement.
- People building at the same time each build and open their own copy of the game, in their own browser tab, never one shared file.
- A browser window that is not visible slows its animation down. Drive the game step by step when checking it, and measure speed only in a visible window.
- The team's browser could not open the game from disk; it looked at it through a tiny local server. The double-click start must still work.
- Live sound tests played out loud on Phoenix's computer. Test with the volume at zero and measure sound without playing it.
- Tools that measure the game live in the project, not in a temporary folder."

## 10. [major] Part 6, Part 7, 0 (list of parts)
PROBLEM: About a fifth of the document (139 of 682 lines) is material the builders are told not to build (Part 6) or cannot use (Part 7). Every worker reads it every time. An idea bank in a builder's brief is a known pull: "record sign", "jackpot shockwave" and "fever" are exactly the kind of small extra an eager team adds. Part 7 points at three source files (`docs/playtest-notes...`, `docs/interview...`, `docs/chatgpt-ideas...`) that will not be in the new folder on purpose; a worker will go looking for them, and the next folder up holds the old prototypes. And the list "Decisions Phoenix still owes" will be untrue on the day of the run.
FIX: Cut Parts 6 and 7 out of GDD-v2.md into their own file, `IDEAS.md` (idea bank, then the wish table), which stays in the old project folder and is not copied to the build folder. Nothing is lost and Phoenix's own reading gets shorter. Leave three lines in GDD-v2 in their place: "**Not in this run, on purpose:** anything after the house is finished (prestige, endless mode), events and more surprises, a second stand or cooking, a story, a bigger world, the final art style, music, a phone version. These ideas are saved elsewhere. Do not build them, and do not block them." Fix the list of parts in section 0. Tell Phoenix it was moved, not deleted.

## 11. [minor] 0 (second paragraph)
PROBLEM: "If you see a better way to reach the feeling described here, take it and write down what you did" is written for one reader. With many builders, each one takes a different better way, and the parts stop fitting: the freedom needs an owner and one place where it is written. It also has no edge: may the team drop a TRY feature, or change a step of the loop? Phoenix's own working rules say changes to the core loop go to him first.
FIX: Add to section 0 after "take it and write down what you did": "This freedom belongs to the team, not to each builder alone. A change to what the game is (a rule, a TRY feature left out, a different layout) is decided once by the stage lead, written in `DECISIONS.md` with the reason, and then everybody follows it. Adding or removing a step of the loop in 2.1 is Phoenix's decision."

## 12. [minor] 0, 5.4 (first sentence), launch setup (not in the document)
PROBLEM: "Blind" depends on where the new folder is, and the document cannot say that. Facts found: the current project path has a space and a "!" (every command must quote it) and sits in iCloud Drive (many workers writing small files plus git inside a syncing folder is a known source of duplicate and missing files; I found none in the current folder, so this is a risk, not an observed fault). The folders next to it ("Slot Tree", "New Game 2", "Stackpot!") all hold older fruit-tree prototypes, so a new folder beside them is one `ls ..` away from not being blind. `tools/econ-v2/` holds a ready rules model of this exact game; it must not travel.
FIX: No change to the game text. For the launch: make the folder outside iCloud and away from the old projects, with a plain name, for example `~/Games/stackpot-heart`. Day one it holds only: GDD-v2.md (final, no placeholders, Parts 6 and 7 moved out), `docs/concept/` with captioned pictures, the Three.js file if 3D won, an empty `STATUS.md`, `DECISIONS.md`, `docs/feedback/`, a `.gitignore`, and a first git save. It must not hold: the old `src/`, `index.html`, `docs/CONTRACT.md`, `GDD.md`, `GDD-full-game-notes.md`, `NOTES.md`, `PLAN.md`, `TODO.md`, `docs/notes/`, the look-test code, `tools/econ-v2/`, the playtest notes, the interview, the ChatGPT ideas. One line in the launch prompt: "Read nothing outside this folder."

STRENGTHS:
- The stages are cut by feature, not by layer. The first run split by layer (rules, drawing, effects, sound, HUD, four art files) and nothing was playable until every layer was done. Here every stage ends in something to play, with one question for Phoenix. Keep the cut and the order.
- 5.3 keeps rules and picture apart, with a seed, fixed steps and a list of events. This is what let second-wave workers pick up cut-off files last time, and what lets a bot play thousands of games. Keep it exact, as it is.
- "Agree first, then split" and the progress-note lesson are both there. They are the two things that rescued the first run.
- 5.4 is framed correctly: "Facts, not designs". None of the game lessons describes the old layout, the old pads or the old goal, so it does not pull the team back to the old game.
- Every TRY feature has a switch, and the test menu can copy its settings as text. That is a ready-made channel for Phoenix's verdict on numbers; it only needs to exist from stage 2, not stage 6.
- 5.5 gives the tuning order (the walk, then one factor for all prices, then single prices) and forbids fixing pacing by adding waiting. That order saved a lot of blind tuning last time.
- 5.8 asks for measured numbers and for failures said plainly, and 3.5 admits that nobody on the team can hear. Honest limits like these keep the hand-back trustworthy.
- 5.1 defines done in one sentence, and section 0 names only three firm things. The document is loose where it can be; the fixes above keep it that way (about 30 changed lines, and two parts moved out).

REPORT:
## The run I would launch

### Critical path
Shared agreement (stage 1) -> rules of the manual loop (stage 2) -> Phoenix's verdict -> slot machine rules (stage 3) -> Phoenix's verdict -> house and pad rules (4) -> kitten rules (5) -> tuning (6). The rules and the config are the spine: one owner at a time, always. Tuning can only start when everything is in. Phoenix is on the critical path only after stages 1, 2 and 3.

- **Must be narrow:** writing and extending the agreement, the rules file, the config, joining the work, tuning, fixing after review.
- **Can run wide:** drawing, motion, sound, HUD, tests and bot (once the stage's events are agreed), and all reviewing.
- Stages 3 and 4 could technically run side by side (tree versus pads and house). I would not: it saves clock time, not usage, both touch the rules, and Phoenix could no longer judge one thing at a time.

### Stages (sessions are rough estimates)

| Stage | Shape | Builders at once | Reviewers | Stop |
|---|---|---|---|---|
| 0 Pre-flight (lead alone) | make the folder, copy the final document, pictures, library, first git save | 0 | 0 | Phoenix says "start" |
| 1 Ground | 1 writes agreement, config, skeleton -> 2 fresh reviewers -> 1 fixer -> 3 builders (window, input, menu, build to one file / rules skeleton, beat clock, test, walking bot / grey yard, style file, style sample) -> 1 integrator | 3 | 2 + 1 | HARD, short: double-click works? looks like a computer game? look right? |
| 2 Manual loop | 1 extends agreement -> up to 6 (rules / tests and bot / world and objects / motion: stack, arcs, coin flow / beat and sound / guide marker and HUD) -> 1 integrator -> review -> fix -> second review | 6 | 2 (rules line by line; feel and screen in a browser) | HARD: is the bare loop fun for three minutes? |
| 3 Slot machine | 1 -> 4 (machine rules / reels and celebrations / the tree's voice / tests plus measured odds over many spins) -> 1 | 4 | 2 | HARD: one more spin? each switch on and off |
| 4 House and pads | 1 -> 5 (rules / house picture / pads and tooltips / upgrade looks / tests, bot, rough pacing) -> 1 | 5 | 2 | soft: build left to play, work goes on |
| 5 Kittens | 1 -> 4 or 5 (kitten rules / kitten picture and entrances / sound / tests, bot, pacing) -> 1 | 5 | 2 | soft |
| 6 Whole game | serial: saving, ending, test menu finish, then ONE tuner alone on the config | 3 | 2 (save and load abuse; pacing numbers) | Phoenix plays the 20 minutes |
| 7 Proof | 4 reviewers wide (rules, feel, screen at three sizes, first-time player by keyboard) -> 1 or 2 fixers in turn -> all eleven checks -> NOTES.md | 2 | 4 | hand-back |

About 60 worker sessions in total. The first run was two waves of 10 to 14, so about 25, and that used one weekly limit. So plan for the limit to run out at least once in the middle. That is fine if the three rules of 5.6 hold. Natural places for a limit reset: after stage 3 and after stage 6. If the limit is tight, cut the second reviewer in stages 4 and 5 first; never cut the review of the agreement or the review of stage 2.

Launch it as separate runs, not one: run A = stage 1, run B = stage 2, run C = stage 3, run D = stages 4 to 7. Each run starts by reading `STATUS.md` and the feedback file. While Phoenix plays at a hard stop, nothing runs and nothing is spent.

### The rules every run gets (all in the proposed 5.6 text)
1. The last good game (`builds/stage-N.html`, saved in git under that name) is never touched; only the integrator makes it, only on green tests; only the integrator saves to git.
2. Small steps: each ends with tests green, saved, `STATUS.md` updated; unfinished features stay switched off.
3. Narrow, wide, narrow; at most six builders at once; at most two review-and-fix rounds per stage.
4. Fresh eyes on the agreement before the split, and on every stage before it is named good.
5. Tests run with the sound volume at zero.

### Is "effort is not limited" compatible with "what exists must run"?
Yes, but only with rules 1 and 2. Unlimited depth (more review, a second round) is safe. Unlimited width is not: a wide wave fails all at once. And "repeat until it is right" needs an end, because the team cannot feel or hear: two rounds, then Phoenix judges.

### The look, arriving as pictures
- 2D / 2.5D / 3D is a hard gate: without it, only the rules can be built.
- Concept art is a soft gate if the look lives in one style file: it can arrive up to the end of stage 1 and still be cheap. After that it is taken in only between stages.
- One art lead reads the pictures once and writes the style sheet; nobody else works from the pictures.
- Do not hand over the look-test code (it is the old prototype underneath). Hand over the five-line recipe in 5.2, and at most two cropped screenshots of objects (a fruit, a coin, the player), not of the whole yard.
- If 3D wins: the Three.js file must be in the folder before the start, and the build must pack it into the one game file. A bundler (esbuild) is already on this Mac at `/Users/phoenixvalentine/.local/node/bin/esbuild`, so no download is needed for that.

### Handing Phoenix a build
`builds/stage-N.html` by double-click, a note of at most ten lines, his spoken notes saved word for word in `docs/feedback/stage-N.md` together with the settings text from the test menu, turned by the lead into fix now / try behind a switch / idea bank. Old stage builds are kept, so he can compare stage 2 with stage 3 side by side and go back if a stage made it worse.

### To decide before pressing start
1. Slot machine (2.3): confirmed, status line removed.
2. Look (5.2): 2D, 2.5D or 3D, with the five-line recipe.
3. Concept art: up to six pictures with one line each, or "none for this run".
4. Hard stops: my pick is after stages 1, 2 and 3, and the full playthrough after 6.
5. Width: at most six builders at once, two review rounds (my pick), or open.
6. Folder: outside iCloud, plain name, not beside the old prototypes (my pick: `~/Games/stackpot-heart`).
7. Budget window: in the interview Phoenix said the free resets last until Thursday, then one full weekly limit. The look tests are not built yet (no `docs/concept/`, no Three.js in the project), so decisions 1 to 3 are what sets the start date, not the team. Decide which runs (A to D) should fall inside the reset window.
8. Parts 6 and 7 moved to `IDEAS.md` and left out of the build folder.

### Not checked
I did not run git and did not open the game. The session counts and the limit estimate are rough; the first run's cost is taken from the brief, not measured. The statement that Three.js ships only as modules is from memory; check it when the file is fetched. The iCloud risk is general knowledge; the current folder shows no sync damage.

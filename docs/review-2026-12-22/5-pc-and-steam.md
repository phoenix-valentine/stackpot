# 1

VERDICT: Part 4 is not enough yet. It states the wish clearly, but it gives the team only one number (player = 1/20 of screen height), and that number is the wrong one: it makes a fruit 24 pixels at 1080p and 16 at 720p, or it shrinks the loop into a small cluster in the middle of the monitor. The first prototype looked like a phone game because its yard was a 12 x 12 square using 48% of the monitor width, it had 44-pixel touch buttons, and the mouse drove a joystick; small characters were not the cause. What is missing for a desktop feel is cheap: one fixed 16:9 world frame that uses the whole width, controller and keyboard control of menus and the end card, a pad sign that works without a mouse, correct behaviour on 144 Hz monitors and in browser fullscreen, and a check that can be measured. Nothing in Parts 4 and 5 blocks Steam, but 4.7 should name Electron, and "open one file" clashes with module files (Three.js) if 3D wins.

## 1. [critical] 4.1, 2.2 (also 2.4, 2.9, 5.6)
PROBLEM: The three layout numbers do not fit together, and no world size is given. Arithmetic at 1920 x 1080, using the first prototype's proportions (player 1 unit wide and 1.4 tall, fruit 0.62, pad 1.2): a player of 1/20 screen height is 54 px, so 1 unit = 38.6 px and the screen shows 50 x 28 units. A fruit is then 24 px (16 px at 1280 x 720), a pad 46 px (31 px), a kitten about 35 px. That breaks 2.4 (16 fruits named at a glance, also in greyscale), 1.2 (cutest kittens), 2.9 (picture + price + bar on a pad: '1,800' alone is wider than a 31 px pad) and Phoenix's own playtest wish to make pads 'bigger, thicker'. The walk is the second clash: at the old speed, 2.5 s is only 270 px, a quarter of the screen height, so the whole loop sits in a small cluster in the middle with empty screen around it (the phone look again). If the team instead spreads tree and stand as in the 2.2 sketch (about 480 px apart), the player must run 3.5 body heights per second (4.4 with boots), which looks like scurrying. On-screen walking speed is fixed by the layout (about 190 px/s, 10 s to cross the screen) whatever the zoom, so smaller characters only look more frantic.
FIX: Replace the second bullet of 4.1 with: "**Use the whole width.** The working things (tree, stand, house, pads, road) are spread over the whole wide picture, not gathered in a square in the middle. Things are a little smaller than in the first prototype, not tiny. Starting values at 1920 x 1080: the picture shows 32 x 18 units, where 1 unit is the player's width (60 pixels). The player is about 85 pixels tall (a thirteenth of the screen height), a fruit about 36 pixels, a pad about 90 pixels. At 1280 x 720 a fruit is still 24 pixels." Replace the second bullet of 2.2 with: "The walk from the spin spot to the stand is about 8 units and takes about 2.5 seconds at the start (3.2 units a second). The economy rests on this number. No pad is more than about 3 seconds from the spin spot or the stand." In 5.6 stage 1, change 'walking around the yard' to 'walking around the yard: are the sizes right for a monitor?'. If Phoenix wants it smaller after stage 1, the floor is 40 x 22.5 units (48 px per unit, fruit 30 px, 20 px at 720p).

## 2. [major] 4.2, 4.4, 2.14, 2.11, 5.8 (11)
PROBLEM: 'A controller: the left stick' is not enough. With only a stick, a controller player cannot open the menu, change the volume, confirm 'start again' or answer the end card. The end card is also unsafe for keyboard players: it appears while the hands are on the movement keys, the game 'keeps running', and one of its two choices wipes the save (4.6). Nothing says how the card is operated. Small holes that break the 2.5 s economy number or sleepy cats: diagonal movement speed is not stated, and a worn stick that drifts counts as input forever.
FIX: 4.2, replace the first bullet: "**Keyboard: WASD and arrow keys.** A **controller**: left stick or D-pad, with a dead zone so a worn stick does not walk by itself. Diagonal movement is not faster than straight. Movement starts and stops crisply, with no sliding." Add a bullet: "Menus and cards work with the keyboard alone, the controller alone or the mouse alone: arrows, WASD, stick or D-pad move the highlight; Enter or A confirms; Esc or B goes back; Start opens the menu." 4.4, add: "The menu also shows the controls in one line." 2.14, add after the card sentence: "Like the menu, the card pauses the game. It opens with 'keep playing' highlighted, keys held at that moment do nothing until they are let go, and 'start again' asks once more." 2.11, add: "'No input' means no movement input; a stick inside its dead zone and mouse movement do not count." 5.8 (11): "...both work, in the yard, the menu and the end card".

## 3. [major] 2.9 (Reading a pad, and the room sentence), 4.2
PROBLEM: 'Stand beside it for a moment' is a weak answer without a mouse. (1) Players walk onto a pad, not beside it, and on the pad the coins start flowing after 'a short moment', so they pay before they read. (2) The new choice inside a group (the answer to weak agency, 1.4) needs comparing four pads. With a mouse that is one sweep; with keys it is four walks and four waits, on a wide yard where one group is spread over tree, player, stand and house zones. Keyboard and controller players get the worse game. (3) 'Beside' is not defined when pads sit close together. Separate hole in the same section: 'which kitten moves into which room is your choice' names no way to choose with movement only; a team may build a room-picking menu.
FIX: Replace the 'Reading a pad' paragraph: "**Reading a pad.** A picture of what it does, the price, and a bar that shows how much is already paid. Its sign (the name and one line, like 'Carry 12 fruit instead of 6') shows when you point at it with the mouse, and when you walk up to it: the nearest pad within about two steps shows its sign, also while you stand on it. No standing still, no waiting. When a new group appears, every new pad shows its sign for a few seconds, so you can compare from where you stand. A pad you can finish right now looks ready (a gentle bounce or glow) that you can see from across the yard. The house pad's sign says what the next part gives." In 'Paying a pad' give the delay a value: 'after about half a second'. Replace the room sentence: "With six rooms and six kittens, which kitten you hire for the next free room is your choice. The kitten picks its room by itself; there is no room menu."

## 4. [major] 5.3 (first bullet and Speed), 5.8 (7), 3.3
PROBLEM: Nothing says how the 60 rule steps a second meet the monitor. Many Steam players use 120, 144 or 240 Hz monitors. A team that runs one rule step per picture gets a game that plays 2.4 times too fast at 144 Hz (the 112 beats per minute become 269). A team that caps drawing at 60 gets visible stutter on those monitors. The old brief had this rule; version 2 dropped it. 'Steady sixty pictures a second' in 5.8 even pushes toward the wrong reading.
FIX: Add to the Speed bullet in 5.3: "The game plays at the same speed on 60, 120, 144 and 240 Hz monitors: the rules always step 60 times a second, and the picture is drawn at the monitor's own rate and smoothed between steps. Never one rule step per picture." Change 5.8 (7) to: "Speed with every cap full: no dropped pictures at the monitor's rate (at least sixty a second), and the same game speed at 60 and at 120 Hz or more, measured in a visible window."

## 5. [major] 4.1, 4.2, 5.3
PROBLEM: A game in a browser tab behaves like a web page unless told not to, and that is half of the 'not a real desktop game' feeling. Facts: in browser fullscreen, Esc leaves fullscreen and the page does not get the key, so 'Esc opens the menu' fails exactly when Phoenix plays fullscreen. When the window loses focus while a key is held (Alt-Tab, later the Steam overlay), the key-up never arrives and the player walks alone forever, which also keeps the sleepy cats awake. Arrow keys and Space scroll a page, right-click opens the browser menu, dragging selects text. A canvas stretched instead of drawn at real pixels looks blurry on 4K and Retina screens.
FIX: Add one bullet to 4.1: "**It must not behave like a web page.** No scrolling, no selecting text, no dragging pictures, no right-click menu. The picture is drawn sharp at the real pixel size of the window, also on 4K and Retina screens. The mouse pointer hides after a few seconds without mouse movement." Add to 4.2: "F switches fullscreen. In a browser, Esc leaves fullscreen before the game sees it: treat leaving fullscreen as opening the menu, and let P open the menu too. When the window loses focus, all held keys are let go and the game pauses." (5.3 already pauses a hidden window; this adds a visible window that lost focus. If the lead prefers the yard to keep running on a second monitor, keep only 'held keys are let go'.)

## 6. [major] 5.8 (3), 5.4 (first lesson)
PROBLEM: 'It does not look like a phone game' cannot be checked by a team that only measures, and the lesson in 5.4 names the wrong main cause for a new team to avoid. The measured causes in the first prototype were: a 12 x 12 unit yard 'the same in portrait and landscape' that used 924 of 1920 pixels with scenery left and right; HUD buttons of at least 44 px; a joystick under the mouse; design for a 390 x 844 phone first.
FIX: 5.4, replace the first lesson: "It came out looking like a phone game: the yard was a square in the middle of the monitor with scenery left and right, the buttons were finger-sized, and the mouse drove a joystick. Lay the yard out across the whole width from the first sketch." 5.8 (3), replace the last sentence with: "**The desktop check**, measured on the pictures: at 1920 x 1080 the working things (tree, stand, house, pads) reach into the left and the right quarter of the screen; the display in the corners covers less than 2% of the screen and no button is larger than about 40 pixels; no joystick or touch button is visible; at 1280 x 720 no text is under 14 pixels and no fruit under 24 pixels." Add 1280 x 800 to the list of sizes.

## 7. [major] 4.1 (last bullet), 2.7
PROBLEM: The balance is the most watched number in the game (2.7: it climbs coin by coin; 2.9: it drains into a pad), and Part 4 puts it in a corner with no size. On a 24-inch monitor the coin tray and a top corner are about 1,300 pixels (roughly 30 degrees of view) apart: the player cannot watch the coins fly and the number climb together, so the best pay-off of 2.7 is lost on exactly the screen the game is made for. On ultrawide screens a corner display is even further away. With no sizes given, a team has nothing between 'phone button' and 'too small to read'.
FIX: Replace the last bullet of 4.1: "The corners hold a small, quiet display: the coin balance and a small menu button. Starting sizes at 1920 x 1080: balance about 30 pixels tall, other text about 20, the menu button about 36; all scale with the window height. A corner is far from the action on a monitor, so **while coins flow in or out, the balance also shows as a small number beside the player** and fades when the flow stops. On screens wider than 16:9 the display stays at the corners of the yard, not at the far edges of the monitor." In 2.7 change 'the number at the top climbs coin by coin' to 'your balance climbs coin by coin (4.1)'.

## 8. [major] 4.3 (against 2.9, 2.4, 2.14, 2.7)
PROBLEM: 4.3 contradicts other sections. 'No labels floating in the world' against the pad sign of 2.9, which is a label in the world; a literal team will move the sign into a box at the screen edge or drop it. Text is allowed only 'in menus and tooltips', but the end card (2.14) has text and the discovery moment (2.4) shows a fruit 'with its rarity' without saying if that is a word. 'Numbers are abbreviated (1.2K)' against 2.7: a balance shown as 1.2K cannot climb coin by coin, and the biggest number in the heart is 9,000, so shortening is a phone habit with no use here. The special customer and the Lever Cat's call are wordless as written and need no change. One missing point for Steam later: text scattered through the code blocks translation.
FIX: Replace 4.3: "Short English text is allowed in menus, on the end card and on signs. A sign is a pad's name and one line, or the name of a new fruit at its discovery moment. Signs show only for a moment or when the player asks (pointing, or walking up). Nothing in the yard carries a lasting label, and there are no tutorial paragraphs. All text sits in one list in the code, so it can be translated later. Numbers are written in full with a comma (1,400); nothing in the heart is big enough to need shortening. The numbers in the yard and the corner are drawn in the game's own style, not in a plain system font." In 2.4 change 'with its rarity' to 'with its name and its rarity glow'.

## 9. [major] 4.1 (first and third bullet), 5.8 (3)
PROBLEM: There is a rule only for wider screens ('extra width shows more scenery'). Nothing covers taller shapes: 16:10 laptops, 1280 x 800 on a Steam Deck, or a window the player drags to any shape. A team will crop the road or the tree, or show black bars. The renderer, the HUD and the mouse (pointing at pads) must agree on one fit rule, so this is one of the few places where exact wording is needed.
FIX: Replace the first bullet of 4.1: "Designed for a wide monitor: 1920 x 1080 first. The yard is one fixed 16:9 picture that is always shown whole, scaled to fit the window. A window of another shape (ultrawide, 16:10, any resized window) shows more scenery at the sides or at top and bottom: never black bars, never a cut-off yard. It must look right at 1280 x 720, 1280 x 800, 1920 x 1080, 2560 x 1440 and 3440 x 1440. Smaller or stranger windows only have to stay usable."

## 10. [major] 4.7, 5.3 ('No network'), 5.2, 4.6, 5.8 (2)
PROBLEM: Facts checked today. 'Electron or Tauri are the usual choices' is too even. Electron carries its own Chrome, so the game looks and sounds the same everywhere, and the ready-made Steam tools (steamworks.js) are built for Electron and NW.js; shipped web games on Steam use these. Tauri uses a different built-in browser on each system (WebView2, WebKit, WebKitGTK), has no ready Steam binding, and the Steam overlay is reported not to work with it. For a game whose product is sound timing, that is the risky choice. Nothing in Parts 4 and 5 blocks Steam, but three things should be said now: (1) 'the game starts by opening one file' clashes with module files, because browsers block module scripts opened from a folder, and Three.js has shipped only as modules since release 161; if 3D wins, a team will hit this. (2) Saving and fullscreen should pass through one small piece that the shell can replace (file saves, Steam Cloud, quit, achievements). (3) No browser is named for testing.
FIX: Replace the second and third sentence of 4.7: "A browser game goes onto Steam inside a desktop shell that turns it into a normal program with its own window. Electron is the planned shell: it carries its own Chrome, so the game looks and sounds the same on every computer, and ready-made tools connect it to Steam (achievements, overlay, cloud saves). So in this run: test in Chrome. No web server and no network. The build is one folder whose one file runs when opened, so all code is packed into plain script files (Three.js included); no module files are loaded at run time. Saving, fullscreen, and later quitting and achievements go through one small 'platform' piece that the shell can replace. The save is one piece of text with a version number." Add to 3.5 after 'swapping a sound is one line': "Later sound files are packed into the build, because a game opened from a folder cannot fetch files."

## 11. [minor] 4.5
PROBLEM: Four small faults in the test menu. F1 is the browser's help key, and on a Mac keyboard the F keys change brightness and volume unless Fn is held; Phoenix works on a Mac. 'All prices, house prices' as sliders means about 30 sliders, against 'the settings that matter, not every number' and against 5.5, which tunes prices with one factor. 'Changed settings are remembered' is a trap for a designer who judges by feel: he forgets a slider and judges the wrong game. Nothing says if the game runs while the panel is open, and tuning by feel needs it running.
FIX: Change the opening to: "Give him a panel (the ` key under Esc opens it, and so does the pause menu) with the settings that matter, not every number. It sits at the side, the game keeps running behind it, and it can stay open while he plays. It needs only mouse and keyboard." In Sliders replace 'all prices, house prices' with 'one multiplier for all pad prices, one for all house prices'. Add after 'copied as text': "While any setting differs from the default, a small mark in the corner says so (for example 'test: 3 changed'). The bot tests always use the defaults."

## 12. [minor PHOENIX] 4.2 (last bullet), 6.9
PROBLEM: 'A touch joystick may exist' is the one line that invites the phone back in. Phoenix said 'yeah, why not' in the interview when the joystick was already built; this team builds from zero, so it now costs work. Touch has no pointing, so pad signs need a second method; a menu button for a finger must be 44 pixels, which is exactly the phone look the run must avoid. No check in 5.8 covers it, so it would ship untested.
FIX: Decision for Phoenix: cut touch from this run. Proposed wording for the last bullet of 4.2: "No touch controls in this run. A phone version is its own later project with its own layout (6.9)." My pick: cut it.

STRENGTHS:
- Movement is the only action, the mouse only reads, no click-to-move (1.3, 4.2). This is the right input model for keyboard and controller, and it is why the game can work on a Steam Deck later with no redesign. Keep it.
- One screen with no scrolling, with every bottleneck readable from the yard (2.2, 2.15). On a monitor this is a strength: the whole machine is in view.
- The house site on the right, big and visible from the first second (2.2, 2.8). It gives the width of a monitor a purpose. The first prototype had nothing to put there.
- The split in 4.3: a wordless yard, text only on request. The idea is right; only the wording contradicts other sections.
- The technical base in 5.3 is already what a Steam build needs: no network, local files, rules as plain data, a list of events (later the hook for achievements), a window that pauses when hidden, errors shown on screen, reduce motion honoured.
- The game is live at once with no title screen, and the key hint goes away when the player moves (2.13). Right for a prototype; a title screen is later work.
- A small pause menu with volume, fullscreen and a confirmed restart (4.4), autosave, and a broken save that quietly starts fresh (4.6). Short and enough for the heart.
- The test menu idea (4.5): switches for every TRY feature and settings that can be copied as text. It fits how Phoenix works.
- 5.4 keeps the phone lesson as a fact and 5.8 checks screenshots at three sizes. The structure is right; it only needs measurable content.
- Part 4 is short. All fixes above replace lines or add single lines; the part should stay about this length.

REPORT:
ASSUMPTIONS
- Proportions taken from the first prototype's config (src/config.js): 1 unit = player width, player about 1.4 units tall, fruit 0.62, legendary fruit 0.80, pad plate 1.2, reference walk 7 units at 2.8 units/s = 2.5 s, yard 12 x 14 units. A new team may pick other proportions; the conclusions hold unless fruit is drawn much larger against the player.
- Phoenix tests in Chrome on a Mac. Nothing was run or rendered; this is arithmetic and reading only. Script: /private/tmp/claude-501/s/337030842089/scratchpad/review/ux-pc/layout.py
- Web facts were checked by search today; Electron behaviour in Steam Deck game mode was not confirmed (old, mixed reports).

1. LAYOUT ARITHMETIC AT 1920 x 1080
| | px per unit | world on screen | player | fruit | pad (1.2 u) | fruit at 1280x720 | body heights per second for a 2.5 s walk laid out as in the 2.2 sketch |
|---|---|---|---|---|---|---|---|
| First prototype on a monitor | 77 | 24.9 x 14 (yard used 12 of 24.9 wide) | 108 px (1/10) | 48 px | 93 px | 32 px | 1.8 |
| GDD-v2 4.1 as written (1/20) | 38.6 | 49.8 x 28 | 54 px | 24 px | 46 px | 16 px | 3.5 (4.4 with boots) |
| Floor, if smaller is wanted | 48 | 40 x 22.5 | 67 px (1/16) | 30 px | 58 px | 20 px | 2.9 |
| Proposed start | 60 | 32 x 18 | 84 px (1/13) | 37 px | 72 px (90 px if pads become 1.5 u) | 25 px | 2.3 (2.9 with boots) |
- The sketch walk (tree top centre to stand bottom centre, about 42% of the height down and 8% of the width across) is 479 px. In 2.5 s that is 192 px/s at any zoom. Crossing the full width takes 10 s (8 s with boots).
- At 1/20 with the old walking speed, 2.5 s is 270 px: 25% of the screen height and 14% of the width. That is the 'cluster in the middle' result.
- 32 x 18 units with a player 1 wide and 1.4 tall is close to the framing of well-known cozy PC games at 1080p (about 30 x 17 tiles, a character 1 tile wide and 2 tall). 1/20 is the scale of swarm games, whose pickups are simple gems, not 16 fruits to name.
- 60 px per unit scales to whole numbers: 40 at 720p, 80 at 1440p, 120 at 4K. Useful if a pixel look wins in 5.2.

Where things fit in 32 x 18 units (a check that it works, not a blueprint):
- Tree: centre x 16, crown 7 units wide growing to about 10, trunk base near y 5.5. Spin spot beside the trunk, about (18.5, 5.5).
- Tallest tower: 24 fruit capped at about 4 units plus the player = 5.4 units (324 px, 30% of the height). The spin spot must be about 6 units below the top edge or the tower leaves the picture.
- Drop area: about 14 x 5 units below the tree. 100 fruit (the last ground cap) cover about 40% of it. Full, but it is the 'overflowing yard' of 1.3.
- Stand: bottom centre, 6 units wide at the start. Keep x 11 to 21 free for Bigger Stand and the Second Counter. Coin tray at its right. Road: the bottom 2.5 units, full width.
- House: right block, x 24 to 31, about 7 wide and 6.5 tall when finished (two floors and a roof, about 390 px tall). Tent beside it, house pad in front near (26, 9), cat pads below. From the stand to the house pad is about 11 units = 3.4 s; back to the spin spot 8 units = 2.5 s. A house trip adds about 6 s to a loop, which is a fair price.
- Left third: tree, player and stand pads. With the '3 seconds' rule pads stay right of about x 6; the outer strip is scenery.
- Lever Cat call (2.10): the longest walk back to the spin spot is about 5 s, so 'about ten seconds' works on this layout.

2. WHAT MAKES A SMALL COZY GAME FEEL LIKE A DESKTOP GAME
Needed now (all inside the issue fixes):
- Framing: the working things use the whole 16:9 width.
- Scale: one fixed world frame; fruit at least 24 px at 720p.
- HUD: under 2% of the screen, text about 20 px at 1080p, the balance also beside the player during flows.
- Input: keys, stick and D-pad; menus by keyboard, controller or mouse; pad signs without a mouse; no joystick on screen.
- Window: sharp at real pixels, any shape without bars, fullscreen on F, Esc handled in browser fullscreen, held keys let go on focus loss, correct speed and smooth picture at 144 Hz.
- No web-page behaviour: no scrolling, text selection or right-click menu; the pointer hides when idle.
- Numbers in full; a controls line in the menu.
Later (not this run):
- Title screen with Continue, New game, Options, Quit to desktop.
- Options: separate music and effects volume, key rebinding, screen shake switch, interface size, language, window or borderless mode.
- Controller button pictures; rumble on jackpots; a custom mouse pointer; a real game font.
- Stereo sound by screen position (many desktop players wear headphones).
- Achievements from the event list; Steam Cloud through the platform piece.
- Steam Deck: all text at least 9 px at 1280 x 800 (Valve recommends 12), full controller play.
- Idea bank candidates: hold Tab (or a shoulder button) to show all pad signs at once, a PC habit; clicking a kitten makes it purr (a use for the mouse that costs nothing).

3. CONTROLLER AND TOOLTIPS, SHORT ANSWERS
- Left stick only: enough to play the yard, not enough for the menu, the end card or restart. Add D-pad, Start, A, B. The test menu stays mouse and keyboard only (a cut that saves work).
- 'Stand beside a pad for a moment': not good enough alone. Show the sign on approach and while standing on the pad, and show all signs of a new group once.

4. WORDS (4.3) AGAINST THE YARD
- Tooltips: conflict with 'no labels floating in the world'. Fixed by allowing signs on request.
- End card: text outside 'menus and tooltips'. Fixed by naming it.
- Discovery moment: unclear if the rarity is a word. Proposed: name as text, rarity as glow.
- Special customer: wordless as written; no conflict.
- Lever Cat's call: wordless (bubble and arrow); no conflict. The guide arrow is already gone by then (2.13), so two arrows never show together.
- 1.2K: conflicts with coin-by-coin counting. Cut.

5. THE ROAD TO STEAM (facts for later; none of it is work for this run)
- Shell: Electron (or NW.js) is the safe route for a web game. Tauri gives a smaller download but uses a different browser engine per system, has no ready Steam binding, and the Steam overlay is reported not to work with it.
- Electron needs two launch options for the Steam overlay and throttles a background window by default (pause on focus loss fits this).
- Browser fullscreen: Esc always belongs to the browser. Chrome's Keyboard Lock can hold it but asks permission and is missing in Firefox and Safari. In the shell Esc works normally.
- Three.js: the plain script builds were removed in release 161; only module builds remain, and module scripts do not load from an opened file. Bundle it, or pin release 160 or older.
- A game opened from a folder cannot fetch files, so later sound files must be packed into the build.
- Costs and paperwork, Phoenix's decision when the time comes: the Steam Direct fee (about 100 US dollars per game; check the current number), Steamworks sign-up with ID, tax and bank details, a store page that is public as 'coming soon' for about two weeks before release, a review of page and build by Valve, store pictures and a trailer. A Mac build also needs Apple signing.

Sources
- https://github.com/MicrosoftEdge/WebView2Feedback/discussions/4019
- https://www.github.com/ceifa/steamworks.js/issues/71
- https://github.com/JamesMoulang/electron-steam-notes
- https://jslegenddev.substack.com/p/the-struggle-of-wrapping-a-javascript
- https://partner.steamgames.com/doc/steamdeck/compat
- https://developer.chrome.com/docs/capabilities/web-apis/keyboard-lock
- https://github.com/mrdoob/three.js/issues/27763
- https://discourse.threejs.org/t/umd-version-of-three-js-v-161/60912

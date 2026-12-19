# art-ui notes (ui artist, owner group "ui", file src/sprites_ui.js)

## Progress
- FINISHED. (Successor agent; started from the 20-line stub, nothing of the first agent had been saved.)
- `src/sprites_ui.js`: ALL 41 manifest names of owner `ui`, every variant (52 bakes), are real art.
  `FTS.Sprites.placeholders` holds no ui name, `SP.missing` is empty, the console is empty,
  `node build.js --check` passes, `index.artui.html` is deleted, my browser tab is closed.
- Nothing is in progress and nothing is left to do inside my scope. Known problems: none open.
- If somebody continues: the look was judged in a mock (plate + icon + hud's ring and price pill) at 27.9,
  32.5 and 51.4 px/u, colour and grey, and in the real game through an own build; see "Final observations".

## Decisions

- **Pad plate = orchid violet** (`#9a6ff0` cap, `#c4a8ff` dish, `#6238bd` skirt). It is the one hue the yard does
  not have (grass yellow-green, mat periwinkle, roof pink, everything else warm), it is the complement of the
  gold coins and of the gold / green price ring, and warm icons pop on it. "on": the cap stands 0.05 u proud of
  its skirt and has one glossy arc on the rim. "off": pressed flat, grey-mauve (`#857ca4` / `#a299bd`), matte.
  In greyscale on = light dish, off = clearly darker dish. The dish is one plain tone (icon above, price below).
- **Three marks say what an upgrade does**, the same everywhere: yellow up arrow = bigger / more (basket, tree,
  stand) · yellow fast-forward triangles = faster (reels; the boots have a wing instead) · green plus badge = one
  more (counter) · white sparkles = new / precious (new fruit, clover, golden tree, backpacks). The four cats
  explain themselves by what they hold: the lever's red knob, a fruit, a backpack, coins.
- **Pad icons may overshoot their 0.7 u box at the top and the sides, never at the bottom** (`pad: 0.14`).
  Render shows them at 0.8 scale with the box bottom exactly where hud's price pill begins; above and beside
  the box there is still plate. Measured overshoot incl. outline: top <= 0.096 u, bottom <= 0.06 u.
- **Cat Backpacks icon stamps `cat_idle_b:ginger_pack` (seen from behind)**, not the `cat_idle_f` the manifest
  text names: from the front the pack is two 1.5 px straps at phone size, from behind it is the big blue pack.
  Same owner, same cat, same variant.
- **Second Counter = ONE stamped counter + plus badge.** Two overlapping counters were a brown lump at 18 px.
- **Oiled Reels** = the stamped `machine:l1` over stamped `sym_frame` + `sym_blur` (spinning reels), drawn 1.28 x
  taller than life so the three cells read at 18 px, with fast-forward triangles. No oil can: the player cannot
  read the name, and "the machine, faster" is what the upgrade does.
- **Bigger Stand** = the stamped `stand_0` painted at (0.205, 0.3) scale (taller than life, so the striped cloth
  reads), two stamped fruit on the table, the up arrow between them.
- **Signboard** = the stamped `signboard` at 0.6, its post clipped and planted in a tuft of grass (the board is
  the message; the full 2 u post would make it 10 px wide).
- **Bushier Tree / Golden Tree** have no source sprite of a useful shape (the canopy is 5.2 x 2.4 u), so they
  are a small tree of my own in the world artist's language (cloud of lobes lit from the upper left, flared
  trunk), green with apples + arrow, and gold with sparkles. `padicon_goldenTree` is also the end-card medal.
- **Lever Cat** = `cat_pull:calico` with the stamped `lever` turned so that its knob is in the raised paw
  (`look.attach.leverCat.paw`). **Hauler Cat** = `cat_carry_f:ginger` with a stamped apple on its head.
  **Cashier Cat** = `cat_sweep:siamese` and two coins.
- **`stampO()`** (private helper): `SP.paint` into a scratch canvas at the resolution of the picture being baked,
  plus an outline drawn `source-atop`, i.e. only where the stamp lies on what is already painted. Where it
  sticks out, the registry's bake outlines it: no doubled edges, and no twice-resampled bitmap as with
  `SP.draw` at bake time. `stencil()` = the same scratch tinted in one colour (the apple on the coin).
- **One coin design** (`coin()`): thick disc (its side shows below the face), groove inside the rim, an apple
  pressed into the face (stencil of `sym_apple`), one glint. `coin`, `icon_coin`, the coin on the sack and
  the coins of the Cashier Cat icon are the same function. `coin_stack` = three slabs seen a little from
  above; `coin_sack` = burlap sack, red cord, a coin on the belly and one at its foot.
- **Guide marker is white** (warm white, golden shade tone): white is the only colour that is not a fruit, a
  coin, a pad or a prop, and it has the highest value contrast on grass, dirt, mat and plate. The ring is four
  arcs (a target, not one more progress ring) on a soft dark under-stroke. **The arrow is 1.2 x larger than
  its box** (`pad: 0.2`, top and sides): only its tip is positioned, and in the first screenshots it was too
  small to be "impossible to miss". Tip incl. outline ends 0.006 u above the anchor.
- **HUD glyphs**: one chunky shape each, one colour each, and the colour means something: speaker blue,
  muted = grey speaker + red cross, restart orange, play green. End-card icons are little objects (red clock,
  the stamped basket with stamped fruit, the coin).
- **`hud_button`** is built like the balance plate hud.js draws (panel colour, shade lip below); `pressed` =
  face moved down onto the lip and 7 % darker.
- **`icon_thumb` = the pointing hand of phone tutorials** (white glove, red cuff like the player's shirt),
  leaning a little; the fingertip pad is at (0.5, 0.2) of the box = `hudLook.thumbTip`.
- **`icon_keys`**: four key caps in the arrow-key T with arrow SHAPES (triangles), no letters.
- **`joy_base`**: translucent white disc (10 % centre to 30 % rim), ring whose OUTER edge is at exactly 1 u,
  a faint dark line inside it (so it shows on light ground), four quiet direction marks. `joy_knob`: opaque
  warm-white knob with one glint.
- **Particles**: no outline, two flat tones each so that they show on grass AND on the canopy (leaf: light top
  half, dark bottom half; confetti: lit half and shaded half; star and heart: darker rim). `p_glow` and
  `p_ring` have soft edges (`art.soft` / a radial gradient band).
- No text, no font glyph: arrows, plus, check and key arrows are paths.

## Final contact-sheet observations

- `test/sprites.html?owner=ui` at 32.5, 51.4, 96 and 128 px/u, with `boxes=1` and `grey=1`: status line
  "manifest 152 · registered 152 · placeholders left 0"; `window.__sheet.missing` empty; console empty.
- Pixel audit of all 52 baked canvases at 32.5, 51.4 and 128 px/u (dpr 2), read back with `getImageData`:
  no sprite touches its cache edge (nothing is cut), no magenta pixel, size / anchor / outline flag of every
  registered definition equal the manifest (no `w / h / ax / ay` overrides), and no translucent interior in
  any outlined sprite (at most a few antialiasing seam pixels where two outlines meet).
- Boxes: everything lies in its box except, on purpose, the pad icons (top <= 0.11 u and sides <= 0.105 u
  incl. the outline, bottom <= 0.055 u = the outline only), `guide_arrow` (0.175 u above its box, tip on the
  anchor) and the coin at the foot of `coin_sack` (0.03 u). All through the `pad` option; no box changed.
- Things that must line up, by numbers: plate radius 0.588 + outline 0.04 = 0.628 u, so hud's ring at
  `look.pad.ringR` 0.66 (0.615..0.705) closes on it without a gap · `joy_base` ring outer edge at 1.000 u ·
  `guide_arrow` tip (with outline) 0.006 u above the anchor · `icon_thumb` fingertip pad centred on
  (0.5, 0.2) · Lever Cat icon: knob centre 0.085 u right of `look.attach.leverCat.paw`, i.e. in the paw.
- Mock of the pad face (plate + icon at `iconDy`, `iconScale` + hud's ring and price pill, 14 pads on and off)
  at 27.9, 32.5 and 51.4 px/u, magnified 3-4 x, colour and greyscale: each of the 14 icons is named at once
  at 18 px (15.6 px on a landscape phone): basket with arrow, winged boot, reels with fast-forward, peach with
  sparkle, tree with apples and arrow, clover, cat at the red lever, golden tree, cat lifting an apple, cat
  with a blue backpack, apple sign, stall with fruit and arrow, cat with coins, counter with a plus. On and
  off plates differ in greyscale too. On a phone the price pill (13 px minimum font) begins exactly at the
  icon's lower edge: that is why no icon overshoots downward.
- Real game through my own build `index.artui.html` (390 x 844: start with guide marker and move hint, first
  pad, 1:35, 3:20, the `?demo=1&debug=1` scene; 1280 x 720: 7:00 and the finale with the end card): no red
  banner, `__game.check().ok`, `SP.missing` empty, console empty. Coins read as gold at 12 px on the mat and
  in the price pills; the purple "on" pads are found at once among fruit, cats and customers; the white guide
  arrow and ring show on grass, on the spin spot and on the mat.
- Stamped art of the other three artists was final enough to judge every icon (no source was a placeholder).

## Not verified

- Particles inside fx.js's real bursts beyond what the finale screenshot shows (sparkles, glows, stars were
  visible there; leaves, dust, hearts and confetti were only judged on the sheet and in my mock).
- `icon_keys` in the real move hint (it only shows where `(pointer: fine)` matches; judged in the mock).
- The pressed `hud_button` and the joystick during a real touch (judged in the mock at hud's sizes and alphas).

## Requests

- none that blocks anything. Two things for the integration pass to know:
  - `src/sprites.js` (manifest text only): `padicon_catBackpacks` says "= the stamped cat_idle_f:ginger_pack";
    the icon stamps `cat_idle_b:ginger_pack` (see Decisions). Change the description if the table is regenerated.
  - `src/hud.js` (optional): the end-card medal draws the golden tree (gold) on a gold disc; it reads, but a
    cream or deep-blue inner disc one size larger (inner radius `mr - 4`) would make the tree stand out more.

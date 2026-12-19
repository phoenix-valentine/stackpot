# Character artist — notes

File: `src/sprites_chars.js` (only this one). Manifest owner group `chars`: 41 names, 249 variants, all drawn. `FTS.Sprites.placeholders` contains none of them.

## Progress

(kept up to date after every milestone; a successor continues from here)

- **State found (second agent, start):** `src/sprites_chars.js` (873 lines) left by an interrupted agent, no notes, nothing verified.
- **Round 1 look (done):** all 41 names / 249 variants render, no placeholder, no magenta, `SP.missing` empty. Looked at ppu 32.5, 51.4, 100, 128, 230 and in mock scenes. Verdict: the inherited art is good (straw-hat farmer, six clearly different coats, six customer looks) and was KEPT; it needed polish and verification, not a rewrite.
- **Round 2 (done, saved, `node build.js --check` ok):**
  - [x] cache-edge clipping fixed: tails / packs / basket pulled in, every character sprite registered with `pad: 0.11`.
  - [x] `cat_sweep` redrawn: leaning forward, far paw stretched out along the ground, near paw pulled back (a raking motion, no longer two parallel logs).
  - [x] `cat_pull`: head leans away from the lever, the arm goes up BEHIND the cheek, paw circle centred exactly on `attach.leverCat.paw`.
  - [x] backpack from the front: bigger, in front of the tail on the cat's back side (screen-left), dark flap + gold buckle; thicker chest straps.
  - [x] `cust_basket:*_full`: fruit stamped at unit 0.42 in front of the handle, heaped above the rim; empty baskets show a dark inside under the handle arch.
  - [x] Speedy Boots wings: three pointed feathers swept up and back.
  - [x] player `basket`: a real bowl (bezier), never wider than its rim; widths 0.58 / 0.72 / 0.86 u.
- **Round 3 (done, saved, check ok):** see-through pinholes removed. With the arms up (carry, cwalk, cheer) the cats' tail now swishes LOW (`TAIL_FRONT_UP`, `TAIL_BACK_UP`): a tall tail and a raised arm pinched a 3 px speck of grass between them. Hole detector at 65 px/u over all 249 variants: no enclosed see-through area left.
- **Final checks (done, numbers under "Final contact-sheet observations").** Re-run on the final file: 249 variants, no problem found.
- **Seen in the real game (done):** own build `index.art-chars.html` with the render agent's scene of that moment, `?demo=1`, `?bot=1&seed=3` and `&seed=7` after 7 to 9 game minutes, at 390 x 844 and 1280 x 720: player with empty basket / with stacks / boots, haulers with stacks and backpacks, Lever Cat on the stool pulling, Cashier Cat sitting and sweeping, customers walking and queueing with baskets, thought bubble. `__game.check().ok`, no missing sprite, console empty. The build copy is deleted.
- **Left to do:** nothing inside the scope.
- **How I looked:** in my own browser tab on `test/sprites.html` I injected helpers with `javascript_tool` (rows of sprites at a chosen px/u and magnification, mock scenes with shadows / stacks / baskets / bubble / stool + lever + rope / a whole yard, bounding-box, hole and frame-difference scripts) and re-loaded only my file with a `<script src="../src/sprites_chars.js?t=...">` tag. None of that is saved in the project.

## Decisions

- **Kept the inherited structure**: one rig per character in FEET SPACE (origin = the anchor between the feet, y down), `drawPlayer(pose, back, boots)`, `drawCat(pose, back, coat, pack)`, `drawCatSeated(mode, coat, pack)`, `drawCatNap`, `drawCust(pose, back, look)`. Variants are palettes (`COATS`, `LOOKS`) plus small add-ons. The 170 cat pictures (10 variants x 17 frames) come from three draw functions.
- **Tool kit on top of `art`**: `part()` = one flat volume + the house shade crescent (a translucent warm dark laid over the opaque fill gives exactly `art.shade(colour)` for ANY colour underneath, so coat patterns and clothes shade like their base); `limb()` = a shaded thick stroke; both add a thin interior contour (`STYLE.line`) only where they lie on top of another part. Paths are `Path2D` built with the `art.*` path helpers.
- **Player = a little farmer under a big straw hat** (yellow, red ribbon; bow at the back), red shirt, blue dungarees. The hat brim (1.0 u wide) is in every frame and is the widest and lightest thing of the silhouette: nobody else has a brim. Head top 1.335 u above the feet, stack base 1.38.
- **Carrying**: the arms go up outside the brim and the hands end beside the hat crown (z 1.245, x ±0.335), just under the basket's lower corners; from behind the arms pass behind the hat. The basket's foot sits on the hat top.
- **`boots` variant**: tall orange boots (`PAL.player.bootsFast`), a white cuff and a small white wing on the outer side of each boot.
- **Basket** s / m / l: 0.58 x 0.22, 0.72 x 0.30, 0.86 x 0.38 u (heights = `attach.player.basketH`), more woven bands and canes with every size; dark opening where the stack stands.
- **Cats**: head 0.65 u wide on a 0.48 u body; the face sits 0.04 u right of the head centre (three-quarter view to screen-right). Ear tips 0.99 u above the feet, stack base 1.02. One ear flicks in each walk frame, the tail has its own curve per gait.
- **Coats** (colours from `PAL.coats`): ginger = tabby stripes on forehead, cheeks, back and a ringed tail · grey = white mittens, socks and tail tip, dark forehead blaze · tux = black with white blaze, bib, paws; lit green eyes · cream = the pale fluffy one, tuft between the ears, rosy cheeks, darker ears and tail tip · calico = white with one ginger and one black ear patch, patched body, two-coloured tail · siamese = pale with dark mask, ears, paws and tail; blue eyes.
- **`<coat>_pack`**: blue backpack (`PAL.blue`): from behind the whole pack with a dark flap and a gold buckle, from the front a bulge on the cat's back side plus two chest straps, on the napping cat a bundle on its back.
- **Arms up = tail low** (round 3), arms down = tall curled tail.
- **`cat_pull`** is used unflipped: the body faces the camera, the head leans to screen-left and looks up, the screen-right arm goes up to the paw at exactly (+0.25, 0.88) from the feet.
- **`cat_sweep`** faces screen-right (toward the till when unflipped).
- **Customers**: slimmer than the player (0.45 u body, 0.5 u head), bare-headed or with a small hat without a brim. Same body height for all six; they differ in hair, hat, clothes and skin: a bob + pink dress · b afro + yellow sweater, jeans · c grey bun + teal cardigan, long purple skirt · d blue cap + green shirt · e red pigtails + purple sweater · f orange beanie + blue coat, scarf. The screen-right arm is bent with the hand at the handle of `cust_basket` (`attach.customer.basket`, hand 0.175 u above the basket centre) in the walk and idle frames, front and back.
- **`cust_basket`**: handle top at the same place in every size (that is where the hand is); `_full` stamps `fruit_*` sprites with `SP.draw(..., { unit: 0.42 })` (E.1 rule 13): 3 / 5 / 7 fruit.
- **`bubble`**: scalloped white cloud centred on (+0.27, -0.50) from the anchor, two tail puffs down to the anchor. **`zzz`**: three white Z polygons growing to the upper right.
- Every character sprite gets `pad: 0.11` (cache margin; boxes and anchors are the manifest's, unchanged).
- The shade crescent uses `Path2D.addPath` with a `DOMMatrix`; `CAN_SHADE` feature-tests it once, and a browser without it would get flat parts instead of a failing draw function.

## Final contact-sheet observations

Looked at (own tab, `test/sprites.html`): every name and variant at 32.5 px/u (also magnified to device pixels), 51.4, 100–230 px/u, in colour and with `grey=1`; mock scenes with the other artists' current sprites (ground shadow, fruit stacks, basket on the head, customer baskets, bubble with a `sym_*` at half size, stool + lever + rope at the real layout coordinates, a whole late-game yard at 32.5 px/u).

- At phone size (player 32 px, cat 29 px wide): the player is found at once by the hat, in colour and in grey. All six coats are told apart at 29 px in colour; in grey ginger and grey are close in value and differ by stripes against white mittens. Sit, pull, sweep, nap and cheer differ in silhouette. Walk frames differ in legs, arm swing and a body tilt of ±0.05 rad.
- Script results (64–65 px/u, all 249 variants):
  - registered size / anchor / outline flag equal the manifest for all 41 names; `SP.missing` empty; no magenta pixel; no pixel on a cache edge.
  - largest overshoot of a box, outline included: 0.079 u (`cust_basket:m_full`, the fruit heap), characters at most 0.063 u (tails; `cat_cheer` 0.052).
  - opaque bounding boxes from the anchor (x left / x right / top / bottom, u): player 12 frames x 2 variants -0.53 / 0.53 / 1.39 / -0.06 (identical in all 24); `player_cheer` -0.55 / 0.55 / 1.49 / -0.06; cats upright: top 1.05 and bottom -0.05 in all 120 frame-variants, x between -0.51 and 0.49; `cat_sit` -0.45 / 0.41 / 0.87 / -0.07; `cat_pull` -0.50 / 0.41 / 1.00 / -0.06; `cat_sweep` -0.50 / 0.49 / 0.89 / -0.07; `cat_nap` -0.48 / 0.49 / 0.54 / -0.07; `cat_cheer` -0.50 / 0.50 / 1.17 / -0.05; customers 6 frames: bottom -0.06, top 1.28–1.39 by hair / hat (identical over the 6 frames of one look), x -0.44 / 0.48; `cust_cheer` -0.51 / 0.51 / 1.46 / -0.06.
  - frame stability: the head rectangle of the player is pixel-identical between idle / walk1 / walk2 and between carry / cwalk1 / cwalk2 (0 differing pixels, front and back), hat and face identical between idle and carry; customers: 0 differing pixels in the head rectangle over the three frames of every look; cats: the face differs only at the flicking ear base (at most 14 px at 64 px/u).
  - `cat_pull`: the paw is `part(circle(paw.x, -paw.z, 0.068))` with `paw = CONFIG.look.attach.leverCat.paw`; a marker drawn at (+0.25, 0.88) from the anchor sits in the middle of the paw in all variants. In the mock with the real layout numbers (stool at `leverPost`, cat at height 0.45, lever at its pivot) the rope from the paw reaches the knob in the up, half and pulled position and the knob is never covered by the cat.
  - opacity: the art layer has no translucent fill; at 64 px/u at most 6 half-covered single pixels per sprite, in creases where three shapes meet. No enclosed see-through hole in any variant.
  - no text or glyph in any sprite (the file contains no `fillText` / `strokeText` / `font`).
- Bake cost: all 249 variants in about 150 ms at 65 and at 103 cache px/u (worst single bake 10 ms: `cust_basket:m_full`, it bakes five fruit sprites first).
- `node build.js --check`: ok.

## Not verified

- The walk cycle in MOTION: frames were compared side by side and seen in single game frames; the browser pane does not show animation to me.
- A napping hauler with its `zzz` and `player_cheer` / `cat_cheer` / `cust_cheer` in the real game (the states did not occur in the frames I captured); they were checked on the sheet and in my mock scenes only.
- 844 x 390 (27.9 px/u) in the game; the sprites were looked at on the sheet at 32.5 and 51.4 px/u and magnified.
- Safari and Firefox (only the Chromium pane was available). The file uses `Path2D` (with `ellipse`, `addPath`), `DOMMatrix`, `globalCompositeOperation = 'source-atop'` and `fill(path, 'evenodd')`.
- `cust_basket:*_full` and the bubble's symbol depend on the fruit artist's sprites as they are today.

## Requests

- none open. (What I would have asked of `render.js` it already does: `cust_basket` and the player's `basket` are drawn after their bodies, the basket offset is mirrored on a flip, `zzz` sits at (+0.3, 0.5) from the napping cat, shadow widths fit.)
- Observation for the render / world agents, not a request about my file: at 390 x 844 the bunting and fence along the yard's south edge are drawn over the lower half of the Cashier Cat at `cats.cashierPost` (y 11.4); the render notes already list it.

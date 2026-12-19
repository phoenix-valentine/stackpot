# Fruit artist — notes

File: `src/sprites_fruit.js` (only this one). Delivers all 39 manifest names of owner `fruit`, every variant (52 bakes): 16 `fruit_<id>`, 16 `sym_<id>`, `sym_frame` ×5, `sym_blur`, `pips` ×5, `rarity_twinkle`, `rarity_halo` ×2, `rarity_mote`, `rarity_rays` ×5. `FTS.Sprites.placeholders` contains none of them.

## Progress

(Two agents worked in this role. The first drew all 39 names and was cut off during its checks; the second re-checked everything by looking and measuring, redrew what was weak and fixed the reel cell. State below = final.)

- DONE, all 39 names, verified as listed under "Final contact-sheet observations".
- Redrawn by the second agent after a fresh look (each change compared side by side with the old version and its neighbours, colour + greyscale, at 32.5 px/u, 2× enlarged, and at 150 px/u):
  - SUGAR APPLE: the "cluster of pale balls" read as cauliflower or grapes. Now ONE heart-shaped fruit: mid-green skin, a quilt of round embossed knobs that runs off the edge, 9 knobs breaking the outline. (Tried and rejected: U-shaped scale grooves = pine cone; silhouette built from the scale circles = bunch of grapes; criss-cross quilt = pineapple.)
  - PERSIMMON: calyx bigger and darker (`#2a6a34`): in greyscale the old cap had the body's value.
  - STARFRUIT: tilted 0.18 rad, fatter points, yellow-green rind: upright and gold-edged it read as a reward star.
  - POMEGRANATE: crown about 30 % bigger and more flared.
  - LEMON: plumper. JACKFRUIT: fatter, 15 knobs break its outline (smooth it read as a pickle).
  - `sym_frame` + symbol placement rebuilt around what the machine really shows (see Decisions).
  - `pips` bigger (fills its box), `rarity_mote` bigger and brighter (was a 3 px dot), `rarity_rays` richer colour toward Legendary.
- In progress: nothing. Next: nothing inside my scope.
- Known problems: none known in my file. (The browser console of my tab holds one old message "Unexpected token 'else' (from an earlier page load)": the contact sheet loads all four artist files directly, and another artist's file was half-saved at one of my reloads. `node build.js --check` is green.)

## Decisions

- **One drawing per fruit, two sizes.** Each fruit is drawn in a normalised 1 × 1 box; `fruit_<id>` scales it to the fruit size (0.62 u, Legendary 0.8 u), `sym_<id>` to 93 % of the 0.72 u symbol box. On a phone that is 20 px against 22 px: a "simpler" or "more detailed" second version would only make the symbol harder to match with the fruit on the ground. Shade crescent (`STYLE.shadeShift`) and interior lines (`STYLE.lineW`) are converted back to u, so both sizes follow the house numbers.
- **Base colour = `CONFIG.fruits[i].color`** (particles and sparks use the same value). Exception: the Sugar Apple's knobs are paler (36 % toward `#eaf9d2`) and its grooves deeper than its config colour, because `#a8d08d` is almost the grass colour.
- **Avocado is drawn cut in half** (dark pebbled skin rim, pale flesh, brown pit). A whole avocado at 20 px is one more dark blob beside plum, fig and mangosteen; the half is named instantly, also in greyscale.
- **Starfruit is the star-shaped slice**: the whole fruit is a ribbed yellow oval that nobody names at 20 px.
- **Blush instead of a third tone.** Peach, mango, lemon and pear use the `shadeColor` option of `art.shaded`: the one shade crescent is rosy / orange-red / deeper yellow / olive. Still two tones per volume (E.1 rule 3).
- **Markings that are not shading**: the fig's green neck tip and pale streaks, the avocado's flesh rings, the durian's pyramids, the jackfruit's studs, the sugar apple's knobs. Pores of orange, lemon and pear are 0.03 u dots: visible from desktop size up, harmless below.
- **The reel cell is built around the machine's real opening.** Measured on the baked `machine` sprite (all levels): of a 0.84 × 1 cell it shows only x 0.056..0.778, y 0.042..0.952 (its own outline covers the rest). Therefore:
  - footer band from y 0.835 (`BAND_Y`), pips at y 0.8935, radius 0.045, spacing 0.14, centred on x 0.417 = the middle of the VISIBLE band (the first agent's pips at y 0.876..0.972 were cut by the frame);
  - a reel symbol is drawn at 93 % of its box (`SYM_FIT`) and 0.06 u above the cell centre (`SYM_LIFT`); the patterns of the cell are centred on that point. Measured: all 16 symbols, outline included, lie inside x 0.071..0.774, y 0.049..0.815 of the cell: none touches the frame, none reaches the band;
  - Common cells get the same band, empty and muted grey: every cell has the same build and the fruit sits in the middle of what is left (without it the five Common fruits sat 2 px too high).
- **Rarity ladder on the reels** (never colour alone): Common = cream paper, empty grey band · Uncommon = tinted paper, green band, 1 pip · Rare = blue band, 2 pips, a pale spotlight disc · Epic = purple band, 3 pips, 8-ray fan · Legendary = gold paper and band, 4 pips, 12-ray fan. White pips on a saturated plate are the highest contrast available at 3 px and survive greyscale. The cell is a full-bleed rectangle so the cells of a scrolling strip join; a thin seam line marks each cell top.
- **`pips`** (discovery pop) = the same badge alone: a pill in the rarity colour, 0.23 u high, pips of radius 0.07. Common draws nothing.
- **`rarity_halo` is a ring glow, not a disc.** The fruit covers the middle, so the glow is strongest just outside the fruit's rim (Epic: 0.56 of the halo radius, Legendary: 0.72) and weak inside it: a halo that lands on a neighbour does not blot it out (the renderer bakes halo + shadow + fruit into one ground sprite, so halos and fruit are interleaved). Greyscale: Epic = a darker soft ring, Legendary = a light one.
- **`rarity_rays`**: 8 / 10 / 12 / 14 / 16 rays by rarity, short rays between the long ones from Rare up, a breath of the rarity colour behind, a bright heart for the fruit; paler for the low rarities, richer toward Legendary.
- **`rarity_mote`** has a glow that reaches past its 0.16 u box (pad) with a deeper gold rim, so it also shows on pale ground. **`rarity_twinkle`** = white four-point sparkle in a breath of blue.
- **`sym_blur`** is a cream veil (42 %) plus seven vertical streaks with soft ends.
- No text or glyph anywhere. Outlined sprites (`fruit_*`, `sym_*`, `pips`) are painted fully opaque; translucency only in the outline = no sprites.

## What makes each fruit unmistakable (one feature each)

| Fruit | The feature | Value in greyscale |
|---|---|---|
| Apple | heart-round body with a top dimple, stem and ONE leaf to the right | dark |
| Pear | bell: small head on a wide bottom, leaning stem, no leaf | light |
| Orange | a perfect ball with nothing sticking out; green star navel, pores | mid |
| Plum | egg tilted to the right with a long seam line and a thin stem | dark |
| Lemon | plump spindle with a nipple at BOTH ends, tilted | lightest |
| Peach | heart with a pointed bottom, the crease, rosy cheek, leaf to the LEFT | light with a darker cheek |
| Mango | leaning fat teardrop (round back, flat belly), big orange-red blush | light with a dark flank |
| Avocado | cut half: dark rim, pale flesh, round brown pit | dark / light / dark rings |
| Pomegranate | big flared three-point crown on a slightly squared ball | darkest red |
| Persimmon | squat tomato shape under a big DARK four-leaf calyx | mid body, dark cap |
| Fig | onion bulb: narrow neck with a green tip, very fat bottom, pale streaks | dark with light stripes |
| Starfruit | tilted five-point star slice, yellow-green rind, five seeds | light |
| Mangosteen | almost black ball, pale green clover cap, fat stem | darkest, with a light cap |
| Sugar Apple | pale mint heart, the whole skin a quilt of round knobs, knobbly outline | light, dotted, bumpy edge |
| Durian | big sharp spikes all around the outline, pyramids on the face (0.8 u) | mid, spiky edge |
| Jackfruit | the long one: fat studded oblong on the diagonal, pebbled outline, thick stalk, a leaf (0.8 u) | mid-dark, dotted |

Dangerous pairs, side by side at 30 px/u (also 2.2× enlarged), colour and greyscale: orange / peach / persimmon (ball · heart with crease and leaf · squat with dark cap); lemon / mango / starfruit / pear (two tips · leaning teardrop with dark flank · star · bell); plum / fig / mangosteen (tilted egg with seam · striped bulb with pointed neck · black ball with light cap); apple / pomegranate (leaf and stem · crown); pear / sugar apple / jackfruit / durian / avocado (smooth bell · knobbly mint heart · long dotted · spiky · cut half). No pair can be confused.

## Final contact-sheet observations

- `test/sprites.html?mode=fruits` at 30, 32.5, 51.4 px/u, colour and `grey=1`, plus my own rows at 27.9 and 30 px/u with dpr 1 (the coarsest real case, 17 px fruit, looked at pixel-enlarged): all 16 nameable; ground pile and the 6 / 12 / 24 stacks read as fruit, the top fruit of each stack whole.
- Sheet status: manifest 152, registered 152, none of the fruit names among the placeholders; `SP.missing` empty.
- Measured on the baked canvases at 128 px/u, all 52 variants (script run in the page after the last edit): size and anchor of every definition equal the manifest; no sprite touches its cache edge; no magenta pixel; no translucent interior pixel in any outlined sprite; largest overshoot of a box including the 0.04 u outline: fruit 0.057 u (stems of pear, mango, fig; pad 0.08), symbols 0.091 u at the top (lifted stem tips; pad 0.13), pips 0.047 u (pad 0.08), mote glow 0.065 u (pad 0.08).
- Numbers that must line up: `sym_frame` and `sym_blur` are 0.84 × 1 = `layout.tree.reelCell`; three cells at `tree.reels` span x 5.05..7.75 = `tree.reelWindow`; band top measured at 0.835 ± 1 px; white pip pixels measured at y 0.848..0.932 and x 0.168..0.664 (Legendary, four pips): inside the visible window x 0.056..0.778, y 0.042..0.952.
- Mock scenes drawn in the sheet page from the real sprites: three reels inside the real `trunk` + `machine` (l1 and l3, colour and grey, 1× and 2×): rarities told apart by band, pips and pattern, pips countable at 32.5 px/u; a scrolling strip with `sym_blur` at alpha 1 / 0.6 / 0.3; discovery pop (fruit ×3 `hq`, `rarity_rays`, `pips` ×1.4, the fx module's own numbers) on canopy green; a 90-fruit late-game pile with halos, twinkles, motes (colour and grey); the stand with crates; thought bubbles, signboard, pad icon, baskets (other artists' sprites that stamp mine).
- In the real game (own build `index.art-fruit.html`, render.js now draws the scene): `?demo=1`; `?bot=1` at 0:24, 3:20, 7:00, 8:20, 10:20, 11:00 on seeds 3, 5, 7, 11, at 390 × 844 and 1280 × 720 (the last two times with the final file): fruit on the branches, falling, on the ground with halos, in stacks, in crates, on stopped and spinning reels all read; a Rare discovery pop (`__game.emit('discovery')`: big persimmon, blue rays, 2-pip badge) reads; `__game.check().ok`, `__game.errors` empty, `Sprites.missing` empty.
- `node build.js --check`: ok (20 files). `index.art-fruit.html` deleted; the test keys both fruit agents left in the page's localStorage removed.

## Not verified

- The discovery pop inside the real game was seen for ONE rarity (Rare, sample event); the other four only in my mock with fx's numbers. The matched-symbol pulse on the reels was seen in one passing frame only.
- Real devices: everything was judged in the browser pane (dpr 2) and in a dpr 1 simulation.
- The bunting / crates composition around the fruit in the stand (world + render): the fruit there is 12 px wide and mostly hidden by the crate front; that is their layout, not checked further.

## Requests

- `src/render.js` (optional, 2 px): the gold `p_glow` under a matched reel symbol is centred on the cell centre; the symbol's centre is 0.06 u higher (the foot of the cell is the rarity band). Draw the glow at `cy − 0.06 * ppu`.
- `src/sprites_world.js` (`machine`), information only: `sym_frame` assumes the openings show y 0.042..0.952 and x 0.056..0.778 of a cell. If the openings or the frame outline change, `BAND_Y` / `PIP_Y` / `PIP_X` / `SYM_LIFT` at the top of the registration block in `sprites_fruit.js` must follow.

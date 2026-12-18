# Fruit artist — notes

File: `src/sprites_fruit.js` (only this one). Delivers all 39 manifest names of owner `fruit`, every variant (52 bakes): 16 `fruit_<id>`, 16 `sym_<id>`, `sym_frame` ×5, `sym_blur`, `pips` ×5, `rarity_twinkle`, `rarity_halo` ×2, `rarity_mote`, `rarity_rays` ×5. `FTS.Sprites.placeholders` contains none of them.

## Decisions

- **One drawing per fruit, two sizes.** Each fruit is drawn in a normalised 1 × 1 box; `fruit_<id>` scales it to the fruit size (0.62 u, Legendary 0.8 u), `sym_<id>` to 0.72 u. On a phone that is 20 px against 23 px, so a "simpler" or "more detailed" second version would only make the symbol harder to match with the fruit on the ground. Shade crescent (`STYLE.shadeShift`) and interior lines (`STYLE.lineW`) are converted back to u, so both sizes follow the house numbers.
- **Base colour = `CONFIG.fruits[i].color`** (particles and sparks use the same value). Only the Sugar Apple's lit bumps are paler than its config colour (mixed 40 % toward `#eafbe0`): `#a8d08d` is almost the grass colour.
- **Avocado is drawn cut in half** (dark pebbled skin rim, pale flesh, brown pit). A whole avocado at 20 px is one more dark blob beside plum, fig and mangosteen; the half is named instantly, also in greyscale. Its "dark green, textured" skin is the rim.
- **Starfruit is the star-shaped slice** (as the brief suggests): the whole fruit is a ribbed yellow oval that nobody names at 20 px.
- **Blush instead of a third tone.** Peach, mango, lemon and pear use the `shadeColor` option of `art.shaded`: the one shade crescent is rosy / orange-red / deeper yellow / olive. Still two tones per volume (E.1 rule 3).
- **Markings that are not shading**: the fig's green neck tip and pale streaks, the avocado's flesh rings, the durian's pyramids, the jackfruit's studs, the sugar apple's bumps. All ≥ 0.05 u except pores (0.03 u dots, visible from desktop size up, harmless below).
- **Rarity badge = a pill in the rarity colour with 1–4 white pips.** It is the footer band of `sym_frame` (y 0.85..1.0 of the cell, pip centres at y 0.924) and the standalone `pips` sprite. Common has no badge. White on a saturated plate is the highest contrast available at 3 px, and it survives greyscale.
- **Reel cell ladder** (never colour alone): Common = plain cream paper, no band · Uncommon = tinted paper + band, 1 pip · Rare = band, 2 pips, a pale spotlight disc · Epic = band, 3 pips, 8-ray fan · Legendary = band, 4 pips, 12-ray fan on gold paper. The cell is a full-bleed 0.84 × 1 rectangle (no rounded corners) so the cells of a scrolling strip join without gaps; a thin seam line marks each cell top.
- **`rarity_halo` is a ring glow, not a disc.** The fruit covers the middle, so the glow is strongest just outside the fruit's rim (Epic: 0.56 of the halo radius, Legendary: 0.72) and weak inside it. A halo that lands on a neighbouring fruit therefore does not blot it out. Epic reads in greyscale as a darker soft ring, Legendary as a light one.
- **`rarity_rays`**: 8 / 10 / 12 / 14 / 16 rays by rarity, short rays between the long ones from Rare up, a breath of the rarity colour behind, a bright heart for the fruit.
- **`sym_blur`** is a cream veil (42 %) plus seven vertical streaks with soft ends: drawn over a cell it washes the symbol out enough to sell the speed.
- No text or glyph anywhere. Outlined sprites (`fruit_*`, `sym_*`, `pips`) are painted fully opaque; translucency only in the outline = no sprites.

## What makes each fruit unmistakable (one feature each)

| Fruit | The feature | Value in greyscale |
|---|---|---|
| Apple | heart-round body with a top dimple, stem and ONE leaf to the right | dark |
| Pear | bell: small head on a wide bottom, leaning stem, no leaf | light |
| Orange | a perfect ball with nothing sticking out; green star navel, pores | mid |
| Plum | egg tilted to the right with a long seam line and a thin stem | dark |
| Lemon | spindle with a nipple at BOTH ends, tilted | lightest |
| Peach | heart with a pointed bottom, the crease, rosy cheek, leaf to the LEFT | light with a darker cheek |
| Mango | leaning fat teardrop (round back, flat belly), big orange-red blush | light with a dark flank |
| Avocado | cut half: dark rim, pale flesh, round brown pit | dark / light / dark rings |
| Pomegranate | flared three-point crown on a slightly squared ball | dark |
| Persimmon | squat tomato shape under a big dark four-leaf calyx | mid, cap edged with lines |
| Fig | onion bulb: narrow neck with a green tip, very fat bottom, pale streaks | dark with light stripes |
| Starfruit | five-point star slice with a darker rind and five seeds | light |
| Mangosteen | almost black ball, pale green clover cap, fat stem | darkest, with a light cap |
| Sugar Apple | pale knobbly heart: every scale a round bump, also on the outline | light, bumpy edge |
| Durian | big sharp spikes all around the outline, pyramids on the face (0.8 u) | mid, spiky edge |
| Jackfruit | the long one: big studded oblong on the diagonal, thick stem, a leaf (0.8 u) | mid, dotted |

Dangerous pairs checked side by side at 27.9, 30 and 32.5 px/u, colour and greyscale: orange / peach / persimmon (ball · heart with crease and leaf · squat with cap); lemon / mango / starfruit (two tips · leaning teardrop with dark flank · star); plum / fig / mangosteen (tilted egg with seam · striped bulb with pointed neck · black ball with light cap); apple / pomegranate (leaf and stem · crown); pear / sugar apple / jackfruit / durian (smooth bell · bumpy heart · long dotted · spiky); avocado is alone.

## Final contact-sheet observations

- `test/sprites.html?mode=fruits` at ppu 30, 32.5, 51.4, colour and `grey=1`: all 16 named at a glance at 18.6–20 px; pips countable in every frame at 32.5 (pip diameter 3.1 CSS px); ground pile and the 6 / 12 / 24 stacks read as fruit, the top fruit of each stack whole.
- Sheet status line: manifest 152, registered 152, none of the fruit names among the placeholders; `SP.missing` empty; console empty.
- Measured on the baked canvases at 128 px/u (all 52 variants): no sprite touches its cache edge; the largest overshoot of a box including the 0.04 u outline is 0.057 u (stems of pear, mango, fig) against a cache margin of 0.08 u; no magenta pixel; no translucent interior pixel in any outlined sprite; size and anchor of every registered definition equal the manifest (no `w / h / ax / ay` overrides, no extra `pad`).
- `sym_frame` paper covers exactly 0..0.84 × 0..1 (= `layout.tree.reelCell`); three cells at `tree.reels` x 5.47 / 6.40 / 7.33 span 5.05..7.75 = `tree.reelWindow`. A `sym_<id>` centred in the cell ends (with outline) at about y 0.86–0.88 of the cell, the pips start at 0.876: they never touch.
- Mock scenes drawn from the sprites at 390 × 844 (the renderer was still a stub): discovery pop (fruit ×3 with `hq`, `rarity_rays`, `pips` ×1.4), three reel windows, a 110-fruit late-game pile with halos / twinkles / motes, an early-game pile, stacks with halos. All read in colour and greyscale.
- `node build.js --check`: ok. Own build `index.art-fruit.html?demo=1&debug=1`: no banner, `__game.check().ok`, console empty (the file was deleted afterwards).

## Not verified

- The fruit inside the real game picture (reels in the machine, crates, stacks on cats, discovery pop by fx): `render.js`, `view.js` and `fx.js` were still stubs while I worked. Everything was checked on the contact sheet and in my own mock scenes only.
- The reel cell under the real `machine` art (how much of the cell its openings show).

## Requests

- `src/render.js`: draw the `rarity_halo` of ALL ground fruit in one pass BEFORE the ground fruit (and the halos of a stack before that stack's fruit), not halo-fruit-halo-fruit: a halo is 1.2 u wide and otherwise lands on the neighbours. (The halo is built to survive that, but the glow-under-everything version looks cleaner; my mock and the stack test show both.)
- `src/render.js`: `rarity_twinkle` belongs at the fruit's upper right, about (+0.16, −0.16) u from its centre, popping in and out (scale 0 → 1 → 0), not centred: centred it hides a third of the fruit. `rarity_mote` orbits at about 0.5 u radius: the Legendary fruit itself is 0.4 u in radius.
- `src/sprites_world.js` (`machine`): keep the lower 0.15 u of every reel cell visible. The rarity badge (band y 0.85..1.0 of the cell, pip centres at y 0.924, pip radius 0.048) is baked there; an opening that covers more than about 0.02 u of the cell's bottom edge cuts the pips.
- `src/fx.js` (discovery pop): `pips` reads well at scale 1.4 with `hq`, centred about 1.25 u below the centre of a ×3 fruit (1.5 u for the two Legendary), drawn after the fruit; `rarity_rays` under the fruit.

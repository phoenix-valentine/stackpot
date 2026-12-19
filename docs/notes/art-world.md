# World artist — notes

File: `src/sprites_world.js` (only this one). Manifest owner `world`: 30 names, 43 bakes with variants.

## Progress

- **FINISHED.** All 30 names and every variant are drawn; `FTS.Sprites.placeholders` contains none of them; `node build.js --check` passes.
- History: a first agent left 861 unverified lines and no notes. A second agent (this file) looked at everything, kept what was good (trunk, blossom, clover, lever, stool, signboard, bunting, cat house, coin mat, spin spot, delivery mark, small scenery) and reworked what was weak: the four canopies, the machine (openings, level ladder), the three stands with crates, counter and till, the machine lights, the fence, the background tree.
- Verified by looking (mock scenes and the real game) and by numbers (below). The temporary helper pages (`index.artworld-sheet.html`, `index.artworld.html`) are deleted.
- Nothing is in progress. Known problems: none in this file (one renderer observation under Requests).

## Decisions

- **Canopy = three flat leaf tones, one silhouette.** Lobes (big / small alternating along a squircle) make the edge; ONE dark scalloped underside for the whole crown (the house crescent, lower right); a light crescent on each sunny edge lobe; 4 to 7 soft puff crescents inside. No inner tiers or blotches: the interior must stay calm because fruit grows there. Stages differ in box size, lobe count (14 / 16 / 18 / 20), sprigs and puffs.
- **Golden canopy**: same drawing in gold tones, every puff also gets a deeper lower-right edge ("heap of nuggets"), baked four-point sparkles, baked glow (`glow` option). In greyscale it is clearly the lightest tree, the green ones the darkest.
- **Canopy lower edge** is held at draw y 2.37 between the machine's sides (above the reel window top 2.45, behind the machine's top rim 2.30..2.45), so the canopy can never cover a reel whichever of the two is drawn first (the contract and `render.js` differ in that order). Outside the machine's width it hangs down to the anchor line.
- **Machine openings**: the baked outline grows into the holes, so the art's hole is the reel cell enlarged by `outlineW − 0.005`; what stays open is the cell minus a lip of about 0.015 u (the fruit artist asked for at most 0.02 u at the bottom: the pips stay clear). Dividers between the reels are slim (the outline is most of them): more room for the symbols.
- **Machine ladder** (silhouette changes too): l0 honey wood + painted red, no crest · l1 red enamel, brass trim, plain brass bump on top · l2 gold trim, crest with a red gem, more shine · l3 crown crest with three gems, side scrolls, base plaque with a gem. Ornaments are clipped to the outside of the box, so nothing can show through an opening. Highlight streaks sit BETWEEN the bulb points, never on them.
- **Machine lights**: off = amber glass bead in a brown socket (reads as an unlit bulb, and as a brass stud on the wooden l0 frame); on = white heart, pale yellow bulb, baked soft halo.
- **Lever**: knob radius 0.195 u (the biggest that fits the 0.4 u box with the default pad), centre exactly `lever.length` above the anchor.
- **Stool**: the CENTRE of the seat's top face (an ellipse seen from above) is `look.attach.stool.seat` above the anchor; the face's far edge is 0.075 u higher.
- **Stand = cloth-covered market table**: cream cloth top (the wooden crates and the fruit pop against it), a red-and-cream striped skirt with a scalloped hem down the front (the one shape that says "market stall" at 110 px width), a wooden edge, feet, two back-corner posts with ball finials. From size 1 the posts carry pennants (red, yellow at size 2); size 2 has two tiers. No roof, nothing drawn in the upper 0.5 u except the two posts: carriers behind stay visible. The table tops are computed from `layout.stand.sizes[N].crates` (crate centre + 0.25 u = crate foot), so they follow the config.
- **Crate**: shallow display crate, high back wall, low front lip (0.17 u). With the renderer's slot positions (`view.js slotPos`: fruit at 0.6 scale, centres from 0.07 u below to 0.18 u above the crate centre) more than half of the front row shows and the heap rises over the back wall. `crate_back` is a complete crate (it includes the lip), `crate_front` is the lip alone.
- **Counter**: wooden desk, cream disc with the stamped `coin` ("pay here"), a small stamped `till` on top. A served customer stands right in front of it and hides it almost completely (layout), so it is kept simple.
- **Till**: teal register seen from the front: arched body, price flag, six keys, crank, open drawer with three stamped `coin`s.
- **Bunting**: a bead on each end of the tile (neighbours draw the same bead), so the garland's two ends are finished; the cord runs 0.03 u past the box under the beads. Checked stretched ×0.9 and ×1.1 (the renderer stretches tiles to fit).
- **Cat house**: whiskers beside the round door; with the ears on the roof the front is a cat's face.
- **Fence**: muted wood instead of cream (cream faded toward the grass was nearly invisible). **bg_tree**: a fir, faded 40 % toward the grass (more than `art.scenery`): the renderer plants a whole row of them behind the yard and they must stay a backdrop behind THE tree.
- **Blossom**: as many flowers as the rarity has pips (1..4), petals in the rarity colour: rarity is readable without colour.
- **Ground markings**: spin spot = trodden disc of radius `spinSpot.r` with a dashed ring and two footprints (active: yellow, glowing); delivery mark = worn strip, dashed edge, chevrons toward the stand, an apple stencil made from the fruit artist's `sym_apple` (`SP.paint` into a scratch canvas, tinted); coin mat = blue checker rug with cream fringe, so gold coins gleam on it.
- Stamped, never redrawn (E.1 rule 13): `sym_apple` (signboard, delivery mark), `coin` (till, counter), my own `till` (counter).
- No text or glyph anywhere. Outlined sprites are painted opaque; translucency only in sprites without outline (spin spot glow, light halo, scenery ground shadows) and in the baked `shadow` / `glow` options.

## Final observations (contact sheet, mock scenes, real game)

Looked at: `test/sprites.html?owner=world` at 32.5 and 96 px/u with `boxes=1`; my own mock scenes (whole yard at four stages of progress, trees side by side, machines side by side, stands side by side with crates and fruit, props, tiles) at 32.5 (also magnified ×2), 51.4, 64, 76, 96, 100, 110 px/u, colour and greyscale; the real game built as `index.artworld.html` at 390 × 844, 844 × 390 and 1280 × 720: fresh game (`?seed=3`), the demo scene (`?demo=1`), the bot at 4:00 (`?seed=7&bot=1`, `__game.advance(240)`), the golden end state (`__game.stress(true)`).

- Sheet status: manifest 152, registered 152, placeholders 0, `SP.missing` empty. Game: `__game.errors` empty, `__game.check().ok`, no magenta.
- Tree stages side by side: each crown is visibly wider and bushier than the one before; gold is unmistakable (colour, sparkles, glow, and lightest in greyscale). Fruit and blossoms read on every crown.
- Machine levels side by side: four different silhouettes and colour schemes at phone size. In the real game at 32.5 px/u (pixels magnified ×3) the reel cells fill the openings with no gap and the bulbs sit on the channel.
- Stand sizes side by side: 3 / 5 / 10 crates stand on the cloth, fruit shows in every crate, carriers behind and customers in front stay readable.
- Bunting and fence tile without a seam (four tiles side by side, also stretched).
- Scenery stays behind: in greyscale the firs, bushes, fence and flowers are close to the grass value; tree, machine, stand, cat house, mat and markings stand out.

Numbers (measured on sprites baked at 128 px/u; the art alone where it matters):

| Check | Result |
|---|---|
| every definition = manifest size, anchor, outline | yes, all 30 |
| touches its cache edge (something cut) | none of the 43 bakes |
| magenta / draw threw | none |
| machine openings vs. reel cells, l0..l3 | open area starts 0.012..0.020 u inside the cell on every side; 93 % of the cell open (rounded corners); pip band (y 0.86..0.975 of the cell) 100 % open; all 14 bulb points on opaque frame |
| canopy covers the fruit zone ellipse, stages 0..3 | 100 % (rim included); all 4 blossom points on the canopy at every stage |
| canopy lowest edge over the reel window | 2.369 (window top 2.45, machine top 2.30) |
| lever knob centre above the anchor | 0.899 (wanted 0.9), x offset 0 |
| stool seat | top-face centre 0.447 above the anchor (wanted 0.45; far edge of the face 0.522) |
| crate feet on the table, sizes 0 / 1 / 2 | all 3 / 5 / 10 (cloth under the left end, middle and right end of every crate foot) |
| spin spot disc radius | 0.703 (wanted 0.7) |
| coin mat rug | 1.49 × 1.39, centred (mat rectangle 1.5 × 1.4) |
| delivery mark | painted 3.94 × 0.93 inside its 4 × 1 box = the zone |
| overshoot of the box (by `pad`, boxes unchanged) | trunk roots 0.34 sideways / 0.23 down (with the baked ground shadow); machine trim band 0.10 all round, crest 0.18 / 0.28 / 0.38 up (l1 / l2 / l3), scrolls 0.26 sideways and plaque 0.24 down (l3); stand flags 0.26 sideways (sizes 1, 2); bunting beads 0.10 sideways; golden canopy glow 0.12; light halo 0.10; baked ground shadows under stand (0.13) and cat house (0.18); everything else ≤ 0.08 |
| translucent pixels inside outlined sprites | none that is a hole: the checker flags 1..14 single antialiasing pixels where two shapes touch (blossom, canopy sprigs, till flag, the till stamped on the counter) |

## Not verified

- A full playthrough to the finale in real time (only the fresh game, the bot at 4:00, the demo scene and the stress end state were looked at).
- Real devices: everything was seen in the desktop browser pane at emulated sizes, device pixel ratio 2.
- The transitions the renderer animates (canopy growing between stages, stand widening, machine swapping levels) were not watched in motion; only the still states.

## Requests

- `src/render.js`: once, after the viewport was resized with the demo scene open, the console showed `[FTS] Render.draw InvalidStateError: Failed to execute 'drawImage' … canvas element with a width or height of 0` at `stamp` ← `drawGround` ← `Render.draw` (from the animation loop). `rec()` keeps `e.canvas` of a sprite cache entry; the registry releases stale canvases (width 0) about 150 ms after a scale change, so a record that was not refreshed at that moment draws a released canvas. I could not make it happen a second time (two more resizes). Suggest: refresh the records whenever the sprite cache was dropped, or skip a record whose canvas has width 0.
- `src/render.js` (cosmetic, optional): the bunting runs from x 0 to the stand and from the stand to x 12; on wide screens its outer ends hang in mid-air beside the fence, which runs on. Each end is now finished with a bead, but running the bunting as far as the fence (or planting a `bg_tree` / post at x 0 and x 12) would look more deliberate.
- `src/view.js` (information, no change needed): the crate art assumes the current `slotPos` numbers (fruit scale 0.6, rows 0.125 u apart, front row 0.07 u below the crate centre). If the front row moves more than about 0.05 u lower, it disappears behind the crate lip.

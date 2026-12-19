# HUD agent — notes

File: `src/hud.js` (only this one). Build copy: `index.hud.html`.

## Progress

(Second hud agent; the first was cut off after ~3 h with a 1020-line hud.js that passed the syntax check and
nothing verified, no notes. Kept current after every milestone. A successor reads this first.)

- DONE: read GDD, CONTRACT (D.11, C.2, F.1, F.2, D.7, D.8, E.4 + state / events), architect + fixer notes,
  the inherited hud.js line by line (structure sound: balance, buttons, pad faces, guide, hint, joystick, card).
- IN PROGRESS: first build `index.hud.html`, looking at every element in the demo scene.
- NEXT: verify + fix each element at 390x844, 360x640, 844x390, 1280x720, 640x360; pointer routing; real game
  with `?seed=1037&bot=1`; acceptance test 5 guide sequence; `node build.js --check`; delete index.hud.html.
- KNOWN PROBLEMS: none recorded yet (nothing verified yet).

## Decisions

## Requests


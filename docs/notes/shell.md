# Shell agent — notes

Files: `src/input.js`, `src/main.js`, `src/save.js`, `src/debug.js`, `src/shell.html`, `test/embed.html`.

## Progress

(Kept current after every milestone. A successor reads this first.)

- **State found (second shell agent, start of run):** all five source files had been rewritten by the first shell
  agent (cut off without a report, no notes file). They passed `node build.js --check`. Nothing was verified.
  I read them line by line: sound work, kept; my changes are listed under "Changes made by the second agent".
- **Verified in my own tab** (`index.shell.html`, real sim, real hud; later also real art, audio and bot):
  - **input** (390 x 844, synthetic PointerEvents on the canvas): vector 0 at 4 and 8 px, 0.02 at 9, 0.25 at 20,
    0.5 at 32, 1 at 56 / 72 / 120; four directions + diagonal (0.7071, 0.7071); a second pointer is ignored and
    never takes over; pointercancel, blur, `__game.hide(true)` and lostpointercapture each clear it; the player
    moves 2.68 u in 1 s under `__game.frame(1)` and stops 0.09 u after release. Keyboard: WASD + arrows,
    diagonals 0.7071, last-pressed-wins on opposite keys, blur and hide drop held keys, M toggles mute (not on
    auto-repeat), a key event without `code` works. `defaultPrevented` true on the game keys, Space, contextmenu,
    touchstart / touchmove / touchend, gesturestart, selectstart, dragstart, dblclick, Ctrl+wheel, mousedown,
    pointerdown; false on Tab, F5, Ctrl+R, Cmd+Arrow, plain wheel. HUD routing: the mute button takes the pointer,
    a steering finger sliding onto a button keeps steering, a HUD finger plus a steering finger work together,
    the restart hold restarts. Real (trusted) mouse drag and key presses through the browser tool also steer.
  - **loop**: `tick(16.7)` x 60 = 60 steps (1 each); `tick(8.3)` x 120 = 60 (0,1,0,1 ...); `tick(6.9)` x 144 = 59;
    `tick(1000/144)` x 144 = 60; 90 Hz and 75 Hz = 60; 30 Hz = 2 per frame; `tick(100)` = 5; `tick(5000)` = 5;
    `tick(0)` = 0; hidden: 0 steps for `tick(5000)`, after show exactly 1; speed 64: 64 per frame, 320 at the cap.
  - **resize**: 390x844, 844x390, 1280x720, 360x640, 640x360 (follow), 320x480 (follow), 1024x1366, 1920x1080:
    backing = CSS x 2, document never larger than the window, no errors. `devicePixelRatio` overridden to 3 / 4 /
    2.625 -> backing scale 2; 1 -> 1; 1.5 -> 1.5; 0.9 -> 0.9. Safe-area probe padding 47 / 34 px -> `View.safe`.
  - **debug hooks**: every member of H.2 called; `emit` of all 43 events without error; stress (all caps full,
    4 draws) measured 16.70 ms avg over 60 frames, normal 16.67 ms; demo freezes; `measure` resolves after 10 s
    with `throttled: true` when no frames come; `advance(840)` with the real bot: 50 400 steps in 124 ms, Golden
    Tree at 11:28, check clean. URL flags seed / speed / bot / bot=careless / debug / demo all parsed and applied.
  - **error banner**: a module error inside a frame, a Sim.step error, a Render.draw error, an uncaught error in
    rAF and in a timer, a rejected promise (Error and string): all in the banner and in `__game.errors`; the loop
    keeps running; the test code was injected from the console only, nothing of it is in the sources.
  - **save**: a normal run writes the key every 10 s and on hide; reload restores (balance 13, 1 purchase, stock,
    step, pads sunk / open); a save taken while a pad is paying holds the refunded price (16 = 1 + 15) and
    rebuilds with a clean check; 17 damaged values are rejected by `Save.load`, a damaged value at boot starts a
    new game with no banner; restart wipes; `?seed=5` and a run turned into a debug run by `grant` leave the
    key byte for byte untouched; storage whose methods throw, whose getter throws and which is missing: no
    error, game runs.
  - **embed** (`test/embed.html`): same-origin, cross-origin (`origin=other`) and sandboxed (`sandbox=1`, storage
    blocked): one real click gives the frame the focus, 9 to 15 real key presses reach the game (trusted events,
    vector set, default prevented) and none reaches the host, host scroll stays 0, 0 (it scrolls 120 px for 3
    arrow presses BEFORE the click, as it must); frame sizes 390x844, 844x390, 960x600, 333x517, 640x400 re-lay
    out through the per-frame poll and through the resize event.
- **Final regression on the last build** (after every change below): steering 0 / 0 / 0.25 / 1 / 1 / 1 at 4 / 8 / 20 /
  56 / 64 / 120 px, after a 150 px drag stop 57 px back and full reverse 121 px back; loop 60 / 60 / 60 steps at
  60 / 120 / 144 Hz, 5 at 100 ms and 5000 ms, hidden 0, shown 1, speed 64: 64 and 320; a bot-played normal run of
  161 s (5 purchases, 1 cat, 16 autosaves) reloads exactly (step 9660, balance 30, pads, napping cat), check
  clean, no banner; restart wipes. The test save was removed from the browser storage afterwards.
- **Done.** `node build.js --check` passes; `index.shell.html` deleted; my tab closed, viewport back to desktop.
- **Known problems:** none open in my files. See "Could not verify" and Requests.

## Changes made by the second agent

- `input.js`: leash 1.3 -> 1.15 (reason below); `Audio.unlock()` also on a `pointerdown` that the browser counts
  as a user gesture.
- `save.js`: a save during a pad payment stores the price back in the balance instead of skipping the save;
  `Save.lastLoad` for diagnosis; a failed write retries one interval later.
- `main.js`: safe-area insets re-read twice a second; `settleLoadedPads` workaround + `App.saveProblem`; the bot
  object is created inside a guard.
- `debug.js`: any flag NAME in the address makes a debug run (also `?debug=0`); the overlay turns faint while the
  joystick ring overlaps it.
- `test/embed.html`: focus and key read-outs, `origin=other`, `sandbox=1`, `__embed.game()`.

## Decisions

- **The joystick base trails the finger** beyond `inputTune.leash` x `input.fullSpeed` (1.15 x 56 = 64.4 px). With a
  fixed base a thumb that drifted 150 px must travel 150 px back before the player starts to turn. With the leash
  the costs are fixed: slow down after 8 px back, stop after 56 px, full reverse after 120 px, quarter turn after
  91 px. 1.0 would drop speed at every tremor; more than a tremor of slack is paid on every turn.
- A second finger never steers, not even after the first lifts: a thumb resting on the glass must not take over.
- Opposite keys: the key pressed last wins (rolling from A to D never gives a dead stop).
- Keys with Ctrl / Alt / Cmd are the browser's: not prevented, not steering. Cmd down drops all held keys (macOS
  sends no keyup for keys released while Cmd is held).
- Pointer positions are scaled to `View` units while the canvas box and the layout disagree (between a window
  resize and the re-layout).
- An error inside `Hud.pointerDown` is reported and the press falls through to steering: a HUD bug must never cost
  the joystick.
- Loop additions to D.1: every module call is guarded (banner, the frame goes on); a frame interval within 0.2 ms
  of 1/60 s (0.1 ms of 1/120 s) counts as exact; the accumulator starts half a step in (`shellTune.phase`), so a
  60 Hz screen gets exactly one step per frame with 8 ms of margin against timer noise and the picture is half a
  step behind the sim, not a whole one. A dropped backlog also returns to that phase.
- Backing store above 16 million pixels lowers the backing scale (iOS refuses larger canvases); never reached
  below about 2800 x 1400 CSS px at 2x.
- Resize is detected three ways: events (resize, orientationchange, visualViewport, ResizeObserver, a dppx media
  query), a per-frame poll of the canvas box and `devicePixelRatio`, and a twice-a-second look at the safe areas.
- `__game.frame()` applies a pending resize first (a hidden pane delivers no resize events).
- Debug runs never touch the storage, not even to wipe: a restart inside a bot run must not delete a player's save.
- `Save.load` checks the shape of the stored object (contract B.4 fields, purchase order, stock within storage);
  `main.js` additionally drops a save whose rebuilt state fails `Sim.check` (`App.saveProblem` says why).
- The debug overlay is drawn from an offscreen canvas rebuilt 4 times a second: one `drawImage` per frame.
- A banner message that repeats is counted (x2, x10+, x100+), not repeated; at most 50 distinct messages are kept.

## Could not verify

- A real finger on a real phone: every touch path was driven by synthetic Pointer and Touch events. Whether the
  leash of 64 px FEELS right is a judgement no test here can make; it is one number (`CONFIG.inputTune.leash`).
- iOS Safari itself: rubber-banding, callout, double-tap zoom, safe-area values, audio unlock on the first release.
- A devicePixelRatio above 2 on real hardware (simulated by overriding `window.devicePixelRatio`).
- Opening `index.html` from `file://`.
- `measure()` on a phone: the 16.7 ms numbers are from this desktop pane.

## Requests

1. `src/sim.js`, `applySave` (sim agent): after `refreshPads(state)`, a pad with `level > 0` that is not on offer must
   get the state `'sunk'` (or `'done'` at `maxLevel`). Today it stays `'hidden'`, `Sim.check` reports
   "pad biggerBasket is hidden at level 1", and so every loaded save with a bought pad fails the check.
   Seen with a real save: `{ bought: [true, false, ...], balance: 7, step: 3393, ... }`.
   Meanwhile `main.js` (`settleLoadedPads`) sets those states itself when a rebuilt state fails the check; it does
   nothing once the sim does it. Remove it then.

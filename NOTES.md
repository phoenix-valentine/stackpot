# Fruit Tree Slots: prototype notes

## Run it

- **Play:** double-click `index.html`. It is the whole game in one file, with no internet needed.
- **Rebuild after changing `src/`:** `node build.js`
- **Test the rules:** `sh test/all.sh` (about 15 seconds)

Progress saves by itself every 10 seconds. Hold the round arrow button for 1.2 seconds to start over.

## Debug flags (add to the address)

| Flag | What it does |
|---|---|
| `?bot=1` | the bot plays by itself (`bot=careless` = a slower player) |
| `?speed=8` | the game runs 8 times faster |
| `?seed=1037` | the same random game every time |
| `?debug=1` | shows frame time and object counts |

With any flag, the game does not load or save. In the browser console, `__game.grant(500)` gives 500 coins.

## Put it on itch.io

1. New project, kind of project: **HTML**
2. Upload `index.html`, tick **This file will be played in the browser**
3. Tick **Mobile friendly** and the **fullscreen button**
4. Frame size: 960 x 600 works well

## Test results (2026-12-19)

| # | Test | Result |
|---|---|---|
| 1 | Rules test | Pass: 0 failed. Finale at 10:57 (bot, middle of 10 games), 11:02 over 30 games. Careless bot 12:15 |
| 2 | Full bot game in the browser | Pass: no errors, no network requests. Same times as the rules test |
| 3 | Screens | Pass: start, 3:00, 8:00 and finale on phone; 8:00 and finale also in landscape and on desktop |
| 4 | Fruit sheet | Pass in color and grey, judged by Claude only |
| 5 | Touch only | Pass with simulated touch: spin 0:02, sale 0:11, upgrade 0:31 |
| 6 | Escalation | Pass: coins x40, fruit sold x9.6, motion x3.8 (needed 20 / 5 / 2.5) |
| 7 | Speed | Pass: 16.7 ms per frame at 4x load, on this Mac only |
| 8 | Robustness | Pass: resize, hidden tab, restart during a Jackpot, mute. The tab was hidden by command, not for a real 60 s |
| 9 | Idle 2 minutes | Pass: the cats sold 175 fruit alone |
| 10 | Inside another page | Pass: one click gives keyboard control, the host page does not scroll |
| 11 | Audio | Pass: 27 sounds, peak 0.59, at most 16 voices |

## Not tested

- A real phone or a real finger. iPhone Safari, Firefox.
- How it sounds. The sounds were only measured, nobody listened.
- How it feels. A person has not played it through yet.

## Different from the design document

- The guide arrow shows an upgrade you can afford **before** the coin mat. With the order in the GDD, the arrow never showed the first upgrade, because new coins keep landing.
- Two customers in a row never look the same.
- Thought bubbles skip orange and lemon: in a white cloud they looked like a fried egg.
- The bot's first trip takes 2.9 s instead of 2.5 s, because it picks up fruit on the way.

More decisions, part by part: `docs/notes/`.

## Known issues

- On wide screens, two trees stand at the front edge of the road. They hide where customers appear, but can look like they grow on the road.
- Tall stacks can cover the reels when a cat walks past.

## Five numbers worth changing (in `src/config.js`)

| Number | Now | What it changes |
|---|---|---|
| `costFactor` | 1.0 | all prices: 0.8 = faster game, 1.2 = slower |
| `player.walkTime` **and** `player.speed` | 2.5 s / 2.8 | walking speed (change `speed`; `walkTime` is the matching time) |
| `player.pickupRadius` | 1.2 | how far away fruit jumps to you |
| `spin.cycle` | 3.0 / 2.4 / 1.9 / 1.5 s | time per spin at each Oiled Reels level |
| `slot.oddsJackpot` | 5 % / 12 % | Jackpot chance before and after Lucky Clover |

After a change: `node build.js`, then `sh test/all.sh`.

# Audio agent — notes

Owner of `src/audio.js` (only that file). Own build copy while working: `index.audio.html` (deleted at the end).

## Progress

(kept current after every milestone; a successor continues from here and from `src/audio.js` alone)

- **Done and verified in the browser (own tab, `index.audio.html?debug=1`)**: complete `src/audio.js`: engine (graph, voice allocator with priorities / stealing, per-name throttle, ducking), all 27 recipes + internal `_accent`, event mapping, unlock / mute / suspend / resume / stopAll, `selfTest`, debug helpers `Audio.analyze / analyzeAll / ladderCheck / storm / dryRun / dryRunStep / debug`.
  - `__game.audioSelfTest()`: ok true, 27 / 27 sounds ok, stormPeak 16, storm output peak 0.56.
  - mix balanced from the analysis table (wet peak / RMS / phone-speaker estimate); melodies read back from the renders with `analyze(name, { profile: 0.05 })`: as designed.
  - ladders: collect steps 0..14 = C4 D4 E4 G4 A4 C5 ... A6, 0 cents off, holds at step 14; unload G3 ... E6 within 7 cents (its pitch-drop attack).
  - throttle: 100 requests / s of one name give at most 25 plays / s; hammering every name every 5 ms: peak 16 voices, never more.
  - live context (master volume 0 for the test): all 43 events before unlock / unmuted / muted: no exception; 300 events in one task: 3 ms, 16 voices; `stopAll` during a Jackpot: 7 -> 0; suspend / resume and `__game.hide`: suspended -> running, nothing plays while hidden; 12 s of real-time late-game play through `__game.tick`: 261 sounds, at most 13 voices, no error.
  - real game through `Audio.dryRun` (bot, seed 1037): first 40 s 360 sounds, peak 13 voices; 9:25-10:05 864 sounds (22 / s), mostly 2-6 voices, peak 13; across the finale peak 16, finale fanfare played once, the mega Jackpot became the bell accent.
  - no Web Audio (classes removed) and a throwing constructor: every function returns, `selfTest` resolves `{ ok: false, unsupported: true }`.
- **In progress**: last critical read of the file; final table into these notes.
- **Next**: `node build.js --check`, delete `index.audio.html`, close the tab, report.
- **Known problems**: none open. Note for tests: in this browser pane a synthetic `pointerup` already gives `contextState() === 'running'` (no autoplay block here), so live tests are AUDIBLE on the owner's speakers unless `__game.config.audio.masterVolume = 0` is set before the first unlock.

## Decisions

- **Engine on any context.** All sound goes through one `trigger()` (throttle -> voice budget -> recipe) that works on the real `AudioContext` and, unchanged, on an `OfflineAudioContext` with a hand-driven clock. `selfTest`, `analyze`, `storm` and `dryRun` therefore test the code the game runs.
- **A run of notes is one oscillator** ("line": pitch and envelope automated note by note). Coins, pay, dwell, the fanfare melody, the bell glitter: 1-2 voices each however many notes. Needed because a voice counts from the call that schedules it (CONTRACT D.6): eight separately scheduled bells would hold 16 voices at once.
- **Voice budget by priority** (`audioTune.limit`): quiet / frequent sounds stop at 10 voices, the player's own frequent sounds at 16, rewards and fanfares may take voices from lesser sounds. A taken voice fades over 9 ms and is silent before the new sound's first sample (every sound starts 12 ms after "now"), so it leaves the count at once: never more than 16 sources sound at any instant. `stopAll()` and mute also clear the count at once (9 ms fade).
- **Throttle**: per name 40 ms (`reelTick` 55 ms, `grow` 45 ms, the quiet cat / customer version of any sound 60 ms). One exception to "dropped": the player's own sound REPLACES a quiet one of the same name that started less than 40 ms earlier (otherwise four haulers would shred the player's pick-up ladder). Still one sound of that name per 40 ms.
- **Pitch jitter**: the full +-3 % only on unpitched sounds (ticks, clicks, pops, thuds, meow). Melodic notes get +-0.4 % plus +-7 % level: 3 % is half a semitone and would put the ladders out of tune, against "one key so overlaps stay musical" (GDD §0: follow the reason).
- **Ladders** = the k-th C-pentatonic note at or above the base (`collectBase` 60, `unloadBase` 55, `coinBase` 72), so the unload ladder G3 A3 C4 ... stays in C pentatonic (a transposed copy would contain B). They hold at `ladderSteps`.
- **`jackpot2` rides on the voices of `jackpot`**: for rarity >= 2 the event schedules ONE combined fanfare (phrase A, then phrase B from 1.105 s) on the same 7 voices. `Audio.play('jackpot2')` and the self-test still render phrase B alone.
- **One fanfare at a time**: a bigger one replaces a smaller one (finale > jackpot > jackpotShort); a Jackpot that arrives while a bigger or equal fanfare still plays adds a bell cascade (`_accent`, internal) instead of a second brass phrase. So the mega Jackpot inside the finale fanfare is bells over the finale, not two fanfares.
- **`upgrade` is skipped for the Golden Tree** (the finale fanfare is its sound); `meow` starts 0.32 s after an `upgrade` of the same step.
- **Brass** = sawtooth + a softer saw an octave below through a low-pass that opens with every attack. Two saws in unison were tried first: they cancel the fundamental every 100-170 ms (measured as a level dip), so the second voice went an octave down.
- **Phone speakers**: low sounds (C4 pluck, G3 woodblock, thud, bump, reel clunk) use soft additive waves with a strong 2nd / 3rd harmonic; the analysis prints a "phone" column (level left after a 450 Hz high-pass).
- **Scheduled runs follow the game clock**: tease, dwell, pay and the lever's spring tick are divided by `App.speed` (read-only use of `FTS.App.speed`).
- **Hidden tab**: every voice is let go, master gain 0, `ctx.suspend()`; shown again: `ctx.resume()`. Nothing is queued, so there is no burst.
- **Context creation** is retried on the next gesture up to 3 times if the constructor throws; after that audio stays silent. A silent one-sample buffer is started inside the first gesture (old iOS).
- **Compressor** threshold -12 dB, knee 10, ratio 6: its automatic make-up gain is x1.555 (measured). The loudest sound (finale) reaches 0.41 before and 0.59 after it: about 0.5 dB of gain reduction, no pumping. Chrome fades the compressor in over the first 0.15 s of a context, so every offline measurement starts at 0.25 s.

## Requests

- none.

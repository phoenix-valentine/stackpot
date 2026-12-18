/* ==========================================================================
 * src/audio.js  —  FTS.Audio: all sound, synthesised with the Web Audio API.
 * Owner: audio agent.   Browser-only.
 *
 * >>> STUB written by the architect: the API is final, it makes no sound. <<<
 *
 * audio.js OWNS the event -> sound mapping (CONTRACT G), the pitch ladders,
 * the voice limit and the 40 ms per-type throttle. Other code only
 *   - forwards the sim events:  Audio.onEvents(state, events)   (main.js)
 *   - plays the few presentation-timed sounds: Audio.play(name, opts)
 * Chain: voices -> master gain -> DynamicsCompressor -> destination (GDD §16).
 * The AudioContext is created on the first unlock() and resumed by every later
 * unlock() while it is not running. Nothing here may throw when Web Audio is
 * missing or blocked: the game must run silently instead.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var muted = false;

  var Audio = {
    /** Every sound name (CONTRACT G). selfTest renders each of them. */
    NAMES: ['lever', 'reelTick', 'reelStop', 'teaseRise', 'teaseMiss', 'pair', 'grow', 'land',
            'collect', 'stackFull', 'unload', 'unloadDone', 'sale', 'coins', 'padOpen', 'dwell',
            'pay', 'upgrade', 'meow', 'discovery', 'jackpot', 'jackpot2', 'jackpotShort',
            'droop', 'finale', 'card', 'uiTap'],

    peakVoices: 0,        // highest number of simultaneous voices since the last reset (test 11)

    /** Prepare tables. Must NOT create the AudioContext (no user gesture yet). */
    init: function () {},
    /** Call from every pointerup / touchend / click / keydown: create or resume the context. */
    unlock: function () {},
    /** 'none' (no context yet or unsupported) | 'suspended' | 'running' */
    contextState: function () { return 'none'; },

    /** Once per sim step: turn that step's events into sound. */
    onEvents: function (state, events) { void state; void events; },
    /**
     * Presentation-timed sound. name: one of NAMES.
     * opts: { pitch (semitones), step (ladder position), vol (0..1), quiet (true = cat / customer volume) }
     */
    play: function (name, opts) { void name; void opts; },

    setMuted: function (m) { muted = !!m; },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },

    /** Tab hidden / shown: silence at once, come back without a burst. */
    suspend: function () {},
    resume: function () {},
    /** Stop every voice and clear ladders and ducking (restart). */
    stopAll: function () { Audio.peakVoices = 0; },
    /** Voices sounding right now. */
    voiceCount: function () { return 0; },

    /**
     * Render every sound through an OfflineAudioContext.
     * -> Promise<{ ok, results: [{ name, peak, rms, ok }], stormPeak }>
     * ok = every sound is non-silent and peaks below 1.0, AND stormPeak <= audio.maxVoices
     * (GDD §17 test 11). stormPeak: the highest voice count while the REAL voice allocator,
     * pointed at an OfflineAudioContext, is fed one Jackpot at full caps within 0.5 s (events
     * built with FTS.Demo.event: jackpot, 36 fruitGrow, 36 fruitLand, 24 fruitCollect,
     * 10 fruitUnload, 2 sale, coinsCollect with 60 coins, upgrade). A voice = one scheduled
     * source node, counted from the moment it is scheduled until its stop time. This works
     * without a running AudioContext, so the voice cap is tested even in a hidden tab.
     */
    selfTest: function () {
      return Promise.resolve({ ok: false, stub: true, results: [], stormPeak: 0 });
    }
  };

  FTS.Audio = Audio;

})(FTS);

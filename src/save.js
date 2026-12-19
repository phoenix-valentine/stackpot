/* ==========================================================================
 * src/save.js  —  FTS.Save: autosave of progression (a "Should" item, GDD §16).
 * Owner: shell agent.   Browser-only.
 * The sim side of saving (FTS.Sim.toSave, FTS.Sim.create({ save })) is the sim agent's:
 * this file only stores and fetches the object and decides WHEN.
 *
 * Rules (GDD §16 "Should", CONTRACT D.12)
 *   - ONE key: CONFIG.save.key ('fruitTreeSlots.save.v1'). Value: JSON of
 *     { ...FTS.Sim.toSave(state), mute: bool }  (progress only: no objects, no positions).
 *   - Saved every CONFIG.save.interval seconds (Save.update, real time) and when the tab is
 *     hidden or the page goes away (main.js calls Save.save).
 *   - EVERY storage access sits inside try / catch: storage can be missing, full, or blocked
 *     (a sandboxed or third-party frame throws SecurityError on the very word localStorage).
 *     The game then simply runs without saving.
 *   - load() returns null for a missing, unreadable, foreign or damaged value, and the game
 *     silently starts new. It checks the shape here so that only a well-formed object reaches
 *     Sim.create; main.js additionally drops a save whose rebuilt state fails Sim.check.
 *   - Debug runs (FTS.App.debugRun: any URL flag, or setSpeed / advance / bot / grant / stress
 *     / demo) never touch the storage: no load, no save, no wipe. A real save is not
 *     overwritten by a bot run and not deleted by a restart inside one.
 *   - Restart wipes (main.js App.restart calls Save.wipe).
 *   - A save taken while an upgrade is being paid (a pad in state 'paying': the price has left
 *     the balance and the purchase is not bought yet, about 0.8 s) stores the price back in
 *     the balance: after a reload the purchase is simply not made and no coin is lost. The
 *     coin equation of Sim.check stays exact (earned = balance + spent either way).
 *
 * For diagnosis (never shown to the player): Save.lastLoad says what load() found, Save.count
 * and Save.lastOk what the writes did.
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var C = FTS.CONFIG;
  var timer = 0;            // real seconds since the last autosave

  var Save = {
    count: 0,               // successful writes in this session
    lastOk: null,           // result of the last write attempt: true / false, null = none yet
    lastLoad: 'none',       // what the last load() found: 'none' (no load yet, or nothing stored) | 'off' (debug run)
                            //   | 'blocked' (storage throws or is missing) | 'unreadable' (not JSON)
                            //   | 'invalid' (JSON of the wrong shape) | 'ok'

    /** -> the saved object, or null (nothing saved, unreadable, damaged, or a debug run). */
    load: function () {
      if (off()) { Save.lastLoad = 'off'; return null; }
      var text = null;
      try {
        var s = store();
        if (!s) { Save.lastLoad = 'blocked'; return null; }
        text = s.getItem(C.save.key);
      } catch (e) { Save.lastLoad = 'blocked'; return null; }
      if (typeof text !== 'string' || text === '') { Save.lastLoad = 'none'; return null; }
      var obj = null;
      try { obj = JSON.parse(text); } catch (e) { Save.lastLoad = 'unreadable'; return null; }
      var good = false;
      try { good = valid(obj); } catch (e) { good = false; }
      Save.lastLoad = good ? 'ok' : 'invalid';
      return good ? obj : null;
    },

    /** Store the progress now. Returns true when it was written. No-op in debug runs. */
    save: function (state) {
      if (off() || !state) return false;
      timer = 0;                                             // written or not: the next try is one interval away
      var text;
      try {
        var obj = FTS.Sim.toSave(state);
        if (!obj || typeof obj !== 'object') return false;
        obj.balance += payingCost(state);                    // a purchase in mid-payment is saved as "not made"
        obj.mute = !!FTS.Audio.isMuted();
        text = JSON.stringify(obj);
      } catch (e) { Save.lastOk = false; return false; }
      try {
        var s = store();
        if (!s) { Save.lastOk = false; return false; }
        s.setItem(C.save.key, text);
        Save.count++;
        Save.lastOk = true;
        return true;
      } catch (e) { Save.lastOk = false; return false; }     // full or blocked: play on without saving
    },

    /** Remove the save (restart). Returns true when the key is gone. No-op in debug runs. */
    wipe: function () {
      timer = 0;
      if (off()) return false;
      try {
        var s = store();
        if (!s) return false;
        s.removeItem(C.save.key);
        return true;
      } catch (e) { return false; }
    },

    /** Once per frame, real seconds: the autosave timer. */
    update: function (state, dt) {
      if (off() || !state) return;
      timer += dt > 0 ? dt : 0;
      if (timer >= C.save.interval) Save.save(state);        // resets the timer, also after a failed write
    }
  };

  /** Debug runs and the frozen demo scene never touch the storage. */
  function off() { var A = FTS.App; return !!(A && (A.debugRun || A.frozen)); }

  /** The storage object, or null. Merely reading window.localStorage can throw. */
  function store() {
    try { return window.localStorage || null; } catch (e) { return null; }
  }

  /** Coins that have left the balance for purchases which are not bought yet (pads in state 'paying'). */
  function payingCost(state) {
    var pads = state.pads, sum = 0;
    if (!pads) return 0;
    for (var i = 0; i < pads.length; i++) {
      var p = pads[i];
      if (p && p.state === 'paying' && p.cost > 0 && p.purchase >= 0 && !state.bought[p.purchase]) sum += p.cost;
    }
    return sum;
  }

  // ---- shape check of a loaded value (CONTRACT B.4 "Saving") ---------------------------
  function isCount(v) { return typeof v === 'number' && v >= 0 && v <= 9e15 && Math.floor(v) === v; }
  function isBools(a, n) {
    if (!Array.isArray(a) || a.length !== n) return false;
    for (var i = 0; i < n; i++) if (a[i] !== true && a[i] !== false) return false;
    return true;
  }
  function isCounts(a, n) {
    if (!Array.isArray(a) || a.length !== n) return false;
    for (var i = 0; i < n; i++) if (!isCount(a[i])) return false;
    return true;
  }

  function valid(o) {
    var i, nFruit = C.fruits.length, nBuy = C.purchases.length;
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    if (o.v !== (FTS.Sim.SAVE_VERSION != null ? FTS.Sim.SAVE_VERSION : 1)) return false;
    if (!isCount(o.balance) || !isCount(o.step) || !isCount(o.coinsEarned) || !isCount(o.spins) || !isCount(o.jackpots)) return false;
    if (!isBools(o.bought, nBuy) || !isBools(o.unlocked, nFruit) || !isBools(o.seen, nFruit)) return false;
    if (!isCounts(o.sold, nFruit)) return false;
    // purchases: a pad's levels are bought in order, and the Golden Tree only after everything else
    var levels = [], others = 0, golden = C.padIndex.goldenTree;
    for (i = 0; i < C.pads.length; i++) levels.push(0);
    for (i = 0; i < nBuy; i++) {
      var p = C.purchases[i];
      if (!o.bought[i]) continue;
      if (p.padIndex !== golden) others++;
      if (p.level > levels[p.padIndex]) levels[p.padIndex] = p.level;
    }
    for (i = 0; i < nBuy; i++) {
      var q = C.purchases[i];
      if (!o.bought[i] && q.level < levels[q.padIndex]) return false;      // a gap below a bought level
    }
    if (levels[golden] > 0 && others < nBuy - 1) return false;
    // stand stock: fruit types, never more than the storage of the saved Bigger Stand level
    if (!Array.isArray(o.stock)) return false;
    var cap = C.stand.storage[Math.min(levels[C.padIndex.biggerStand], C.stand.storage.length - 1)];
    if (o.stock.length > cap) return false;
    for (i = 0; i < o.stock.length; i++) if (!isCount(o.stock[i]) || o.stock[i] >= nFruit) return false;
    if (o.mute != null && o.mute !== true && o.mute !== false) return false;
    return true;
  }

  FTS.Save = Save;

})(FTS);

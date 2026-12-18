/* ==========================================================================
 * src/events.js  —  FTS.Events: the catalogue of simulation events.
 * Owner: architect.  Sim-side file (runs in the browser AND under Node).
 *
 * This is the machine-readable twin of docs/CONTRACT.md section C. The sim
 * pushes plain objects { t: '<name>', ...payload } into state.events during a
 * step; presentation and audio read them. Nobody else creates events.
 *
 * SPEC[name] = [ required payload field names ]. The headless test validates
 * every event the sim emits against this table (FTS.Events.validate), so a
 * renamed event or a missing field fails the test instead of silently
 * breaking the renderer or the sound.
 *
 * Conventions used in payloads
 *   type    fruit type index 0..15 (CONFIG.fruits)
 *   rarity  rarity index 0..4 (CONFIG.rarities)
 *   who     carrier key: 0 = the player, n >= 1 = the cat with id n
 *   id      unique object id (fruit, coin or customer; never reused)
 *   cat     cat id (1..6)
 *   pad     pad index 0..13 (CONFIG.pads);  purchase  purchase index 0..24
 *   counter counter index 0 or 1
 *   x, y    ground position in u;  bx, by  branch position (draw coordinates)
 *   ...Step absolute simulation step;  ...Steps  a duration in steps
 *   by      who pulled the lever of the spin: 'player' | 'cat' | 'finale'
 *   pulledBy  the same thing on the three FRUIT events, where the name "by" is
 *           already taken by the branch y coordinate (bx, by)
 *
 * Event objects (and the arrays inside them) are freshly allocated and never
 * reused by the sim: listeners may keep them. Only the state.events ARRAY is
 * reused (cleared at the start of the next step).
 * ========================================================================== */
(function (FTS) {
  'use strict';

  var SPEC = {
    // ---- spin and tree ------------------------------------------------------
    spinStart:      ['n', 'by', 'stretch', 'cycleSteps', 'tease', 'mega'],
    leverPull:      ['by', 'downSteps'],
    reelStop:       ['reel', 'type', 'rarity', 'teased', 'last', 'by'],
    teaseStart:     ['steps', 'by'],
    teaseEnd:       ['hit', 'by'],
    spinResult:     ['n', 'outcome', 'symbols', 'mult', 'match', 'total', 'by', 'mega'],
    jackpot:        ['n', 'type', 'rarity', 'count', 'short', 'mega'],
    fruitGrow:      ['id', 'type', 'reel', 'bx', 'by', 'i', 'n', 'detachStep', 'pulledBy'],
    discovery:      ['type', 'rarity'],
    fruitDetach:    ['id', 'type', 'bx', 'by', 'x', 'y', 'landStep', 'wave', 'fountain', 'pulledBy'],
    fruitLand:      ['id', 'type', 'x', 'y', 'i', 'n', 'pulledBy'],
    spinEnd:        ['n'],
    treePause:      ['out', 'cap'],
    treeResume:     [],
    // ---- collecting and carrying -------------------------------------------
    fruitCollect:   ['id', 'type', 'x', 'y', 'who', 'index', 'streak'],
    stackFull:      ['who', 'cap'],
    fruitUnload:    ['type', 'who', 'index', 'stock', 'seq', 'k'],
    unloadDone:     ['who', 'n'],
    standFull:      ['who'],
    // ---- customers and sales -----------------------------------------------
    customerSpawn:  ['id', 'counter', 'look', 'x', 'y'],
    customerArrive: ['id', 'counter', 'slot'],
    serveStart:     ['id', 'counter', 'n'],
    fruitSold:      ['type', 'value', 'id', 'counter', 'k', 'seq', 'stock'],
    sale:           ['id', 'counter', 'value', 'n', 'coinCount'],
    customerLeave:  ['id', 'counter'],
    customerGone:   ['id'],
    // ---- coins ---------------------------------------------------------------
    coinSpawn:      ['id', 'value', 'kind', 'x', 'y', 'counter'],
    coinMerge:      ['id', 'add', 'value', 'kind', 'counter', 'x', 'y'],
    coinsCollect:   ['who', 'amount', 'balance', 'coins'],
    // ---- pads, upgrades, cats ------------------------------------------------
    padOpen:        ['pad', 'purchase', 'level', 'cost', 'first'],
    padSink:        ['pad', 'done'],
    padDwellStart:  ['pad'],
    padDwellCancel: ['pad'],
    padPay:         ['pad', 'purchase', 'cost', 'balance', 'streamSteps'],
    purchase:       ['purchase', 'pad', 'level', 'cost', 'count'],
    upgrade:        ['pad', 'level', 'changes'],
    catHired:       ['cat', 'role', 'coat', 'x', 'y'],
    catState:       ['cat', 'role', 'state', 'prev'],
    fruitUnlock:    ['type', 'rarity', 'reason'],
    // ---- meta ----------------------------------------------------------------
    milestone:      ['name', 'step'],
    guide:          ['kind', 'pad', 'x', 'y', 'on'],
    finaleStart:    [],
    finaleCard:     []
  };

  // Allowed values of string fields (documentation + validation).
  var ENUMS = {
    spinBy:        ['player', 'cat', 'finale'],
    outcome:       ['standard', 'pair', 'jackpot'],
    fruitState:    ['grow', 'fall', 'ground'],
    customerState: ['walkIn', 'queue', 'serve', 'leave'],
    padState:      ['hidden', 'open', 'paying', 'sunk', 'done'],
    catRole:       ['hauler', 'lever', 'cashier'],
    haulerState:   ['intro', 'seek', 'deliver', 'unload', 'wait', 'toNap', 'nap'],
    leverState:    ['intro', 'sit', 'pull'],
    cashierState:  ['intro', 'sit', 'sweep'],
    guideKind:     ['spin', 'drop', 'delivery', 'mat', 'pad', 'none'],
    unlockReason:  ['start', 'spin', 'newFruits'],
    coinKind:      [0, 1, 2],   // 0 coin, 1 coin stack, 2 coin sack
    milestones:    ['firstSpin', 'firstSale', 'firstUpgrade', 'firstJackpot', 'uncommon',
                    'firstHauler', 'leverCat', 'rare', 'haulers3Cashier', 'epic', 'legendary',
                    'goldenTree']
  };

  var Events = {
    SPEC: SPEC,
    ENUMS: ENUMS,
    NAMES: Object.keys(SPEC),

    /** Returns null when ev is a well-formed event, otherwise a message. */
    validate: function (ev) {
      if (!ev || typeof ev.t !== 'string') return 'event without a type: ' + JSON.stringify(ev);
      var fields = SPEC[ev.t];
      if (!fields) return 'unknown event "' + ev.t + '"';
      for (var i = 0; i < fields.length; i++) {
        var v = ev[fields[i]];
        if (v === undefined) return 'event "' + ev.t + '" lacks field "' + fields[i] + '"';
        if (typeof v === 'number' && v !== v) return 'event "' + ev.t + '" field "' + fields[i] + '" is NaN';
      }
      return null;
    }
  };

  FTS.Events = Events;

})(FTS);

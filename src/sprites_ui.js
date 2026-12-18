/* ==========================================================================
 * src/sprites_ui.js  —  upgrade pads and their 14 icons, coins, guide marker,
 *                       HUD icons and buttons, joystick, particles.
 * Owner: ui artist.   Browser-only.
 *
 * >>> STUB: registers a labelled placeholder under every final sprite name of
 *     owner 'ui'. Replace each placeholder with FTS.Sprites.register(name, draw). <<<
 *
 * Names, sizes, anchors, variants: FTS.Sprites.MANIFEST (owner 'ui') =
 * docs/CONTRACT.md section E.
 *   pad       plate radius 0.6 u (CONFIG.padRules.radius); numbers of the pad
 *             face: CONFIG.look.pad (the lower third stays plain for the price)
 *   padicon_* stamp the owner's art with SP.paint / SP.draw (E.1 rule 13)
 * ========================================================================== */
(function (FTS) {
  'use strict';

  FTS.Sprites.registerPlaceholders('ui');

})(FTS);

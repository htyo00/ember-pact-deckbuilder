// enemies.js — 10 enemy types and 3 bosses. Each has a fixed intent pattern the player can
// always see one turn ahead: no hidden or random damage. Intent kinds:
// atk (value damage, hits times), block, buff (+Strength), hex (apply Scorch to the player).
'use strict';
var EP = window.EP = window.EP || {};

EP.ENEMIES = {
  ashRat:       { name: 'Ash Rat',        hp: 26, art: 'rat',    hue: 30,  acts: [1, 1, 2],
                  pattern: [{ k: 'atk', v: 5 }, { k: 'atk', v: 7 }] },
  cinderImp:    { name: 'Cinder Imp',     hp: 30, art: 'imp',    hue: 14,  acts: [1, 2],
                  pattern: [{ k: 'atk', v: 6 }, { k: 'hex', v: 2 }, { k: 'atk', v: 8 }] },
  coalGolem:    { name: 'Coal Golem',     hp: 46, art: 'golem',  hue: 220, acts: [1, 2, 3],
                  pattern: [{ k: 'block', v: 8 }, { k: 'atk', v: 10 }] },
  smokeWraith:  { name: 'Smoke Wraith',   hp: 34, art: 'wraith', hue: 260, acts: [1, 2, 3],
                  pattern: [{ k: 'atk', v: 4, hits: 2 }, { k: 'buff', v: 2 }, { k: 'atk', v: 5, hits: 2 }] },
  magmaHound:   { name: 'Magma Hound',    hp: 40, art: 'hound',  hue: 8,   acts: [2, 2, 3],
                  pattern: [{ k: 'atk', v: 9 }, { k: 'atk', v: 6 }, { k: 'hex', v: 2 }] },
  pyreCultist:  { name: 'Pyre Cultist',   hp: 38, art: 'cultist',hue: 350, acts: [2, 3],
                  pattern: [{ k: 'buff', v: 2 }, { k: 'atk', v: 8 }, { k: 'atk', v: 10 }] },
  obsidianKnight:{ name: 'Obsidian Knight', hp: 54, art: 'knight', hue: 240, acts: [2, 3],
                  pattern: [{ k: 'atk', v: 11 }, { k: 'block', v: 10 }, { k: 'atk', v: 14 }] },
  lavaSerpent:  { name: 'Lava Serpent',   hp: 48, art: 'serpent',hue: 20,  acts: [2, 3],
                  pattern: [{ k: 'atk', v: 6, hits: 2 }, { k: 'hex', v: 3 }, { k: 'atk', v: 13 }] },
  furnaceBrute: { name: 'Furnace Brute',  hp: 62, art: 'brute',  hue: 16,  acts: [3, 3],
                  pattern: [{ k: 'atk', v: 15 }, { k: 'block', v: 6 }, { k: 'atk', v: 10 }] },
  emberWitch:   { name: 'Ember Witch',    hp: 44, art: 'witch',  hue: 285, acts: [3, 3],
                  pattern: [{ k: 'hex', v: 4 }, { k: 'atk', v: 10 }, { k: 'block', v: 8 }, { k: 'atk', v: 12 }] }
};

EP.BOSSES = [
  { name: 'Gatekeeper of Ash', hp: 88,  art: 'gatekeeper', hue: 24,
    pattern: [{ k: 'atk', v: 11 }, { k: 'block', v: 12 }, { k: 'atk', v: 7, hits: 2 }, { k: 'buff', v: 2 }] },
  { name: 'The Smelter',       hp: 118, art: 'smelter',    hue: 10,
    pattern: [{ k: 'atk', v: 14 }, { k: 'hex', v: 4 }, { k: 'atk', v: 8, hits: 2 }, { k: 'block', v: 14 }, { k: 'buff', v: 2 }] },
  { name: 'Heart of the Pact', hp: 152, art: 'heart',      hue: 345,
    pattern: [{ k: 'atk', v: 16 }, { k: 'atk', v: 9, hits: 2 }, { k: 'buff', v: 3 }, { k: 'hex', v: 5 }, { k: 'block', v: 16 }] }
];

// Elites are tougher named variants of three enemies; they drop a relic.
EP.ELITES = ['obsidianKnight', 'furnaceBrute', 'emberWitch'];

EP.intentText = function (intent, strength) {
  if (!intent) return '';
  var v = intent.v + (intent.k === 'atk' ? (strength || 0) : 0);
  if (intent.k === 'atk') return '⚔ ' + v + (intent.hits > 1 ? '×' + intent.hits : '');
  if (intent.k === 'block') return '🛡 ' + v;
  if (intent.k === 'buff') return '▲ +' + v + ' Str';
  if (intent.k === 'hex') return '☠ Scorch ' + v;
  return '';
};
EP.intentLabel = function (intent, strength) {
  if (!intent) return '';
  var v = intent.v + (intent.k === 'atk' ? (strength || 0) : 0);
  if (intent.k === 'atk') return 'Attacks for ' + v + (intent.hits > 1 ? ' × ' + intent.hits : '');
  if (intent.k === 'block') return 'Gains ' + v + ' Block';
  if (intent.k === 'buff') return 'Gains +' + v + ' Strength';
  if (intent.k === 'hex') return 'Scorches you for ' + v;
  return '';
};

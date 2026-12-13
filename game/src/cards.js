// cards.js — every card and relic definition, plus how a card's numbers and text are derived.
// A card instance in a deck is { id, up } where up=true means upgraded at a rest site.
// Burn N = exhaust N other cards of your own (discard first, then deck, then hand).
'use strict';
var EP = window.EP = window.EP || {};

// type: attack | skill | power.  rarity: starter | common | uncommon | rare.
// Fields: cost, dmg (per hit), hits, block, scorch (damage-over-time stacks on the enemy),
// draw, energy (gain), heal, self (damage to yourself), burn (exhaust own cards),
// strength (permanent +damage this battle), plating (block each turn), exhaustSelf,
// ashes (damage grows with cards burned this battle), slamBonus (extra dmg if enemy scorched),
// reshuffle (shuffle discard into deck).
EP.CARDS = {
  spark:      { name: 'Spark',        type: 'attack', rarity: 'starter',  cost: 0, dmg: 3,  hue: 38 },
  strike:     { name: 'Ember Strike', type: 'attack', rarity: 'starter',  cost: 1, dmg: 6,  hue: 18 },
  guard:      { name: 'Cinder Guard', type: 'skill',  rarity: 'starter',  cost: 1, block: 5, hue: 210 },
  kindle:     { name: 'Kindle',       type: 'skill',  rarity: 'starter',  cost: 1, draw: 2, hue: 45 },
  lance:      { name: 'Flame Lance',  type: 'attack', rarity: 'common',   cost: 1, dmg: 9,  burn: 1, hue: 12 },
  twin:       { name: 'Twin Flames',  type: 'attack', rarity: 'common',   cost: 1, dmg: 4, hits: 2, hue: 28 },
  brand:      { name: 'Brand',        type: 'skill',  rarity: 'common',   cost: 1, scorch: 4, hue: 350 },
  ashshield:  { name: 'Ash Shield',   type: 'skill',  rarity: 'common',   cost: 1, block: 9, burn: 1, hue: 220 },
  flarestep:  { name: 'Flare Step',   type: 'skill',  rarity: 'common',   cost: 0, block: 3, draw: 1, hue: 200 },
  cinderrain: { name: 'Cinder Rain',  type: 'attack', rarity: 'common',   cost: 1, dmg: 5, scorch: 2, hue: 8 },
  emberdance: { name: 'Ember Dance',  type: 'attack', rarity: 'common',   cost: 1, dmg: 7, block: 4, hue: 32 },
  match:      { name: 'Quick Match',  type: 'skill',  rarity: 'common',   cost: 0, scorch: 3, exhaustSelf: true, hue: 50 },
  stoke:      { name: 'Stoke',        type: 'skill',  rarity: 'uncommon', cost: 0, energy: 1, burn: 1, hue: 42 },
  inhale:     { name: 'Inhale',       type: 'skill',  rarity: 'uncommon', cost: 1, draw: 3, burn: 1, hue: 190 },
  pyre:       { name: 'Pyre Blast',   type: 'attack', rarity: 'uncommon', cost: 2, dmg: 16, burn: 2, hue: 6 },
  wildfire:   { name: 'Wildfire',     type: 'skill',  rarity: 'uncommon', cost: 2, scorch: 8, burn: 1, hue: 355 },
  obsidian:   { name: 'Obsidian Skin',type: 'skill',  rarity: 'uncommon', cost: 2, block: 14, hue: 230 },
  volcano:    { name: 'Volcano',      type: 'attack', rarity: 'uncommon', cost: 2, dmg: 20, self: 4, hue: 4 },
  siphon:     { name: 'Soul Siphon',  type: 'attack', rarity: 'uncommon', cost: 1, dmg: 6, heal: 3, burn: 1, hue: 280 },
  magmaslam:  { name: 'Magma Slam',   type: 'attack', rarity: 'uncommon', cost: 2, dmg: 13, slamBonus: 7, hue: 14 },
  wardrune:   { name: 'Ward Rune',    type: 'skill',  rarity: 'uncommon', cost: 1, block: 6, draw: 1, burn: 1, hue: 215 },
  ashes:      { name: 'Ashes to Ashes',type:'attack', rarity: 'uncommon', cost: 1, dmg: 3, ashes: 2, hue: 24 },
  offering:   { name: 'Offering',     type: 'skill',  rarity: 'uncommon', cost: 0, energy: 2, draw: 1, burn: 2, hue: 46 },
  secondwind: { name: 'Second Wind',  type: 'skill',  rarity: 'uncommon', cost: 1, draw: 2, heal: 2, reshuffle: true, hue: 160 },
  furnace:    { name: 'Furnace',      type: 'power',  rarity: 'rare',     cost: 2, strength: 2, hue: 20 },
  emberarmor: { name: 'Ember Armor',  type: 'power',  rarity: 'rare',     cost: 2, plating: 4, hue: 240 },
  meteor:     { name: 'Meteor',       type: 'attack', rarity: 'rare',     cost: 3, dmg: 27, burn: 3, hue: 2 },
  phoenix:    { name: 'Phoenix Heart',type: 'skill',  rarity: 'rare',     cost: 2, heal: 7, block: 6, burn: 2, hue: 36 },
  bastion:    { name: 'Bastion',      type: 'skill',  rarity: 'rare',     cost: 3, block: 20, draw: 1, hue: 225 },
  rising:     { name: 'Rising Flame', type: 'attack', rarity: 'rare',     cost: 1, dmg: 8, draw: 1, burn: 1, hue: 26 }
};

EP.STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'spark', 'spark', 'kindle'];

// Effective numbers for a card instance, with the upgrade bonus folded in.
EP.cardStats = function (inst) {
  var d = EP.CARDS[inst.id];
  var s = {
    id: inst.id, up: !!inst.up, name: d.name + (inst.up ? '+' : ''), type: d.type,
    rarity: d.rarity, hue: d.hue, cost: d.cost, dmg: d.dmg || 0, hits: d.hits || 1,
    block: d.block || 0, scorch: d.scorch || 0, draw: d.draw || 0, energy: d.energy || 0,
    heal: d.heal || 0, self: d.self || 0, burn: d.burn || 0, strength: d.strength || 0,
    plating: d.plating || 0, exhaustSelf: !!d.exhaustSelf, ashes: d.ashes || 0,
    slamBonus: d.slamBonus || 0, reshuffle: !!d.reshuffle
  };
  if (inst.up) {
    if (s.dmg) s.dmg += 3;
    if (s.block) s.block += 3;
    if (s.scorch) s.scorch += 2;
    if (s.heal) s.heal += 2;
    if (s.strength) s.strength += 1;
    if (s.plating) s.plating += 2;
    if (s.slamBonus) s.slamBonus += 3;
    if (!s.dmg && !s.block && !s.scorch && !s.strength && !s.plating && s.burn) s.burn -= 1;
    else if (s.draw && !s.dmg && !s.block) s.draw += 1;
  }
  return s;
};

// Short rules text shown on the card face, built from the same numbers the battle uses.
EP.cardText = function (inst) {
  var s = EP.cardStats(inst), lines = [];
  if (s.dmg) lines.push('Deal ' + s.dmg + (s.hits > 1 ? ' × ' + s.hits : '') + ' damage.');
  if (s.ashes) lines.push('+' + s.ashes + ' per card burned this battle.');
  if (s.slamBonus) lines.push('+' + s.slamBonus + ' if enemy is Scorched.');
  if (s.block) lines.push('Gain ' + s.block + ' Block.');
  if (s.scorch) lines.push('Apply ' + s.scorch + ' Scorch.');
  if (s.strength) lines.push('Gain ' + s.strength + ' Strength.');
  if (s.plating) lines.push('Gain ' + s.plating + ' Block each turn.');
  if (s.draw) lines.push('Draw ' + s.draw + '.');
  if (s.energy) lines.push('Gain ' + s.energy + ' Energy.');
  if (s.heal) lines.push('Heal ' + s.heal + '.');
  if (s.reshuffle) lines.push('Shuffle discard into deck.');
  if (s.self) lines.push('Take ' + s.self + ' damage.');
  if (s.burn) lines.push('<b class="burnword">Burn ' + s.burn + '</b> your own cards.');
  if (s.exhaustSelf) lines.push('Exhaust.');
  return lines.join('<br>');
};

EP.cardPrice = function (id) {
  var r = EP.CARDS[id].rarity;
  return r === 'rare' ? 95 : r === 'uncommon' ? 70 : 50;
};

// Relics: passive run-long bonuses, won from elites and bosses, sometimes sold in shops.
EP.RELICS = {
  emberheart: { name: 'Ember Heart',   icon: '♥', text: '+12 Max HP, heal 12.' },
  coalcharm:  { name: 'Coal Charm',    icon: '◆', text: '+1 Energy on turn 1.' },
  ashenring:  { name: 'Ashen Ring',    icon: '◎', text: 'First Burn each battle is free.' },
  phoenixfeather: { name: 'Phoenix Feather', icon: '✦', text: 'Survive death once at half HP.' },
  ironbark:   { name: 'Iron Bark',     icon: '▣', text: 'Gain 3 Block each turn.' },
  sharpobsidian: { name: 'Sharp Obsidian', icon: '▲', text: '+1 Strength in battle.' },
  greedyidol: { name: 'Greedy Idol',   icon: '●', text: '+50% gold from battles.' },
  warmstone:  { name: 'Warm Stone',    icon: '◐', text: 'Heal 3 after each battle.' }
};

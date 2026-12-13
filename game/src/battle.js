// battle.js — turn-based combat rules. Pure state changes on G.battle; visual effects are
// pushed to EP.fx for render.js to animate, so logic never waits on animation.
// The pact: Burn exhausts your own cards — discard first, then deck, then hand.
// If there is nothing left to burn, you take 3 damage per missing card instead.
'use strict';
var EP = window.EP = window.EP || {};
EP.fx = []; // transient animation events, never saved

EP.rand = function (G) { // mulberry32, state lives in G so saves resume the same stream
  G.rngState = (G.rngState + 0x6D2B79F5) >>> 0;
  var t = G.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
EP.shuffle = function (G, arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(EP.rand(G) * (i + 1));
    var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
};
EP.hasRelic = function (G, id) { return G.relics.indexOf(id) >= 0; };

EP.startBattle = function (G, kind) {
  var def, id;
  if (kind === 'boss') { def = EP.BOSSES[G.act - 1]; id = 'boss' + G.act; }
  else if (kind === 'elite') {
    id = EP.ELITES[Math.floor(EP.rand(G) * EP.ELITES.length)];
    def = EP.ENEMIES[id];
  } else {
    var pool = Object.keys(EP.ENEMIES).filter(function (k) { return EP.ENEMIES[k].acts.indexOf(G.act) >= 0; });
    id = pool[Math.floor(EP.rand(G) * pool.length)];
    def = EP.ENEMIES[id];
  }
  var hpScale = kind === 'boss' ? 1 : (1 + 0.22 * (G.act - 1)) * (kind === 'elite' ? 1.45 : 1);
  var dmgBonus = (kind === 'boss' ? 0 : G.act - 1) + (kind === 'elite' ? 2 : 0);
  var pattern = def.pattern.map(function (p) {
    return { k: p.k, v: p.v + (p.k === 'atk' ? dmgBonus : 0), hits: p.hits || 1 };
  });
  var maxHp = Math.round(def.hp * hpScale);
  G.battle = {
    kind: kind,
    enemy: {
      id: id, name: (kind === 'elite' ? 'Elite ' : '') + def.name, art: def.art, hue: def.hue,
      hp: maxHp, maxHp: maxHp, block: 0, scorch: 0, strength: 0, pattern: pattern, step: 0
    },
    draw: EP.shuffle(G, G.deck.slice()), hand: [], discard: [], exhausted: [],
    energy: 3 + (EP.hasRelic(G, 'coalcharm') ? 1 : 0),
    turn: 1, playerBlock: EP.hasRelic(G, 'ironbark') ? 3 : 0, playerScorch: 0,
    strength: EP.hasRelic(G, 'sharpobsidian') ? 1 : 0, plating: 0,
    burnedCount: 0, burnFreeUsed: false, over: null
  };
  EP.drawCards(G, 5);
  EP.fx.push({ t: 'banner', text: def.name + (kind === 'boss' ? ' — BOSS' : kind === 'elite' ? ' — ELITE' : '') });
};

EP.currentIntent = function (G) {
  var e = G.battle.enemy;
  return e.pattern[e.step % e.pattern.length];
};

EP.drawCards = function (G, n) {
  var b = G.battle;
  for (var i = 0; i < n; i++) {
    if (b.draw.length === 0) {
      if (b.discard.length === 0) return; // deck truly empty: draw nothing, no soft-lock
      b.draw = EP.shuffle(G, b.discard);
      b.discard = [];
      EP.fx.push({ t: 'reshuffle' });
    }
    if (b.hand.length >= 10) { b.discard.push(b.draw.pop()); }
    else b.hand.push(b.draw.pop());
  }
};

// Exhaust n of your own cards: discard first, then deck, then hand, then 3 damage each.
EP.burnOwnCards = function (G, n) {
  var b = G.battle;
  if (n <= 0) return;
  if (EP.hasRelic(G, 'ashenring') && !b.burnFreeUsed) {
    b.burnFreeUsed = true;
    EP.fx.push({ t: 'note', text: 'Ashen Ring: Burn is free!' });
    return;
  }
  for (var i = 0; i < n; i++) {
    var pile = b.discard.length ? b.discard : b.draw.length ? b.draw : b.hand.length ? b.hand : null;
    if (!pile) {
      EP.fx.push({ t: 'note', text: 'Nothing left to burn — take 3!' });
      EP.damagePlayer(G, 3, true);
      continue;
    }
    var idx = Math.floor(EP.rand(G) * pile.length);
    var card = pile.splice(idx, 1)[0];
    b.exhausted.push(card);
    b.burnedCount++;
    G.stats.cardsBurned++;
    EP.fx.push({ t: 'burn', name: EP.CARDS[card.id].name });
  }
};

EP.damageEnemy = function (G, amount) {
  var e = G.battle.enemy;
  var blocked = Math.min(e.block, amount);
  e.block -= blocked;
  var dealt = amount - blocked;
  e.hp -= dealt;
  EP.fx.push({ t: 'dmgEnemy', v: dealt, blocked: blocked });
  if (e.hp <= 0 && !G.battle.over) { e.hp = 0; G.battle.over = 'won'; }
  return dealt;
};

// Returns true if the player died (after the Phoenix Feather check).
EP.damagePlayer = function (G, amount, pierce) {
  var b = G.battle;
  var dealt = amount;
  if (!pierce && b) {
    var blocked = Math.min(b.playerBlock, amount);
    b.playerBlock -= blocked;
    dealt = amount - blocked;
  }
  G.hp -= dealt;
  G.stats.damageTaken += dealt;
  if (dealt > 0) EP.fx.push({ t: 'dmgPlayer', v: dealt });
  if (G.hp <= 0) {
    if (EP.hasRelic(G, 'phoenixfeather') && !G.featherUsed) {
      G.featherUsed = true;
      G.hp = Math.ceil(G.maxHp / 2);
      EP.fx.push({ t: 'note', text: 'Phoenix Feather! You rise again.' });
      EP.audio.play('relic');
      return false;
    }
    G.hp = 0;
    if (b) b.over = 'lost';
    return true;
  }
  return false;
};

EP.healPlayer = function (G, amount) {
  var before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  if (G.hp > before) EP.fx.push({ t: 'heal', v: G.hp - before });
};

// Play hand[handIdx]. Returns false if it cannot be played.
EP.playCard = function (G, handIdx) {
  var b = G.battle;
  if (!b || b.over) return false;
  var inst = b.hand[handIdx];
  if (!inst) return false;
  var s = EP.cardStats(inst);
  if (s.cost > b.energy) { EP.fx.push({ t: 'note', text: 'Not enough Energy' }); return false; }
  b.energy -= s.cost;
  b.hand.splice(handIdx, 1);
  G.stats.cardsPlayed++;
  EP.fx.push({ t: 'playCard', id: s.id, up: s.up, name: s.name });
  EP.audio.play('card');

  if (s.dmg) {
    var per = s.dmg + b.strength + (s.ashes ? s.ashes * b.burnedCount : 0)
      + (s.slamBonus && b.enemy.scorch > 0 ? s.slamBonus : 0);
    for (var h = 0; h < s.hits && !b.over; h++) EP.damageEnemy(G, per);
    EP.audio.play(per * s.hits >= 16 ? 'bigHit' : 'hit');
  }
  if (s.scorch && !b.over) { b.enemy.scorch += s.scorch; EP.fx.push({ t: 'scorchEnemy', v: s.scorch }); }
  if (s.block) { b.playerBlock += s.block; EP.fx.push({ t: 'block', v: s.block }); EP.audio.play('block'); }
  if (s.strength) { b.strength += s.strength; EP.fx.push({ t: 'note', text: '+' + s.strength + ' Strength' }); }
  if (s.plating) { b.plating += s.plating; EP.fx.push({ t: 'note', text: '+' + s.plating + ' Plating' }); }
  if (s.energy) b.energy += s.energy;
  if (s.heal) { EP.healPlayer(G, s.heal); EP.audio.play('heal'); }
  if (s.reshuffle && b.discard.length) {
    b.draw = EP.shuffle(G, b.draw.concat(b.discard));
    b.discard = [];
    EP.fx.push({ t: 'reshuffle' });
  }
  if (s.draw) { EP.drawCards(G, s.draw); EP.audio.play('draw'); }
  if (s.self) EP.damagePlayer(G, s.self, true);
  if (s.burn && !b.over) { EP.burnOwnCards(G, s.burn); EP.audio.play('burn'); }

  if (s.exhaustSelf || s.type === 'power') b.exhausted.push(inst);
  else b.discard.push(inst);
  return true;
};

// End the player turn: discard hand, enemy scorches, enemy acts on its shown intent,
// then a fresh player turn (block resets, your Scorch ticks, 3 Energy, draw 5).
EP.endTurn = function (G) {
  var b = G.battle;
  if (!b || b.over) return;
  b.discard = b.discard.concat(b.hand);
  b.hand = [];
  var e = b.enemy;
  e.block = 0; // last turn's enemy block expires now
  if (e.scorch > 0) {
    EP.fx.push({ t: 'note', text: 'Scorch burns ' + e.name + ' for ' + e.scorch });
    e.hp -= e.scorch;
    EP.fx.push({ t: 'dmgEnemy', v: e.scorch, blocked: 0 });
    e.scorch = Math.max(0, e.scorch - 1);
    if (e.hp <= 0) { e.hp = 0; b.over = 'won'; return; }
  }
  var intent = EP.currentIntent(G);
  EP.fx.push({ t: 'enemyAct', intent: intent });
  if (intent.k === 'atk') {
    for (var h = 0; h < intent.hits; h++) {
      if (EP.damagePlayer(G, intent.v + e.strength, false)) return;
    }
    EP.audio.play('hurt');
  } else if (intent.k === 'block') {
    e.block += intent.v;
    EP.fx.push({ t: 'note', text: e.name + ' gains ' + intent.v + ' Block' });
  } else if (intent.k === 'buff') {
    e.strength += intent.v;
    EP.fx.push({ t: 'note', text: e.name + ' gains +' + intent.v + ' Strength' });
  } else if (intent.k === 'hex') {
    b.playerScorch += intent.v;
    EP.fx.push({ t: 'note', text: 'You are Scorched +' + intent.v });
  }
  e.step++;
  // New player turn.
  b.turn++;
  b.playerBlock = b.plating + (EP.hasRelic(G, 'ironbark') ? 3 : 0);
  if (b.playerScorch > 0) {
    EP.fx.push({ t: 'note', text: 'Scorch burns you for ' + b.playerScorch });
    var tick = b.playerScorch;
    b.playerScorch = Math.max(0, b.playerScorch - 1);
    if (EP.damagePlayer(G, tick, true)) return;
  }
  b.energy = 3;
  EP.drawCards(G, 5);
  EP.audio.play('turn');
};

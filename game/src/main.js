// main.js — run state and flow: title → branching map → battle / shop / rest / event →
// reward → next act … → victory or death. Every action saves the run to localStorage.
// Also exposes window.__ember, a small debug hook used by automated balance simulations.
'use strict';
var EP = window.EP = window.EP || {};
EP.fast = false; // simulations set this to skip rendering and animation delays
var G = null;

function freshRun(seed) {
  var g = {
    version: 1, seed: seed, rngState: (seed >>> 0) || 1,
    screen: 'map', act: 1, hp: 72, maxHp: 72, gold: 60,
    deck: EP.STARTER_DECK.map(function (id) { return { id: id, up: false }; }),
    relics: [], featherUsed: false,
    map: null, pos: { row: -1, idx: 0 },
    battle: null, reward: null, shop: null, event: null, pendingNext: null,
    stats: { battlesWon: 0, cardsPlayed: 0, cardsBurned: 0, damageTaken: 0 },
    startedAt: Date.now()
  };
  g.map = EP.generateMap(function () { return EP.rand(g); }, 1);
  return g;
}

function randomCardId(rareBoost) {
  var pool = Object.keys(EP.CARDS).filter(function (id) { return EP.CARDS[id].rarity !== 'starter'; });
  var roll = EP.rand(G);
  var rarity = roll < (rareBoost ? 0.28 : 0.10) ? 'rare' : roll < (rareBoost ? 0.62 : 0.42) ? 'uncommon' : 'common';
  var ofRarity = pool.filter(function (id) { return EP.CARDS[id].rarity === rarity; });
  return ofRarity[Math.floor(EP.rand(G) * ofRarity.length)];
}
function distinctCards(n, rareBoost) {
  var out = [], guard = 0;
  while (out.length < n && guard++ < 60) {
    var id = randomCardId(rareBoost);
    if (out.indexOf(id) < 0) out.push(id);
  }
  return out.map(function (id) { return { id: id, up: false }; });
}
function grantRelic() {
  var unowned = Object.keys(EP.RELICS).filter(function (id) { return G.relics.indexOf(id) < 0; });
  if (!unowned.length) return null;
  var id = unowned[Math.floor(EP.rand(G) * unowned.length)];
  G.relics.push(id);
  if (id === 'emberheart') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
  return id;
}
function addGold(n) {
  if (EP.hasRelic(G, 'greedyidol') && n > 0) n = Math.round(n * 1.5);
  G.gold += n;
  return n;
}

function markCurrentDone() {
  if (G.pos.row >= 0 && G.pos.row <= 3) G.map.rows[G.pos.row][G.pos.idx].done = true;
  if (G.pos.row === 4) G.map.boss.done = true;
}

function chooseNode(row, idx) {
  var reach = EP.reachableNodes(G);
  if (!reach.some(function (r) { return r.row === row && r.idx === idx; })) return;
  G.pos = { row: row, idx: idx };
  var type = row === 4 ? 'boss' : G.map.rows[row][idx].type;
  EP.audio.play('click');
  if (type === 'battle' || type === 'elite' || type === 'boss') {
    EP.startBattle(G, type);
    G.screen = 'battle';
  } else if (type === 'shop') {
    var cards = distinctCards(3, false).map(function (inst) {
      return { inst: inst, price: EP.cardPrice(inst.id) + Math.floor(EP.rand(G) * 11) - 5 };
    });
    var unowned = Object.keys(EP.RELICS).filter(function (id) { return G.relics.indexOf(id) < 0; });
    G.shop = {
      cards: cards,
      relic: unowned.length && EP.rand(G) < 0.75 ? unowned[Math.floor(EP.rand(G) * unowned.length)] : null,
      relicPrice: 150, removePrice: 75, removeUsed: false
    };
    EP.ui.shopRemove = false;
    G.screen = 'shop';
  } else if (type === 'rest') {
    EP.ui.restMode = null;
    G.screen = 'rest';
  } else if (type === 'event') {
    G.event = makeEvent();
    G.screen = 'event';
  }
}

var EVENTS = [
  { id: 'shrine', title: 'Shrine of Cinders', text: 'A stone shrine smoulders in the dark. It wants an offering.',
    choices: [
      { label: 'Pray', sub: 'Heal 14 HP', fx: 'heal14' },
      { label: 'Offer blood', sub: 'Lose 8 HP, gain a random card', fx: 'bloodcard' },
      { label: 'Leave', sub: 'Walk away', fx: 'leave' } ] },
  { id: 'ghost', title: 'Ghost Merchant', text: 'A translucent merchant grins. "Relics, cheap. No refunds. Ever."',
    choices: [
      { label: 'Buy a relic', sub: 'Pay 90 gold, gain a random relic', fx: 'buyrelic' },
      { label: 'Steal the till', sub: 'Gain 70 gold, take 10 damage', fx: 'steal' },
      { label: 'Leave', sub: 'Walk away', fx: 'leave' } ] },
  { id: 'library', title: 'Burning Library', text: 'Books burn slowly here, forever. Some pages still legible.',
    choices: [
      { label: 'Study a page', sub: 'Upgrade a random card', fx: 'upgrade' },
      { label: 'Grab a scroll', sub: 'Gain a random card', fx: 'card' },
      { label: 'Leave', sub: 'Walk away', fx: 'leave' } ] },
  { id: 'spring', title: 'Ember Spring', text: 'Warm water bubbles over glowing stones. It smells of cinnamon.',
    choices: [
      { label: 'Drink deep', sub: 'Heal 18 HP', fx: 'heal18' },
      { label: 'Soak and toughen', sub: 'Gain +6 Max HP', fx: 'maxhp' },
      { label: 'Leave', sub: 'Walk away', fx: 'leave' } ] }
];
function makeEvent() {
  var ev = EVENTS[Math.floor(EP.rand(G) * EVENTS.length)];
  return JSON.parse(JSON.stringify(ev));
}
function applyEventChoice(i) {
  var c = G.event.choices[i];
  if (!c) return;
  if (c.fx === 'buyrelic' && G.gold < 90) { EP.fx.push({ t: 'note', text: 'Not enough gold' }); return; }
  switch (c.fx) {
    case 'heal14': EP.healPlayer(G, 14); EP.audio.play('heal'); break;
    case 'heal18': EP.healPlayer(G, 18); EP.audio.play('heal'); break;
    case 'maxhp': G.maxHp += 6; G.hp += 6; EP.audio.play('heal'); break;
    case 'bloodcard': G.hp = Math.max(1, G.hp - 8); G.deck.push(distinctCards(1, true)[0]); EP.audio.play('burn'); break;
    case 'buyrelic': G.gold -= 90; grantRelic(); EP.audio.play('relic'); break;
    case 'steal': G.gold += 70; G.hp = Math.max(1, G.hp - 10); EP.audio.play('gold'); break;
    case 'upgrade': {
      var ups = G.deck.filter(function (d) { return !d.up; });
      if (ups.length) ups[Math.floor(EP.rand(G) * ups.length)].up = true;
      EP.audio.play('relic'); break;
    }
    case 'card': G.deck.push(distinctCards(1, false)[0]); EP.audio.play('card'); break;
  }
  G.event = null;
  markCurrentDone();
  G.screen = 'map';
}

function battleWon() {
  var kind = G.battle.kind;
  G.stats.battlesWon++;
  if (EP.hasRelic(G, 'warmstone')) EP.healPlayer(G, 3);
  var base = kind === 'boss' ? 80 : kind === 'elite' ? 45 : 20 + Math.floor(EP.rand(G) * 10);
  var gold = addGold(base);
  var relic = (kind === 'elite' || kind === 'boss') ? grantRelic() : null;
  G.reward = { gold: gold, relic: relic, cards: distinctCards(3, kind !== 'battle') };
  G.pendingNext = kind === 'boss' ? (G.act >= 3 ? 'victory' : 'nextAct') : 'map';
  G.battle = null;
  markCurrentDone();
  G.screen = 'reward';
  EP.audio.play('win');
}
function battleLost() {
  G.battle = null;
  G.screen = 'gameover';
  EP.audio.play('lose');
}
function settleBattle() {
  if (!G.battle || !G.battle.over) return;
  var over = G.battle.over;
  if (EP.fast) { if (over === 'won') battleWon(); else battleLost(); return; }
  render(); // show the final blow first
  setTimeout(function () {
    if (!G.battle || G.battle.over !== over) return;
    if (over === 'won') battleWon(); else battleLost();
    afterAction();
  }, 750);
}

function pickReward(i) {
  if (i >= 0 && G.reward.cards[i]) { G.deck.push(G.reward.cards[i]); EP.audio.play('card'); }
  G.reward = null;
  if (G.pendingNext === 'victory') { G.screen = 'victory'; }
  else if (G.pendingNext === 'nextAct') {
    G.act++;
    G.hp = Math.min(G.maxHp, G.hp + Math.round(G.maxHp * 0.4));
    G.map = EP.generateMap(function () { return EP.rand(G); }, G.act);
    G.pos = { row: -1, idx: 0 };
    G.screen = 'map';
  } else G.screen = 'map';
  G.pendingNext = null;
}

// ---------- rendering / saving ----------
function render() {
  if (EP.fast) { EP.fx = []; return; } // never dump a simulation's FX backlog on screen
  var app = document.getElementById('app');
  var html;
  if (!G || G.screen === 'title') html = EP.renderTitle(G, EP.save.has());
  else if (G.screen === 'map') html = EP.renderMap(G);
  else if (G.screen === 'battle') html = EP.renderBattle(G);
  else if (G.screen === 'reward') html = EP.renderReward(G);
  else if (G.screen === 'shop') html = EP.renderShop(G);
  else if (G.screen === 'rest') html = EP.renderRest(G);
  else if (G.screen === 'event') html = EP.renderEvent(G);
  else html = EP.renderEnd(G);
  if (EP.ui.overlay === 'help') html += EP.renderHelp();
  if (EP.ui.overlay === 'deck' && G) html += EP.renderDeck(G);
  app.innerHTML = html;
  EP.runFx();
  var status = document.getElementById('status');
  if (status && G) status.textContent = 'Act ' + G.act + ', HP ' + G.hp + ' of ' + G.maxHp + ', screen ' + G.screen;
}
function afterAction() {
  if (G && (G.screen === 'victory' || G.screen === 'gameover')) EP.save.clear();
  else if (G && G.screen !== 'title') EP.save.store(G);
  render();
}

// ---------- actions (shared by clicks, keys, and the debug hook) ----------
function act(name, arg) {
  if (name === 'mute') { EP.audio.toggleMute(); render(); return; }
  if (name === 'help') { EP.ui.overlay = 'help'; render(); return; }
  if (name === 'deck') { EP.ui.overlay = 'deck'; render(); return; }
  if (name === 'closeoverlay') { EP.ui.overlay = null; render(); return; }
  if (name === 'newrun') {
    G = freshRun(arg != null ? Number(arg) : Math.floor(Math.random() * 1e9));
    EP.ui.overlay = null; EP.fx = [];
    afterAction(); return;
  }
  if (name === 'continue') {
    var saved = EP.save.load();
    if (saved) { G = saved; EP.ui.overlay = null; if (G.screen === 'battle' && G.battle && G.battle.over) { settleBattle(); } }
    afterAction(); return;
  }
  if (name === 'title') { if (G) G.screen = 'title'; render(); return; }
  if (!G) return;
  switch (name) {
    case 'node': { var p = String(arg).split(':'); chooseNode(Number(p[0]), Number(p[1])); break; }
    case 'play': EP.playCard(G, Number(arg)); settleBattle(); break;
    case 'endturn': EP.endTurn(G); settleBattle(); break;
    case 'reward': pickReward(Number(arg)); break;
    case 'shopcard': {
      var item = G.shop.cards[Number(arg)];
      if (item && G.gold >= item.price) {
        G.gold -= item.price; G.deck.push(item.inst);
        G.shop.cards[Number(arg)] = null; EP.audio.play('gold');
      } else EP.fx.push({ t: 'note', text: 'Not enough gold' });
      break;
    }
    case 'shoprelic':
      if (G.shop.relic && G.gold >= G.shop.relicPrice) {
        G.gold -= G.shop.relicPrice;
        if (!G.relics.includes(G.shop.relic)) {
          G.relics.push(G.shop.relic);
          if (G.shop.relic === 'emberheart') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
        }
        G.shop.relic = null; EP.audio.play('relic');
      } else EP.fx.push({ t: 'note', text: 'Not enough gold' });
      break;
    case 'shopstartremove': EP.ui.shopRemove = true; break;
    case 'shopcancelremove': EP.ui.shopRemove = false; break;
    case 'shopremove':
      if (!G.shop.removeUsed && G.gold >= G.shop.removePrice && G.deck[Number(arg)]) {
        G.gold -= G.shop.removePrice;
        G.deck.splice(Number(arg), 1);
        G.shop.removeUsed = true; EP.ui.shopRemove = false; EP.audio.play('burn');
      }
      break;
    case 'leave': G.shop = null; markCurrentDone(); G.screen = 'map'; break;
    case 'restheal':
      EP.healPlayer(G, Math.round(G.maxHp * 0.3)); EP.audio.play('heal');
      markCurrentDone(); G.screen = 'map'; break;
    case 'reststartupgrade': EP.ui.restMode = 'upgrade'; break;
    case 'restback': EP.ui.restMode = null; break;
    case 'restupgrade':
      if (G.deck[Number(arg)] && !G.deck[Number(arg)].up) {
        G.deck[Number(arg)].up = true; EP.audio.play('relic');
        EP.ui.restMode = null; markCurrentDone(); G.screen = 'map';
      }
      break;
    case 'event': applyEventChoice(Number(arg)); break;
  }
  afterAction();
}

document.getElementById('app').addEventListener('click', function (ev) {
  var el = ev.target.closest('[data-act]');
  if (!el) return;
  var name = el.getAttribute('data-act');
  if (name === 'closeoverlay' && ev.target.closest('.panel') && ev.target.tagName !== 'BUTTON') return;
  act(name, el.getAttribute('data-arg'));
});
document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape') { EP.ui.overlay = null; render(); return; }
  if (ev.key === 'm' || ev.key === 'M') { act('mute'); return; }
  if (ev.key === 'h' || ev.key === 'H') { act('help'); return; }
  if (!G || G.screen !== 'battle' || EP.ui.overlay) return;
  if (ev.key >= '1' && ev.key <= '9') act('play', Number(ev.key) - 1);
  else if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') { ev.preventDefault(); act('endturn'); }
});

// ---------- debug hook for automated balance simulations ----------
function snapshot() {
  if (!G) return { screen: 'title' };
  var b = G.battle;
  return {
    screen: G.screen, act: G.act, hp: G.hp, maxHp: G.maxHp, gold: G.gold,
    deck: G.deck.map(function (d) { return EP.cardStats(d); }),
    relics: G.relics.slice(), stats: Object.assign({}, G.stats),
    reachable: G.screen === 'map' ? EP.reachableNodes(G) : [],
    battle: b ? {
      kind: b.kind, energy: b.energy, turn: b.turn, playerBlock: b.playerBlock,
      playerScorch: b.playerScorch, strength: b.strength,
      draw: b.draw.length, discard: b.discard.length, exhausted: b.exhausted.length,
      hand: b.hand.map(function (d) { return EP.cardStats(d); }),
      enemy: {
        name: b.enemy.name, hp: b.enemy.hp, maxHp: b.enemy.maxHp, block: b.enemy.block,
        scorch: b.enemy.scorch, strength: b.enemy.strength, intent: EP.currentIntent(G)
      }
    } : null,
    reward: G.reward ? G.reward.cards.map(function (d) { return EP.cardStats(d); }) : null,
    shop: G.shop ? {
      cards: G.shop.cards.map(function (c) { return c ? { card: EP.cardStats(c.inst), price: c.price } : null; }),
      relic: G.shop.relic, relicPrice: G.shop.relicPrice,
      removePrice: G.shop.removePrice, removeUsed: G.shop.removeUsed
    } : null,
    event: G.event ? G.event.choices.map(function (c) { return c.label; }) : null
  };
}
window.__ember = {
  version: 1,
  state: snapshot,
  act: act,
  newRun: function (seed) { act('newrun', seed); },
  setFast: function (v) { EP.fast = !!v; if (!v) render(); }
};

render();

// render.js — all drawing: screens, cards, the branching map, and original inline-SVG
// character art (no external assets). Buttons carry data-act attributes; main.js handles clicks.
// Animation events queued in EP.fx by battle.js are turned into floating numbers and shakes here.
'use strict';
var EP = window.EP = window.EP || {};
EP.ui = { overlay: null, restMode: null, shopRemove: false };

// Which map nodes can be picked right now: row 0 at act start, else the current node's links.
EP.reachableNodes = function (G) {
  if (!G.map) return [];
  if (G.pos.row < 0) return G.map.rows[0].map(function (n, i) { return { row: 0, idx: i, type: n.type }; });
  if (G.pos.row >= 3) return [{ row: 4, idx: 0, type: 'boss' }];
  var cur = G.map.rows[G.pos.row][G.pos.idx];
  return cur.next.map(function (i) { return { row: G.pos.row + 1, idx: i, type: G.map.rows[G.pos.row + 1][i].type }; });
};

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

// ---------- character art (original SVG silhouettes) ----------
EP.enemyArt = function (art, hue) {
  var c = 'hsl(' + hue + ',55%,42%)', dark = 'hsl(' + hue + ',50%,26%)',
      lite = 'hsl(' + hue + ',70%,62%)', glow = 'hsl(38,100%,62%)', eye = '#ffe9a8';
  var shadow = '<ellipse cx="100" cy="182" rx="58" ry="10" fill="rgba(0,0,0,.45)"/>';
  var eyes = function (x1, x2, y, r) {
    return '<circle cx="' + x1 + '" cy="' + y + '" r="' + (r || 5) + '" fill="' + eye + '"/>' +
           '<circle cx="' + x2 + '" cy="' + y + '" r="' + (r || 5) + '" fill="' + eye + '"/>';
  };
  var body = '';
  switch (art) {
    case 'rat':
      body = '<path d="M150 150 Q196 138 188 104" stroke="' + dark + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="98" cy="142" rx="58" ry="36" fill="' + c + '"/><circle cx="52" cy="118" r="27" fill="' + c + '"/>' +
        '<circle cx="40" cy="94" r="12" fill="' + dark + '"/><circle cx="66" cy="92" r="12" fill="' + dark + '"/>' +
        '<circle cx="40" cy="94" r="6" fill="' + lite + '"/><circle cx="66" cy="92" r="6" fill="' + lite + '"/>' +
        '<path d="M28 128 L14 136 L30 142 Z" fill="' + lite + '"/>' + eyes(44, 62, 116, 4.5) +
        '<path d="M70 128 q10 6 22 2 M72 138 q10 4 20 0" stroke="' + dark + '" stroke-width="3" fill="none"/>' +
        '<circle cx="118" cy="128" r="7" fill="' + glow + '" opacity=".85"/><circle cx="134" cy="146" r="5" fill="' + glow + '" opacity=".7"/>';
      break;
    case 'imp':
      body = '<path d="M58 96 Q18 74 26 40 Q52 58 66 78 Z" fill="' + dark + '"/><path d="M142 96 Q182 74 174 40 Q148 58 134 78 Z" fill="' + dark + '"/>' +
        '<ellipse cx="100" cy="132" rx="36" ry="44" fill="' + c + '"/><circle cx="100" cy="76" r="30" fill="' + c + '"/>' +
        '<path d="M78 54 Q66 28 48 24 Q64 44 70 60 Z" fill="' + lite + '"/><path d="M122 54 Q134 28 152 24 Q136 44 130 60 Z" fill="' + lite + '"/>' +
        eyes(88, 112, 74) + '<path d="M84 92 Q100 104 116 92 L110 100 L100 94 L90 100 Z" fill="#fff"/>' +
        '<path d="M100 176 Q92 158 100 146 Q108 158 100 176" fill="' + glow + '"/>';
      break;
    case 'golem':
      body = '<rect x="52" y="86" width="96" height="84" rx="14" fill="' + c + '"/><rect x="72" y="40" width="56" height="50" rx="10" fill="' + dark + '"/>' +
        '<rect x="26" y="92" width="26" height="66" rx="12" fill="' + dark + '"/><rect x="148" y="92" width="26" height="66" rx="12" fill="' + dark + '"/>' +
        eyes(88, 112, 62, 5.5) + '<rect x="86" y="76" width="28" height="6" rx="3" fill="' + glow + '"/>' +
        '<circle cx="100" cy="126" r="17" fill="' + glow + '"/><circle cx="100" cy="126" r="9" fill="#fff3c4"/>' +
        '<path d="M60 100 l14 12 M140 104 l-12 14" stroke="' + lite + '" stroke-width="4" stroke-linecap="round"/>';
      break;
    case 'wraith':
      body = '<path d="M100 26 Q146 40 144 96 Q143 140 156 176 L128 158 L112 180 L96 158 L78 180 L64 156 L44 176 Q56 138 56 96 Q54 40 100 26 Z" fill="' + c + '" opacity=".94"/>' +
        '<ellipse cx="100" cy="72" rx="26" ry="30" fill="' + dark + '"/>' + eyes(90, 110, 68, 5) +
        '<ellipse cx="100" cy="90" rx="7" ry="11" fill="#0d0a14"/>' +
        '<path d="M58 116 Q34 126 30 148 M142 116 Q166 126 170 148" stroke="' + c + '" stroke-width="11" fill="none" stroke-linecap="round"/>';
      break;
    case 'hound':
      body = '<ellipse cx="104" cy="128" rx="56" ry="32" fill="' + c + '"/><circle cx="50" cy="104" r="26" fill="' + c + '"/>' +
        '<path d="M34 84 L24 52 L50 70 Z" fill="' + dark + '"/><path d="M62 80 L66 48 L82 72 Z" fill="' + dark + '"/>' +
        '<path d="M28 112 L8 122 L30 130 Z" fill="' + lite + '"/>' + eyes(42, 60, 100, 4.5) +
        '<path d="M76 96 Q92 66 112 88 Q126 62 140 92 Q154 70 158 104 L84 112 Z" fill="' + glow + '" opacity=".9"/>' +
        '<rect x="62" y="148" width="13" height="32" rx="6" fill="' + dark + '"/><rect x="128" y="148" width="13" height="32" rx="6" fill="' + dark + '"/>' +
        '<path d="M156 116 Q184 100 180 74" stroke="' + dark + '" stroke-width="8" fill="none" stroke-linecap="round"/>';
      break;
    case 'cultist':
      body = '<path d="M100 44 L146 178 L54 178 Z" fill="' + c + '"/><path d="M100 44 L124 178 L76 178 Z" fill="' + dark + '" opacity=".55"/>' +
        '<circle cx="100" cy="66" r="24" fill="' + dark + '"/><path d="M74 62 Q100 30 126 62 L118 48 Q100 38 82 48 Z" fill="' + lite + '"/>' +
        eyes(91, 109, 66, 4.5) + '<path d="M138 128 Q150 108 138 92 Q126 108 138 128" fill="' + glow + '"/>' +
        '<rect x="134" y="128" width="8" height="26" rx="3" fill="#e8dcc0"/>' +
        '<circle cx="100" cy="118" r="9" fill="none" stroke="' + glow + '" stroke-width="3"/>';
      break;
    case 'knight':
      body = '<path d="M64 178 L70 104 L130 104 L136 178 Z" fill="' + c + '"/>' +
        '<path d="M70 52 Q100 30 130 52 L126 98 Q100 112 74 98 Z" fill="' + dark + '"/>' +
        '<path d="M100 34 Q118 10 142 14 Q122 26 112 44 Z" fill="' + glow + '"/>' +
        '<rect x="80" y="64" width="40" height="7" rx="3.5" fill="' + eye + '"/>' +
        '<path d="M40 96 L74 88 L74 140 Q57 156 40 140 Z" fill="' + lite + '"/><path d="M57 96 v44 M46 112 h22" stroke="' + dark + '" stroke-width="5"/>' +
        '<path d="M150 60 L162 60 L156 128 L150 128 Z" fill="#cfd6e4"/><rect x="142" y="128" width="24" height="7" rx="3" fill="' + glow + '"/>' +
        '<circle cx="100" cy="132" r="10" fill="' + glow + '"/>';
      break;
    case 'serpent':
      body = '<path d="M46 176 Q30 128 84 122 Q150 116 138 76 Q130 46 100 44" stroke="' + c + '" stroke-width="30" fill="none" stroke-linecap="round"/>' +
        '<path d="M46 176 Q30 128 84 122 Q150 116 138 76" stroke="' + lite + '" stroke-width="9" fill="none" stroke-linecap="round" opacity=".7"/>' +
        '<ellipse cx="96" cy="42" rx="27" ry="20" fill="' + c + '"/>' + eyes(86, 106, 38, 5) +
        '<path d="M72 50 L46 58 M46 58 l-10 -6 M46 58 l-11 4" stroke="#ff5a5a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<path d="M84 56 l4 10 l5 -10 M102 57 l4 10 l5 -10" fill="#fff"/>' +
        '<circle cx="120" cy="118" r="6" fill="' + glow + '"/><circle cx="76" cy="140" r="5" fill="' + glow + '"/>';
      break;
    case 'brute':
      body = '<ellipse cx="100" cy="122" rx="54" ry="56" fill="' + c + '"/><circle cx="100" cy="56" r="26" fill="' + dark + '"/>' +
        '<path d="M78 40 Q64 18 46 16 Q62 34 68 48 Z" fill="' + lite + '"/><path d="M122 40 Q136 18 154 16 Q138 34 132 48 Z" fill="' + lite + '"/>' +
        eyes(90, 110, 54, 5) + '<path d="M86 70 Q100 78 114 70 L108 78 L100 73 L92 78 Z" fill="#fff"/>' +
        '<rect x="30" y="96" width="26" height="64" rx="13" fill="' + dark + '"/><rect x="144" y="96" width="26" height="64" rx="13" fill="' + dark + '"/>' +
        '<rect x="76" y="108" width="48" height="44" rx="10" fill="#2a1408"/><path d="M82 146 Q92 122 100 138 Q108 118 118 146 Z" fill="' + glow + '"/>';
      break;
    case 'witch':
      body = '<path d="M100 84 L142 178 L58 178 Z" fill="' + c + '"/><circle cx="100" cy="72" r="22" fill="#e8c39a"/>' +
        '<path d="M52 62 Q100 44 148 62 L104 58 L92 14 Q116 34 110 56 Z" fill="' + dark + '"/>' +
        eyes(92, 108, 72, 4) + '<path d="M92 84 Q100 89 108 84" stroke="#8a4b2a" stroke-width="3" fill="none"/>' +
        '<path d="M80 66 Q72 104 80 128 M120 66 Q128 104 120 128" stroke="' + lite + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
        '<circle cx="150" cy="118" r="15" fill="' + glow + '" opacity=".92"/><circle cx="145" cy="112" r="5" fill="#fff3c4"/>' +
        '<path d="M126 132 L142 124" stroke="#e8c39a" stroke-width="8" stroke-linecap="round"/>';
      break;
    case 'gatekeeper':
      body = '<rect x="48" y="58" width="104" height="120" rx="16" fill="' + c + '"/>' +
        '<path d="M48 74 Q100 34 152 74 L152 58 Q100 20 48 58 Z" fill="' + dark + '"/>' +
        '<path d="M60 44 Q48 16 28 12 Q46 32 50 52 Z" fill="' + lite + '"/><path d="M140 44 Q152 16 172 12 Q154 32 150 52 Z" fill="' + lite + '"/>' +
        eyes(82, 118, 92, 6) + '<rect x="78" y="112" width="44" height="8" rx="4" fill="' + glow + '"/>' +
        '<circle cx="100" cy="148" r="15" fill="none" stroke="' + glow + '" stroke-width="6"/><rect x="96" y="158" width="8" height="16" fill="' + glow + '"/>' +
        '<rect x="24" y="96" width="24" height="70" rx="12" fill="' + dark + '"/><rect x="152" y="96" width="24" height="70" rx="12" fill="' + dark + '"/>';
      break;
    case 'smelter':
      body = '<path d="M52 84 L148 84 L136 178 L64 178 Z" fill="' + c + '"/><rect x="44" y="70" width="112" height="18" rx="8" fill="' + dark + '"/>' +
        '<rect x="126" y="26" width="22" height="48" rx="6" fill="' + dark + '"/><circle cx="137" cy="18" r="10" fill="#9aa3b2" opacity=".7"/><circle cx="150" cy="8" r="7" fill="#9aa3b2" opacity=".5"/>' +
        eyes(80, 116, 106, 6) + '<path d="M70 132 Q100 152 130 132 L122 150 L108 138 L96 152 L84 138 L76 150 Z" fill="' + glow + '"/>' +
        '<path d="M64 92 Q58 116 66 132 M136 92 Q142 116 134 132" stroke="' + glow + '" stroke-width="5" fill="none" opacity=".8"/>' +
        '<rect x="22" y="100" width="24" height="58" rx="12" fill="' + dark + '"/><rect x="154" y="100" width="24" height="58" rx="12" fill="' + dark + '"/>';
      break;
    case 'heart':
      body = '<path d="M100 178 Q34 128 36 76 Q38 38 72 38 Q92 38 100 56 Q108 38 128 38 Q162 38 164 76 Q166 128 100 178 Z" fill="' + c + '"/>' +
        '<path d="M58 66 Q76 52 92 66 M112 60 Q132 50 146 68 M70 118 Q92 132 116 120" stroke="' + dark + '" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        eyes(80, 120, 92, 7) + '<ellipse cx="100" cy="120" rx="12" ry="16" fill="#2a0a12"/>' +
        '<path d="M100 40 Q88 16 100 2 Q112 16 100 40" fill="' + glow + '"/>' +
        '<path d="M52 44 Q40 26 48 12 Q58 26 58 42 M148 44 Q160 26 152 12 Q142 26 142 42" fill="' + glow + '" opacity=".85"/>';
      break;
    default:
      body = '<circle cx="100" cy="105" r="62" fill="' + c + '"/>' + eyes(80, 120, 95, 7);
  }
  return '<svg viewBox="0 0 200 200" class="art" aria-hidden="true">' + shadow + body + '</svg>';
};

EP.mageArt = function () {
  return '<svg viewBox="0 0 200 200" class="art" aria-hidden="true">' +
    '<ellipse cx="100" cy="184" rx="46" ry="9" fill="rgba(0,0,0,.45)"/>' +
    '<path d="M100 62 L140 182 L60 182 Z" fill="#7a2d1d"/><path d="M100 62 L122 182 L78 182 Z" fill="#93381f"/>' +
    '<path d="M68 78 Q60 30 100 22 Q140 30 132 78 Q124 52 100 50 Q76 52 68 78Z" fill="#5c1f12"/>' +
    '<circle cx="100" cy="56" r="21" fill="#e8c39a"/>' +
    '<path d="M79 50 Q100 34 121 50 Q112 40 100 40 Q88 40 79 50Z" fill="#3a1408"/>' +
    '<circle cx="86" cy="64" r="4" fill="#e88a6a" opacity=".65"/><circle cx="114" cy="64" r="4" fill="#e88a6a" opacity=".65"/>' +
    '<circle cx="92" cy="56" r="3.6" fill="#2a1408"/><circle cx="108" cy="56" r="3.6" fill="#2a1408"/>' +
    '<path d="M92 68 Q100 73 108 68" stroke="#8a4b2a" stroke-width="3" fill="none"/>' +
    '<path d="M146 182 L138 66" stroke="#6b4423" stroke-width="7" stroke-linecap="round"/>' +
    '<path d="M138 66 Q122 40 138 16 Q154 40 138 66" fill="#ffb03a"/><path d="M138 60 Q130 44 138 30 Q146 44 138 60" fill="#ffe9a8"/>' +
    '<path d="M118 104 L136 92" stroke="#e8c39a" stroke-width="9" stroke-linecap="round"/>' +
    '<circle cx="100" cy="112" r="9" fill="#ffb03a"/><circle cx="100" cy="112" r="4.5" fill="#fff3c4"/>' +
    '</svg>';
};

// Card emblem by type, tinted by the card's hue: attack = flame blade,
// skill = shield, power = crowned orb — readable at a glance in a fanned hand.
EP.cardArt = function (hue, type) {
  var main = 'hsl(' + hue + ',88%,55%)', lite = 'hsl(' + hue + ',95%,72%)';
  var flame = '<path d="M50 60 Q26 40 38 18 Q44 30 50 34 Q54 18 66 6 Q72 26 66 42 Q60 58 50 60Z" fill="' + main + '"/>' +
    '<path d="M50 58 Q38 46 46 30 Q50 38 54 40 Q56 28 62 20 Q66 38 58 50 Q54 57 50 58Z" fill="' + lite + '"/>' +
    '<circle cx="50" cy="50" r="5" fill="#fff3c4"/>';
  var emblem = flame;
  if (type === 'skill') {
    emblem = '<path d="M50 4 L82 14 V34 Q82 54 50 62 Q18 54 18 34 V14 Z" fill="' + main + '"/>' +
      '<path d="M50 11 L74 19 V34 Q74 49 50 55 Q26 49 26 34 V19 Z" fill="' + lite + '" opacity=".55"/>' + flame;
  } else if (type === 'power') {
    emblem = '<circle cx="50" cy="36" r="24" fill="none" stroke="' + lite + '" stroke-width="4"/>' +
      '<path d="M32 14 L40 4 L50 13 L60 4 L68 14 L64 22 H36 Z" fill="#ffd76a"/>' + flame;
  } else if (type === 'attack') {
    emblem = '<path d="M14 58 L74 8 L80 14 L30 62 L18 64 Z" fill="#e8ecf4" opacity=".9"/>' +
      '<rect x="10" y="50" width="20" height="6" rx="3" transform="rotate(-42 20 53)" fill="#ffd76a"/>' + flame;
  }
  return '<svg viewBox="0 0 100 64" class="cardart" aria-hidden="true">' + emblem + '</svg>';
};

EP.cardHTML = function (inst, opts) {
  opts = opts || {};
  var s = EP.cardStats(inst);
  var cls = 'card type-' + s.type + ' rarity-' + s.rarity + (opts.playable ? ' playable' : '') +
            (opts.dim ? ' dim' : '') + (opts.small ? ' small' : '');
  var attrs = opts.act ? ' data-act="' + opts.act + '" data-arg="' + (opts.arg != null ? opts.arg : '') + '"' : '';
  var key = opts.keyHint != null ? '<span class="keyhint">' + opts.keyHint + '</span>' : '';
  return '<button type="button" class="' + cls + '"' + attrs + ' style="--hue:' + s.hue + '" ' +
    'aria-label="' + esc(s.name) + ', cost ' + s.cost + '">' +
    '<span class="cost">' + s.cost + '</span>' + key +
    '<span class="cardname">' + esc(s.name) + '</span>' +
    EP.cardArt(s.hue, s.type) +
    '<span class="cardtype">' + s.type + (s.rarity !== 'starter' ? ' · ' + s.rarity : '') + '</span>' +
    '<span class="cardtext">' + EP.cardText(inst) + '</span>' +
    (s.burn ? '<span class="burnpips" title="Burn ' + s.burn + ' of your own cards">' + '🔥'.repeat(s.burn) + '</span>' : '') +
    (opts.price != null ? '<span class="price">' + opts.price + ' gold</span>' : '') +
    '</button>';
};

EP.hpBar = function (hp, maxHp, cls) {
  var pct = Math.max(0, Math.min(100, Math.round(100 * hp / maxHp)));
  return '<div class="hpbar ' + (cls || '') + '"><div class="hpfill" style="width:' + pct + '%"></div>' +
         '<span class="hptext">' + hp + ' / ' + maxHp + '</span></div>';
};

EP.topBar = function (G) {
  var relics = G.relics.map(function (id) {
    var r = EP.RELICS[id];
    return '<span class="relic" title="' + esc(r.name) + ' — ' + esc(r.text) + '">' + r.icon + '</span>';
  }).join('');
  return '<header id="topbar">' +
    '<span class="brand">🔥 Ember Pact</span>' +
    '<span class="stat" title="Health">♥ ' + G.hp + '/' + G.maxHp + '</span>' +
    '<span class="stat" title="Gold">● ' + G.gold + '</span>' +
    '<span class="stat">Act ' + G.act + ' / 3</span>' +
    '<span class="relics">' + relics + '</span>' +
    '<span class="spacer"></span>' +
    '<button type="button" class="tbtn" data-act="deck">Deck (' + G.deck.length + ')</button>' +
    '<button type="button" class="tbtn" data-act="help" aria-label="How to play">?</button>' +
    '<button type="button" class="tbtn" data-act="mute" aria-label="Toggle sound">' + (EP.audio.isMuted() ? '🔇' : '🔊') + '</button>' +
    '</header>';
};

// ---------- screens ----------
EP.renderTitle = function (G, hasSave) {
  return '<main class="screen title-screen">' +
    '<div class="title-mage">' + EP.mageArt() + '</div>' +
    '<h1 class="gametitle">Ember Pact</h1>' +
    '<p class="tagline">Your strongest cards <b>burn your own deck</b>.<br>Win fast — or run out of cards.</p>' +
    '<div class="title-btns">' +
      (hasSave ? '<button type="button" class="bigbtn primary" data-act="continue">Continue run</button>' : '') +
      '<button type="button" class="bigbtn' + (hasSave ? '' : ' primary') + '" data-act="newrun">New run</button>' +
      '<button type="button" class="bigbtn" data-act="help">How to play</button>' +
    '</div>' +
    '<p class="title-foot">3 acts · branching map · 30 cards · 8 relics · a boss guards each act</p>' +
    '</main>';
};

EP.renderMap = function (G) {
  var reach = EP.reachableNodes(G);
  var reachKey = {};
  reach.forEach(function (r) { reachKey[r.row + ':' + r.idx] = true; });
  // Node positions: boss top, row 3..0 below. Percentages inside the map panel.
  var posOf = function (row, node) {
    if (row === 4) return { x: 50, y: 11 };
    return { x: node.x * 100, y: 89 - row * 18.5 };
  };
  var lines = '';
  G.map.rows.forEach(function (row, r) {
    row.forEach(function (node) {
      var a = posOf(r, node);
      node.next.forEach(function (ni) {
        var b = r === 3 ? posOf(4, G.map.boss) : posOf(r + 1, G.map.rows[r + 1][ni]);
        var hot = G.pos.row === r && G.pos.idx === row.indexOf(node);
        lines += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" class="mapline' + (hot ? ' hot' : '') + '"/>';
      });
    });
  });
  var nodes = '';
  var drawNode = function (row, idx, node) {
    var p = posOf(row, node);
    var meta = EP.NODE_META[node.type];
    var isReach = !!reachKey[row + ':' + idx];
    var isHere = G.pos.row === row && G.pos.idx === idx;
    var cls = 'mapnode node-' + node.type + (isReach ? ' reachable' : '') + (node.done ? ' done' : '') + (isHere ? ' here' : '');
    return '<button type="button" class="' + cls + '" style="left:' + p.x + '%;top:' + p.y + '%" ' +
      (isReach ? 'data-act="node" data-arg="' + row + ':' + idx + '"' : 'disabled') +
      ' title="' + meta.label + '" aria-label="' + meta.label + (isReach ? ' (choose)' : '') + '">' +
      '<span class="nodeicon">' + (node.done ? '✓' : meta.icon) + '</span>' +
      '<span class="nodelabel">' + meta.label.split(' —')[0] + '</span></button>';
  };
  G.map.rows.forEach(function (row, r) { row.forEach(function (node, i) { nodes += drawNode(r, i, node); }); });
  nodes += drawNode(4, 0, G.map.boss);
  return EP.topBar(G) + '<main class="screen map-screen">' +
    '<h2 class="screen-title">Act ' + G.act + ' of 3 — choose your path</h2>' +
    '<div class="mappanel"><svg class="maplines" viewBox="0 0 100 100" preserveAspectRatio="none">' + lines + '</svg>' + nodes + '</div>' +
    '<p class="hint">Glowing nodes are reachable · ✓ done · ★ Elite drops a relic · ♥ Rest heals or upgrades · $ Shop · ? Mystery · ♛ Boss ends the act</p>' +
    '</main>';
};

EP.renderBattle = function (G) {
  var b = G.battle, e = b.enemy;
  var intent = EP.currentIntent(G);
  var hand = b.hand.map(function (inst, i) {
    var s = EP.cardStats(inst);
    return EP.cardHTML(inst, { act: 'play', arg: i, playable: s.cost <= b.energy && !b.over, dim: s.cost > b.energy, keyHint: i + 1 });
  }).join('');
  var orbs = '';
  for (var i = 0; i < Math.max(3, b.energy); i++) orbs += '<span class="orb' + (i < b.energy ? ' full' : '') + '"></span>';
  var enemyBadges =
    (e.block ? '<span class="badge blockbadge">🛡 ' + e.block + '</span>' : '') +
    (e.scorch ? '<span class="badge scorchbadge">☠ Scorch ' + e.scorch + '</span>' : '') +
    (e.strength ? '<span class="badge strbadge">▲ Str +' + e.strength + '</span>' : '');
  var playerBadges =
    (b.playerBlock ? '<span class="badge blockbadge">🛡 ' + b.playerBlock + '</span>' : '') +
    (b.playerScorch ? '<span class="badge scorchbadge">☠ Scorch ' + b.playerScorch + '</span>' : '') +
    (b.strength ? '<span class="badge strbadge">▲ Str +' + b.strength + '</span>' : '') +
    (b.plating ? '<span class="badge blockbadge">▣ Plating ' + b.plating + '</span>' : '');
  return EP.topBar(G) + '<main class="screen battle-screen">' +
    '<div class="arena">' +
      '<div class="fighter player-side" id="player-fighter">' +
        '<div class="fighter-art">' + EP.mageArt() + '</div>' +
        '<div class="fighter-name">You, the Ember Mage</div>' +
        EP.hpBar(G.hp, G.maxHp, 'player-hp') +
        '<div class="badges">' + playerBadges + '</div>' +
      '</div>' +
      '<div class="vs">VS</div>' +
      '<div class="fighter enemy-side" id="enemy-fighter">' +
        '<div class="intent" title="' + EP.intentLabel(intent, e.strength) + '">' +
          '<span class="intent-label">Intent</span> ' + EP.intentText(intent, e.strength) +
          '<span class="intent-sub">' + EP.intentLabel(intent, e.strength) + '</span></div>' +
        '<div class="fighter-art enemy-art">' + EP.enemyArt(e.art, e.hue) + '</div>' +
        '<div class="fighter-name">' + esc(e.name) + (b.kind === 'boss' ? ' ♛' : b.kind === 'elite' ? ' ★' : '') + '</div>' +
        EP.hpBar(e.hp, e.maxHp, 'enemy-hp') +
        '<div class="badges">' + enemyBadges + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="battlechips">' +
      '<span class="battlechip">' + (b.kind === 'boss' ? '♛ Act ' + G.act + ' Boss' : b.kind === 'elite' ? '★ Elite — drops a relic' : '⚔ Act ' + G.act + ' battle') + '</span>' +
      '<span class="battlechip">🔥 Burned this battle: <b>' + b.burnedCount + '</b></span>' +
      '<span class="battlechip">Cards left: <b>' + (b.draw.length + b.hand.length + b.discard.length) + '</b></span>' +
      '<span class="battlechip">Deck: <b>' + G.deck.length + '</b> · Relics: <b>' + G.relics.length + '</b></span>' +
    '</div>' +
    '<div class="burnrule">🔥 <b>Burn</b> exhausts your own cards: discard → deck → hand → take 3 damage. Burned cards return after the battle.</div>' +
    '<div class="handrow">' +
      '<div class="pilebox"><div class="pile drawpile" title="Draw pile">' + b.draw.length + '</div><span>Deck</span></div>' +
      '<div class="energybox"><div class="orbs">' + orbs + '</div><span class="energylabel">Energy ' + b.energy + '</span></div>' +
      '<div class="hand">' + (hand || '<p class="emptyhand">No cards in hand — End Turn.</p>') + '</div>' +
      '<div class="turnbox"><button type="button" class="bigbtn primary endturn" data-act="endturn">End Turn<br><small>(E)</small></button>' +
      '<span class="turnlabel">Turn ' + b.turn + '</span></div>' +
      '<div class="pilebox"><div class="pile discardpile" title="Discard pile">' + b.discard.length + '</div><span>Discard</span>' +
      '<div class="pile exhaustpile" title="Burned / exhausted this battle">' + b.exhausted.length + '</div><span>Burned</span></div>' +
    '</div>' +
    '<div id="fxlayer"></div><div id="toasts"></div><div id="banner"></div>' +
    '</main>';
};

EP.renderReward = function (G) {
  var r = G.reward;
  var cards = r.cards.map(function (inst, i) {
    return EP.cardHTML(inst, { act: 'reward', arg: i, playable: true });
  }).join('');
  var mix = { attack: 0, skill: 0, power: 0 };
  G.deck.forEach(function (d) { mix[EP.CARDS[d.id].type]++; });
  var deckStrip = '<div class="battlechips">' +
    '<span class="battlechip">Your deck: <b>' + G.deck.length + '</b> cards</span>' +
    '<span class="battlechip">⚔ ' + mix.attack + ' attacks</span>' +
    '<span class="battlechip">🛡 ' + mix.skill + ' skills</span>' +
    '<span class="battlechip">♛ ' + mix.power + ' powers</span>' +
    '<span class="battlechip">Relics: <b>' + G.relics.length + '</b>' +
    (G.relics.length ? ' — ' + G.relics.map(function (id) { return EP.RELICS[id].name; }).join(', ') : '') + '</span></div>';
  return EP.topBar(G) + '<main class="screen reward-screen">' +
    '<h2 class="screen-title">Victory! +' + r.gold + ' gold</h2>' +
    (r.relic ? '<div class="relic-banner"><span class="relic-big">' + EP.RELICS[r.relic].icon + '</span>' +
      '<div><b>Relic: ' + EP.RELICS[r.relic].name + '</b><br>' + EP.RELICS[r.relic].text + '</div></div>' : '') +
    '<p class="hint">Choose <b>1 of 3</b> cards for your deck (' + G.deck.length + ' cards now) — or skip to stay lean:</p>' +
    '<div class="cardrow">' + cards + '</div>' + deckStrip +
    '<button type="button" class="bigbtn" data-act="reward" data-arg="-1">Skip card</button>' +
    '</main>';
};

EP.renderShop = function (G) {
  var s = G.shop;
  var cards = s.cards.map(function (item, i) {
    if (!item) return '<div class="soldslot">Sold</div>';
    return EP.cardHTML(item.inst, { act: 'shopcard', arg: i, price: item.price, playable: G.gold >= item.price, dim: G.gold < item.price });
  }).join('');
  var relicHtml = s.relic
    ? '<button type="button" class="shoprelic' + (G.gold >= s.relicPrice ? ' playable' : ' dim') + '" data-act="shoprelic">' +
      '<span class="relic-big">' + EP.RELICS[s.relic].icon + '</span><b>' + EP.RELICS[s.relic].name + '</b>' +
      '<span>' + EP.RELICS[s.relic].text + '</span><span class="price">' + s.relicPrice + ' gold</span></button>'
    : '<div class="soldslot">Relic sold</div>';
  var removeHtml = EP.ui.shopRemove
    ? '<p class="hint">Pick a card to remove forever (' + s.removePrice + ' gold):</p><div class="cardrow wrap">' +
      G.deck.map(function (inst, i) { return EP.cardHTML(inst, { act: 'shopremove', arg: i, small: true, playable: true }); }).join('') +
      '</div><button type="button" class="bigbtn" data-act="shopcancelremove">Cancel</button>'
    : '<button type="button" class="bigbtn" data-act="shopstartremove"' + (G.gold < s.removePrice || s.removeUsed ? ' disabled' : '') + '>' +
      (s.removeUsed ? 'Card removed' : 'Remove a card — ' + s.removePrice + ' gold') + '</button>';
  return EP.topBar(G) + '<main class="screen shop-screen">' +
    '<h2 class="screen-title">$ Ashen Market</h2>' +
    '<p class="hint">You have <b>' + G.gold + ' gold</b>. Bigger decks burn slower — thin decks hit harder.</p>' +
    '<div class="cardrow">' + cards + relicHtml + '</div>' +
    '<div class="shop-actions">' + removeHtml +
    '<button type="button" class="bigbtn primary" data-act="leave">Leave shop</button></div>' +
    '</main>';
};

EP.renderRest = function (G) {
  var heal = Math.round(G.maxHp * 0.3);
  var body;
  if (EP.ui.restMode === 'upgrade') {
    body = '<p class="hint">Pick a card to upgrade forever:</p><div class="cardrow wrap">' +
      G.deck.map(function (inst, i) {
        return inst.up ? '' : EP.cardHTML(inst, { act: 'restupgrade', arg: i, small: true, playable: true });
      }).join('') + '</div>' +
      '<button type="button" class="bigbtn" data-act="restback">Back</button>';
  } else {
    body = '<div class="choice-row">' +
      '<button type="button" class="choice" data-act="restheal"><span class="choice-icon">♥</span><b>Rest</b><span>Heal ' + heal + ' HP (' + G.hp + ' → ' + Math.min(G.maxHp, G.hp + heal) + ')</span></button>' +
      '<button type="button" class="choice" data-act="reststartupgrade"><span class="choice-icon">▲</span><b>Forge</b><span>Upgrade one card forever</span></button>' +
      '</div>';
  }
  return EP.topBar(G) + '<main class="screen rest-screen">' +
    '<h2 class="screen-title">♥ Campfire</h2>' + body + '</main>';
};

EP.renderEvent = function (G) {
  var ev = G.event;
  var choices = ev.choices.map(function (c, i) {
    return '<button type="button" class="choice wide" data-act="event" data-arg="' + i + '">' +
      '<b>' + esc(c.label) + '</b><span>' + esc(c.sub) + '</span></button>';
  }).join('');
  return EP.topBar(G) + '<main class="screen event-screen">' +
    '<h2 class="screen-title">? ' + esc(ev.title) + '</h2>' +
    '<p class="event-text">' + esc(ev.text) + '</p>' +
    '<div class="choice-col">' + choices + '</div></main>';
};

EP.renderEnd = function (G) {
  var won = G.screen === 'victory';
  var st = G.stats;
  var mins = Math.max(1, Math.round((Date.now() - G.startedAt) / 60000));
  return '<main class="screen end-screen">' +
    '<div class="title-mage">' + (won ? EP.mageArt() : EP.enemyArt('heart', 345)) + '</div>' +
    '<h1 class="gametitle ' + (won ? 'win' : 'lose') + '">' + (won ? 'The Pact is Kept!' : 'Consumed by Flame') + '</h1>' +
    '<p class="tagline">' + (won ? 'All three bosses fall. Your deck still smoulders — barely.'
                                  : 'You fell in Act ' + G.act + '. The embers remember you.') + '</p>' +
    '<div class="statsgrid">' +
      '<div><b>' + st.battlesWon + '</b><span>Battles won</span></div>' +
      '<div><b>' + st.cardsPlayed + '</b><span>Cards played</span></div>' +
      '<div><b>' + st.cardsBurned + '</b><span>Cards burned</span></div>' +
      '<div><b>' + st.damageTaken + '</b><span>Damage taken</span></div>' +
      '<div><b>' + G.deck.length + '</b><span>Deck size</span></div>' +
      '<div><b>' + G.relics.length + '</b><span>Relics</span></div>' +
      '<div><b>' + G.gold + '</b><span>Gold left</span></div>' +
      '<div><b>~' + mins + ' min</b><span>Run time</span></div>' +
    '</div>' +
    '<div class="title-btns"><button type="button" class="bigbtn primary" data-act="newrun">New run</button>' +
    '<button type="button" class="bigbtn" data-act="title">Title</button></div></main>';
};

EP.renderHelp = function () {
  return '<div class="overlay" data-act="closeoverlay"><div class="panel" role="dialog" aria-label="How to play">' +
    '<h2>How to play</h2>' +
    '<p><b>Goal:</b> cross 3 acts and defeat each act boss. Pick your path on the branching map.</p>' +
    '<p><b>Battle:</b> 3 Energy and 5 cards each turn. The enemy <b>Intent</b> shows exactly what it will do next — block big hits, race small ones.</p>' +
    '<p><b>🔥 Burn:</b> strong cards exhaust your own cards — discard first, then deck, then hand. Nothing left? Take 3 damage instead. Burned cards return after the battle, but mid-battle you can run dry.</p>' +
    '<p><b>Scorch</b> deals its stacks as damage each turn, ignoring Block, then drops by 1.</p>' +
    '<p><b>Rewards:</b> pick 1 of 3 cards after each win. Elites and bosses drop relics. Rest to heal <i>or</i> upgrade a card. Spend gold in shops.</p>' +
    '<p><b>Keys:</b> 1–9 play a card · E end turn · M mute · H help. Click or tap works too. Your run auto-saves — refresh anytime.</p>' +
    '<button type="button" class="bigbtn primary" data-act="closeoverlay">Got it</button>' +
    '</div></div>';
};

EP.renderDeck = function (G) {
  var sorted = G.deck.slice().sort(function (a, b) { return EP.CARDS[a.id].name.localeCompare(EP.CARDS[b.id].name); });
  return '<div class="overlay" data-act="closeoverlay"><div class="panel wide-panel" role="dialog" aria-label="Your deck">' +
    '<h2>Your deck (' + G.deck.length + ' cards)</h2>' +
    '<div class="cardrow wrap">' + sorted.map(function (inst) { return EP.cardHTML(inst, { small: true }); }).join('') + '</div>' +
    '<button type="button" class="bigbtn primary" data-act="closeoverlay">Close</button></div></div>';
};

// ---------- floating combat text & shakes ----------
EP.runFx = function () {
  var fx = EP.fx; EP.fx = [];
  if (EP.fast || !fx.length) return;
  var layer = document.getElementById('fxlayer');
  var toasts = document.getElementById('toasts');
  var banner = document.getElementById('banner');
  var enemyEl = document.getElementById('enemy-fighter');
  var playerEl = document.getElementById('player-fighter');
  function floater(anchor, text, cls) {
    if (!layer || !anchor) return;
    var r = anchor.getBoundingClientRect(), lr = layer.getBoundingClientRect();
    var el = document.createElement('div');
    el.className = 'floater ' + cls;
    el.textContent = text;
    el.style.left = (r.left - lr.left + r.width / 2 + (Math.random() * 60 - 30)) + 'px';
    el.style.top = (r.top - lr.top + r.height * 0.32) + 'px';
    layer.appendChild(el);
    setTimeout(function () { el.remove(); }, 1150);
  }
  function toast(text, cls) {
    if (!toasts) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (cls || '');
    el.textContent = text;
    toasts.appendChild(el);
    setTimeout(function () { el.remove(); }, 1900);
  }
  fx.forEach(function (f) {
    if (f.t === 'dmgEnemy') {
      floater(enemyEl, f.v > 0 ? '-' + f.v : 'Blocked', f.v >= 14 ? 'big-dmg' : 'dmg');
      if (enemyEl && f.v > 0) { enemyEl.classList.remove('shake'); void enemyEl.offsetWidth; enemyEl.classList.add('shake'); }
    } else if (f.t === 'dmgPlayer') {
      floater(playerEl, '-' + f.v, 'player-dmg');
      if (playerEl) { playerEl.classList.remove('shake'); void playerEl.offsetWidth; playerEl.classList.add('shake'); }
      document.body.classList.remove('hurtflash'); void document.body.offsetWidth; document.body.classList.add('hurtflash');
    } else if (f.t === 'block') floater(playerEl, '🛡 +' + f.v, 'block-fx');
    else if (f.t === 'heal') floater(playerEl, '+' + f.v + ' HP', 'heal-fx');
    else if (f.t === 'scorchEnemy') floater(enemyEl, '☠ +' + f.v, 'scorch-fx');
    else if (f.t === 'burn') toast('🔥 Burned: ' + f.name, 'burn-toast');
    else if (f.t === 'note') toast(f.text);
    else if (f.t === 'reshuffle') toast('Discard shuffled into deck');
    else if (f.t === 'playCard' && layer) {
      var ghost = document.createElement('div');
      ghost.className = 'played-ghost';
      ghost.innerHTML = EP.cardHTML({ id: f.id, up: f.up }, { small: true });
      layer.appendChild(ghost);
      setTimeout(function () { ghost.remove(); }, 620);
    }
    else if (f.t === 'banner' && banner) {
      banner.textContent = f.text;
      banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
    }
  });
};

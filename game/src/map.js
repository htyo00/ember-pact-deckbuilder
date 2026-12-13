// map.js — branching room map for one act: 4 rows of choices, then the boss.
// Each node links to 1–2 nodes in the next row; every node is reachable from some path.
'use strict';
var EP = window.EP = window.EP || {};

EP.NODE_META = {
  battle: { icon: '⚔', label: 'Battle' },
  elite:  { icon: '★', label: 'Elite — relic' },
  shop:   { icon: '$', label: 'Shop' },
  rest:   { icon: '♥', label: 'Rest' },
  event:  { icon: '?', label: 'Mystery' },
  boss:   { icon: '♛', label: 'Boss' }
};

// rng: function returning [0,1). Returns { rows: [[node,...],...], boss: node } where a node is
// { type, x (0..1 across the row), next: [indices into next row], done: bool }.
EP.generateMap = function (rng, act) {
  var rows = [];
  var rowCount = 4;
  for (var r = 0; r < rowCount; r++) {
    var count = r === 0 ? 2 : 2 + Math.floor(rng() * 2); // 2–3 choices per row
    var row = [];
    for (var i = 0; i < count; i++) {
      var type;
      if (r === 0) type = 'battle';
      else {
        var roll = rng();
        if (roll < 0.46) type = 'battle';
        else if (roll < 0.60) type = 'elite';
        else if (roll < 0.74) type = 'rest';
        else if (roll < 0.87) type = 'shop';
        else type = 'event';
      }
      row.push({ type: type, x: count === 1 ? 0.5 : 0.18 + 0.64 * (i / (count - 1)) + (rng() - 0.5) * 0.06, next: [], done: false });
    }
    rows.push(row);
  }
  // Guarantee each act offers at least one rest and one shop somewhere in rows 1–3.
  var flat = rows[1].concat(rows[2], rows[3]);
  if (!flat.some(function (n) { return n.type === 'rest'; })) rows[2][0].type = 'rest';
  if (!flat.some(function (n) { return n.type === 'shop'; })) rows[3][rows[3].length - 1].type = 'shop';
  if (act === 1 && !flat.some(function (n) { return n.type === 'elite'; })) rows[2][rows[2].length - 1].type = 'elite';

  // Link rows: each node connects to the nearest node(s) above; then fix orphans.
  for (var r2 = 0; r2 < rowCount - 1; r2++) {
    var cur = rows[r2], nxt = rows[r2 + 1];
    cur.forEach(function (node) {
      var sorted = nxt.map(function (n, idx) { return { idx: idx, d: Math.abs(n.x - node.x) }; })
                      .sort(function (a, b) { return a.d - b.d; });
      node.next = [sorted[0].idx];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].idx);
      node.next.sort();
    });
    nxt.forEach(function (node, idx) {
      var linked = cur.some(function (c) { return c.next.indexOf(idx) >= 0; });
      if (!linked) {
        var nearest = cur.map(function (c, ci) { return { ci: ci, d: Math.abs(c.x - node.x) }; })
                         .sort(function (a, b) { return a.d - b.d; })[0];
        cur[nearest.ci].next.push(idx);
        cur[nearest.ci].next.sort();
      }
    });
  }
  var boss = { type: 'boss', x: 0.5, next: [], done: false };
  rows[rowCount - 1].forEach(function (node) { node.next = [0]; }); // every path leads to the boss
  return { rows: rows, boss: boss };
};

// save.js — the in-progress run is kept in localStorage after every action, so a refresh
// (even mid-battle) restores the exact same state. Only plain JSON data is stored.
'use strict';
var EP = window.EP = window.EP || {};

EP.save = (function () {
  var KEY = 'emberpact-run-v1';
  return {
    store: function (state) {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked: play on */ }
    },
    load: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) return null;
        var state = JSON.parse(raw);
        return state && state.version === 1 ? state : null;
      } catch (e) { return null; }
    },
    clear: function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    },
    has: function () { return !!this.load(); }
  };
})();

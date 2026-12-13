// audio.js — tiny WebAudio sound effects, synthesized live. No audio files, no network.
// Mute state persists in localStorage.
'use strict';
var EP = window.EP = window.EP || {};

EP.audio = (function () {
  var ctx = null;
  var muted = false;
  try { muted = localStorage.getItem('emberpact-muted') === '1'; } catch (e) { /* private mode */ }

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One short oscillator blip with a pitch slide and a soft envelope.
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  // Filtered noise burst — the crackle of burning cards and fire hits.
  function noise(dur, vol, freq, delay) {
    if (muted) return;
    var ac = ensure();
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq || 1200;
    var gain = ac.createGain(); gain.gain.value = vol || 0.15;
    src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
    src.start(t);
  }

  return {
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem('emberpact-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    play: function (name) {
      if (muted) return;
      switch (name) {
        case 'card':   tone(520, 0.09, 'triangle', 0.10, 760); break;
        case 'hit':    noise(0.16, 0.20, 900); tone(160, 0.14, 'sawtooth', 0.08, 70); break;
        case 'bigHit': noise(0.30, 0.28, 700); tone(110, 0.28, 'sawtooth', 0.13, 45); break;
        case 'block':  tone(300, 0.12, 'square', 0.06, 420); break;
        case 'burn':   noise(0.35, 0.16, 2400); tone(880, 0.25, 'sine', 0.05, 220); break;
        case 'draw':   tone(660, 0.07, 'triangle', 0.07, 880); break;
        case 'hurt':   tone(220, 0.18, 'sawtooth', 0.12, 110); noise(0.12, 0.12, 600); break;
        case 'heal':   tone(523, 0.16, 'sine', 0.10); tone(784, 0.22, 'sine', 0.10, null, 0.10); break;
        case 'gold':   tone(988, 0.09, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, null, 0.07); break;
        case 'relic':  tone(659, 0.18, 'triangle', 0.11); tone(988, 0.26, 'triangle', 0.11, null, 0.12); break;
        case 'win':    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.30, 'triangle', 0.12, null, i * 0.13); }); break;
        case 'lose':   [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.12, null, i * 0.16); }); break;
        case 'click':  tone(700, 0.05, 'triangle', 0.06); break;
        case 'turn':   tone(440, 0.10, 'triangle', 0.08, 554); break;
      }
    }
  };
})();

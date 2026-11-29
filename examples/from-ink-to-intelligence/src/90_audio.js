
  /* ═══ 90 · SOUND: everything synthesised; struck metal tuned to D (free-bar mode ratios), a room, a low drone ═══ */
  var dsp = E.dsp, mus = E.music;
  var D2 = mus.noteHz('D2'), D3 = mus.noteHz('D3'), A3 = mus.noteHz('A3'), D5 = mus.noteHz('D5'), A5 = mus.noteHz('A5'), D6 = mus.noteHz('D6');
  var BAR = [1, 2.756, 5.404, 8.933];                                    // free-free bar modes: the sound of a struck steel bar
  var AUDIO = {
    key: A.key, tonal: 'keep',
    bank: {
      'room': { prio: 4, make: function () { return dsp.loopNoise({ seconds: 7, seed: 11, lp: 700, hp: 50 }); } },
      'drone': { prio: 4, make: function () { return dsp.loopPad({ base: D2, partials: [[1, 1], [2, 0.42], [3, 0.16], [4.5, 0.05], [6, 0.03]], seconds: 9, seed: 5, drift: 0.25 }); } },
      'caret': { prio: 1, make: function () {
        var o = dsp.buf(0.12); dsp.filteredNoise(o[0], dsp.noiseGen(4), { dur: 0.012, mode: 'hp', freq: function () { return 4200; }, env: function (u) { return 1 - u; }, gain: 0.6 });
        dsp.partial(o[0], 3520, 0.18, 0.018, { attack: 0.0005 }); return dsp.finish(o, 0.32); } },
      'sweep': { prio: 2, make: function () {
        var o = dsp.buf(2.2, 2), e = function (u) { return Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.25)), 2); };
        dsp.filteredNoise(o[0], dsp.noiseGen(21), { dur: 1.8, mode: 'bp', q: 2.2, freq: function (u) { return 500 * Math.pow(14, u); }, env: e, gain: 0.5 });
        dsp.filteredNoise(o[1], dsp.noiseGen(22), { dur: 1.8, mode: 'bp', q: 2.2, freq: function (u) { return 540 * Math.pow(13, u); }, env: e, gain: 0.5 });
        [[D5, 0.08, 1.4], [A5, 0.06, 1.2], [D6, 0.05, 1.0]].forEach(function (p, i) { dsp.partial(o[0], p[0], p[1], p[2], { at: 0.5 + i * 0.12, attack: 0.25 }); dsp.partial(o[1], p[0] * 1.003, p[1], p[2], { at: 0.55 + i * 0.12, attack: 0.25 }); });
        return dsp.finish(o, 0.34); } },
      'glint': { prio: 2, make: function () {
        var o = dsp.buf(1.6, 2); BAR.forEach(function (r, i) { var f = mus.noteHz('D6') * r / 2; dsp.partial(o[0], f, 0.2 / (i + 1), 0.9 / (i + 1)); dsp.partial(o[1], f * 1.002, 0.2 / (i + 1), 0.9 / (i + 1)); });
        return dsp.finish(o, 0.18); } },
      'strike': { prio: 1, make: function () {
        var o = dsp.buf(3.2, 2);
        for (var c = 0; c < 2; c++) {
          dsp.sweep(o[c], { dur: 0.7, freq: function (u) { return 78 - 40 * u; }, env: function (u) { return Math.pow(1 - u, 2.2); }, gain: 0.9 });
          dsp.filteredNoise(o[c], dsp.noiseGen(31 + c), { dur: 0.09, mode: 'lp', freq: function (u) { return 3200 - 2600 * u; }, env: function (u) { return Math.pow(1 - u, 3); }, gain: 0.9 });
          dsp.partial(o[c], D2, 0.35, 2.2, { attack: 0.001 });
          BAR.forEach(function (r, i) { dsp.partial(o[c], D3 * r * (c ? 1.0015 : 1), 0.32 / Math.pow(i + 1, 0.8), 1.9 / (i + 1), { attack: 0.0008 }); });
          dsp.partial(o[c], A3 * 2, 0.06, 1.4, { at: 0.01 });
        }
        return dsp.finish(o, 0.62); } },
      'pour': { prio: 3, make: function () {
        var o = dsp.buf(4.2, 2); for (var c = 0; c < 2; c++) {
          dsp.filteredNoise(o[c], dsp.noiseGen(51 + c), { dur: 4.0, mode: 'bp', q: 0.9, freq: function (u) { return 900 + 400 * Math.sin(u * 40.0); }, env: function (u) { return Math.min(1, u * 6) * (1 - Math.pow(u, 3)); }, gain: 0.5 });
          for (var b2 = 0; b2 < 26; b2++) dsp.partial(o[c], 300 + ((b2 * 97 + c * 31) % 500), 0.05, 0.05, { at: 0.2 + b2 * 0.14 + c * 0.03 });
        } return dsp.finish(o, 0.3); } },
      'stamp': { prio: 2, make: function () {
        var o = dsp.buf(0.5); dsp.filteredNoise(o[0], dsp.noiseGen(41), { dur: 0.03, mode: 'bp', q: 1.4, freq: function () { return 1800; }, env: function (u) { return 1 - u; }, gain: 0.7 });
        dsp.partial(o[0], A5, 0.12, 0.2, { at: 0.004 }); dsp.partial(o[0], D5, 0.1, 0.32, { at: 0.004 }); return dsp.finish(o, 0.3); } },
    },
    hits: {
      caret: { variants: ['caret'], gain: 0.5, send: 0.08, gap: 0.2, bus: 'ui' },
      sweep: { variants: ['sweep'], gain: 0.7, send: 0.35 },
      glint: { variants: ['glint'], gain: 0.5, send: 0.5 },
      strike: { variants: ['strike'], gain: 1.0, send: 0.4, gap: 0.5 },
      stamp: { variants: ['stamp'], gain: 0.5, send: 0.2, bus: 'ui' },
      pour: { variants: ['pour'], gain: 0.6, send: 0.3 },
    },
    beds: {
      punch: function (kit) {
        var B = class extends E.Bed {
          constructor(k) { super(k); this.room = this.pad('room', { lowpass: 900, send: 0.1 }); this.room.level(0.05, 0.5); this.drone = this.pad('drone', { lowpass: 380, send: 0.45 }); this.drone.level(0.0, 0.5); this.ten = 0; }
          onBeat(b) { this.drone.level(b === 0 ? 0 : b === 1 ? 0.07 : b === 2 ? 0.09 : 0.11, b === 3 ? 1.2 : 1.5); this.drone.cutoff(b >= 3 ? 1200 : 420, 1.0); this.room.level(b === 0 ? 0.045 : 0.06, 1.0); }
          onParam(n, v) { if (n === 'tension') { var duck = v <= 0.0001 && this.ten > 0.5; this.ten = v; this.room.level(duck ? 0.004 : 0.06 - 0.05 * v, duck ? 0.03 : 0.3); this.drone.cutoff(420 + 900 * v, 0.25); } }
        };
        return new B(kit);
      },
    },
    transitions: {},
  };

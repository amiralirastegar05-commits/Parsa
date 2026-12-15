/* ============================================================
   BLACKSITE: ZERO — audio.js
   100% synthesized sound design via Web Audio API.
   Buses: master → music / sfx / ambience (independent volume).
   ============================================================ */
window.BZ = window.BZ || {};

BZ.audio = (function () {
  let ctx = null, master, musicBus, sfxBus, ambBus;
  let noiseBuf = null;
  const loops = {};
  const A = {};

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      ambBus = ctx.createGain(); ambBus.connect(master);
      const s = BZ.store.data ? BZ.store.data.settings : null;
      A.setVolumes(s ? s.volMaster : .8, s ? s.volMusic : .7, s ? s.volSfx : .9, s ? s.volAmb : .7);
      // shared noise buffer
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return true;
    } catch (e) { return false; }
  }
  A.unlock = ensure;

  A.setVolumes = function (m, mu, s, a) {
    if (!ctx) return;
    master.gain.value = m;
    musicBus.gain.value = mu;
    sfxBus.gain.value = s;
    ambBus.gain.value = a;
  };

  function env(g, t0, a, peak, dec, sus) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus || 0.0001, 0.0001), t0 + a + dec);
  }
  function noise(dur, filterType, freq, q) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType || 'lowpass'; f.frequency.value = freq || 800; f.Q.value = q || .8;
    src.connect(f);
    return { src, f };
  }
  function tone(type, freq) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = freq;
    return o;
  }
  function pan(vol) {
    const g = ctx.createGain();
    g.gain.value = vol == null ? 1 : vol;
    return g;
  }

  /* ---------------- one-shots ---------------- */
  A.shot = function (kind, vol) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    vol = vol == null ? 1 : vol;
    const defs = {
      m4:    { f: 900, dur: .16, crack: 2400, body: 140 },
      ak47:  { f: 700, dur: .2,  crack: 1900, body: 110 },
      mp5:   { f: 1100, dur: .12, crack: 2800, body: 170 },
      m870:  { f: 420, dur: .34, crack: 1400, body: 80 },
      lr50:  { f: 300, dur: .5,  crack: 1100, body: 60 },
      m249:  { f: 800, dur: .17, crack: 2100, body: 120 },
      p9:    { f: 1200, dur: .11, crack: 3200, body: 200 },
      enemy: { f: 750, dur: .16, crack: 1700, body: 130 }
    };
    const d = defs[kind] || defs.m4;
    // crack
    const n = noise(d.dur, 'bandpass', d.crack, .7);
    const g1 = pan(); n.f.connect(g1); g1.connect(sfxBus);
    env(g1, t, .002, .5 * vol, d.dur);
    n.src.start(t); n.src.stop(t + d.dur + .05);
    // body thump
    const o = tone('triangle', d.body);
    const g2 = pan(); o.connect(g2); g2.connect(sfxBus);
    o.frequency.exponentialRampToValueAtTime(d.body * .4, t + d.dur);
    env(g2, t, .002, .5 * vol, d.dur * 1.1);
    o.start(t); o.stop(t + d.dur + .05);
    // tail noise
    const n2 = noise(d.dur * 2, 'lowpass', d.f, .6);
    const g3 = pan(); n2.f.connect(g3); g3.connect(sfxBus);
    env(g3, t + .01, .004, .22 * vol, d.dur * 1.8);
    n2.src.start(t); n2.src.stop(t + d.dur * 2 + .05);
  };

  A.dry = function () {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const o = tone('square', 900); const g = pan(.12);
    o.connect(g); g.connect(sfxBus);
    env(g, t, .001, .12, .03); o.start(t); o.stop(t + .05);
  };

  A.reload = function (stage) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const mk = (f, d, v) => {
      const n = noise(d, 'bandpass', f, 2); const g = pan(v || .3);
      n.f.connect(g); g.connect(sfxBus); env(g, t, .002, v || .3, d);
      n.src.start(t); n.src.stop(t + d + .05);
    };
    if (stage === 0) { mk(500, .08, .25); setTimeout(() => mk(320, .1, .3), 90); }
    else if (stage === 1) mk(1800, .05, .22);
    else mk(900, .07, .3);
  };

  A.footstep = function (run) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const n = noise(.09, 'lowpass', 300 + Math.random() * 120, .6);
    const g = pan(); n.f.connect(g); g.connect(sfxBus);
    env(g, t, .004, run ? .16 : .09, .08);
    n.src.start(t); n.src.stop(t + .14);
  };

  A.jump = function () { blip(180, .08, .1, 'sine'); };
  A.land = function () { thud(90, .12, .25); };
  function blip(f, d, v, type) {
    if (!ensure()) return;
    const t = ctx.currentTime, o = tone(type || 'sine', f), g = pan(v);
    o.connect(g); g.connect(sfxBus); env(g, t, .004, v, d); o.start(t); o.stop(t + d + .05);
  }
  function thud(f, d, v) {
    if (!ensure()) return;
    const t = ctx.currentTime, o = tone('sine', f), g = pan(v);
    o.connect(g); g.connect(sfxBus);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f * .4), t + d);
    env(g, t, .003, v, d); o.start(t); o.stop(t + d + .05);
  }

  A.hurt = function () {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const o = tone('sawtooth', 220); const g = pan(.3);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    o.connect(f); f.connect(g); g.connect(sfxBus);
    o.frequency.exponentialRampToValueAtTime(80, t + .18);
    env(g, t, .004, .3, .2); o.start(t); o.stop(t + .25);
  };

  A.hitmarker = function (kill) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const o = tone('square', kill ? 1400 : 2200); const g = pan(kill ? .22 : .14);
    o.connect(g); g.connect(sfxBus);
    env(g, t, .001, kill ? .22 : .14, kill ? .12 : .05);
    o.start(t); o.stop(t + .18);
    if (kill) setTimeout(() => blip(900, .12, .16, 'triangle'), 60);
  };

  A.explosion = function (dist) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const vol = Math.max(.15, 1 - (dist || 0) / 60);
    const n = noise(1.2, 'lowpass', 900, .4);
    const g = pan(); n.f.connect(g); g.connect(sfxBus);
    n.f.frequency.exponentialRampToValueAtTime(60, t + 1);
    env(g, t, .005, .9 * vol, 1.1);
    n.src.start(t); n.src.stop(t + 1.3);
    const o = tone('sine', 70); const g2 = pan();
    o.connect(g2); g2.connect(sfxBus);
    o.frequency.exponentialRampToValueAtTime(28, t + .9);
    env(g2, t, .005, .8 * vol, 1);
    o.start(t); o.stop(t + 1.1);
  };

  A.bounce = function () { thud(300, .05, .12); };
  A.pin = function () { blip(1200, .08, .12, 'square'); };

  A.ui = function (kind) {
    if (!ensure()) return;
    if (kind === 'hover') blip(700, .03, .05, 'sine');
    else if (kind === 'back') blip(300, .06, .1, 'triangle');
    else blip(950, .05, .12, 'triangle');
  };

  A.purchase = function () {
    if (!ensure()) return;
    blip(880, .09, .14, 'triangle');
    setTimeout(() => blip(1320, .14, .14, 'triangle'), 90);
  };
  A.denied = function () { blip(160, .18, .16, 'sawtooth'); };
  A.unlockSfx = function () {
    blip(520, .1, .14, 'triangle');
    setTimeout(() => blip(780, .1, .14, 'triangle'), 110);
    setTimeout(() => blip(1040, .2, .16, 'triangle'), 220);
  };
  A.objective = function () {
    blip(660, .12, .12, 'sine');
    setTimeout(() => blip(990, .18, .12, 'sine'), 140);
  };

  A.thunder = function () {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const n = noise(2.4, 'lowpass', 220, .3);
    const g = pan(); n.f.connect(g); g.connect(ambBus);
    env(g, t, .05, .5, 2.2);
    n.src.start(t); n.src.stop(t + 2.6);
  };

  /* ---------------- loops ---------------- */
  function startLoop(key, build) {
    if (!ensure()) return;
    if (loops[key]) return;
    loops[key] = build();
  }
  function stopLoop(key) {
    const l = loops[key];
    if (!l) return;
    try { l.stop ? l.stop() : l.nodes.forEach(n => n.stop && n.stop()); } catch (e) {}
    delete loops[key];
  }
  A.stopLoop = stopLoop;

  A.rain = function (on) {
    if (!on) return stopLoop('rain');
    startLoop('rain', () => {
      const n = noise(0, 'highpass', 1400, .4);
      const g = pan(.12); n.f.connect(g); g.connect(ambBus);
      n.src.start();
      return { nodes: [n.src] };
    });
  };

  A.wind = function (on) {
    if (!on) return stopLoop('wind');
    startLoop('wind', () => {
      const n = noise(0, 'lowpass', 320, .5);
      const g = pan(.1); n.f.connect(g); g.connect(ambBus);
      const lfo = tone('sine', .07);
      const lg = pan(90); lfo.connect(lg); lg.connect(n.f.frequency);
      lfo.start(); n.src.start();
      return { nodes: [n.src, lfo] };
    });
  };

  A.heli = function (on) {
    if (!on) return stopLoop('heli');
    startLoop('heli', () => {
      const n = noise(0, 'lowpass', 500, .8);
      const chop = ctx.createGain(); chop.gain.value = 0;
      const g = pan(.0); n.f.connect(chop); chop.connect(g); g.connect(ambBus);
      const lfo = tone('square', 13);
      const lg = pan(.5); lfo.connect(lg); lg.connect(chop.gain);
      const hum = tone('sawtooth', 55);
      const hg = pan(.05); hum.connect(hg); hg.connect(g);
      n.src.start(); lfo.start(); hum.start();
      loops.heliGain = g;
      return { nodes: [n.src, lfo, hum] };
    });
  };
  A.setHeliDist = function (d) {
    if (loops.heliGain) loops.heliGain.gain.value = Math.max(0, .22 - d / 240);
  };

  A.menuMusic = function (on) {
    if (!on) return stopLoop('menu');
    startLoop('menu', () => {
      const g = pan(.5); g.connect(musicBus);
      const nodes = [];
      const chords = [[55, 82.4, 110, 164.8], [49, 73.4, 98, 146.8], [58.3, 87.3, 116.5, 174.6], [43.7, 65.4, 87.3, 130.8]];
      let ci = 0;
      const padOsc = [];
      const mkPad = (freqs) => {
        freqs.forEach((f, i) => {
          const o = tone(i < 2 ? 'sawtooth' : 'triangle', f);
          const og = pan(0);
          const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 300; flt.Q.value = .6;
          o.connect(flt); flt.connect(og); og.connect(g);
          o.start();
          og.gain.linearRampToValueAtTime(.06, ctx.currentTime + 2.5);
          padOsc.push({ o, og });
          nodes.push(o);
        });
      };
      const nextChord = () => {
        const olds = padOsc.splice(0);
        olds.forEach(p => { p.og.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.8); setTimeout(() => { try { p.o.stop(); } catch (e) {} }, 3200); });
        mkPad(chords[ci % chords.length]); ci++;
      };
      mkPad(chords[0]); ci = 1;
      const chordTimer = setInterval(nextChord, 7000);
      // slow pulse
      const pulseTimer = setInterval(() => {
        if (!loops.menu) return;
        const o = tone('sine', 55); const og = pan(.12);
        o.connect(og); og.connect(g);
        const t = ctx.currentTime;
        o.frequency.setValueAtTime(55, t);
        env(og, t, .01, .12, .5);
        o.start(t); o.stop(t + .7);
      }, 1600);
      return { stop() { clearInterval(chordTimer); clearInterval(pulseTimer); nodes.forEach(n => { try { n.stop(); } catch (e) {} }); padOsc.forEach(p => { try { p.o.stop(); } catch (e) {} }); } };
    });
  };

  A.tension = function (on) {
    if (!on) return stopLoop('tension');
    startLoop('tension', () => {
      const g = pan(.35); g.connect(musicBus);
      const o1 = tone('sawtooth', 36.7); const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 120;
      const og = pan(.16);
      o1.connect(f); f.connect(og); og.connect(g);
      const lfo = tone('sine', .11); const lg = pan(60);
      lfo.connect(lg); lg.connect(f.frequency);
      o1.start(); lfo.start();
      const beat = setInterval(() => {
        const o = tone('sine', 49); const bg = pan(.1);
        o.connect(bg); bg.connect(g);
        const t = ctx.currentTime;
        env(bg, t, .005, .1, .3); o.start(t); o.stop(t + .4);
      }, 2200);
      return { stop() { clearInterval(beat); try { o1.stop(); lfo.stop(); } catch (e) {} } };
    });
  };

  A.stopAllLoops = function () {
    ['rain', 'wind', 'heli', 'menu', 'tension'].forEach(stopLoop);
  };

  return A;
})();

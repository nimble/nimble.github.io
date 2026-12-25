/* The cloth on the front page is a drum machine. Left to right is time (one bar, sixteen steps),
   top to bottom is hi-hat, clap, tumbi, 808. Every sound is made here in the browser, there are no samples. */
(() => {
  'use strict';
  const loom = document.getElementById('loom');
  if (!loom || !window.Cloth) return;

  const SOUNDS = ['Hi-hat', 'Clap', 'Tumbi', '808'];
  const MOTIFS = ['hat', 'clap', 'tumbi', 'bass'];
  const FIRST = ['x.x.x.xxx.x.x.xx', '....x.......x..x', 'x.xx..x.x.xx..x.', 'x..x...x..x..x..'];
  const BPM = 94, SWING = .16;
  const STEP = 60 / BPM / 4;

  let beat = load() || FIRST.map(read);
  function read(row) { return [...row].map(c => c === 'x'); }
  function load() {
    try {
      const rows = (localStorage.getItem('jiglo.beat') || '').split(' ');
      return rows.length === 4 && rows.every(r => /^[x.]{16}$/.test(r)) ? rows.map(read) : null;
    } catch { return null; }
  }
  function save() {
    try { localStorage.setItem('jiglo.beat', beat.map(r => r.map(on => (on ? 'x' : '.')).join('')).join(' ')); } catch { /* private window */ }
  }

  const cloth = new Cloth(loom.querySelector('canvas'), {
    cols: 8, rows: 8, pad: .5, edge: 'leaf',
    motif: r => MOTIFS[r >> 1],
    lit: (r, s) => beat[r >> 1][s],
  });
  const row = (sound, step) => sound * 2 + (step & 1);

  /* ---------- sounds ---------- */

  function kit(ctx, out) {
    const rate = ctx.sampleRate;
    const noise = ctx.createBuffer(1, rate, rate);
    const n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;

    // The 808 goes two ways: the deep part, and a dirtier copy with the overtones a phone speaker can actually play.
    const deep = ctx.createGain(), dirt = ctx.createWaveShaper(), body = ctx.createBiquadFilter(), lid = ctx.createBiquadFilter(), growl = ctx.createGain();
    const low = ctx.createGain();
    deep.gain.value = .3;
    dirt.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1; return Math.tanh(x * 5 + .55) - Math.tanh(.55); });
    body.type = 'highpass';
    body.frequency.value = 170;
    lid.type = 'lowpass';
    lid.frequency.value = 1400;
    growl.gain.value = .42;
    low.connect(deep).connect(out);
    low.connect(dirt).connect(body).connect(lid).connect(growl).connect(out);

    const echo = ctx.createDelay(1), wet = ctx.createGain(), again = ctx.createGain();
    echo.delayTime.value = STEP * 3;
    wet.gain.value = .26;
    again.gain.value = .3;
    wet.connect(echo).connect(out);
    echo.connect(again).connect(echo);

    const strings = {};
    let ringing = null;

    const hiss = (t, type, freq, q, peak, length) => {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noise;
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(.0008, t + length);
      src.connect(f).connect(g).connect(out);
      src.start(t, Math.random() * .5, length + .02);
    };

    return [
      function hat(t, step) {
        hiss(t, 'highpass', 7600, .8, step % 4 === 0 ? .5 : step % 2 ? .3 : .4, step === 15 ? .15 : .055);
      },
      function clap(t) {
        [0, .011, .023].forEach(d => hiss(t + d, 'bandpass', 1500, 1.1, 1.1, .03));
        hiss(t + .03, 'bandpass', 1650, .8, 1.35, .2);
      },
      function tumbi(t, step) { // one plucked string: a burst of noise going round a loop
        const f = [587.33, 587.33, 698.46, 587.33, 622.25, 587.33, 783.99, 698.46, 587.33, 523.25, 698.46, 622.25, 587.33, 523.25, 523.25, 622.25][step];
        const loop = Math.round(rate / f - .5);
        if (!strings[loop]) {
          const buf = ctx.createBuffer(1, Math.round(rate * .7), rate), d = buf.getChannelData(0);
          for (let i = 0; i < loop; i++) d[i] = Math.random() * 2 - 1;
          for (let i = loop - 1; i > 0; i--) d[i] -= d[(i + loop - Math.round(loop / 7)) % loop] * .6; // picked near the bridge
          for (let i = loop; i < d.length; i++) d[i] = .4965 * (d[i - loop] + (i > loop ? d[i - loop - 1] : 0));
          strings[loop] = buf;
        }
        const src = ctx.createBufferSource(), nose = ctx.createBiquadFilter(), thin = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = strings[loop];
        const tune = f * (loop + .5) / rate;
        src.playbackRate.setValueAtTime(tune * 1.035, t);
        src.playbackRate.exponentialRampToValueAtTime(tune, t + .045);
        nose.type = 'peaking';
        nose.frequency.value = 2300;
        nose.Q.value = 1.1;
        nose.gain.value = 10;
        thin.type = 'highpass';
        thin.frequency.value = 380;
        g.gain.setValueAtTime(.3, t);
        g.gain.exponentialRampToValueAtTime(.001, t + .5);
        src.connect(nose).connect(thin).connect(g);
        g.connect(out);
        g.connect(wet);
        src.start(t);
        src.stop(t + .52);
      },
      function bass(t, step) {
        const f = { 6: 58.27, 7: 58.27, 10: 65.41, 11: 65.41, 13: 77.78, 14: 77.78 }[step] || 73.42;
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.frequency.setValueAtTime(f * 4.5, t);
        osc.frequency.exponentialRampToValueAtTime(f * 1.3, t + .035);
        osc.frequency.exponentialRampToValueAtTime(f, t + .11);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(1, t + .004);
        g.gain.setValueAtTime(1, t + .12);
        g.gain.exponentialRampToValueAtTime(.001, t + .78);
        if (ringing && ringing.end > t) { ringing.g.cancelScheduledValues(t); ringing.g.setTargetAtTime(0, t, .006); }
        osc.connect(g).connect(low);
        osc.start(t);
        osc.stop(t + .8);
        ringing = { g: g.gain, end: t + .8 };
      },
    ];
  }
  // glue the sounds together, and never clip
  function desk(ctx) {
    const master = ctx.createGain(), glue = ctx.createDynamicsCompressor(), after = ctx.createGain(), limit = ctx.createWaveShaper();
    master.gain.value = .8;
    glue.threshold.value = -16;
    glue.ratio.value = 3;
    glue.attack.value = .006;
    glue.release.value = .14;
    after.gain.value = .64;
    limit.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1; return .92 * Math.tanh(x * 1.6) / Math.tanh(1.6); });
    master.connect(glue).connect(after).connect(limit).connect(ctx.destination);
    return master;
  }
  loom.sound = { kit, desk }; // so the sounds can be rendered and measured on their own

  let ctx, play;
  function wake() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ } // plays with the ringer off
      ctx = new Audio();
      play = kit(ctx, desk(ctx));
    }
    if (ctx.state !== 'running') ctx.resume();
    return true;
  }

  /* ---------- playing ---------- */

  const button = document.getElementById('play');
  let timer = 0, next = 0, at = 0, coming = [];

  function ahead() {
    while (at < ctx.currentTime + .14) {
      const t = at + (next % 2 ? STEP * SWING : 0);
      beat.forEach((r, sound) => { if (r[next]) play[sound](t, next); });
      coming.push([t, next]);
      next = (next + 1) % 16;
      at += STEP;
    }
  }
  function watch() {
    if (!timer) return;
    const now = ctx.currentTime - (ctx.outputLatency || 0);
    while (coming.length && coming[0][0] <= now) {
      const step = coming.shift()[1];
      for (let sound = 0; sound < 4; sound++) cloth.hit(row(sound, step), step, beat[sound][step] ? 1 : .55);
    }
    requestAnimationFrame(watch);
  }
  function start() {
    if (!wake()) return;
    next = 0;
    coming = [];
    at = ctx.currentTime + .08;
    timer = setInterval(ahead, 30);
    ahead();
    watch();
    button.textContent = 'Stop';
  }
  function stop() {
    clearInterval(timer);
    timer = 0;
    button.textContent = 'Play';
  }
  button.addEventListener('click', () => (timer ? stop() : start()));
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) stop(); });

  /* ---------- stitching ---------- */

  const cells = loom.querySelector('.cells');
  const pads = SOUNDS.map((sound, s) => {
    const line = document.createElement('div');
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', sound);
    const made = Array.from({ length: 16 }, (_, step) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = s || step ? -1 : 0;
      b.setAttribute('aria-label', `${sound}, step ${step + 1}`);
      b.style.left = `${(step + 1) / 17 * 100}%`;
      b.style.top = `${(row(s, step) + 1) / 9 * 100}%`;
      b.addEventListener('click', () => flip(s, step));
      b.addEventListener('keydown', e => {
        const go = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
        if (!go) return;
        e.preventDefault();
        const to = pads[(s + go[0] + 4) % 4][(step + go[1] + 16) % 16];
        b.tabIndex = -1;
        to.tabIndex = 0;
        to.focus();
      });
      line.append(b);
      return b;
    });
    cells.append(line);
    return made;
  });
  const show = () => pads.forEach((line, s) => line.forEach((b, step) => b.setAttribute('aria-pressed', beat[s][step])));

  function flip(s, step) {
    beat[s][step] = !beat[s][step];
    pads[s][step].setAttribute('aria-pressed', beat[s][step]);
    if (beat[s][step]) {
      cloth.sew(row(s, step), step);
      if (!timer && wake()) play[s](ctx.currentTime + .01, step);
    }
    cloth.ask();
    save();
  }
  function change(to, gap, keep = true) {
    beat = to;
    cloth.sewing.clear();
    beat.forEach((r, s) => r.forEach((on, step) => on && cloth.sew(row(s, step), step, step * gap)));
    cloth.ask();
    show();
    if (keep) save();
  }

  document.getElementById('clear').addEventListener('click', () => change(beat.map(r => r.map(() => false)), 0));
  document.getElementById('shuffle').addEventListener('click', () => {
    const maybe = odds => Math.random() < odds;
    const tumbi = Array.from({ length: 16 }, (_, i) => maybe(i % 2 ? .32 : .55));
    const bass = Array.from({ length: 16 }, (_, i) => i === 0 || maybe({ 3: .55, 6: .3, 7: .4, 8: .2, 10: .6, 11: .25, 13: .3, 14: .3 }[i] || 0));
    change([
      Array.from({ length: 16 }, (_, i) => maybe(i % 2 ? .28 : .9)),
      Array.from({ length: 16 }, (_, i) => i === 4 || i === 12 || maybe(i === 15 ? .3 : i === 11 ? .15 : 0)),
      tumbi.some(Boolean) ? tumbi : read(FIRST[2]),
      bass,
    ], 28);
  });

  show();
  // on arrival the beat sews itself in, in the order it plays
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) change(beat, 55, false);
})();

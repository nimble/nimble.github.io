/* Draws phulkari on a <canvas>: a lattice of diamonds, some stitched in bright silk, the rest left plain.
   Silk doesn't change colour in the light, it changes with direction. So every diamond is split into
   horizontal and vertical threads, and they take turns being the bright ones as you scroll. */
(() => {
  'use strict';

  // each silk: shade, body, shine
  const SILK = {
    c: ['#a38c70', '#ead9b8', '#fffaf0'], // cream
    m: ['#b35c08', '#f59b0f', '#ffd766'], // marigold
    r: ['#93184f', '#e22f7c', '#ff8fbf'], // rani pink
    v: ['#9c260e', '#ef5327', '#ffa06c'], // vermilion
    l: ['#1f6b45', '#3f9f66', '#a4e6ae'], // leaf
    t: ['#3e0917', '#661a30', '#862c46'], // same as the cloth
  };

  // nine small diamonds make a big one. Top corner first, bottom corner last, "." leaves cloth showing.
  const MOTIF = {
    hat: 'c.c .c. c.c', clap: 'rrr rcr rrr', tumbi: 'mrm rmr mrm', bass: 'vvv vmv vvv',
    marigold: 'mmm mrm mmm', rani: 'rrr rmr rrr', vermilion: 'vvv vcv vvv', leaf: 'lll lml lll', cream: 'ccc crc ccc',
    plain: 'ttt ttt ttt',
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const random = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Three layers per motif: resting silk, horizontal threads lit, vertical threads lit.
  function stitch(name, w, h, dpr) {
    const layers = [0, 1, 2].map(() => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * dpr) + 6;
      c.height = Math.ceil(h * dpr) + 6;
      return c;
    });
    const pens = layers.map(c => c.getContext('2d'));
    const pitch = Math.max(1.7, Math.min(3.2, w / 22)) * dpr;
    const rnd = random(name.length * 97 + Math.round(w));
    MOTIF[name].split(' ').forEach((row, i) => [...row].forEach((key, j) => {
      if (key === '.') return;
      const silk = SILK[key];
      const cx = layers[0].width / 2 + (j - i) * w * dpr / 6;
      const cy = layers[0].height / 2 + (i + j - 2) * h * dpr / 6;
      const hw = w * dpr / 6 - .35 * dpr, hh = h * dpr / 6 - .35 * dpr;
      const flat = (i + j) % 2 === 0;
      const across = flat ? hh : hw, along = flat ? hw : hh;
      const n = Math.max(3, Math.round(across * 2 / pitch)), step = across * 2 / n;
      for (let k = 0; k < n; k++) {
        const at = -across + step * (k + .5);
        const len = along * (1 - Math.abs(at) / across);
        const a = (rnd() - .5) * .9 * dpr, b = (rnd() - .5) * .9 * dpr, glow = .82 + rnd() * .18;
        const thread = (pen, colour, width, alpha) => {
          pen.globalAlpha = alpha;
          pen.strokeStyle = colour;
          pen.lineWidth = width;
          pen.lineCap = 'round';
          pen.beginPath();
          if (flat) { pen.moveTo(cx - len + a, cy + at); pen.lineTo(cx + len + b, cy + at); }
          else { pen.moveTo(cx + at, cy - len + a); pen.lineTo(cx + at, cy + len + b); }
          pen.stroke();
        };
        thread(pens[0], silk[0], step * .94, 1);
        thread(pens[0], silk[1], step * .6, glow * .55);
        thread(pens[flat ? 1 : 2], silk[1], step * .86, 1);
        thread(pens[flat ? 1 : 2], silk[2], step * .42, glow * .9);
      }
    }));
    return layers;
  }

  class Cloth {
    /* cols, rows   size of the lattice (cols can be a function of the width)
       pad          extra columns, so staggered rows fit (0.5 on the front page)
       motif(r)     which motif row r is stitched with
       edge         motif for the diamonds cut off by the border
       lit(r, s)    is the diamond in row r at step s stitched? */
    constructor(canvas, options) {
      Object.assign(this, { rows: 4, pad: 0, edge: 'plain' }, options);
      this.canvas = canvas;
      this.pen = canvas.getContext('2d');
      this.sewing = new Map(); // key -> start time
      this.flash = new Map();  // key -> [start time, strength]
      this.seen = true;
      this.size = '';
      this.ask = this.ask.bind(this);
      new ResizeObserver(() => this.fit()).observe(canvas);
      new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; this.ask(); }).observe(canvas);
      if (!still.matches) addEventListener('scroll', this.ask, { passive: true });
      this.fit();
    }

    fit() {
      const { canvas } = this, dpr = Math.min(window.devicePixelRatio || 1, 3);
      const W = canvas.clientWidth, H = canvas.clientHeight, size = [W, H, dpr].join();
      if (!W || !H || size === this.size) return;
      this.size = size;
      this.dpr = dpr;
      this.W = W;
      this.H = H;
      this.across = typeof this.cols === 'function' ? this.cols(W) : this.cols;
      this.w = W / (this.across + this.pad);
      this.h = H * 2 / (this.rows + 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      this.art = {};
      this.draw(performance.now());
    }

    motifArt(name) { return this.art[name] || (this.art[name] = stitch(name, this.w, this.h, this.dpr)); }

    ask() {
      if (this.due || !this.seen || !this.W) return;
      this.due = requestAnimationFrame(now => { this.due = 0; if (this.draw(now)) this.ask(); });
    }

    sew(r, s, delay = 0) { this.sewing.set(r + ',' + s, performance.now() + delay); this.ask(); }
    hit(r, s, strength = 1) { this.flash.set(r + ',' + s, [performance.now(), strength]); this.ask(); }

    draw(now) {
      const { pen, dpr, w, h, W, rows, across } = this;
      const slide = still.matches ? 0 : this.canvas.getBoundingClientRect().top / 210;
      let busy = false;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
      for (let r = -1; r <= rows; r++) {
        const odd = Math.abs(r % 2);
        for (let c = -1; c <= across; c++) {
          const x = (c + .5 + odd / 2) * w, y = (r + 1) * h / 2;
          if (x < -w / 2 || x > W + w / 2) continue;
          const step = c * 2 + odd, key = r + ',' + step;
          const inside = r >= 0 && r < rows && c >= 0 && c < across;
          let name = inside ? 'plain' : this.edge, sewn = 1, flash = 0;
          if (inside && this.lit(r, step)) {
            const since = this.sewing.get(key);
            if (since !== undefined) {
              sewn = Math.max(0, Math.min(1, (now - since) / 220));
              if (sewn < 1) busy = true; else this.sewing.delete(key);
            }
            if (sewn > 0) name = this.motif(r);
          }
          const f = this.flash.get(key);
          if (f) {
            const left = 1 - (now - f[0]) / 280;
            if (left > 0) { flash = left * left * f[1]; busy = true; } else this.flash.delete(key);
          }
          const light = .5 + .5 * Math.sin(x / W * 5.2 + y / h * .55 + slide);
          if (sewn < 1) {
            this.put('plain', x, y, light, 0);
            if (sewn > 0) {
              pen.save();
              pen.setTransform(dpr, 0, 0, dpr, 0, 0);
              pen.beginPath();
              pen.rect(x - w / 2 - 2, y - h / 2 - 2, (w + 4) * sewn, h + 4);
              pen.clip();
              this.put(name, x, y, light, 0);
              pen.restore();
            }
          } else this.put(name, x, y, light, flash);
        }
      }
      pen.globalAlpha = 1;
      return busy;
    }

    put(name, x, y, light, flash) {
      const { pen, dpr } = this, art = this.motifArt(name);
      const grow = still.matches || name === 'plain' ? 1 : 1 + flash * .15;
      const w = art[0].width / dpr * grow, h = art[0].height / dpr * grow;
      pen.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      [1, .12 + .95 * light + flash, .12 + .95 * (1 - light) + flash].forEach((alpha, i) => {
        pen.globalAlpha = Math.min(1, alpha);
        pen.drawImage(art[i], -w / 2, -h / 2, w, h);
      });
    }
  }

  window.Cloth = Cloth;

  /* The border on each page spells a word in binary: eight diamonds a letter, bright silk for 1, plain for 0. */
  document.querySelectorAll('canvas.band').forEach(canvas => {
    const bits = [...canvas.dataset.word].map(ch => ch.charCodeAt(0).toString(2).padStart(8, '0')).join('');
    const silks = canvas.dataset.silk.split(' ');
    const wide = bits.length / 4; // columns one spelling takes
    new Cloth(canvas, {
      rows: 4,
      cols: W => wide * Math.max(1, Math.round(W / wide / 32)),
      motif: r => silks[(r >> 1) % silks.length],
      lit: (r, s) => bits[(s * 2 + (r >> 1)) % bits.length] === '1',
    });
  });
})();

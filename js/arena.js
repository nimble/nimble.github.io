/* jiglo.ca: swords fly in, links and quotes get cut */
(() => {
  const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, blow = v => dispatchEvent(new CustomEvent('cape:blow', { detail: v }));
  root.classList.add('js'); const $$ = (q, e = document) => [...e.querySelectorAll(q)];

  // things that fly in when you reach them
  if (!still && 'IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach((e, i) => { if (!e.isIntersecting) return; io.unobserve(e.target); setTimeout(() => { e.target.classList.add('in'); if (e.target.matches('.swords li')) setTimeout(() => blow(.32), 260); }, i * 90); }), { rootMargin: '0px 0px -8% 0px' }); $$('.swords li, .fly').forEach(e => io.observe(e)); } else $$('.swords li, .fly').forEach(e => e.classList.add('in'));

  // the slash: a line of light from edge to edge through a point
  const slash = (x, y, deg = -19) => { const s = document.createElement('i'); s.className = 'slash'; s.style.cssText = `left:${x}px;top:${y}px;--a:${deg}deg`; document.body.append(s); setTimeout(() => s.remove(), 700); return s; };
  addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || still || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return; e.preventDefault(); a.classList.add('drawn'); slash(innerWidth / 2, innerHeight / 2); blow(1.2); setTimeout(() => { location.href = a.href; }, 170); });
  addEventListener('pageshow', () => $$('.drawn').forEach(a => a.classList.remove('drawn')));

  // quotes page: cut one open to reach the next
  const stage = document.querySelector('.cutter .stage'); if (!stage) return;
  const pool = $$('.q').map(q => q.querySelector('blockquote')); let order = [], busy = false; const btn = document.querySelector('.cutter button');
  const next = () => { if (!order.length) { order = pool.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } } return pool[order.pop()]; };
  const show = () => { let q = next(); for (let i = 0; i < 30 && q.textContent.length > 260; i++) q = next(); const c = q.cloneNode(true); c.removeAttribute('id'); c.classList.toggle('long', q.textContent.length > 150); return c; };
  const cut = () => {
    if (busy) return; busy = true; const old = stage.firstElementChild, fresh = show(); if (still) { old.replaceWith(fresh); busy = false; return; }
    const r = stage.getBoundingClientRect(), k = (Math.random() < .5 ? -1 : 1) * (.10 + Math.random() * .16), up = 50 - k * 100, dn = 50 + k * 100, deg = Math.atan2(k * 2 * r.height, r.width) * 57.3; slash(r.left + r.width / 2, r.top + r.height / 2, deg); blow(1.5);
    const half = [`polygon(-20% -60%,120% -60%,120% ${dn + k * 40}%,-20% ${up - k * 40}%)`, `polygon(-20% ${up - k * 40}%,120% ${dn + k * 40}%,120% 160%,-20% 160%)`].map((p, i) => { const c = old.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.className += ' half'; c.style.clipPath = p; stage.append(c); return c; }); old.style.visibility = 'hidden';
    const L = r.width, s = k > 0 ? 1 : -1; half[0].animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${-s * L * .012}px,-3px)`, opacity: 1, offset: .22, easing: 'cubic-bezier(.5,0,.9,.5)' }, { transform: `translate(${-s * L * .16}px,-46px) rotate(${-s * 7}deg)`, opacity: 0 }], { duration: 820, delay: 90, fill: 'both' });
    half[1].animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${s * L * .012}px,4px)`, opacity: 1, offset: .22, easing: 'cubic-bezier(.6,0,1,.6)' }, { transform: `translate(${s * L * .12}px,190px) rotate(${s * 13}deg)`, opacity: 0 }], { duration: 820, delay: 90, fill: 'both' });
    setTimeout(() => { half.forEach(h => h.remove()); old.replaceWith(fresh); fresh.animate([{ opacity: 0, transform: 'scale(1.12)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' }); busy = false; }, 760);
  };
  btn.hidden = false; btn.addEventListener('click', cut); stage.addEventListener('click', e => { if (!e.target.closest('a')) cut(); }); window.__cut = cut;
})();

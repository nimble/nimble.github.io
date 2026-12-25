/* Quotes page: search, favourites, copy, and one at random.
   The quotes themselves are plain HTML in pages/quotes.html; this only adds the buttons. */
(() => {
  'use strict';
  const all = [...document.querySelectorAll('.q')];
  const find = document.getElementById('find');
  const only = document.getElementById('favs');
  const found = document.getElementById('found');
  const groups = [...document.querySelectorAll('.theme, .shelf')];

  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem('jiglo.favourites') || '[]')); } catch { /* private window */ }

  const plain = s => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  const words = q => q.querySelector('blockquote').innerText.trim().replace(/\n{2,}/g, '\n');
  const credit = q => {
    const by = q.querySelector('.by').cloneNode(true);
    by.querySelectorAll('br').forEach(br => br.replaceWith(', '));
    return by.textContent.trim().replace(/[ \t\r\n]+/g, ' ');
  };
  const text = q => `“${words(q)}”\n${credit(q)}`.replace(/\u00a0/g, ' ');

  async function copy(q, button) {
    const was = button.textContent;
    try { await navigator.clipboard.writeText(text(q)); }
    catch {
      const t = document.createElement('textarea');
      t.value = text(q);
      (button.closest('dialog') || document.body).append(t);
      t.select();
      document.execCommand('copy');
      t.remove();
      button.focus();
    }
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = was; }, 1400);
  }

  function mark(q) {
    const on = saved.has(q.id), d = q.querySelector('.dia');
    d.setAttribute('aria-pressed', on);
    d.setAttribute('aria-label', on ? 'Remove from favourites' : 'Add to favourites');
    only.querySelector('span').textContent = all.filter(x => saved.has(x.id)).length;
  }
  function keep(q) {
    if (!saved.delete(q.id)) saved.add(q.id);
    try { localStorage.setItem('jiglo.favourites', JSON.stringify([...saved])); } catch { /* private window */ }
    mark(q);
    if (only.getAttribute('aria-pressed') === 'true') sift();
  }

  all.forEach(q => {
    const d = document.createElement('button');
    d.type = 'button';
    d.className = 'dia';
    d.addEventListener('click', () => keep(q));
    q.prepend(d);
    const c = document.createElement('button');
    c.type = 'button';
    c.textContent = 'Copy';
    c.addEventListener('click', () => copy(q, c));
    q.querySelector('.do').append(c);
    q.haystack = plain(q.textContent);
    mark(q);
  });

  function sift() {
    const terms = plain(find.value).split(/\s+/).filter(Boolean);
    const favs = only.getAttribute('aria-pressed') === 'true';
    let n = 0;
    all.forEach(q => {
      const yes = (!favs || saved.has(q.id)) && terms.every(t => q.haystack.includes(t));
      q.hidden = !yes;
      n += yes;
    });
    const on = favs || terms.length > 0;
    groups.forEach(g => { g.hidden = on && !g.querySelector('.q:not([hidden])'); });
    document.querySelectorAll('[data-rest]').forEach(e => { e.hidden = on; });
    found.hidden = !on;
    found.textContent = n ? `${n} ${n === 1 ? 'quote' : 'quotes'}`
      : favs && !terms.length ? 'No favourites yet. Tap the diamond beside a quote to keep it here.'
      : `Nothing matches “${find.value.trim()}”. Try one word, or a name.`;
  }
  find.addEventListener('input', sift);
  find.form.addEventListener('submit', e => { e.preventDefault(); find.blur(); });
  only.addEventListener('click', () => {
    const on = only.getAttribute('aria-pressed') !== 'true';
    only.setAttribute('aria-pressed', on);
    only.setAttribute('aria-label', on ? 'Show all quotes' : 'Show favourites only');
    sift();
    const bar = only.closest('.bar');
    if (bar.getBoundingClientRect().top <= 0) window.scrollTo(0, bar.offsetTop);
  });

  /* one at a time */
  const one = document.getElementById('one');
  let now = null, bag = [];
  function draw() {
    if (!bag.length) {
      const pool = all.filter(q => !q.hidden && q !== now);
      bag = (pool.length ? pool : all).map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    }
    now = bag.pop();
    const size = words(now).length;
    one.className = 'one' + (size > 230 ? ' long' : size > 95 ? ' mid' : '');
    one.querySelector('blockquote').innerHTML = now.querySelector('blockquote').innerHTML;
    one.querySelector('.by').textContent = credit(now);
    const d = one.querySelector('.dia');
    d.setAttribute('aria-pressed', saved.has(now.id));
    one.scrollTop = 0;
  }
  document.getElementById('random').addEventListener('click', () => { bag = []; draw(); if (one.showModal) one.showModal(); else one.setAttribute('open', ''); });
  one.querySelector('[data-next]').addEventListener('click', draw);
  one.querySelector('[data-copy]').addEventListener('click', e => copy(now, e.currentTarget));
  one.querySelector('[data-close]').addEventListener('click', () => { if (one.close) one.close(); else one.removeAttribute('open'); });
  one.querySelector('.dia').addEventListener('click', e => { keep(now); e.currentTarget.setAttribute('aria-pressed', saved.has(now.id)); });
})();

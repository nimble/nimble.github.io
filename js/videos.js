/* Videos load from YouTube only when you tap one. */
document.querySelectorAll('a.tape').forEach(tape => tape.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const box = document.createElement('div');
  box.className = 'tape';
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${tape.dataset.id}?autoplay=1&playsinline=1&rel=0`;
  f.title = tape.getAttribute('aria-label').replace(/^Play /, '');
  f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.allowFullscreen = true;
  box.append(f);
  tape.replaceWith(box);
  f.focus();
}));

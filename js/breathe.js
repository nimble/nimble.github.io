/* Six slow breaths: in for four seconds, out for six. That's one minute. */
(() => {
  'use strict';
  const lung = document.querySelector('.lung'), say = document.getElementById('say'), left = document.getElementById('left'), button = document.getElementById('breathe');
  const BREATHS = 6;
  let timers = [];
  const later = (f, s) => timers.push(setTimeout(f, s * 1000));

  function stop(done) {
    timers.forEach(clearTimeout);
    timers = [];
    lung.className = 'lung';
    say.textContent = done ? 'That’s a minute.' : 'Ready when you are.';
    left.textContent = done ? 'Go again if you want to.' : 'In for four seconds, out for six.';
    button.textContent = done ? 'Go again' : 'Start';
  }
  function start() {
    button.textContent = 'Stop';
    for (let b = 0; b < BREATHS; b++) {
      later(() => {
        lung.className = 'lung in';
        say.textContent = 'Breathe in';
        left.textContent = b === BREATHS - 1 ? 'Last one' : `${BREATHS - b} breaths to go`;
      }, .3 + b * 10);
      later(() => { lung.className = 'lung out'; say.textContent = 'Breathe out'; }, 4.3 + b * 10);
    }
    later(() => stop(true), .3 + BREATHS * 10);
  }
  button.addEventListener('click', () => (timers.length ? stop(false) : start()));
})();

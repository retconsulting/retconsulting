/* Caly: two optional extras. The page is complete without them. */
(() => {
  'use strict';

  // The current time on the cherry line, refreshed as each minute starts.
  const clock = document.querySelector('.cy-clock');
  if (clock) {
    const two = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date();
      clock.textContent = two(now.getHours()) + ':' + two(now.getMinutes());
      setTimeout(tick, 60050 - (now.getSeconds() * 1000 + now.getMilliseconds()));
    };
    tick();
    clock.hidden = false;
  }

  // Screens open in a dialog. Without <dialog> the links simply open the image.
  if (typeof HTMLDialogElement !== 'function' || !HTMLDialogElement.prototype.showModal) return;

  const box = document.createElement('dialog');
  const close = document.createElement('button');
  const figure = document.createElement('figure');
  const picture = document.createElement('img');
  const caption = document.createElement('figcaption');
  let origin = null;

  box.className = 'cy-box';
  close.className = 'cy-close';
  close.type = 'button';
  close.setAttribute('aria-label', document.body.dataset.close);
  caption.setAttribute('aria-hidden', 'true'); // The same words as the alternative text.
  figure.append(picture, caption);
  box.append(close, figure);
  document.body.append(box);
  document.documentElement.classList.add('cy-zoom');

  // Preserve the full-screen desktop viewer and its original focus target.
  const phone = matchMedia(document.querySelector('link[data-phone]').media);
  const shots = [...document.querySelectorAll('a.cy-shot')];
  const fr = document.documentElement.lang === 'fr';
  const controls = document.createElement('nav');
  controls.setAttribute('aria-label', fr ? 'Captures' : 'Screenshots');
  const status = document.createElement('span');
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');
  let current = 0;
  function show(index) {
    current = (index + shots.length) % shots.length;
    const link = shots[current];
    const image = link.querySelector('img');
    picture.width = image.getAttribute('width');
    picture.height = image.getAttribute('height');
    picture.src = link.href;
    picture.alt = caption.textContent = image.alt;
    caption.scrollTop = 0;
    box.setAttribute('aria-label', image.alt);
    status.textContent = (current + 1) + ' / ' + shots.length;
  }
  function button(label, step) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.addEventListener('click', () => show(current + step));
    return node;
  }
  controls.append(button(fr ? 'Précédente' : 'Previous', -1), status, button(fr ? 'Suivante' : 'Next', 1));
  function layout() {
    if (phone.matches) box.append(controls);
    else {
      if (controls.contains(document.activeElement)) close.focus({preventScroll: true});
      controls.remove();
    }
  }
  phone.addEventListener('change', layout);
  layout();
  box.addEventListener('keydown', event => {
    if (!phone.matches || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  let start;
  picture.addEventListener('touchstart', event => {
    start = phone.matches && event.touches.length === 1 && (window.visualViewport?.scale || 1) <= 1
      ? event.touches[0] : null;
  }, {passive: true});
  picture.addEventListener('touchcancel', () => { start = null; });
  picture.addEventListener('touchend', event => {
    const first = start;
    start = null;
    if (!first || event.touches.length || !event.changedTouches.length) return;
    const last = event.changedTouches[0];
    const dx = last.clientX - first.clientX;
    const dy = last.clientY - first.clientY;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  }, {passive: true});

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a.cy-shot');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    origin = link;
    show(shots.indexOf(link));
    box.showModal();
  });

  // The dialog fills the window, so any click beside the picture is a click on the backdrop.
  box.addEventListener('click', (event) => {
    if (!controls.contains(event.target) && event.target !== picture && event.target !== caption) box.close();
  });
  box.addEventListener('close', () => {
    picture.removeAttribute('src');
    if (origin) origin.focus({ preventScroll: true });
  });
})();

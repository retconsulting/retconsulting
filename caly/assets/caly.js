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

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a.cy-shot');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const image = link.querySelector('img');
    event.preventDefault();
    origin = link;
    picture.width = image.getAttribute('width');
    picture.height = image.getAttribute('height');
    picture.src = link.href;
    picture.alt = caption.textContent = image.alt;
    box.setAttribute('aria-label', image.alt);
    box.showModal();
  });

  // The dialog fills the window, so any click beside the picture is a click on the backdrop.
  box.addEventListener('click', (event) => {
    if (event.target !== picture && event.target !== caption) box.close();
  });
  box.addEventListener('close', () => {
    picture.removeAttribute('src');
    if (origin) origin.focus({ preventScroll: true });
  });
})();

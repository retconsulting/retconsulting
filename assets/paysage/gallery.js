/* Keep the image links usable when native dialogs are unavailable. */
const shotLinks = [...document.querySelectorAll('a.pg-shot')];
if (shotLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const french = document.documentElement.lang.startsWith('fr');
  const labels = french
    ? { title: 'Captures de l’application', close: 'Fermer', previous: 'Précédente', next: 'Suivante', navigation: 'Parcourir les captures', loading: 'Chargement de la capture…', error: 'Cette capture n’a pas pu être chargée.' }
    : { title: 'App screenshots', close: 'Close', previous: 'Previous', next: 'Next', navigation: 'Browse screenshots', loading: 'Loading screenshot…', error: 'This screenshot could not be loaded.' };
  const dialog = document.createElement('dialog');
  dialog.className = 'pg-gallery';
  dialog.setAttribute('aria-labelledby', 'gallery-title');
  dialog.innerHTML = `<div class="gallery-panel"><form method="dialog"><h2 id="gallery-title"></h2><button autofocus></button></form>
    <figure><div class="gallery-stage"><img class="gallery-image" alt=""><span class="gallery-status" role="status" hidden></span></div><figcaption></figcaption></figure>
    <nav><button type="button" data-direction="-1"></button><span aria-live="polite"></span><button type="button" data-direction="1"></button></nav></div>`;
  document.body.append(dialog);
  dialog.querySelector('h2').textContent = labels.title;
  dialog.querySelector('form button').textContent = labels.close;
  const panel = dialog.querySelector('.gallery-panel');
  const image = dialog.querySelector('.gallery-image');
  const status = dialog.querySelector('.gallery-status');
  const caption = dialog.querySelector('figcaption');
  const nav = dialog.querySelector('nav');
  nav.setAttribute('aria-label', labels.navigation);
  nav.hidden = shotLinks.length < 2;
  nav.firstElementChild.textContent = labels.previous;
  nav.lastElementChild.textContent = labels.next;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canMove = () => !reduced.matches && typeof image.animate === 'function';
  const ease = 'cubic-bezier(.22,.74,.18,1)';
  let active = 0, revision = 0;
  let opener, flight, dimmedThumbnail, previous, panelMotion, swapMotion;

  // The image box usually includes letterboxing. Match the actual pixels in both views.
  function fittedRect(element, source) {
    const box = element.getBoundingClientRect();
    const scale = Math.min(box.width / source.naturalWidth, box.height / source.naturalHeight);
    const width = source.naturalWidth * scale, height = source.naturalHeight * scale;
    return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
  }
  function sourceImage() {
    const thumb = shotLinks[active].querySelector('img');
    if (!thumb.naturalWidth || thumb.currentSrc !== shotLinks[active].href || thumb.closest('details:not([open])')) return;
    const r = fittedRect(thumb, thumb);
    if (r.width && r.height && r.x + r.width / 2 > 0 && r.x + r.width / 2 < innerWidth && r.y + r.height / 2 > 0 && r.y + r.height / 2 < innerHeight) return thumb;
  }
  function stopFlight() {
    flight?.getAnimations().forEach(motion => motion.cancel());
    flight?.remove();
    flight = null;
    dimmedThumbnail?.classList.remove('gallery-origin');
    dimmedThumbnail = null;
    image.style.visibility = '';
  }
  function fly(thumb, start, end, duration) {
    const ghost = new Image();
    ghost.className = 'gallery-flight';
    ghost.alt = '';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.src = thumb.currentSrc;
    ghost.style.cssText = `left:${end.x}px;top:${end.y}px;width:${end.width}px;height:${end.height}px`;
    dialog.append(ghost);
    flight = ghost;
    dimmedThumbnail = thumb;
    thumb.classList.add('gallery-origin');
    image.style.visibility = 'hidden';
    const from = `translate(${start.x-end.x}px,${start.y-end.y}px) scale(${start.width/end.width},${start.height/end.height})`;
    const movement = ghost.animate([{ transform: from }, { transform: 'none' }], { duration, easing: ease });
    movement.onfinish = () => { if (flight === ghost) stopFlight(); };
  }
  function stopSwap() {
    swapMotion?.cancel();
    swapMotion = null;
    previous?.remove();
    previous = null;
  }
  function fadePanel(from, to, duration) {
    panelMotion?.cancel();
    panelMotion = panel.animate([{ opacity: from }, { opacity: to }], { duration, easing: ease, fill: 'both' });
    return panelMotion;
  }
  function show(index, direction = 0) {
    const request = ++revision;
    const old = image.naturalWidth && image.complete ? image.currentSrc : previous?.src;
    const interrupted = Boolean(swapMotion || previous);
    stopFlight();
    stopSwap();
    active = (index + shotLinks.length) % shotLinks.length;
    const link = shotLinks[active];
    if (direction && old && old !== link.href) {
      previous = new Image();
      previous.className = 'gallery-previous';
      previous.alt = '';
      previous.src = old;
      image.after(previous);
    }
    image.src = link.href;
    caption.textContent = link.querySelector('img').alt;
    nav.querySelector('span').textContent = `${active + 1} / ${shotLinks.length}`;
    status.textContent = labels.loading;
    status.hidden = Boolean(image.complete && image.naturalWidth);
    image.decode().then(() => {
      if (request !== revision || !dialog.open) return;
      status.hidden = true;
      if (!direction || interrupted || !previous || !canMove()) { stopSwap(); return; }
      const shift = Math.sign(direction) * 18;
      previous.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${-shift}px)` }], { duration: 150, easing: ease, fill: 'both' });
      swapMotion = image.animate([{ opacity: 0, transform: `translateX(${shift}px)` }, { opacity: 1, transform: 'none' }], { duration: 180, easing: ease });
      const running = swapMotion;
      running.onfinish = () => { if (swapMotion === running) stopSwap(); };
    }).catch(() => {
      if (request !== revision || !dialog.open) return;
      stopSwap();
      status.textContent = labels.error;
      status.hidden = false;
    });
  }
  function navigate(delta) {
    if (dialog.hasAttribute('data-closing')) {
      const opacity = getComputedStyle(panel).opacity;
      dialog.removeAttribute('data-closing');
      panelMotion?.cancel();
      if (canMove()) fadePanel(opacity, 1, 120);
    }
    show(active + delta, delta);
  }
  function closeGallery() {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    ++revision;
    if (!canMove()) { dialog.close(); return; }
    const thumb = sourceImage();
    const movingImage = flight;
    const start = movingImage?.getBoundingClientRect() || (image.naturalWidth && fittedRect(image, image));
    const opacity = getComputedStyle(panel).opacity;
    stopFlight();
    stopSwap();
    dialog.setAttribute('data-closing', '');
    const returnsToPhoto = thumb && start && (movingImage || image.currentSrc === thumb.currentSrc);
    if (returnsToPhoto) fly(thumb, start, fittedRect(thumb, thumb), 220);
    fadePanel(opacity, 0, returnsToPhoto ? 220 : 145).onfinish = () => {
      if (dialog.hasAttribute('data-closing')) dialog.close();
    };
  }
  for (const [index, link] of shotLinks.entries()) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
      event.preventDefault();
      opener = link;
      panelMotion?.cancel();
      dialog.removeAttribute('data-closing');
      if (!dialog.open) dialog.showModal();
      show(index);
      if (canMove()) {
        const thumb = sourceImage();
        if (thumb) fly(thumb, fittedRect(thumb, thumb), fittedRect(image, thumb), 280);
        fadePanel(0, 1, thumb ? 210 : 160);
      }
    });
  }
  nav.addEventListener('click', event => {
    const direction = event.target.closest('button')?.dataset.direction;
    if (direction) navigate(Number(direction));
  });
  dialog.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    navigate(event.key === 'ArrowRight' ? 1 : -1);
  });
  for (const event of ['cancel', 'submit']) dialog.addEventListener(event, e => { e.preventDefault(); closeGallery(); });
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown', event => { pressedBackdrop = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (event.target === dialog && (pressedBackdrop || !event.detail)) closeGallery();
    pressedBackdrop = false;
  });
  window.addEventListener('resize', () => {
    if (!flight) return;
    stopFlight();
    if (dialog.hasAttribute('data-closing')) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++revision;
    stopFlight();
    stopSwap();
    panelMotion?.cancel();
    dialog.removeAttribute('data-closing');
    opener?.focus({ preventScroll: true });
  });
  reduced.addEventListener('change', () => {
    if (!reduced.matches || !dialog.open) return;
    if (dialog.hasAttribute('data-closing')) dialog.close();
    stopFlight();
    stopSwap();
    panelMotion?.cancel();
  });
}

const markdownSample = document.querySelector(".pg-md-example");
if (markdownSample) {
  markdownSample.dataset.ready = "true";
  const buttons = [...markdownSample.querySelectorAll("[data-md]")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      for(const item of buttons) {
        const selected = button === item;
        item.setAttribute("aria-pressed",String(selected));
        document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
      }
    });
  }
}

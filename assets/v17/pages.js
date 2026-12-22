/* V17 interior pages: the role lens (Consulting) and the use-case band (Learning).
   Every word is in the HTML. These scripts only add controls and their announcements.
   Section arrivals live in motion.js (Motion 2.0). */
(() => {
  /* 1. Role lens, the same model as the home Consulting band. Pointing at a role name, or moving the keyboard
        into its lane, previews it; a click or tap pins it; a second click or Escape releases it, and so does
        going back from a role link to the page without one. The lane that holds focus is never dimmed. */
  const keyboardFocus = (el) => {
    try { return el.matches(':focus-visible'); } catch { return true; }
  };
  const plain = (el) => {
    const copy = el.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  for (const swim of document.querySelectorAll('[data-swim]')) {
    const status = swim.querySelector('[data-swim-status]');
    const hint = swim.querySelector('[data-swim-hint]');
    const marked = [...swim.querySelectorAll('[data-roles]')].filter((el) => !el.matches('[data-swim]'));
    const lanes = [];
    const buttons = [];

    for (const lane of swim.querySelectorAll('.vp-lane[id][data-roles]')) {
      const name = lane.querySelector('.vp-lane-name');
      if (!name) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.role = lane.dataset.roles;
      button.setAttribute('aria-pressed', 'false');
      if (hint && hint.id) button.setAttribute('aria-describedby', hint.id);
      button.append(...name.childNodes);
      name.append(button);
      lanes.push(lane);
      buttons.push(button);
    }
    if (!buttons.length) continue;

    let pinned = null;
    let previewed = null; // the lane a keyboard move previews, until a pin, a release or focus leaving clears it
    let quiet = 0;
    const apply = (key) => {
      for (const el of marked) {
        const has = el.dataset.roles.split(/\s+/).includes(key);
        el.classList.toggle('is-on', !!key && has);
        el.classList.toggle('is-off', !!key && !has);
      }
    };
    const describe = (key) => {
      const lane = lanes.find((l) => l.dataset.roles === key);
      const stages = [...lane.querySelectorAll('.vp-seg')].map(plain).join(', ');
      // French puts a no-break space before the colon.
      return `${plain(lane.querySelector('.vp-lane-name'))}${document.documentElement.lang === 'fr' ? '\u00a0' : ''}: ${stages}.`;
    };
    // The status line speaks once; it is emptied again so reading mode never meets a stray sentence later.
    const say = (text) => {
      if (!status) return;
      status.textContent = text;
      clearTimeout(quiet);
      quiet = setTimeout(() => { status.textContent = ''; }, 6000);
    };
    const pin = (key, announce) => {
      pinned = key;
      previewed = null;
      for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.role === pinned));
      apply(pinned);
      if (announce) say(pinned ? describe(pinned) : (status && status.dataset.reset) || '');
    };

    // When the mouse leaves, a keyboard preview survives; otherwise the pin returns.
    for (const b of buttons) {
      const key = b.dataset.role;
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') apply(key); });
      b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') apply(previewed ?? pinned); });
      b.addEventListener('click', () => pin(pinned === key ? null : key, true));
    }
    // Keyboard preview follows focus through the whole lane: its button and its link.
    for (const lane of lanes) {
      const key = lane.dataset.roles;
      lane.addEventListener('focusin', (e) => { if (keyboardFocus(e.target)) { previewed = key; apply(key); } });
      lane.addEventListener('focusout', (e) => {
        if (lane.contains(e.relatedTarget)) return;
        if (previewed === key) previewed = null;
        apply(pinned);
      });
    }
    // Escape releases from the swimlane, or from the page itself while the swimlane is on screen (after a role
    // tag, focus stays on the page); never from another widget, and never for a lens the visitor cannot see.
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !pinned || e.defaultPrevented) return;
      const at = document.activeElement;
      if (at && at !== document.body && !swim.contains(at)) return;
      if (!swim.contains(at)) {
        const r = swim.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
      }
      pin(null, true);
    });

    // The opening's role tags link to #role-po, #role-ba and #role-fa: land on that lane, already followed.
    // A role hash pins its lane; going from a role hash to none releases it; any other change leaves the lens.
    const laneFor = (hash) => {
      let id = '';
      try { id = decodeURIComponent(hash.slice(1)); } catch { return undefined; }
      if (!id) return null;
      return lanes.find((l) => l.id === id);
    };
    const fromHash = (announce, before) => {
      const lane = laneFor(location.hash);
      if (lane) pin(lane.dataset.roles, announce);
      else if (lane === null && pinned && before && laneFor(new URL(before).hash)) pin(null, announce);
    };
    fromHash(false);
    addEventListener('hashchange', (e) => fromHash(true, e.oldURL));
    // A tag whose hash is already in the address bar fires no hashchange: pin from the click itself.
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element && e.target.closest('a[href^="#"]');
      if (!link || link.getAttribute('href') !== location.hash) return;
      const lane = laneFor(location.hash);
      if (lane) pin(lane.dataset.roles, true);
    });

    swim.dataset.enhanced = '';
    if (hint) hint.hidden = false;
  }
})();

/* Learning use cases: the tool pill. Each sentence ends "with <tool>"; the pill rolls through the four tools
   the six sessions run on, as on the home page. A click, or Arrow Up / Down, changes the tool and stops the
   rotation; the Pause button stops it too. Hover, focus, a hidden tab or an off-screen band hold it.
   Reduced motion: no rotation, no roll. Without this script every sentence reads "with Claude". */
(() => {
  const band = document.querySelector('#lesson .vp-cases');
  if (!band || !Element.prototype.animate) return;
  const TOOLS = [['claude', 'Claude'], ['chatgpt', 'ChatGPT'], ['copilot', 'Copilot'], ['gemini', 'Gemini']];
  const EVERY = 2600, ROLL = 640, SPRING = 'cubic-bezier(.3,1.42,.42,1)', EASE = 'cubic-bezier(.3,1,.32,1)';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const FR = document.documentElement.lang === 'fr';
  const t = (en, fr) => FR ? fr : en;
  const pause = band.querySelector('.vp-cases-pause');
  const pauseLabel = pause.querySelector('.vp-cases-pause-label');
  const pauseIcon = pause.querySelector('.vp-tico');
  const status = band.querySelector('.vp-cases-status');
  let cur = 0, timer = 0, userPaused = false, hover = false, focus = false, visible = false;

  const make = (i) => {
    const [key, label] = TOOLS[i];
    const item = document.createElement('span');
    item.className = 'vp-tool-item';
    const ico = document.createElement('i');
    ico.className = 'vp-tico vp-tico--' + key;
    ico.setAttribute('aria-hidden', 'true');
    const word = document.createElement('span');
    word.className = 'vp-tool-word';
    word.textContent = label;
    item.append(ico, word);
    return item;
  };
  const shown = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';

  // Each static pill becomes a button.
  const reels = [...band.querySelectorAll('.vp-tool')].map((span) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vp-tool';
    btn.dataset.key = span.dataset.key;
    btn.setAttribute('aria-describedby', 'vp-tool-hint');
    btn.append(...span.childNodes);
    span.replaceWith(btn);
    return btn;
  });
  const name = () => TOOLS[cur][1] + t(', change the tool', ', changer d’outil');
  reels.forEach((r) => r.setAttribute('aria-label', name()));

  // The words after the pill never re-wrap: the end of the sentence keeps the room of the widest tool.
  function reserve() {
    const r = reels.find(shown);
    if (!r) return;
    const end = r.parentElement;
    for (const x of reels) x.parentElement.style.minWidth = '';
    const size = parseFloat(getComputedStyle(r).fontSize) || 1;
    const rest = end.getBoundingClientRect().width - r.getBoundingClientRect().width;
    let widest = 0;
    for (let i = 0; i < TOOLS.length; i++) {
      const probe = make(i);
      probe.style.cssText = 'position:absolute;visibility:hidden';
      r.append(probe);
      widest = Math.max(widest, probe.getBoundingClientRect().width);
      probe.remove();
    }
    const em = Math.ceil(((rest + widest) / size) * 100) / 100 + 'em';
    for (const x of reels) x.parentElement.style.minWidth = em;
  }

  function set(i, dir, animate) {
    cur = (i + TOOLS.length) % TOOLS.length;
    for (const r of reels) {
      const old = r.querySelector('.vp-tool-item:not(.vp-tool-out)');
      const next = make(cur);
      r.dataset.key = TOOLS[cur][0];
      r.setAttribute('aria-label', name());
      if (!animate || reduced.matches || !shown(r)) {
        r.querySelectorAll('.vp-tool-out').forEach((n) => n.remove());
        old.replaceWith(next);
        continue;
      }
      const w0 = r.getBoundingClientRect().width;
      old.classList.add('vp-tool-out');
      r.append(next);
      const w1 = r.getBoundingClientRect().width;
      r.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: ROLL * 0.85, easing: EASE });
      old.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-dir * 110}%)` }], { duration: ROLL, easing: SPRING, fill: 'forwards' })
        .finished.then(() => old.remove(), () => old.remove());
      next.animate([{ transform: `translateY(${dir * 110}%)` }, { transform: 'translateY(0)' }], { duration: ROLL, easing: SPRING });
    }
  }

  const running = () => !userPaused && !reduced.matches && visible && !hover && !focus && !document.hidden;
  function schedule() {
    clearTimeout(timer);
    if (running()) timer = setTimeout(() => { set(cur + 1, 1, true); schedule(); }, EVERY);
  }
  function stop() {
    userPaused = true;
    pauseLabel.textContent = t('Play', 'Lecture');
    pauseIcon.className = 'vp-tico vp-tico--play';
    pause.setAttribute('aria-label', t('Play the tool rotation', 'Lancer la rotation des outils'));
    schedule();
  }
  function play() {
    userPaused = false;
    pauseLabel.textContent = 'Pause';
    pauseIcon.className = 'vp-tico vp-tico--pause';
    pause.setAttribute('aria-label', t('Pause the tool rotation', 'Mettre en pause la rotation des outils'));
    schedule();
  }

  for (const r of reels) {
    r.addEventListener('click', () => { set(cur + 1, 1, true); stop(); status.textContent = t('Tool: ', 'Outil\u00a0: ') + TOOLS[cur][1]; });
    r.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      set(cur + dir, dir, true); stop(); status.textContent = t('Tool: ', 'Outil\u00a0: ') + TOOLS[cur][1];
    });
  }
  pause.addEventListener('click', () => (userPaused ? play() : stop()));
  const syncPause = () => { pause.hidden = reduced.matches; schedule(); };
  reduced.addEventListener?.('change', syncPause);
  band.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; schedule(); } });
  band.addEventListener('pointerleave', () => { hover = false; schedule(); });
  band.addEventListener('focusin', () => { focus = true; schedule(); });
  band.addEventListener('focusout', (e) => { if (!band.contains(e.relatedTarget)) { focus = false; schedule(); } });
  document.addEventListener('visibilitychange', schedule);
  band.addEventListener('change', () => requestAnimationFrame(reserve));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }, { threshold: 0.35 }).observe(band);
  if ('ResizeObserver' in window) new ResizeObserver(() => reserve()).observe(band);
  pause.setAttribute('aria-label', t('Pause the tool rotation', 'Mettre en pause la rotation des outils'));
  document.fonts?.ready.then(reserve);
  reserve();
  syncPause();
})();

// Learning use cases: choosing a team never scrolls the page to the hidden radio.
(() => {
  document.addEventListener('click', (e) => {
    const l = e.target.closest('#lesson .vp-cases-pick');
    if (!l || !l.htmlFor) return;
    const r = document.getElementById(l.htmlFor);
    if (!r || r.type !== 'radio') return;
    e.preventDefault();
    if (!r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
    r.focus({ preventScroll: true });
  });
})();

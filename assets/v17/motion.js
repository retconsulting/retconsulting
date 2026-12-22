/* Motion 2.0 · the arrival engine and the loop keeper.
   Every word is in the HTML. This script only adds motion.
   Without it, in print, or under reduced motion, every block is drawn in its final state. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) return;

  /* 1. Arrival, once, on screen. A block is armed only if it starts wholly below the screen the visitor
        lands on: nothing that was painted is ever hidden. A reload or a history step restores the scroll
        later, so nothing is armed then. */
  const PATTERNS = '[data-reveal],.studio-heading,.vp-rows,.vp-seals,.vp-skills,.vp-card,.vp-creed,'
    + '.vp-proof,.vp-case,.v17-page .practice-entries,.ct-card,'
    + '.vp-formats,.vp-steps,.vp-builder,.vp-trainer'
    + ',.sx-privacy-head,.sx-privacy-list,.sx-builder,.sx-qas'
    + ',[data-product="caly"] .ls-feature,[data-product="caly"] .ed-specs,[data-product="caly"] .ls-close';
  const nav = performance.getEntriesByType?.('navigation')[0];
  const restored = !!nav && (nav.type === 'reload' || nav.type === 'back_forward');
  const blocks = restored ? [] : [...document.querySelectorAll(PATTERNS)];
  if (blocks.length) {
    let land = scrollY;
    try {
      const id = decodeURIComponent(location.hash.slice(1));
      const target = id && document.getElementById(id);
      if (target) land = target.getBoundingClientRect().top + scrollY;
    } catch { /* a malformed hash lands at the top */ }
    const armed = [];
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        io.unobserve(el);
        el.classList.add('is-in');
        // Leave a static block behind: no entrance delay survives into later state changes.
        setTimeout(() => el.classList.remove('is-armed', 'is-in'), 2600);
      }
    }, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
    for (const el of blocks) {
      if (el.getBoundingClientRect().top + scrollY < land + innerHeight) continue;
      if (el.offsetHeight > innerHeight * 4) continue;
      // One entrance per container: the outermost block wins.
      if (el.parentElement && el.parentElement.closest('.is-armed')) continue;
      el.classList.add('is-armed');
      armed.push(el);
      io.observe(el);
    }
    const settle = (el) => { io.unobserve(el); el.classList.remove('is-armed', 'is-in'); };
    const landOn = (hash) => {
      let target = null;
      try { const id = decodeURIComponent(hash.slice(1)); target = id && document.getElementById(id); } catch { return; }
      if (!target) return;
      const top = target.getBoundingClientRect().top + scrollY;
      for (const el of armed) {
        if (el.classList.contains('is-armed') && !el.classList.contains('is-in')
            && el.getBoundingClientRect().top + scrollY < top + innerHeight) settle(el);
      }
    };
    if (armed.length) {
      document.addEventListener('click', (e) => {
        const link = e.target instanceof Element && e.target.closest('a[href*="#"]');
        if (!link || e.defaultPrevented || e.button !== 0) return;
        const url = new URL(link.href, location.href);
        if (url.pathname === location.pathname && url.hash) landOn(url.hash);
      }, true);
      addEventListener('hashchange', () => landOn(location.hash));
      document.addEventListener('focusin', (e) => {
        const el = e.target instanceof Element && e.target.closest('.is-armed');
        if (el && !el.classList.contains('is-in')) settle(el);
      }, true);
      addEventListener('beforeprint', () => {
        io.disconnect();
        for (const el of armed) el.classList.remove('is-armed', 'is-in');
      }, { once: true });
    }
  }

  /* 2. Loops rest while they are off screen. */
  const loops = document.querySelectorAll('.ct-avail,.sx-marquee,.sx-trio,.cx-fog,[data-m-loop]');
  if (loops.length) {
    const keep = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle('m-rest', !entry.isIntersecting);
    }, { rootMargin: '160px 0px' });
    for (const el of loops) keep.observe(el);
  }
})();

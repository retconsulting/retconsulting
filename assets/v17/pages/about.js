/* RET Consulting V17 · about: the five sectors as tabs on wide screens; the pointer is enough to choose one */
(() => {
  const root = document.querySelector('[data-work]'); if (!root) return;
  const list = root.querySelector('.ab-tabs'), tabs = [...list.querySelectorAll('button')], panels = tabs.map(t => document.getElementById(t.dataset.panel));
  const wide = matchMedia('(min-width:861px)'); let on = 0;
  const pick = (i, focus) => {
    on = (i + tabs.length) % tabs.length;
    tabs.forEach((t, n) => { t.setAttribute('aria-selected', n === on); t.tabIndex = n === on ? 0 : -1; panels[n].classList.toggle('is-on', n === on); });
    if (focus) tabs[on].focus();
  };
  const mode = () => {
    root.classList.toggle('is-live', wide.matches); list.hidden = !wide.matches;
    panels.forEach((p, n) => { if (wide.matches) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', tabs[n].id); } else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); } });
  };
  list.setAttribute('role', 'tablist'); list.setAttribute('aria-orientation', 'vertical');
  tabs.forEach((t, i) => { t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', t.dataset.panel); panels[i].style.setProperty('--i', i); t.addEventListener('click', () => pick(i));
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); }); });
  list.addEventListener('keydown', e => {
    const to = { ArrowDown: on + 1, ArrowRight: on + 1, ArrowUp: on - 1, ArrowLeft: on - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick(to, true); }
  });
  pick(0); mode(); wide.addEventListener('change', mode);
})();

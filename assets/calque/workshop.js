/* La phrase animée fait partie du configurateur. Une action sur une pastille
   interrompt la lecture. Le premier exemple reste lisible sans JavaScript. */
(() => {
  const root = document.getElementById('learning');
  const band = root && root.querySelector('.wk-band');
  if (!band || !band.dataset.pairs || !Element.prototype.animate) return;

  const PITCH = 0.96;            // em between two words on a strip (matches the CSS)
  const timings = window.CalqueMotion?.settings(band)
  const ROLL = timings?.reveal ?? 420;              // ms
  const STAGGER = timings?.stagger ?? 50;           // ms between the team reel and the tool reel
  const EVERY = 5500 / 3; // Cadence locale, indépendante du chargement des styles.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const KINDS = ['team', 'tool'];
  const FR = document.documentElement.lang === 'fr';

  const pairs = band.dataset.pairs.trim().split(/\s+/).map((p) => p.split(':'));
  const reels = {};
  const status = band.querySelector('.wk-status');
  const pause = band.querySelector('.wk-pause');
  const pauseLabel = band.querySelector('.wk-pause-label');
  const pauseIcon = pause.querySelector('.wk-ico');

  let step = 0, timer = 0;
  let userPaused = false, focus = false, visible = false;

  const el = (tag, cls) => { const n = document.createElement(tag); n.className = cls; return n; };
  const auto = () => !userPaused && !reduced.matches;

  function item(reel, key, ghost) {
    const d = reel.data.get(key);
    const n = el('span', 'wk-item' + (ghost ? ' wk-ghost' : ''));
    const ico = el('span', 'wk-ico wk-ico--' + key);
    ico.setAttribute('aria-hidden', 'true');
    const word = el('span', 'wk-word');
    word.textContent = d.label;
    n.append(ico, word);
    if (ghost) n.setAttribute('aria-hidden', 'true');
    return n;
  }
  // The words shown faintly above and below: the pair sequence while it rotates, the list once it is yours.
  function neighbour(reel, dir) {
    if (auto()) return pairs[(step + dir + pairs.length) % pairs.length][reel.index];
    const i = reel.keys.indexOf(reel.cur);
    return reel.keys[(i + dir + reel.keys.length) % reel.keys.length];
  }
  function render(reel) {
    reel.strip.replaceChildren(item(reel, neighbour(reel, -1), true), item(reel, reel.cur, false), item(reel, neighbour(reel, 1), true));
  }
  function measure(reel) {
    const size = parseFloat(getComputedStyle(reel.el).fontSize) || 1;
    for (const key of reel.keys) {
      const probe = item(reel, key, true);
      probe.classList.add('wk-measure');
      reel.el.append(probe);
      reel.data.get(key).width = Math.ceil((probe.getBoundingClientRect().width / size) * 1000) / 1000;
      probe.remove();
    }
    reel.el.style.width = reel.data.get(reel.cur).width + 'em';
  }
  function settle(reel) {
    const current = reel.pending;
    if (!current) return;
    reel.pending = null;
    render(reel);
    reel.win.style.removeProperty('width');
    current.forEach(a => a.cancel());
  }
  // La largeur est posée une seule fois. Le masque et les voisins de la
  // mention se déplacent ensemble, sans étirer les lettres ou leurs icônes.
  function go(reel, key, dir, delay = 0, manual = false, instant = false) {
    if (key === reel.cur) return;
    settle(reel);
    const animate = window.CalqueMotion && !instant && !reduced.matches && visible && !document.hidden;
    if (reel.kind==='team') band.querySelector('.wk-l2 .wk-t').textContent=reel.data.get(key).task;
    const line = reel.el.closest('.wk-l');
    const neighbours = [line.querySelector('.wk-t'), reel.el, line.querySelector('.wk-dot,.wk-suffix')].filter(Boolean);
    const before = animate ? neighbours.map(n => n.getBoundingClientRect()) : null;
    const from = reel.el.getBoundingClientRect().width;
    reel.cur = key;
    reel.el.dataset.key = key;
    reel.el.style.width = reel.data.get(key).width + 'em';
    if (!animate) { render(reel); return; }
    const after = neighbours.map(n => n.getBoundingClientRect());
    const to = reel.el.getBoundingClientRect().width;
    const outgoing = reel.strip.children[1];
    const incoming = item(reel, key, true);
    reel.strip.children[dir > 0 ? 2 : 0].replaceWith(incoming);
    const duration = manual ? 235 : ROLL;
    const anims = CalqueMotion.roll({win:reel.win,strip:reel.strip,outgoing,incoming,before,after,neighbours,from,to,dir,delay,duration,pitch:PITCH})
    reel.pending = anims;
    anims[0].finished.then(() => { if (reel.pending === anims) settle(reel); }, () => {});
  }
  // ----- rotation -----
  const canRun = () => auto() && !focus && visible && !document.hidden;
  function tick() {
    step = (step + 1) % pairs.length;
    const [t, o] = pairs[step];
    go(reels.team, t, 1);
    go(reels.tool, o, 1, STAGGER);
    timer = setTimeout(tick, EVERY);
  }
  function sync() {
    clearTimeout(timer); timer = 0;
    if (!visible || document.hidden) KINDS.forEach(k => settle(reels[k]));
    if (canRun()) timer = setTimeout(tick, EVERY);
  }
  function setPaused(value) {
    userPaused = value;
    if (value) KINDS.forEach(k => settle(reels[k]));
    pause.hidden = reduced.matches;
    pauseLabel.textContent = value ? (FR ? 'Lecture' : 'Play') : 'Pause';
    pause.setAttribute('aria-label', FR
      ? (value ? 'Lancer la rotation des équipes et des outils' : 'Mettre en pause la rotation des équipes et des outils')
      : (value ? 'Play the rotation of teams and tools' : 'Pause the rotation of teams and tools'));
    pauseIcon.className = 'wk-ico wk-ico--' + (value ? 'play' : 'pause');
    KINDS.forEach((k) => { if (!reels[k].pending) render(reels[k]); });
    sync();
  }
  // A change made by the visitor: that reel only, and the rotation stops.
  function choose(reel, key, dir, instant=false) {
    if (!userPaused) setPaused(true);
    go(reel, key === null ? neighbour(reel, dir) : key, dir, 0, true, instant);
    const team = reels.team.data.get(reels.team.cur).label, tool = reels.tool.data.get(reels.tool.cur).label;
    const task = reels.team.data.get(reels.team.cur).task;
    status.textContent = (FR ? 'L’équipe '+team+' ' : 'The '+team+' team ')+task+tool+'.';
  }

  // ----- build -----
  KINDS.forEach((kind, index) => {
    const host = band.querySelector(`.wk-reel[data-reel="${kind}"]`);
    const choices = JSON.parse(host.dataset.choices);
    const data = new Map(choices.map(([key,label,task]) => [key,{label,task}]));
    const reel = { kind, index, el:host, data, keys:[...data.keys()], pending:null, cur:pairs[0][index] };
    reel.btn = el('button', 'wk-pill');
    reel.btn.type = 'button';
    reel.btn.setAttribute('aria-describedby', 'wk-hint-' + kind);
    const win = el('span', 'wk-win');
    reel.strip = el('span', 'wk-strip');
    win.append(reel.strip);
    reel.btn.append(win);
    reel.win = win;
    reels[kind] = reel;
    host.dataset.key = reel.cur;
    host.replaceChildren(reel.btn);
    reel.btn.addEventListener('click', e => choose(reel, null, 1, !e.detail));
    reel.btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      choose(reel, null, e.key === 'ArrowDown' ? 1 : -1, true);
    });
  });
  KINDS.forEach((k) => { render(reels[k]); measure(reels[k]); });
  root.classList.add('wk-on');
  function resize(){
    if(root.hidden)return;
    for(const k of KINDS){settle(reels[k]);measure(reels[k]);}
  }
  new MutationObserver(resize).observe(root,{attributes:true,attributeFilter:['hidden']});
  document.fonts?.ready.then(resize);
  window.addEventListener('resize',resize);

  pause.addEventListener('click', () => setPaused(!userPaused));
  setPaused(false);

  // Reprendre le contexte du hero sur la page Learning.
  const tool=new URLSearchParams(location.search).get('tool')
  if(tool && pairs.some(([,o])=>o===tool)){
    const team={copilot:'finance',claude:'legal',chatgpt:'operations',gemini:'customer-service'}[tool]
    const exact=pairs.findIndex(([t,o])=>t===team&&o===tool)
    step=exact>=0?exact:Math.max(0,pairs.findIndex(([,o])=>o===tool))
    for (const [n,kind] of KINDS.entries()) {
      const reel = reels[kind];
      settle(reel);
      go(reel, pairs[step][n], 1);
    }
    sync();
  }
  // Leave autoplay running when the page scrolls under a stationary mouse.
  band.addEventListener('focusin', (e) => { focus = !pause.contains(e.target); sync(); });
  band.addEventListener('focusout', () => { focus = false; sync(); });
  document.addEventListener('visibilitychange', sync);
  const onMotion = () => {
    if(reduced.matches) for(const key of KINDS){
      settle(reels[key]);
      reels[key].el.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
    setPaused(userPaused);
  };
  if (reduced.addEventListener) reduced.addEventListener('change', onMotion); else reduced.addListener(onMotion);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; sync(); }, { threshold: 0.3 }).observe(band.querySelector('.wk-line'));
  } else { visible = true; sync(); }
})();

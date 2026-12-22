(() => {
  const stage = document.querySelector('#work .study-stage');
  if (!stage) return;
  const tabs = stage.querySelector('.study-tabs');
  const buttons = [...tabs.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  if (!buttons.length || panels.some(panel => !panel)) return;
  let current = -1;

  function select(index, input) {
    if (current === index) return;
    current = index;
    stage.dataset.input = input;
    stage.style.setProperty('--study-index', index);
    buttons.forEach((button, i) => {
      const active = i === index;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      panels[i].toggleAttribute('data-current', active);
      panels[i].inert = !active;
      panels[i].setAttribute('aria-hidden', String(!active));
    });
    if (input !== 'initial') panels[index].querySelectorAll('.study-device').forEach(image => { image.loading = 'eager'; });
  }

  panels.forEach((panel, i) => {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', buttons[i].id);
    // A study may show one or two devices; it is ready when every capture has loaded.
    const images = [...panel.querySelectorAll('.study-device')];
    const message = document.createElement('span');
    message.className = 'study-status';
    message.setAttribute('role', 'status');
    message.hidden = true;
    panel.querySelector('.study-art').append(message);
    const failed = () => {
      panel.dataset.capture = 'error';
      message.textContent = document.documentElement.lang === 'fr' ? 'Capture d’écran indisponible' : 'Screenshot unavailable';
      message.hidden = false;
    };
    const check = () => {
      if (panel.dataset.capture === 'error') return;
      if (images.every(image => image.complete && image.naturalWidth)) { panel.dataset.capture = 'ready'; message.hidden = true; }
    };
    images.forEach(image => {
      image.addEventListener('load', check);
      image.addEventListener('error', failed);
      if (image.complete && image.currentSrc && !image.naturalWidth) failed();
    });
    if (panel.dataset.capture !== 'error') {
      panel.dataset.capture = 'loading';
      check();
    }
  });
  buttons.forEach((button, i) => {
    button.addEventListener('click', event => select(i, event.detail ? 'pointer' : 'keyboard'));
    button.addEventListener('keydown', event => {
      const target = { ArrowRight:(i+1)%buttons.length, ArrowLeft:(i+buttons.length-1)%buttons.length, Home:0, End:buttons.length-1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target, 'keyboard');
      buttons[target].focus();
    });
  });
  function fromHash() {
    const index = panels.findIndex(panel => `#${panel.id}` === location.hash);
    if (index >= 0) select(index, 'keyboard');
    return index;
  }
  if (fromHash() < 0) {
  const app = new URLSearchParams(location.search).get('app')
  const index = panels.findIndex(panel => panel.id === 'study-'+app)
  select(Math.max(0,index),'initial')
 }
  stage.dataset.ready = '';
  tabs.hidden = false;
  addEventListener('hashchange', fromHash);
})();

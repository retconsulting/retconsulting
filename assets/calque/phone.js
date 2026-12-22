/* Enhancements exist only while the matching mobile layout is active. */
(() => {
  const page = document.documentElement.dataset.page;
  const fr = document.documentElement.lang === 'fr';
  const narrow = matchMedia(document.querySelector('link[data-phone]').media);
  const largeType = matchMedia('(max-width:19em)');
  const $ = (s, root=document) => root.querySelector(s);
  function during(query, mount) {
    let dispose;
    function update() {
      if (query.matches) dispose = mount();
      else dispose?.();
    }
    update();
    query.addEventListener('change', update);
  }
  during(largeType, () => {
    const link = $('.commands .black'), menu = $('#navmenu');
    if (!link || !menu || !narrow.matches) return;
    const slot = link.nextSibling, home = link.parentNode;
    menu.append(link);
    return () => home.insertBefore(link, slot);
  });
  const trigger = $('#brief-reference');
  trigger?.addEventListener('click', () => {
    if (!narrow.matches || trigger.getAttribute('aria-expanded') !== 'true') return;
    const panel = $('#subject-panel');
    if (panel.getBoundingClientRect().bottom > innerHeight)
      (innerHeight < 420 ? panel : trigger).scrollIntoView({block:'start',behavior:'instant'});
  });
  if (page === 'learning') {
    const finder = $('#finder'), card = $('.cf-pick', finder);
    const jump = () => {
      const question = $('.cf-step:not([hidden]) .vp-builder-q', card);
      question?.focus({preventScroll:true});
      card.scrollIntoView({block:'start',behavior:'instant'});
    };
    $('.vp-open .vp-actions a').addEventListener('click', e => {
      if (!narrow.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if(location.hash !== '#finder') history.pushState(history.state,'','#finder');
      jump();
    });
    during(narrow, () => {
      const ul = $('.cf-teams',card), mixed = $('[data-value="mixed"]',card);
      ul.before(mixed);
      if(location.hash === '#finder') requestAnimationFrame(jump);
      return () => ul.after(mixed);
    });
  }
  if (page === 'advisory') during(narrow, () => {
    const controls = $('.story-controls');
    const label = document.createElement('span');
    label.className = 'story-label';
    label.setAttribute('aria-hidden','true');
    controls.prepend(label);
    const update = () => label.textContent = $('[data-step][aria-current=true]', controls)?.getAttribute('aria-label') || '';
    const observer = new MutationObserver(update);
    observer.observe(controls,{subtree:true,attributes:true,attributeFilter:['aria-current']});
    update();
    const lists = document.querySelectorAll('.vp-lane-track');
    lists.forEach(steps => steps.dataset.caption = fr ? 'Étapes' : 'Steps');
    return () => {
      observer.disconnect();
      label.remove();
      lists.forEach(steps => delete steps.dataset.caption);
    };
  });
  if (page === 'about') during(narrow, () => {
    const reset = [];
    for (const panel of document.querySelectorAll('#track-record .ab-panel')) {
      const heading = $('h3', panel), detail = $('.ab-role',panel), subject = $('.ab-sector',panel);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mission-toggle';
      button.append(...heading.childNodes);
      heading.append(button);
      detail.id = panel.id+'-detail';
      button.setAttribute('aria-controls',detail.id);
      button.setAttribute('aria-label',button.textContent+' · '+subject.textContent);
      const toggle = open => {
        detail.hidden = !open;
        button.setAttribute('aria-expanded',String(open));
      };
      toggle(location.hash === '#'+panel.id);
      button.onclick = () => toggle(detail.hidden);
      reset.push(() => {
        button.replaceWith(...button.childNodes);
        detail.hidden = false;
        detail.removeAttribute('id');
      });
    }
    return () => reset.forEach(fn => fn());
  });
})();

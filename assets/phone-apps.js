(() => {
  const script = document.currentScript;
  const mobile = matchMedia(document.querySelector('link[data-phone]').media);
  const [app, section] = script.dataset.page.split('/');
  const fr = document.documentElement.lang === 'fr';
  const t = (a,b) => fr ? a : b;
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  let undo = [];
  function make(tag, label='', cls='') {
    const n=document.createElement(tag);
    n.className=cls;
    n.textContent=label;
    undo.push(()=>n.remove());
    return n;
  }
  function links(parent, items, label=t('Sur cette page','On this page')) {
    const nav=make('nav','','phone-index');
    nav.setAttribute('aria-label',label);
    for(const [name,target] of items){
      const a=make('a',name);
      a.href=target;
      nav.append(a);
    }
    parent.after(nav);
    return nav;
  }
  function emdee(){
    if(section){
      const entries=all('footer nav a').filter(a=>a.pathname!==location.pathname && !a.hasAttribute('hreflang') && !a.hasAttribute('lang') && a.pathname.startsWith('/emdee/')).map(a=>[a.textContent.trim(),a.href]);
      if(entries.length) links($('main h1'),entries,t('Documents Emdee','Emdee documents'));
      if(section==='privacy'){
        for(const p of all('article h2:first-of-type ~ p')){
          if(p.compareDocumentPosition($('article h2:nth-of-type(2)')) & Node.DOCUMENT_POSITION_PRECEDING) break;
          p.classList.add('reading-block');
          undo.push(()=>p.classList.remove('reading-block'));
        }
      }
      return;
    }
    const family=$('.family');
    const select=make('div','','phone-devices');
    select.setAttribute('role','group');
    select.setAttribute('aria-label',t('Aperçu par appareil','Preview by device'));
    const devices=[['iPhone','iphone'],['Duo','open'],['iPad','ipad'],['Mac','mac']];
    const views=devices.map(([name,device])=>{
      const shot=$('.family .d-'+device);
      const button=make('button',name);
      button.type='button';
      if(device==='open')button.setAttribute('aria-label','iPhone Duo');
      select.append(button);
      button.onclick=()=>show(shot);
      undo.push(()=>shot.hidden=false);
      return {shot,button};
    });
    function show(active){
      for(const {shot,button} of views){
        shot.hidden=shot!==active;
        button.setAttribute('aria-pressed',String(shot===active));
      }
    }
    family.before(select);
    show(views[0].shot);
  }
  function mount(){
    undo.reverse().forEach(fn=>fn());
    undo=[];
    if(!mobile.matches)return;
    if(app==='emdee') emdee();
    if(app==='dials'){
      if(!section){
        const end=$('.compat-end'), lang=end.lastChild, br=end.querySelector('br');
        if(!br||lang.nodeType!==3||!lang.textContent.trim())return;
        const text=make('p','','phone-language');
        text.append(lang);
        br.hidden=true;
        $('.hero .facts').after(text);
        undo.push(()=>{end.append(lang);br.hidden=false});
      }
      if(section==='privacy')links($('.doc-body > p'),[
        [t('Autorisations','Permissions'),'#permissions'],[t('Photos','Photos'),'#photos'],[t('Avant suppression','Before deleting'),'#deletion']]);
    }
    if(app==='dueday'){
      if(!section)links($('.hero-copy .facts'),[[t('Espaces','Spaces'),'#q-spaces'],[t('Appareils','Devices'),'#q-dev'],[t('Prix','Pricing'),'#q-free']]);
      if(section==='support')links($('.doc-body h2'),[[t('Sauvegarde','Backup'),'#backup'],[t('Rappels','Reminders'),'#reminders'],['Widget','#widget']]);
      if(section==='privacy'){
        const summary=make('details','','phone-contents');
        summary.append(make('summary',t('Sommaire','Contents')));
        $('.doc-body > p').after(summary);
        const nav=links(summary.firstElementChild,all('.doc-body h2').map(el=>[el.textContent,'#'+el.id]));
        nav.addEventListener('click',e=>{if(e.target.closest('a'))summary.open=false});
      }
    }
  }
  mobile.addEventListener('change',mount);
  mount();
})();

/* RET Consulting V18.5 · RET Studio page. The page works without it; this adds motion and process controls. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // French pages: the form values stay English (they are keys); only the words shown are French.
  const FR = document.documentElement.lang === 'fr';
  const t = (en, fr) => FR ? fr : en;

  /* 1 · The rolling platform in the title */
  const reel = $('.sx-reel');
  if (reel && reel.dataset.reel) {
    const items = reel.dataset.reel.split(' ').map(p => { const [k, w] = p.split(':'); return {k, w: w.replace(/_/g, ' ')}; });
    const make = it => { const s = document.createElement('span'); s.className = 'sx-reel-item'; s.innerHTML = `<i class="sx-pico sx-pico--${it.k}" aria-hidden="true"></i><span class="sx-reel-word">${it.w}</span>`; return s; };
    let cur = reel.querySelector('.sx-reel-item'), i = 0, timer = 0, scene = null;
    reel.setAttribute('aria-label', items.map(t => t.w).join(', '));
    reel.setAttribute('role', 'img');
    const end = reel.parentElement, dot = end.querySelector('.sx-dot');
    const widthOf = it => {
      const t = make(it);
      t.style.cssText = 'position:absolute;visibility:hidden';
      reel.append(t);
      const w = Math.ceil(t.getBoundingClientRect().width);
      t.remove();
      return w;
    };
    let widths = [];
    function finish(){
      if(!scene)return;
      const {pending,next}=scene;
      scene=null;
      cur.remove();
      next.classList.remove('sx-reel-out');
      cur=next;
      reel.style.width=widths[i]+'px';
      pending.forEach(a=>a.cancel());
    }
    const fit = () => {
      finish();
      widths = items.map(widthOf);
      reel.style.width = widths[i] + 'px';
      end.style.minWidth = Math.ceil(Math.max(...widths) + (dot ? dot.getBoundingClientRect().width : 0) + 2) + 'px';
    };
    const step = () => {
      if (scene || document.hidden || reduce.matches || reel.matches(':hover') || !widths.length) return;
      const from=widths[i];
      i=(i+1)%items.length;
      if(!i){played=true;stop();}
      const next = make(items[i]), to=widths[i], size=Math.max(from,to);
      next.classList.add('sx-reel-out');
      reel.append(next);
      reel.style.width=size+'px';
      const mask = w => 'inset(0 '+(size-w)+'px 0 0 round .28em)';
      const opts = {duration:415,easing:'cubic-bezier(.42,0,.2,1)',fill:'both'};
      const pending=[
        reel.animate([{clipPath:mask(from)},{clipPath:mask(to)}],opts),
        cur.animate([{translate:'0 0',opacity:1},{translate:'0 -60%',opacity:0}],{...opts,duration:205,easing:'ease-in'}),
        next.animate([{translate:'0 58%',opacity:0},{translate:'0 0',opacity:1}],{...opts,duration:290,delay:125,easing:'cubic-bezier(.16,1,.3,1)'})
      ];
      if(dot)pending.push(dot.animate([{translate:(from-size)+'px 0'},{translate:(to-size)+'px 0'}],opts));
      scene={pending,next};
      pending[0].finished.then(()=>{if(scene?.pending===pending)finish()},()=>{});
    };
    let played=false, seen=false;
    const duo=$('.sx-trio');
    const paused=()=>duo?.hasAttribute('data-paused');
    const stop=()=>{clearInterval(timer);timer=0};
    const sync=()=>{
      if(paused()||!seen||document.hidden||reduce.matches||played){
        stop();
        if(reduce.matches||!seen||document.hidden)finish();
      }else if(!timer)timer=setInterval(step,2400);
    };
    if(duo)new MutationObserver(()=>{
      if(scene)for(const a of scene.pending)if(paused())a.pause();else if(a.playState==='paused')a.play();
      sync();
    }).observe(duo,{attributeFilter:['data-paused']});
    document.fonts?document.fonts.ready.then(fit):fit();
    addEventListener('resize',fit,{passive:true});
    reduce.addEventListener('change',sync);
    new IntersectionObserver(([e])=>{seen=e.isIntersecting;sync()}).observe(reel);
    document.addEventListener('visibilitychange',sync);
  }

  /* 7 · The strip of screens can be stopped */
  const wrap = $('.sx-strip-wrap');
  if (wrap && $('.sx-marquee', wrap)) {
    const foot = document.createElement('div'), b = document.createElement('button');
    foot.className = 'ls-wrap sx-strip-foot';
    b.type = 'button'; b.className = 'sx-pause';
    b.innerHTML = '<i class="sx-pico sx-pico--pause" aria-hidden="true"></i><span class="sx-sr"></span>';
    const hold = h => {
      wrap.classList.toggle('is-held', h); b.setAttribute('aria-pressed', String(h));
      b.firstChild.className = 'sx-pico sx-pico--' + (h ? 'play' : 'pause');
      b.lastChild.textContent = h ? t('Resume screenshot scrolling', 'Reprendre le défilement des captures') : t('Pause screenshot scrolling', 'Suspendre le défilement des captures');
    };
    b.addEventListener('click', () => hold(!wrap.classList.contains('is-held')));
    hold(false); foot.append(b); wrap.after(foot);
    foot.hidden=reduce.matches
    reduce.addEventListener('change',()=>{foot.hidden=reduce.matches})
  }

  /* 8 · Une étape à la fois, dans l’ordre du document. */
  const story = $('.sx-story');
  if(story){
    // Même accélération relative pour la scène, le rail, les coches et la pause finale.
    const speedup=1.3
    const stepRate=1.3*speedup
    story.style.setProperty('--process-rate',String(speedup))
    const steps=$$('.sx-step',story), bar=document.createElement('div')
    bar.className='process-tabs'
    bar.setAttribute('role','tablist')
    bar.setAttribute('aria-label',$('#process h2').textContent)
    const drawings=[
      'M6 4h12v17H6z M9 2h6v4H9z M9 11h6M9 15h4',
      'M3 5h12v14H3z M3 9h12 M17 11h4v10h-8v-2',
      'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
      'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
      'M3 7h7l2 2h9v11H3z M3 7V4h7l2 3h7v2M9 14l2 2 4-4'
    ]
    const tabs=steps.map((step,i)=>{
      const tab=document.createElement('button')
      tab.type='button'
      tab.id='phase-'+i
      step.id='detail-'+i
      tab.setAttribute('role','tab')
      tab.setAttribute('aria-controls',step.id)
      step.setAttribute('role','tabpanel')
      step.setAttribute('aria-labelledby',tab.id)
      step.tabIndex=0
      tab.append($('.sx-step-n',step).textContent,document.createElement('span'))
      tab.lastChild.textContent=$('h3',step).textContent
      tab.insertAdjacentHTML('afterbegin','<i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+drawings[i]+'"/></svg></i>')
      const next=document.createElement('a')
      next.className='process-next'
      next.href=i===4?'?service=studio#contact':'#phase-'+(i+1)
      next.textContent=i===4?t('Describe my project','Décrire mon projet'):t('Next · ','Suite · ')+$('h3',steps[i+1]).textContent
      if(i<4)next.onclick=e=>{e.preventDefault();paused=true;select(i+1);tabs[i+1].focus({preventScroll:true})}
      step.append(next)
      tab.onclick=()=>{paused=true;select(i)}
      tab.onkeydown=e=>{
        const to={ArrowLeft:(i+4)%5,ArrowRight:(i+1)%5,Home:0,End:4}[e.key]
        if(to===undefined)return
        e.preventDefault()
        select(to)
        tabs[to].focus()
      }
      bar.append(tab)
      return tab
    })
    const pause=document.createElement('button')
    pause.className='process-toggle'
    pause.type='button'
    $('#process .studio-heading').append(pause)
    const rail=document.createElement('div')
    rail.className='phase-progress'
    rail.setAttribute('aria-hidden','true')
    bar.append(rail)
    const rings=tabs.map(tab=>{
      $('i',tab).insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="phase-ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg><svg class="phase-check" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12l5 5 9-10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" pathLength="1"/></svg>')
      return $('.phase-ring circle',tab)
    })
    let paused=false,visible=false,tracks=[]
    function sync(){
      pause.hidden=reduce.matches
      pause.setAttribute('aria-label',paused?t('Resume steps','Reprendre les étapes'):t('Pause steps','Suspendre les étapes'))
      pause.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="'+(paused?'M7 5l11 7-11 7z':'M9 5v14M15 5v14')+'"/></svg>'
      const run=visible&&!paused&&!document.hidden&&!reduce.matches
      tracks.forEach(a=>{if(a.playState!=='finished')run?a.play():a.pause()})
    }
    pause.onclick=()=>{paused=!paused;sync()}
    story.addEventListener('focusin',()=>{paused=true;sync()})
    document.addEventListener('visibilitychange',sync)
    reduce.addEventListener('change',()=>select(+story.dataset.active))
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:0.25}).observe(story)
    function select(i){
      tracks.forEach(a=>{a.onfinish=null;a.cancel()})
      tracks=[]
      tabs.forEach(tab=>tab.classList.remove('finished'))
      const dir=i>Number(story.dataset.active)?1:-1
      bar.style.setProperty('--progress',i*20+'%')
      story.dataset.active=i
      tabs.forEach((tab,k)=>{
        tab.tabIndex=i===k?0:-1
        tab.setAttribute('aria-selected',String(k===i))
        tab.classList.toggle('passed',k<i)
        steps[k].hidden=k!==i
        if(k===i&&!reduce.matches&&steps[k].animate){
          steps[k].animate([{opacity:0,translate:dir*14+'px 0'},{opacity:1,translate:'0 0'}],{duration:330/stepRate,easing:'cubic-bezier(.2,.7,.25,1)'})
        }
      })
      if(!reduce.matches){
        const duration=5000/stepRate
        const clock=rings[i].animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration,fill:'both'})
        tracks.push(clock)
        if(i<4)tracks.push(rail.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'both'}))
        clock.onfinish=()=>{
          tabs[i].classList.add('finished')
          const hold=bar.animate([{opacity:1},{opacity:1}],(i===4?1550:420)/stepRate)
          tracks.push(hold)
          hold.onfinish=()=>select((i+1)%5)
          sync()
        }
      }
      sync()
    }
    $('.sx-steps',story).setAttribute('role','presentation')
    story.prepend(bar)
    select(0)
  }

  const dock = $('.sx-dock');
  if (dock) {
    dock.hidden = false;
    const away = new Set();
    const targets = $$('.sx-open, #process, #contact, .rc-footer, .sx-strip-foot')
    const io = new IntersectionObserver(entries=>{
      for (const e of entries) {
        if(e.isIntersecting)away.add(e.target)
        else away.delete(e.target)
      }
      dock.inert = away.size>0
      dock.classList.toggle('is-away',dock.inert)
    },{rootMargin:'0px 0px 78px 0px'})
    targets.forEach(el=>io.observe(el))
  }

  /* Pickers: a hidden radio never pulls the page to itself when its label is clicked */
  document.addEventListener('click', e => {
    const l = e.target.closest('.sx-tab');
    if (!l || !l.htmlFor) return;
    const r = document.getElementById(l.htmlFor);
    if (!r || r.type !== 'radio') return;
    e.preventDefault();
    if (!r.checked) { r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true})); }
    r.focus({preventScroll:true});
  });

  /* Print: every answer */
  addEventListener('beforeprint', () => $$('.sx-qa:not([open])').forEach(d => { d.open = true; d.dataset.printOpened = ''; }));
  addEventListener('afterprint', () => $$('.sx-qa[data-print-opened]').forEach(d => { d.open = false; delete d.dataset.printOpened; }));
})();

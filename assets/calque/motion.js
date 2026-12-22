/* Les textes et les commandes occupent toujours leur place définitive.
   Seuls les objets situés plus bas dans la page sont préparés pour l’entrée. */
(() => {
 const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
 const find=(s,root=document)=>root.querySelector(s)
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const pointer=matchMedia('(hover:hover) and (pointer:fine)')
 const narrow=matchMedia('(max-width:860px)')
 const header=find('.ed-appnav')
 if(header){
  const scroll=()=>header.classList.toggle('stuck',scrollY>3)
  scroll()
  addEventListener('scroll',scroll,{passive:true})
 }
 if(!window.CalqueMotion||!Element.prototype.animate||!window.IntersectionObserver)return
 const ease=getComputedStyle(document.documentElement).getPropertyValue('--cq-ease').trim()||'cubic-bezier(.16,1,.3,1)'
 const effects=CalqueMotion.entrances(document,'.vp-route,.vp-steps li')
 const {move,rise,pressIn,follow,sequence,watch,on,ordinal,stagger,seen,settle,indicators,underline,progress}=effects
 let keyboard=false
 addEventListener('keydown',()=>{keyboard=true},true)
 addEventListener('pointerdown',()=>{keyboard=false},true)
 addEventListener('pointermove',()=>{keyboard=false},{passive:true})
 // Le chiffre et sa barre partagent exactement le même trajet vertical.
 // Sur une ligne mobile seul le bord droit avance, sans déformer le chiffre.
 function formats(){
  const chart=find('.vp-formats')
  if(!chart)return
  const cols=all('.vp-format',chart),bars=all('.vp-format-bar',chart)
  if(narrow.matches){
   cols.forEach((col,i)=>watch(bars[i],bar=>{
    move(bar,{translate:'-100% 0',clipPath:'inset(0 0 0 100%)'},{translate:'0% 0',clipPath:'inset(0)'},0,410+i*85,progress)
    rise(find('.vp-format-hours',col),0,360,6)
   },prepareBar))
  }else if(bars.length){
   // La plus courte colonne donne le point commun de départ.
   watch(bars[0],()=>{
    bars.forEach(bar=>seen.add(bar))
    CalqueMotion.bars(effects,chart,{bar:'.vp-format-bar',value:'.vp-format-hours'})
   },()=>prepareBar(chart))
  }
  function prepareBar(el){
   el.setAttribute('data-chart-ready','')
   return ()=>el.removeAttribute('data-chart-ready')
  }
 }
 function learning(){
  formats()
  on('.vp-builder .vp-line,.vp-builder-steps>li,.vp-builder-steps>div,.vp-builder-pick .vp-builder-q')
  on('.vp-builder-pick .vp-toolpick>li',(node,d)=>{
   follow(node,1,d,380)
   pressIn(find('.vp-tico',node),d+40)
  })
  on('.vp-steps>li',(node,d)=>{
   const at=narrow.matches?0:ordinal(node)*125
   node.style.setProperty('--cq-step',at+'ms')
   node.setAttribute('data-connected','')
   pressIn(find('.vp-dot',node),at,260)
   rise(find('h3',node),at+20,360,6)
   rise(find('p',node),at+48,360,6)
  })
  on('.vp-trainer>.vp-col',(node,d)=>{
   rise(node,d)
   pressIn(find('.vp-person img',node),d+70)
  })
 }
 // Dans chaque carte, le geste illustre ce que le client reçoit.
 function deliverables(){
  const section=find('#roles')
  if(!section)return
  const {enter,mark,reveal,fast,roll}=CalqueMotion.settings()
  const cards=all('.vp-pin',section).filter(card=>find('.vp-glyph',card))
  if(!cards.length)return
  const visible=new Set()
  const loops=new Map()
  const toggle=document.createElement('button')
  toggle.type='button'
  toggle.className='pin-toggle'
  find('.studio-heading',section).append(toggle)
  let paused=false
  const fr=document.documentElement.lang==='fr'
  function control(){
   toggle.hidden=reduced.matches
   toggle.setAttribute('aria-label',paused?
    (fr?'Reprendre les illustrations':'Resume illustrations'):
    (fr?'Suspendre les illustrations':'Pause illustrations'))
   toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="'+(paused?'M7 5l11 7-11 7z':'M9 5v14M15 5v14')+'"/></svg>'
  }
  function stop(card){
   const tracks=loops.get(card)
   if(!tracks)return
   for(const a of tracks){a.onfinish=null;a.cancel()}
   loops.delete(card)
   card.removeAttribute('data-playing')
  }
  const eligible=card=>!reduced.matches&&!document.hidden&&visible.has(card)&&!card.closest('.is-off')
  function sync(){
   for(const card of cards){
    if(!eligible(card))stop(card)
    else if(!paused&&!loops.has(card))play(card)
   }
  }
  function play(card){
   if(paused||!eligible(card))return
   stop(card)
   const tracks=[]
   loops.set(card,tracks)
   card.dataset.playing=''
   // Chaque dessin a sa propre pause de lecture après le geste.
   const rest=card.matches('.vp-pin--h1')?reveal:card.matches('.vp-pin--h3')?enter:card.matches('.vp-pin--end')?fast:0
   const duration=2400+rest
   const svg=find('.vp-glyph',card)
   const cursor=find('.pin-pointer',svg)
   const rows=all('g rect',svg)
   const translate=(x,y)=>'translate('+x+'px,'+y+'px)'
   function animate(node,frames,delay,duration,easing=ease,fill='both'){
    const a=node.animate(frames,{delay,duration,easing,fill})
    tracks.push(a)
    return a
   }
   // Les coordonnées suivent le viewBox de 120 × 44, même sur téléphone.
   const path=[]
   function point(ms,x,y,s=1,opacity=1){
    // Redresser la pointe près du bord inférieur pour dégager la légende.
    const angle=Math.min(0,22-y)*2
    path.push({offset:ms/duration,transform:translate(x,y)+' rotate('+angle+'deg) scale('+s+')',opacity,easing:roll})
   }
   function press(ms,x,y){
    point(ms-95,x,y)
    point(ms,x,y,.76)
    point(ms+fast,x,y)
    animate(find('.pin-pulse',svg),[
     {transform:translate(x,y)+' scale(.25)',opacity:.95},
     {transform:translate(x,y)+' scale(1.35)',opacity:0}
    ],ms,mark,'ease-out','none')
   }
   const ink=getComputedStyle(svg).color
   const originalColor=node=>getComputedStyle(node).color
   if(card.matches('.vp-pin--h1')){
    const [start,arrow,choice,fork,top,bottom]=svg.children
    point(0,0,35,1,0)
    press(320,15,22)
    press(810,50,22)
    press(1280,98,9)
    press(1730,98,34)
    point(2100,114,31,1,0)
    for(const [node,ms] of [[arrow,320],[choice,510],[fork,810],[top,1000],[bottom,1460]]){
     animate(node,[{opacity:.13,transform:translate(-5,0)},{opacity:1,transform:translate(0,0)}],ms,enter)
    }
    for(const [node,ms] of [[start,320],[choice,810],[top,1280],[bottom,1730]]){
     animate(node,[{fill:ink,fillOpacity:.42,stroke:ink},{fill:ink,fillOpacity:0,stroke:originalColor(node)}],ms,reveal)
    }
   }else if(card.matches('.vp-pin--h2')){
    // Le curseur saisit la troisième ligne et la dépose en tête.
    point(0,111,33,1,0)
    point(370,74,23)
    point(490,74,23,.78)
    point(750,83,23,.88)
    point(1340,83,5,.88)
    point(1530,74,5,.78)
    point(1680,74,5)
    point(2100,104,24,1,0)
    animate(rows[0],[
     {transform:translate(0,18),fill:originalColor(rows[0]),offset:0,easing:roll},
     {transform:translate(9,18),fill:ink,offset:.25,easing:roll},
     {transform:translate(9,0),fill:ink,offset:.817,easing:roll},
     {transform:translate(0,0),fill:originalColor(rows[0]),offset:1}
    ],490,1040,'linear')
    for(const row of rows.slice(1,3))animate(row,[{transform:translate(0,-9)},{transform:translate(0,0)}],750,590,roll)
   }else if(card.matches('.vp-pin--h3')){
    // Un clic et un tracé par critère.
    point(0,61,2,1,0)
    all(':scope > path:not(.g-ink)',svg).forEach((tick,i)=>{
     const ms=400+i*590
     press(ms,9,6+16*i)
     animate(tick,[
      {opacity:.12,strokeDasharray:'16 16',strokeDashoffset:16,strokeWidth:3},
      {opacity:1,strokeDasharray:'16 16',strokeDashoffset:0,strokeWidth:1.4}
     ],ms,mark)
    })
    point(2000,53,32,1,0)
   }else{
    // La ligne pointillée sépare les éléments livrés de ceux qui attendent.
    const divider=find('[stroke-dasharray]',svg)
    point(0,119,4,1,0)
    point(420,98,14.5)
    point(560,98,14.5,.76)
    point(1200,98,26.5,.76)
    press(1400,98,26.5)
    point(2050,120,31,1,0)
    animate(divider,[{transform:translate(0,-12),strokeWidth:2.5},{transform:translate(0,0),strokeWidth:1.2}],560,640,roll)
    animate(rows[2],[{transform:translate(0,5),opacity:.2,fill:ink},{transform:translate(0,0),opacity:1,fill:ink}],790,reveal)
    animate(rows[2],[{fill:ink},{fill:originalColor(rows[2])}],1520,reveal,ease,'forwards')
    animate(svg.firstElementChild,[{transform:'scaleY(.62)'},{transform:'scaleY(1)'}],790,reveal)
    rows.slice(0,2).forEach((row,i)=>animate(row,[{fill:ink},{fill:originalColor(row)}],1350+i*85,reveal,ease,'none'))
   }
   // La fin du geste ne relance que cette carte.
   point(duration,120,31,1,0)
   animate(cursor,path,0,duration,'linear').onfinish=()=>{
    if(loops.get(card)!==tracks)return
    stop(card)
    play(card)
   }
  }
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    const card=entry.target.closest('.vp-pin')
    if(entry.intersectionRatio>=.5)visible.add(card)
    else visible.delete(card)
   }
   sync()
  },{rootMargin:'-80px 0px -8px',threshold:.5})
  for(const card of cards){
   const svg=find('.vp-glyph',card)
   svg.insertAdjacentHTML('beforeend',
    '<circle class="pin-pulse" r="9" stroke-width="2"/>'+
    '<g class="pin-pointer"><path transform="translate(-2 -2)" d="M2 2L22 15L12 17L7 25Z" stroke="var(--cq-paper)" stroke-width="2" stroke-linejoin="round" fill="currentColor"/></g>')
   observer.observe(svg)
   card.addEventListener('pointerenter',event=>{
    if(pointer.matches&&event.pointerType!=='touch')play(card)
   })
   card.addEventListener('click',()=>play(card))
  }
  const roles=new MutationObserver(sync)
  for(const lane of all('.vp-lane',section))roles.observe(lane,{attributeFilter:['class']})
  toggle.addEventListener('click',()=>{
   paused=!paused
   for(const tracks of loops.values()){
    for(const a of tracks)if(a.playState!=='finished')paused?a.pause():a.play()
   }
   control()
   sync()
  })
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',()=>{control();sync()})
  control()
 }
 deliverables()
 function advisory(){
  on('.vp-tenet',node=>{
   rise(find('.vp-tenet-claim',node))
   follow(find('.vp-tenet-proof',node),1,80,440)
  })
  on('.vp-swim-stages>li',(node,d)=>{
   pressIn(find('.vp-stage-no',node),d)
   rise(find('h3',node),d+40,360,7)
  })
  on('.vp-lane-track',track=>{
   const lane=track.closest('.vp-lane')
   all('.vp-seg',track).forEach((seg,i)=>follow(seg,-1,stagger(i),420))
   rise(find('.vp-lane-name',lane),0,350,6)
  })
  on('.vp-pin',(node,d)=>rise(node,d,460,9))
  on('.vp-route',node=>node.setAttribute('data-connected',''))
  on('.vp-partner',node=>sequence(node,':scope> *'))
 }
 function home(){
  on('.cx-line,.cx-body,.wk-line,.wk-sub,.wk-actions')
  on('.cx-roles,.wk-list,.study-tabs',el=>sequence(el,':scope> *',(child,d)=>rise(child,d,360,7)))
  on('.study-copy,.vp-case .vp-line,.vp-case .vp-body')
  // Le verre et le téléphone restent solidaires, même pendant le changement d’app.
  on('.study-pair,.study-splash,.study-art--yours',el=>{
   move(el,{translate:'0 14px',opacity:.38},{translate:'0 0',opacity:1},0,490)
  })
  on('.cx-certs li,.ab-seals li',(el,d)=>{
   pressIn(find('.cx-medal',el),d)
   rise(find('.cx-cert-text,b',el),d+40,360,6)
  })
 }
 function studio(){
  on('.sx-scene-art,.sx-scene-copy,.sx-tabs,.sx-builder-intro,.sx-form>fieldset,.sx-qa')
  on('.sx-privacy-head',node=>{
   rise(find('h2',node),70)
   all('svg path',node).forEach((path,i)=>{
    const len=Math.ceil(path.getTotalLength())+1
    move(path,{strokeDasharray:len+' '+len,strokeDashoffset:len},{strokeDasharray:len+' '+len,strokeDashoffset:0},i*235,i?240:440,progress)
   })
  })
  on('.sx-story-frame',node=>{
   rise(node)
   illustrate(find('[data-pane="0"]',node))
  })
  on('.sx-step',(step,d)=>{
   rise(find('.sx-step-n',step),d)
   rise(find('h3',step),d+35)
   rise(find('p',step),d+70)
  })
  on('.sx-step-art',node=>illustrate(node))
  on('.sx-privacy-list li',(el,d)=>{
   pressIn(find('img',el),d)
   rise(find('b',el),d+20)
   rise(find('p',el),d+50)
   rise(find('.text-link',el),d+80)
  })
 }
 function illustrate(node){
  if(!node||reduced.matches)return
  const children=all('.sx-brief-card dl>*,.sx-pane-phones>.sx-dv,.sx-code-pair>*,.sx-store>img,.sx-store li,.sx-kit>li',node)
  children.forEach((el,i)=>rise(el,stagger(i),360,el.matches('.sx-dv')?14:7))
 }
 function other(){
  on('.ab-figs>div,.ab-gains>li,.ab-own>p,.ab-seal-h,.ab-tabs,.ab-panel.is-on,.ab-work:not(.is-live) .ab-panel,.ab-value .vp-line')
  on('.ab-own li',(el,d)=>{
   rise(find('.ab-preview',el),d,460,12)
   pressIn(find('a>img',el),d+60)
   rise(find('a>span',el),d+80,350,6)
  })
  on('.ab-creed blockquote p',p=>rise(p,ordinal(p)*65,460,9))
  on('.rc-section__head,.rc-catband,.rc-deptcard,.ed-document h2,.rc-doc__section,.pg-chapters>section,.ed-specs h2,.ed-facts>span')
  on('.vp-rows>div,.vp-rows>li,.ed-specs .ed-rows>div,.vp-case .vp-facts>div',(el,d)=>{
   rise(el,d,365,6)
  })
 }
 function products(){
  on('.ls-feature-copy',el=>{
   rise(find('h2',el))
   rise(find('p',el),70,420,8)
   rise(find('summary,.cq-btn',el),100,360,7)
  })
  on('.ed-plate>.pg-shot,.ed-windowbar,.ed-windowtitle,.ls-intro,.ls-close>.cq-btn')
  on('.pg-filmstrip',node=>{
   all('.pg-shot',node).forEach((el,i)=>{
    const delay=[0,85,155][i]
    move(find('img',el),{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'},delay,480,progress)
    rise(find('span',el),delay+75,360,5)
   })
  })
  on('.cy-day',day=>{
   sequence(day,'.cy-flagrow,.cy-item',(el,d)=>follow(el,-1,d,410))
   move(find('.cy-ticket',day),{translate:'6% -16px',opacity:.34},{translate:'0 0',opacity:1},215,440)
  })
  on('.cy-key,.ed-tags',node=>sequence(node,':scope>*'))
  on('.pg-md-example',node=>{
   rise(find('.pg-md-switch',node))
   sequence(node,'[id]:not([hidden])>*',rise,75)
  })
  on('.ed-windowbody .ed-rows',rows=>{
   all(':scope>div',rows).forEach((row,i)=>{
    rise(find('dt',row),stagger(i),360,6)
    follow(find('dd',row),1,stagger(i)+40,350)
   })
   rise(find('.pg-total',rows.parentNode),165,420,8)
  })
 }
 function common(){
  on('.studio-heading,.ct-main,.ct-avail-head,.passage-heading',(node,d)=>{
   const title=find('h2,h3',node)||node
   rise(title,d)
   pressIn(find('.cq-mention svg',title),d+100)
   rise(find('p',node),d+55,400,7)
   rise(find(':scope>.text-link',node),d+95,390,5)
  })
  on('.ct-avail-list li',(node,d)=>{
   rise(node,d,360,7)
   follow(find('svg',node),-1,d+80,330)
  })
  on('.rc-footer__grid,.ed-footer>.ls-wrap',footer=>{
   const cols=all(':scope>.footer-identity,:scope>.footer-directory>div',footer)
   const list=cols.length?cols:Array.from(footer.children)
   list.forEach((item,i)=>rise(item,stagger(i),400,8))
  })
 }
 function prepare(){
  effects.reset()
  if(reduced.matches){settle();for(const el of all('[data-connected]'))el.removeAttribute('data-connected');return}
  common()
  if(find('.vp-builder'))learning()
  if(find('.vp-swim'))advisory()
  if(find('.board,[data-demo],.study-pair,.study-splash'))home()
  if(find('.sx-theatre'))studio()
  if(find('.ls-feature'))products()
  other()
 }
 // Les interactions restent disponibles pendant une arrivée. Une nouvelle
 // sélection remplace le geste précédent, y compris si elle est très rapide.
  for(const lane of all('.vp-swim .vp-lane')){
   let selected=lane.classList.contains('is-on')
   new MutationObserver(()=>{
    const on=lane.classList.contains('is-on')
    if(on===selected)return
    selected=on
    if(reduced.matches||keyboard||!on)return
    all('.vp-seg',lane).forEach((el,i)=>follow(el,-1,i*35,205))
    all('.vp-pin',lane).forEach((el,i)=>rise(el,i*35+40,200,5))
   }).observe(lane,{attributeFilter:['class']})
  }
 // L’indicateur se déplace dans le repère du bouton choisi. Sur deux lignes
 // et au clavier, le trait natif prend le relais sans traverser les libellés.
 document.addEventListener('cq-case',e=>{
  const {before,after,instant}=e.detail
  underline(before,after,12,4,instant)
 })
 function tabs(list){
  const buttons=all('button[aria-selected]',list)
  const selected=()=>buttons.findIndex(btn=>btn.getAttribute('aria-selected')==='true')
  let previous=selected()
  if(!buttons.length)return
  new MutationObserver(()=>{
   const index=selected()
   if(index===previous||index<0)return
   const dir=Math.sign(index-previous)
   if(list.matches('.study-tabs'))underline(buttons[previous],buttons[index],0,-2,keyboard)
   previous=index
   const btn=buttons[index],panel=document.getElementById(btn.getAttribute('aria-controls')||btn.dataset.panel)
   if(keyboard||reduced.matches||!panel)return
   if(list.matches('.ab-tabs')){
    follow(find('h3',panel),dir)
    follow(find('.ab-role',panel),dir,35,205)
   }else{
    follow(find('.study-copy',panel),dir,0,220)
    follow(find('.study-art',panel),dir,18,222)
    pressIn(find('img',btn),0,200)
   }
  }).observe(list,{subtree:true,attributeFilter:['aria-selected']})
 }
 for(const list of all('.study-tabs,.ab-tabs'))tabs(list)
 const finder=find('#finder')
 if(finder){
  const panes=all('[data-cf-step]',finder)
  let current=panes.findIndex(p=>!p.hidden)
  new MutationObserver(()=>{
   const next=panes.findIndex(p=>!p.hidden),dir=Math.sign(next-current)
   if(next<0||!dir)return
   current=next
   if(keyboard||reduced.matches)return
   follow(panes[next],dir)
   pressIn(find('.cf-dots [aria-current] b',finder),0,200)
  }).observe(finder,{subtree:true,attributeFilter:['hidden']})
 }
 for(const md of all('.pg-md-example')){
  new MutationObserver(()=>{
   const panel=find('[id]:not([hidden])',md)
   if(keyboard||!panel||reduced.matches)return
   follow(panel,panel.id==='md-page'?-1:1)
  }).observe(md,{subtree:true,attributeFilter:['hidden']})
 }
 const story=find('.sx-story')
 if(story){
  let current=story.dataset.active
  new MutationObserver(()=>{
   const next=story.dataset.active
   if(current===next)return
   current=next
   illustrate(find('[data-pane="'+next+'"]',story))
  }).observe(story,{attributeFilter:['data-active']})
 }
 const rest=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('rest',!entry.isIntersecting)
 })
 for(const node of all('.sx-story,.sx-trio,.sx-marquee,.wk-band'))rest.observe(node)
 reduced.addEventListener('change',()=>{
  for(const item of indicators.values())item.clear()
  prepare()
 })
 narrow.addEventListener('change',()=>{settle();prepare()})
 prepare()
})()

;(() => {
 const photo=document.querySelector('.bio-photo')
 const button=photo?.querySelector('.bio-pause')
 if(!button)return
 const fr=document.documentElement.lang.startsWith('fr')
 button.addEventListener('click',()=>{
   const paused=photo.classList.toggle('paused')
   button.firstElementChild.textContent=paused?'▶':'Ⅱ'
   button.setAttribute('aria-label',paused?(fr?'Reprendre la rotation':'Resume rotation'):(fr?'Suspendre la rotation':'Pause rotation'))
 })
 photo.classList.add('orbit')
})()

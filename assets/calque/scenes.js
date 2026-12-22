/* Scènes finies, rejouables. Les gestes sont calés sur les éléments rendus.
   La couche visuelle ne reçoit aucun clic et disparaît entièrement à la fin. */
(() => {
 if(!window.CalqueMotion||!Element.prototype.animate||!window.IntersectionObserver)return
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const $=(node,s)=>node.querySelector(s),all=(node,s)=>Array.from(node.querySelectorAll(s))
 const ease=getComputedStyle(document.documentElement).getPropertyValue('--cq-ease').trim()||'cubic-bezier(.16,1,.3,1)'
 const {slide}=CalqueMotion.settings()
 const base=new URL('../../',document.currentScript.src)
 const asset=path=>new URL(path,base).href
 const page=document.documentElement.dataset.page
 const {run:compose,span,player,stories,gestures}=CalqueMotion
 const {roadmap,workflow,steps:advisory}=stories
 const options={
  pointer:'.cursor,.pointer',mirror:root=>root.matches('.object.product'),
  inset:img=>img.matches('.product-hero-screen'),align:img=>img.matches('.study-device')?1:.5,
  images:'img.device,img.product-hero-screen,img.study-device,.sx-trio-open>img',
  bars:'.roadmap i',track:'.roadmap',nodes:'.chain>span,.chain>img,.paper-stack div:last-child>.art-tile',
  lines:'.paper-stack>div:first-child i',word:'.high',sketch:'.sketch',tile:'.art-tile',
  arrow:'svg:not(.art-tile svg)'
 }
 const run=(root,story,delay,take)=>compose(root,story,delay,take,options)
 const bind=(area,parts,start)=>player(area,parts,{...options,start,loop:true})
 // Les deux rendus de la même photo permettent de comparer les pellicules
 // sans changer de cadrage. La pellicule retenue alterne à chaque passage.
 function camera(ctx,{part,src,w,h},delay){
  const {root,aim,tween,flash,pulse,take}=ctx
  const side=w/h,box=[3.9,1.9,92.2,96.2]
  const url=film=>asset('dials/assets/img/dev/film-'+film+'-720.webp')
  const film=take%2?'warm':'mono'
  const other=take%2?'mono':'warm'
  const stack=part('window',box)
  stack.style.borderRadius='16% / 7.6%'
  const layer=(path,name='exposure')=>{
   const el=span(stack,name,[0,0,100,100])
   el.style.backgroundImage='url("'+path+'")'
   el.style.backgroundSize=10000/box[2]+'% '+10000/box[3]+'%'
   el.style.backgroundPosition='center'
   return el
  }
  const lens=part('dial',[20.5,50.7,30,30*side],src)
  lens.style.borderRadius='50%'
  const panel=part('target',[78,85,11,4])
  layer(url(other))
  const after=layer(url(film))
  const roller=span(stack,'rollers',[10.7,55.7,77,20.2])
  const strip=span(roller,'film')
  strip.style.backgroundImage='url("'+url(film)+'")'
  const cartridge=part('target',[43,54,13,16])
  const focus=part('focus',[52,26,22,22*side])
  const button=part('button',[41,82.8,18,18*side])
  const light=span(stack,'flash',[0,0,100,100])
  light.style.background='#fff'
  // Le tirage en papier vient de la photographie réellement affichée.
  const print=part('print',[10,25,80,80*.72*side],asset('dials/assets/img/print-'+film+'.webp'),[0,0,100,100])
  gestures.shutter(ctx,{lens,panel,stack,after,roller,strip,cartridge,focus,button,light,print,needle:$(root,'.needle')},delay)
 }
 function tabletCamera({tween,flash,pulse},{part,w,h}){
  const side=w/h
  const box=[2.3,3.3,95.4,93.4]
  const view=part('window',box,asset('dials/assets/img/dev/hero-open-760.webp'))
  view.style.borderRadius='5.5% / 8%'
  flash(view,560,3270)
  const lens=part('focus',[56,35,10,10*side])
  flash(lens,1430,990)
  tween(lens,[{scale:'1.29'},{scale:'.98',offset:.69},{scale:'1'}],1430,440)
  const button=part('button',[87,44.5,8,8*side])
  flash(button,2430,500)
  pulse(button,2490)
  const light=span(view,'flash',[0,0,100,100])
  light.style.background='white'
  tween(light,[{opacity:0},{opacity:.32,offset:.2},{opacity:0}],2540,340,'ease-out')
  const photo=part('print',[55,22,30,30*.72*side],asset('dials/assets/img/print-gold.webp'),[0,0,100,100])
  tween(photo,[{opacity:0,transform:'translate(-4%,12%) scale(.95)'},{opacity:1,transform:'rotate(-3deg)',offset:.25},{opacity:1,transform:'rotate(-3deg)',offset:.7},{opacity:0,transform:'translate(2%,6%) scale(.96)'}],2660,1320,'ease-in-out')
 }
 function caly(ctx,{part,src,w,h},small){
  const {root,aim,tween,flash,pulse}=ctx
  if(small){
   const tasks=part('window',[3.5,2.5,93,95],asset('caly/assets/img/dev/duo-closed-tasks-380.webp'))
   tasks.style.borderRadius='9% / 6%'
   flash(tasks,580,2390)
   return
  }
  // Une tâche du volet de droite est déposée dans le créneau de 16 heures.
  const ticket=part('task',[81,39.6,14.7,5.5],src)
  const ghost=part('dim',[81,39.6,14.7,5.5])
  ticket.before(ghost)
  flash(ghost,500,2660,.8)
  const slot=part('guide-slot',[26,76.1,52,5.2])
  ticket.before(slot)
  flash(slot,760,860)
  const row=part('task',[26,76.1,52,5.2])
  const label=part('task-label',[26,76.1,14.7,5.2],src,[81,39.6,14.7,5.2])
  flash(label,1580,1040)
  gestures.drag(ctx,{ticket,slot,row})
  const toggle=part('target',[78,9,7,7])
  aim(toggle,2310)
  const week=part('window',[2.7,3.6,94.6,92.8],asset('caly/assets/img/dev/week-ipad-900.webp'))
  week.style.borderRadius='2.3% / 3.2%'
  flash(week,2310,1370)
  pulse($(root,'.ticket'),1470)
 }
 function dueday(ctx,{part,src},phone){
  const {root,aim,tween,flash,pulse}=ctx
  const modern=src.includes('2070')
  if(modern){
   // La même échéance est déjà ouverte sur les deux appareils.
   const at=phone?1100:410
   const tile=phone?[56.5,58.2,11.8,6.6]:[73,82.4,4.7,9]
   const summary=phone?[5.4,28.6,89.3,10.8]:[52.8,41.8,35.8,15.2]
   const date=part('date',tile)
   const bill=part('note',summary,src)
   bill.style.borderRadius='7% / 19%'
   flash(date,at,1120)
   pulse(date,at,1.06)
   flash(bill,at+330,1360)
   tween(bill,[{scale:'1'},{scale:'1.045',offset:.27},{scale:'1.045',offset:.68},{scale:'1'}],at+330,1350,'ease-in-out')
   if(phone){
    const summary=part('window',[3.65,2.1,92.7,95.8],asset('assets/v17/studio/dueday-iphone-analyse-400.webp'),[0,0,100,100])
    summary.style.borderRadius='13% / 6%'
    flash(summary,2500,2560)
    const island=part('island',[39.5,3.8,21,3.3],src)
    flash(island,2490,2590)
    const circle=part('tap',[39,66,21,10])
    flash(circle,3190,810)
    tween(circle,[{scale:'.95'},{scale:'1.19'}],3190,810)
   }
   return
  }
  const cards=[[78,45,4.2,9],[54.1,55.2,4.5,9]]
  cards.forEach((box,i)=>{
   const at=540+1410*i
   const date=part('date',box)
   aim(date,at)
   const source=[4.4+i*21.2,64.4,20,19.5]
   const dest=[i?51:62,i?27:16,28,27.3]
   const popup=part('note',dest,src,source)
   popup.style.borderRadius='10% / 14%'
   popup.style.transformOrigin=i?'20% 100%':'70% 100%'
   gestures.detail(ctx,{date,popup},at)
  })
  const sector=$(root,'.sector')
  if(sector)tween(sector,[-90,-12,-90].map(angle=>({transformOrigin:'40px 40px',transform:'rotate('+angle+'deg)'})),540,2280,'ease-in-out')
 }
 function emdee(ctx,{part,w,h},ipad){
  const {root,aim,tween,flash,pulse}=ctx
  const delay=ipad?880:0
  const lines=ipad?[[36,49,42,3],[36,54,32,3]]:[[32,53.2,35,2.5],[32,56,9,2]]
  gestures.select(ctx,lines.map(box=>part('highlight',box)),delay,!ipad)
  if(ipad){
   // La case cochée dans l’éditeur se retrouve à la même ligne sur la tablette.
   const check=part('check',[31.1,51.25,2.4,1.9])
   check.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M4 10l4 4 8-8"/></svg>'
   flash(check,2660,1730)
   pulse(check,2660,1.08)
   const line=part('highlight',[34,51,26,2.1])
   flash(line,2710,1400)
   tween(line,[{transform:'scaleX(.05)'},{transform:'scaleX(1)'}],2710,550)
   return
  }
  const edit=part('target',[84,7,6,2])
  aim(edit,1550)
  const editor=part('window',[10.2,6.65,79.55,81.7],asset('assets/v17/studio/emdee-mac-edit-1000.webp'),[0,0,100,100])
  flash(editor,1550,3100)
  const change=part('target',[11.9,42,3,3])
  aim(change,2470)
  const tick=part('check',[51.9,58.4,1.25,2])
  tick.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.7"><path d="M4 10l4 4 8-8"/></svg>'
  flash(tick,2500,1960)
  pulse(tick,2500,1.08)
  const insertion=part('caret',[19.4,43.2,.36,2.7])
  tween(insertion,[0,1,1,0,0,1,1,0,0,1,1,0].map(opacity=>({opacity})),1890,1300,'linear')
  const result=part('highlight',[53.5,58.2,17,2.8])
  flash(result,2510,1600)
  tween(result,[{transform:'scaleX(.02)'},{transform:'scaleX(1)'}],2510,515)
  pulse($(root,'.instrument>svg'),1600)
 }
 // Les cadres de Studio sont en CSS. Chaque transition reste à l’intérieur du verre.
 function studioScreen(ctx,img){
  const {overlay,tween,flash}=ctx
  const mac=img.closest('.sx-trio-mac'),tablet=img.closest('.sx-trio-pad')
  const clip=overlay(img.parentNode,'window')
  Object.assign(clip.style,{
   left:img.offsetLeft+'px',top:img.offsetTop+'px',width:img.clientWidth+'px',height:img.clientHeight+'px',
   borderRadius:getComputedStyle(img).borderRadius
  })
  const at=mac?540:tablet?3020:3770
  const name=mac?'emdee-mac-dark-1000':tablet?'dueday-ipad-insights-700':'dueday-iphone-analyse-400'
  const tap=span(clip,'tap',mac?[88,1,7,10]:tablet?[81,6,9,6.8]:[65,90,10,5])
  const swap=span(clip,'pane',[0,0,100,100])
  swap.style.backgroundImage='url("'+asset('assets/v17/studio/'+name+'.webp')+'")'
  gestures.swap(ctx,{tap,swap},at,mac?'fade':tablet?'x':'y')
 }
 function devices(ctx){
  const {root,screen}=ctx
  if(root.matches('.sx-trio')){
   for(const img of all(root,'.sx-dv-b img'))if(img.clientWidth)studioScreen(ctx,img)
  }
  const imgs=all(root,'img.device,img.product-hero-screen,img.study-device,.sx-trio-open>img')
  for(const img of imgs){
   if(!img.naturalWidth||!img.clientWidth)continue
   const src=img.src
   const front=img.matches('.study-device--front,.study-splash-phone')
   if(src.includes('/dials/')){
    if(src.includes('hero-open'))tabletCamera(ctx,screen(img))
    else camera(ctx,screen(img),front?640:0)
   }
   if(src.includes('/caly/'))caly(ctx,screen(img),front)
   if(src.includes('/dueday/'))dueday(ctx,screen(img),front)
   if(src.includes('/emdee/'))emdee(ctx,screen(img),front)
  }
 }
 // Dans les fiches, une seule courte lecture d’un détail de la capture.
 // Les découpes proviennent de l’image déjà chargée et disparaissent au repos.
 function detail(ctx){
  const {root,screen,tween,flash,pulse}=ctx
  const img=$(root,'img')
  const {part,src,w,h}=screen(img)
  const name=img.src.split('/').pop()
  if(name.startsWith('dial-shutter-')){
   const wheel=part('wheel',[21.2,50.9,27.2,27.2*w/h],src)
   wheel.style.borderRadius='50%'
   flash(wheel,100,1240)
   tween(wheel,[
    {rotate:'0deg',easing:slide},
    {rotate:'-55deg',offset:.47,easing:slide},
    {rotate:'0deg'}
   ],180,1000,'linear')
   const setting=part('adjust',[7.9,10.4,15.2,7.8])
   flash(setting,530,880,.84)
  }
  if(name.startsWith('day-ipadp-')){
   const slot=[36.55,68.4,20.44,7.13]
   const space=part('landing',slot)
   const card=part('piece',slot,src)
   const dx=-.259*w,dy=-.02*h
   tween(space,[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.89},{opacity:0}],0,1200,'linear')
   tween(card,[
    {opacity:0,translate:dx+'px '+dy+'px',scale:'.91',easing:ease},
    {opacity:1,translate:dx+'px '+dy+'px',scale:'1',offset:.19,easing:slide},
    {opacity:1,translate:'0px 0px',scale:'1',offset:.83},
    {opacity:1,translate:'0px 0px',scale:'1'}
   ],120,1080,'linear')
   tween(card,[{transform:'none'},{transform:'translateY(-46%) scale(1.038)',offset:.4},{transform:'none'}],325,691,'ease-in-out')
  }
  if(name.startsWith('iphone-calendar-')){
   const date=part('selected',[32.1,63.15,11.3,7.15],src)
   const due=part('receipt',[6.1,31.25,87.8,11.9],src)
   flash(date,140,740)
   pulse(date,250,1.14)
   flash(due,555,1000)
   tween(due,[{scale:'1'},{scale:'1.036',offset:.26},{scale:'1.036',offset:.72},{scale:'1'}],560,870,'ease-in-out')
  }
  if(name.startsWith('suivi-iphone-')){
   // Date, heure et personne dans le texte original. Les lettres restent intactes.
   const mentions=[[27.2,32.4,54.1,3.2],[8.6,36.2,21.5,3.2],[40.4,36.2,23.5,3.2]]
   for(const [i,box] of mentions.entries()){
    const mark=part('word-detail',box,src)
    flash(mark,160+i*290,810)
    tween(mark,[{translate:'0 0'},{translate:'0 -13%',offset:.33},{translate:'0 -13%',offset:.65},{translate:'0 0'}],160+i*290,810,'ease-in-out')
   }
  }
 }
 const samples=new Map()
 function endSample(root){
  const film=samples.get(root)
  samples.delete(root)
  detailsOutside.unobserve(root)
  film?.clear()
  root.removeAttribute('data-detail')
 }
 function cancelSamples(){
  for(const root of samples.keys())endSample(root)
 }
 const showDetail=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const el=entry.target
   if(!entry.isIntersecting)continue
   if(entry.intersectionRatio<.46||reduced.matches||document.hidden||samples.has(el))continue
   showDetail.unobserve(el)
   const img=$(el,'img')
   const start=()=>{
    if(!img.naturalWidth||!img.clientWidth||el.matches(':focus-within')||document.hidden||reduced.matches)return
    const box=el.getBoundingClientRect()
    if(box.bottom<=0||box.top>=innerHeight)return
    el.setAttribute('data-detail','')
    const film=run(el,detail,0,0)
    samples.set(el,film)
    const done=()=>{if(samples.get(el)===film)endSample(el)}
    Promise.all(film.tracks.map(a=>a.finished)).then(done,done)
   }
   if(img.complete)start()
   else img.addEventListener('load',start,{once:true})
   el.addEventListener('pointerdown',()=>endSample(el),{once:true})
   el.addEventListener('focusin',()=>endSample(el),{once:true})
   detailsOutside.observe(el)
  }
 },{threshold:[0,.46]})
 const detailsOutside=new IntersectionObserver(entries=>{
  for(const e of entries)if(!e.isIntersecting)endSample(e.target)
 })
 for(const img of all(document,'.product-plate>.pg-shot img')){
  if(/\/(dial-shutter-|day-ipadp-|iphone-calendar-|suivi-iphone-)/.test(img.src))showDetail.observe(img.parentNode)
 }
 // Les quatre exemples gardent la géométrie des captures d’origine.
 // Aucune commande simulée ne se superpose aux liens de navigation.
 function closeUp(ctx,img,key){
  const view=ctx.screen(img)
  const {part,src,w,h}=view
  const {tween,flash,aim,pulse}=ctx
  if(key==='dials'){
   camera({...ctx,take:Math.floor(ctx.take/4)},view,0)
   return
  }
  function panel(path,crop,radius){
   const el=part('window',crop,asset(path),[0,0,100,100])
   el.style.borderRadius=radius
   return el
  }
  const tap=box=>part('tap',box)
  if(key==='dueday'){
   // Le 13 correspond à l’échéance déjà visible au-dessus du calendrier.
   const day=part('date',[56,58.4,12.7,6.5])
   const payment=part('note',[5.3,28.5,89.3,10.9],src)
   aim(day,450)
   gestures.detail(ctx,{date:day,popup:payment},450)
   const button=tap([65,90.2,12,5.8])
   const summary=panel('assets/v17/studio/dueday-iphone-analyse-400.webp',[3.65,2.1,92.7,95.8],'13% / 6%')
   const island=part('island',[39.2,3.55,21.6,3.85])
   aim(button,1780)
   gestures.swap(ctx,{tap:button,swap:summary},1780,'y')
   flash(island,1815,2370)
   const graph=tap([40,65.6,20,20*w/h])
   aim(graph,2770)
   flash(graph,2730,880)
   tween(graph,[{scale:'.78'},{scale:'1.36'}],2750,800)
   return
  }
  if(key==='emdee'){
   // La note reste en lecture sur iPhone.
   for(const [i,y] of [83.72,87.36].entries()){
    const at=610+i*1360
    const box=[7.3,y,4.7,4.7*w/h]
    const checked=part('tick',box,src,[7.3,80.1,4.7,4.7*w/h])
    aim(tap(box),at)
    pulse(checked,at,1.15)
    flash(checked,at,4040-at)
   }
   return
  }
  if(key==='caly'){
   // Le panneau des tâches se glisse dans le verre du téléphone plié.
   const tile=tap([7.4,23.1,14.8,14.8*w/h])
   const list=part('window',[3.35,2.4,93.3,95.2],asset('caly/assets/img/dev/duo-closed-tasks-380.webp'))
   list.style.borderRadius='10% / 7%'
   const row=part('caly-task',[7.45,51.4,69.2,8.35],asset('caly/assets/img/dev/duo-closed-tasks-380.webp'))
   aim(tile,580)
   gestures.swap(ctx,{tap:tile,swap:list},580,'x')
   aim(row,1620,true,-w*.29,0)
   flash(row,1510,1720)
   tween(row,[{scale:'1'},{scale:'1.048',offset:.27},{scale:'1.048',offset:.72},{scale:'1'}],1530,1530,'ease-in-out')
   const selected=part('caly-selected',[9.9,54,4.6,4.6*w/h])
   selected.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8 3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.25"/></svg>'
   flash(selected,1640,1390)
   pulse(selected,1640)
  }
 }
 function showcase(board){
  const fr=document.documentElement.lang.startsWith('fr')
  const studio=$(board,'.product'),learning=$(board,'.lesson')
  const phone=$(studio,'.thing'),picture=$(phone,'img.device'),apps=all(phone,'img.app')
  const course=$(learning,'.lessonpaper b'),symbol=$(learning,'.chain>img')
  if(!picture||apps.length!==3||!course||!symbol)return
  const variants=[
   ['dials','Dials',picture.src,'copilot',null,null],
   ['dueday','dueday',asset('dueday/assets/img/dev/hero-iphone-2070-en-400.webp'),'claude',
    ['Lire un contrat','avec Claude'],['Read a contract','with Claude']],
   ['emdee','Emdee',asset('emdee/assets/img/dev/hero-iphone-360.webp'),'chatgpt',
    ['Dicter une note','à ChatGPT'],['Dictate notes','to ChatGPT']],
   ['caly','Caly',asset('caly/assets/img/dev/duo-closed-home-380.webp'),'gemini',
    ['Résumer un fil','avec Gemini'],['Sum up emails','with Gemini']]
  ]
  const screens=[],titles=[],logos=[]
  function frame(name,tag='span'){
   const el=document.createElement(tag)
   el.setAttribute('data-cq-frame','')
   el.className=name
   return el
  }
  const icon=document.createElement('span')
  icon.className='tool-logo'
  symbol.replaceWith(icon)
  const badgePaths=[asset('assets/calque/app-icons/dials-180.png'),...apps.map(n=>n.src)]
  for(const [index,[key,label,file,tool,french,english]] of variants.entries()){
   const view=frame('studio-example')
   view.dataset.app=key
   view.dataset.cqLabel=label
   const img=picture.cloneNode(false)
   img.src=file
   img.removeAttribute('width')
   img.removeAttribute('height')
   view.append(img)
   for(const [i,badge] of apps.entries()){
    const item=badge.cloneNode(false)
    // Seule l’icône qui cède sa place à l’écran en cours est remplacée.
    item.src=badgePaths[i+1===index?0:i+1]
    view.append(item)
   }
   screens.push(view)
   const text=frame('course-title')
   text.dataset.tool=tool
   if(!index)text.append(...course.childNodes)
   else{
    const [main,suffix]=fr?french:english
    const line=document.createElement('span'),high=document.createElement('span')
    line.textContent=main
    high.className='high'
    high.textContent=suffix
    text.append(line,' ',document.createElement('br'),high)
   }
   text.dataset.cqLabel=text.textContent.trim().replace(/\s+/g,' ')
   titles.push(text)
   const mark=symbol.cloneNode(false)
   mark.setAttribute('data-cq-frame','')
   mark.dataset.tool=tool
   if(index)mark.src=asset('assets/v17/icons/tool-'+tool+'.svg')
   logos.push(mark)
  }
  phone.replaceChildren(...screens)
  course.replaceChildren(...titles)
  icon.append(...logos)
  // Un clic qui tombe pendant l’échange mène à ce qui est effectivement
  // visible. L’ancre native et les clics d’ouverture dans un onglet restent libres.
  const dominant=frames=>frames.reduce((a,b)=>+getComputedStyle(b).opacity>+getComputedStyle(a).opacity?b:a)
  const lesson=$(learning,'.thing')
  function target(link,key,value){
   if(!value)return
   const url=new URL(link.href)
   url.searchParams.set(key,value)
   link.href=url.href
  }
  for(const event of ['click','auxclick','contextmenu']){
   phone.addEventListener(event,()=>target(phone,'app',dominant(screens).dataset.app))
   lesson.addEventListener(event,()=>target(lesson,'tool',dominant(titles).dataset.tool))
  }
  const setApp=i=>{
   board.dataset.app=variants[i][0]
   phone.setAttribute('aria-description',variants[i][1])
   target(phone,'app',variants[i][0])
  }
  const setTool=i=>{
   board.dataset.tool=variants[i][3]
   target(lesson,'tool',variants[i][3])
  }
  // Un seul emplacement échange son contenu avec le centre. Les deux autres
  // icônes restent immobiles, même quand Caly change le format de l’écran.
  const slotFor=(from,to)=>{
   const source=all(screens[from],'.app'),dest=all(screens[to],'.app')
   const slot=source.findIndex(img=>img.src===badgePaths[to])
   if(slot<0)return -1
   dest.forEach((img,j)=>{
    const src=j===slot?badgePaths[from]:source[j].src
    if(img.src!==src)img.src=src
   })
   return slot
  }
  function exchange({overlay,tween},from,to,at,ms){
   if(from===to||from<0)return
   const slot=slotFor(from,to)
   if(slot<0)return
   const old=screens[from],next=screens[to]
   const badge=all(old,'.app')[slot],destination=all(next,'.app')[slot]
   const departing=$(old,'.device'),arriving=$(next,'.device')
   const bounds=phone.getBoundingClientRect()
   const box=el=>{
    const r=el.getBoundingClientRect()
    return {x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top,w:r.width,h:r.height}
   }
   const small=box(badge)
   if(!small.w)return
   const gate=[{opacity:0},{opacity:1,offset:.001},{opacity:1,offset:.999},{opacity:0}]
   const layer=overlay(phone,'app-exchange')
   tween(layer,gate,at,ms,'linear')
   for(const node of [badge,destination,departing,arriving])
    tween(node,gate.map(k=>({...k,opacity:1-k.opacity})),at,ms,'linear')
   // Deux arcs opposés. Les captures gardent leurs proportions, le masque
   // carré se referme à mesure que le téléphone rejoint son icône.
   function travel(device,icon,opening){
    const full=box(device),dx=full.x-small.x,dy=full.y-small.y
    const length=Math.hypot(dx,dy)||1
    const bend=Math.min(length*.29,full.w*.32)*(opening?1:-1)
    const keys=[],crop=[],fade=[]
    for(let i=0;i<=36;i++){
     const t=i/36,phase=opening?t:1-t
     const v=phase*phase*(3-2*phase)
     const q=Math.min(1,Math.max(0,(v-.07)/.86)),u=q*q*(3-2*q)
     const arc=4*u*(1-u)*bend
     const x=small.x+dx*u-dy/length*arc,y=small.y+dy*u+dx/length*arc
     const progress=Math.max(0,(v-.46)/.54)
     const scale=small.w/full.w+(1-small.w/full.w)*progress
     const inset=Math.max(0,1-progress*3)*(full.h-full.w)/2
     const radius=full.w*.23*Math.max(0,1-progress*3)
     keys.push({transform:'translate3d('+x+'px,'+y+'px,0) scale('+scale+')'})
     crop.push({clipPath:'inset('+inset+'px 0 round '+radius+'px)'})
     fade.push({opacity:Math.min(1,Math.max(0,(progress-.05)/.21))})
    }
    const carrier=span(layer,'app-carrier'),tile=span(carrier,'app-tile'),screen=span(carrier,'app-face')
    Object.assign(carrier.style,{width:full.w+'px',height:full.h+'px',left:-full.w/2+'px',top:-full.h/2+'px'})
    tile.style.backgroundImage='url("'+icon+'")'
    screen.style.backgroundImage='url("'+device.src+'")'
    tween(carrier,keys,at,ms,'linear')
    tween(screen,crop,at,ms,'linear')
    tween(screen,fade,at,ms,'linear')
    tween(tile,fade.map(k=>({opacity:Math.min(1,2-2*k.opacity)})),at,ms,'linear')
   }
   travel(departing,badgePaths[from],false)
   travel(arriving,badgePaths[to],true)
  }
  let manual=null
  function clearManual(){manual?.clear();manual=null}
  board.addEventListener('click',event=>{
   if(!event.target.closest('.cq-next'))return
   clearManual()
   const from=screens.findIndex(el=>el.hasAttribute('data-cq-current')),to=(from+1)%screens.length
   if(from<0)return
   if(reduced.matches||board.hasAttribute('data-paused')){slotFor(from,to);return}
   const film=run(phone,ctx=>exchange(ctx,from,to,0,510),0,0)
   manual=film
   film.tracks[0]?.finished.then(()=>{if(manual===film)clearManual()},()=>{})
  },true)
  new MutationObserver(()=>{if(board.hasAttribute('data-paused'))clearManual()}).observe(board,{attributeFilter:['data-paused']})
  reduced.addEventListener('change',clearManual)
  addEventListener('resize',clearManual)
  document.addEventListener('visibilitychange',clearManual)
  const switchPhone=ctx=>{
   const from=screens.findIndex(el=>el.hasAttribute('data-cq-current'))
   exchange(ctx,from,ctx.config.index,1740,720)
  }
  const rotation=[
   {frames:screens,at:2100,duration:1,onChange:setApp},
   {frames:titles,at:5070,duration:325,mode:'replace',offset:5,onChange:setTool},
   {frames:logos,at:5070,duration:325,mode:'replace'}
  ]
  // Ne privilégier aucun produit lors de la première visite. Cette valeur
  // est lue une seule fois et ne demande ni identifiant ni stockage.
  const initial=Math.floor(Date.now()/12000)%variants.length
  const showScreen=ctx=>{
   const view=screens[ctx.config.index],img=$(view,'img.device')
   if(img.naturalWidth&&img.clientWidth)closeUp(ctx,img,view.dataset.app)
  }
  // La liste utilise le lecteur du hero pour partager sa pause et sa visibilité.
  function delivery({root,tween,slide,aim}){
   const list=$(root,'.delivery ol'),rows=all(list,'li')
   const pitch=rows[0].getBoundingClientRect().height
   const visible=Math.round(list.clientHeight/pitch)
   const step=1480,finish=step*rows.length+1240
   const moves=[{transform:'translateY(0)',offset:0}]
   for(const [i,row] of rows.entries()){
    const start=i*step+340,end=start+930
    const shift=Math.min(rows.length-visible,Math.max(0,i-visible+2))
    aim($(row,'svg'),start,true,0,-shift*pitch)
    const arc=$(row,'.spin'),tick=$(row,'.tick'),seal=$(row,'.seal')
    const ink='var(--cq-ink)',muted='var(--cq-muted)'
    tween(row,[{color:muted},{color:ink,offset:.12},{color:ink,offset:.86},{color:muted}],start,step,'linear')
    const remaining=finish-start
    const reset=(finish-400-start)/remaining
    tween($(row,'.pending'),[{opacity:1},{opacity:.2,offset:160/remaining},{opacity:.2,offset:870/remaining},{opacity:0,offset:970/remaining},{opacity:0,offset:reset},{opacity:1}],start,remaining,'linear')
    tween(arc,[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.91},{opacity:0}],start,970,'linear')
    tween(arc,[{transform:'rotate(-85deg)'},{transform:'rotate(455deg)'}],start,970,'linear')
    tween(arc,[{strokeDasharray:'10 44'},{strokeDasharray:'38 16'},{strokeDasharray:'10 44'},{strokeDasharray:'54 0'}],start,950,'ease-in-out')
    const span=finish-end
    tween(seal,[{opacity:0,scale:'.72'},{opacity:1,scale:'1.08',offset:165/span},{opacity:1,scale:'1',offset:265/span},{opacity:1,scale:'1',offset:1-400/span},{opacity:0,scale:'.85'}],end,span,'linear')
    tween(tick,[{opacity:0,strokeDashoffset:1},{opacity:1,strokeDashoffset:.98,offset:96/span,easing:'ease-out'},{opacity:1,strokeDashoffset:0,offset:310/span},{opacity:1,strokeDashoffset:0,offset:1-400/span},{opacity:0,strokeDashoffset:0}],end,span,'linear')
    if(i>=visible-1&&i<rows.length-1){
     const n=i-visible+2
     moves.push({transform:'translateY('+(-(n-1)*pitch)+'px)',offset:(start-540)/finish,easing:slide},
      {transform:'translateY('+(-n*pitch)+'px)',offset:(start-85)/finish})
    }
   }
   if(moves.length>1){
    // Revenir en haut pendant le fondu, jamais en remontant les étapes en marche arrière.
    moves.push({...moves.at(-1),offset:(finish-200)/finish},{transform:'translateY(0)',offset:(finish-199)/finish})
    tween(list,moves,0,finish,'linear')
    tween(list,[{opacity:1},{opacity:0,offset:.49},{opacity:0,offset:.51},{opacity:1}],finish-400,400,'linear')
   }
  }
  const showLesson=ctx=>{
   const ms=t=>t*1.52
   workflow({...ctx,
    tween:(el,k,t,d,e)=>ctx.tween(el,k,ms(t),ms(d),e),
    aim:(el,t,...a)=>ctx.aim(el,ms(t),...a),
    pulse:(el,t,...a)=>ctx.pulse(el,ms(t),...a),
    flash:(el,t,d,...a)=>ctx.flash(el,ms(t),ms(d),...a),
    config:{...options,nodes:'.chain>span',word:'.course-title[data-tool="'+variants[ctx.config.index][3]+'"] .high'}})
  }
  player(board,[[$(board,'.brief'),delivery,0],[studio,showScreen,2590],[phone,switchPhone,0],[learning,showLesson,6280]],{
   ...options,loop:true,rotation,initial,rest:600,start:450,rate:1,images:'.studio-example img,.chain img',
   labels:{next:fr?'Exemple suivant':'Next example'}
  })
 }
 const board=$(document,'.board')
 if(board)showcase(board)
 for(const area of all(document,'.product-stage,.sx-trio,.study-pair,.study-splash')){
  bind(area,[[area,devices,0]],area.matches('.study-pair')?720:1310)
 }
 const art=$(document,'.artboard')
 function learningTools(area){
  const buttons=all(area,'.tool-list button')
  const sources=all(area,'.flow-source .flow-example')
  const results=all(area,'.flow-result .flow-example')
  if(!buttons.length)return
  let next=0
  function select(index){
   buttons.forEach((button,i)=>{
    button.setAttribute('aria-pressed',String(i===index))
    sources[i].hidden=results[i].hidden=i!==index
   })
  }
  function toolFlow({root,aim,pulse,tween}){
   const index=next
   next=(index+1)%buttons.length
   select(index)
   const item=buttons[index],input=$(sources[index],'svg'),result=$(results[index],'svg')
   // Le curseur suit la tâche. Les flèches se tracent au passage du document.
   aim(input,410,true,6,5)
   pulse(input,410,1.055)
   aim(item,1230,true,item.clientWidth*.33,0)
   pulse($(item,'img'),1230,1.14)
   aim(result,2350,true,6,5)
   tween($(input,'.flow-glyph'),[{opacity:.25,translate:'-4px 0'},{opacity:1,translate:'0 0'}],0,300)
   tween($(result,'.flow-glyph'),[{opacity:.42,scale:'.86'},{opacity:1,scale:'1'}],1620,410)
   tween($(result,'.flow-stamp'),[{scale:'.55',opacity:0},{scale:'1.1',opacity:1,offset:.7},{scale:'1',opacity:1}],2350,370)
   all(root,'.flow-trace').forEach((el,i)=>tween(el,[
    {strokeDashoffset:'1',opacity:1},{strokeDashoffset:'0',opacity:1,offset:.55},
    {strokeDashoffset:'0',opacity:1,offset:.75},{strokeDashoffset:'0',opacity:0}
   ],430+i*900,920,'linear'))
  }
  const demo=bind(area,[[area,toolFlow,0]],380)
  // Une sélection manuelle reste lisible jusqu’à la reprise explicite.
  buttons.forEach((button,i)=>{
   button.disabled=false
   button.addEventListener('click',()=>{
    demo.pause()
    demo.disable()
    select(i)
    next=i
    demo.disable(false)
   })
  })
 }
 if(art&&page==='learning')learningTools(art)
 const action={advisory}[page]
 if(art&&action)bind(art,[[art,action,0]])
 reduced.addEventListener('change',cancelSamples)
 document.addEventListener('visibilitychange',cancelSamples)
 addEventListener('resize',cancelSamples)
 addEventListener('pagehide',cancelSamples)
})()

;(() => {
 const row=document.querySelector('.role-pills'),board=document.querySelector('.hero .board')
 if(!row||!board||!window.IntersectionObserver)return
 const groups=[...row.querySelectorAll('.role-words')]
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let visible=false,timer,turn=0
 function advance(group){
  const prev=group.querySelector('.active')||group.firstElementChild
  const next=prev.nextElementSibling||group.firstElementChild
  const from=group.getBoundingClientRect().width
  group.getAnimations?.({subtree:true}).forEach(animation=>animation.cancel())
  group.querySelector('.outgoing')?.classList.remove('outgoing')
  prev.className='inactive'
  next.className='active'
  if(reduced.matches||!next.animate)return

  // La largeur intrinsèque reprend la main à la fin de la transition.
  const to=next.getBoundingClientRect().width
  const easing='cubic-bezier(.33,0,.2,1)'
  group.animate([{width:from+'px'},{width:to+'px'}],{duration:420,easing})
  prev.classList.add('outgoing')
  const exit=prev.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-.32em)'}],{duration:135,fill:'forwards'})
  exit.onfinish=()=>{
   prev.classList.remove('outgoing')
   exit.cancel()
  }
  next.animate([{opacity:0,transform:'translateY(.32em)'},{opacity:1,transform:'translateY(0)'}],{duration:275,easing,delay:125,fill:'backwards'})
 }
 function schedule(){
  clearTimeout(timer)
  if(visible&&!document.hidden&&!reduced.matches&&!board.hasAttribute('data-paused'))
   timer=setTimeout(()=>{advance(groups[turn++%groups.length]);schedule()},900)
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(row)
 new MutationObserver(schedule).observe(board,{attributeFilter:['data-paused']})
 document.addEventListener('visibilitychange',schedule)
 reduced.addEventListener('change',schedule)
 board.addEventListener('click',e=>{
  if(e.target.closest('.cq-next')){groups.forEach(advance);schedule()}
 })
})()

/* Calque 2.4.1 · Mouvement · source dans sources/motion */
(()=>{
 'use strict'
 if(window.CalqueMotion)return
 const defaults={"exchange-auto":"720ms","exchange-manual":"510ms","pill-interval":"2100ms","pill-duration":"420ms","fast":"140ms","enter":"240ms","reveal":"420ms","ease":"cubic-bezier(.16,1,.3,1)","stagger":"50ms","scene-rest":"1800ms","scene-delay":"1250ms","ease-slide":"cubic-bezier(.58,0,.24,1)","ease-progress":"cubic-bezier(.24,.68,.26,1)","ease-roll":"cubic-bezier(.42,0,.2,1)","lift-distance":"10px","mark-duration":"360ms","pulse-scale":"1.045","press-scale":".965","reel-interval":"3350ms","page-out":"130ms","page-in":"300ms"}
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const supported=!!(Element.prototype.animate&&window.IntersectionObserver)
 const Observer=window.IntersectionObserver||class{observe(){} unobserve(){} disconnect(){}}
 const availableMotion=()=>supported&&!reduced.matches
 const $=(node,selector)=>node.querySelector(selector)
 const all=(node,selector)=>Array.from(node.querySelectorAll(selector))
 function settings(node=document.documentElement){
  const style=getComputedStyle(node)
  const value=name=>style.getPropertyValue('--cq-'+name).trim()||defaults[name]
  const ms=name=>{
   const s=value(name),n=parseFloat(s)
   return Number.isFinite(n)&&n>=0?n*(s.endsWith('ms')?1:1000):parseFloat(defaults[name])
  }
  return {
   ease:value('ease'),slide:value('ease-slide'),progress:value('ease-progress'),roll:value('ease-roll'),
   fast:ms('fast'),enter:ms('enter'),reveal:ms('reveal'),stagger:ms('stagger'),mark:ms('mark-duration'),
   delay:ms('scene-delay'),rest:ms('scene-rest'),interval:ms('reel-interval'),distance:parseFloat(value('lift-distance')),
   press:Number(value('press-scale')),pulse:Number(value('pulse-scale'))
  }
 }

// Le registre est limité à la racine fournie. Un élément visible au chargement reste lisible.
function entrances(scope=document,exclude='[data-cq-skip-preparation]'){
 const lifecycle=new AbortController(),{signal}=lifecycle
 const host=scope===document?document.documentElement:scope
 const {ease,progress,reveal:revealMs,enter,stagger:staggerMs,mark,distance:lift}=settings(host)
 const all=(selector,root=scope)=>Array.from(root.querySelectorAll(selector))
 const active=new Map(),seen=new WeakSet(),queue=new Map()
 const stagger=i=>Math.round(staggerMs*[0,1,1.8,2.4,3,3.6][Math.min(5,i)])
 const ordinal=node=>Array.prototype.indexOf.call(node.parentElement.children,node)
 function cancel(node){
  const old=active.get(node)
  if(old){old.cancel();active.delete(node)}
 }
 function move(node,from,to,delay=0,duration=revealMs,easing=ease){
  if(!node||!availableMotion()||document.hidden||node.matches(':focus-visible'))return
  cancel(node)
  const animation=node.animate([from,to],{duration,easing,delay,fill:'backwards'})
  if(preparing){animation.pause();animation.currentTime=0;preparing.tracks.push(animation)}
  active.set(node,animation)
  animation.onfinish=animation.oncancel=()=>{if(active.get(node)===animation)active.delete(node)}
 }
 function rise(node,delay=0,duration=revealMs,distance=lift){
  move(node,{translate:'0 '+distance+'px',opacity:.44},{translate:'0 0',opacity:1},delay,duration)
 }
 function pressIn(node,delay=0,duration=mark){
  move(node,{scale:'.88',opacity:.34},{scale:'1',opacity:1},delay,duration)
 }
 function follow(node,dir=1,delay=0,duration=enter){
  move(node,{translate:dir*10+'px 0',opacity:.32},{translate:'0 0',opacity:1},delay,duration)
 }
 function sequence(parent,sel,action=rise,wait=0){
  all(sel,parent).forEach((el,i)=>action(el,wait+stagger(i)))
 }
 function settle(){
  for(const a of active.values())a.cancel()
  active.clear()
 }
 // On prépare uniquement la prochaine bande à l’extérieur de la fenêtre.
 // Le premier pixel visible correspond ainsi au début de la transition.
 let preparing=null
 function reveal(node,task,delay){
  if(task.prepared)return
  task.prepared=true
  task.enter(node,delay)
 }
 function release(node,task,play){
  near.unobserve(node)
  observer.unobserve(node)
  queue.delete(node)
  seen.add(node)
  task.reset?.()
  if(!play){
   for(const a of task.tracks)if(active.get(a.effect.target)===a)cancel(a.effect.target)
   return
  }
  for(const a of task.tracks)if(a.playState==='paused')a.play()
 }
 function process(entries,early){
  const rows=new Map()
  for(const e of entries){
   if(!e.isIntersecting)continue
   const node=e.target,task=queue.get(node)
   if(!task)continue
   if(early){
    near.unobserve(node)
    if(task.reset||node.matches(exclude)||e.boundingClientRect.top<innerHeight-4)continue
   }
   if(document.hidden||reduced.matches||e.boundingClientRect.bottom<0||node.matches(':focus-within,:target')){
    release(node,task,false)
    continue
   }
   const parent=node.parentElement
   let row=rows.get(parent)
   if(!row||Math.abs(row.top-e.boundingClientRect.top)>18)rows.set(parent,row={top:e.boundingClientRect.top,i:0})
   preparing=early?task:null
   try{
    if(!early&&task.reset){task.reset();task.reset=null}
    reveal(node,task,stagger(row.i++))
    if(!early)release(node,task,true)
   }finally{preparing=null}
  }
 }
 // Supprimer le déclencheur après la fin évite de relancer les traits lorsque
 // le thème ou les préférences d’animation changent pendant la lecture.
 scope.addEventListener('animationend',event=>{
  if(['cq-up','cq-down','cq-connect'].includes(event.animationName))event.target.removeAttribute('data-connected')
 },{signal})
 const near=new Observer(entries=>process(entries,true),{rootMargin:'0px 0px 200px 0px'})
 const observer=new Observer(entries=>process(entries,false),{rootMargin:'0px 0px -'+Math.min(76,Math.round(innerHeight*.09))+'px 0px'})
 function watch(el,enter,prepare){
  if(!availableMotion()||!el||seen.has(el)||queue.has(el)||!el.getClientRects().length)return
  const box=el.getBoundingClientRect()
  if(box.top<innerHeight-4||el.matches(':target,:focus-within')){
   seen.add(el)
   return
  }
  queue.set(el,{enter,reset:prepare?.(el),prepared:false,tracks:[]})
  near.observe(el)
  observer.observe(el)
 }
 function on(selector,enter=rise,prepare){
  for(const el of all(selector,scope))watch(el,enter,prepare)
 }
 function direct(event){
  for(const node of active.keys())if(node.contains(event.target)||event.target.contains(node))cancel(node)
 }
 for(const event of ['pointerdown','focusin'])scope.addEventListener(event,direct,{capture:true,signal})

 const indicators=new Map()
 function underline(old,next,pad,bottom,instant){
  if(!old||!next)return
  const list=next.parentNode
  const running=indicators.get(list)
  const from=(running?.line||old).getBoundingClientRect()
  running?.clear()
  const to=next.getBoundingClientRect(),width=to.width-2*pad
  if(instant||!availableMotion()||width<=0||old===next||Math.abs(old.getBoundingClientRect().top-to.top)>8)return
  const line=document.createElement('span')
  line.className='cq-tab-line'
  line.setAttribute('aria-hidden','true')
  Object.assign(line.style,{left:pad+'px',right:pad+'px',bottom:bottom+'px'})
  next.setAttribute('data-moving-line','')
  next.append(line)
  const left=from.left+(running?0:pad)-to.left-pad
  const ratio=(from.width-(running?0:2*pad))/width
  const a=line.animate([{transform:'translateX('+left+'px) scaleX('+ratio+')'},{transform:'none'}],{duration:enter,easing:ease})
  function clear(){
   a.oncancel=a.onfinish=null
   a.cancel()
   next.removeAttribute('data-moving-line')
   line.remove()
   indicators.delete(list)
  }
  a.oncancel=a.onfinish=clear
  indicators.set(list,{line,clear})
 }

 function reset(){
  near.disconnect()
  observer.disconnect()
  for(const task of queue.values()){
   task.reset?.()
   for(const a of task.tracks)if(active.get(a.effect.target)===a)cancel(a.effect.target)
  }
  queue.clear()
 }
 function clear(){
  settle()
  for(const item of indicators.values())item.clear()
 }
 function destroy(){
  lifecycle.abort()
  reset()
  clear()
 }
 reduced.addEventListener('change',()=>{reset();clear()},{signal})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()},{signal})
 addEventListener('pagehide',clear,{signal})
 return {move,rise,pressIn,follow,sequence,watch,on,stagger,ordinal,settle,reset,destroy,seen,underline,indicators,progress}
}

 const span=(parent,name,box)=>{
  const e=document.createElement('span')
  e.className='cq-'+name
  e.setAttribute('aria-hidden','true')
  if(box)for(const [i,p] of ['left','top','width','height'].entries())e.style[p]=box[i]+'%'
  parent.append(e)
  return e
 }
 function run(root,story,offset=0,take=0,config={}){
  if(!availableMotion()||!root)return {tracks:[],clear(){}}
  const {ease,slide,press,pulse:peak}=settings(root)
  const tracks=[],layers=[]
  function tween(el,frames,start,duration,easing=ease){
   if(!el)return
   const a=el.animate(frames,{delay:offset+start,duration,easing,fill:'both'})
   tracks.push(a)
   return a
  }
  function pulse(el,at,scale=peak){
   tween(el,[{scale:'1'},{scale:String(press),offset:.23},{scale:String(scale),offset:.56},{scale:'1'}],at,350,'linear')
  }
  function flash(el,at,duration=700,peak=1){
   tween(el,[{opacity:0},{opacity:peak,offset:.12},{opacity:peak,offset:.72},{opacity:0}],at,duration,'linear')
  }
  // La pointe du SVG reste sur la cible, y compris pendant la pression.
  const cursor=$(root,config.pointer||'[data-cq-pointer]'),steps=[]
  function aim(el,at,press=true,dx=0,dy=0,dragFrom=0){
   if(!el||!cursor)return
   const rect=el.getBoundingClientRect()
   const x=rect.left+rect.width/2+dx,y=rect.top+rect.height/2+dy
   steps.push({x,y,at,press,dragFrom})
   if(!press)return
   const ring=span(root,'echo')
   layers.push(ring)
   const area=root.getBoundingClientRect()
   const d=Math.min(22,Math.max(12,Math.min(rect.height,rect.width)*.7))
   Object.assign(ring.style,{width:d+'px',height:d+'px',left:x-area.left-root.clientLeft+'px',
    top:y-area.top-root.clientTop+'px',color:getComputedStyle(cursor).color})
   tween(ring,[{opacity:0,scale:'.55'},{opacity:.64,offset:.21},{opacity:0,scale:'1.4'}],at,340,'ease-out')
  }
  function glide(){
   if(!steps.length)return
   const m=cursor.getScreenCTM?.()
   if(!m)return
   const zero=new DOMPoint(...(config.tip||[2,2])).matrixTransform(m)
   const first=steps[0],last=steps.at(-1),end=last.at+460
   const sign=(config.mirror?.(root)??root.hasAttribute('data-cq-mirror'))?-1:1
   const lead=Math.min(44,root.clientWidth*.1),frames=[]
   function add(t,x,y,size=1,curve='linear'){
    frames.push({offset:t/end,translate:(x-zero.x)+'px '+(y-zero.y)+'px',scale:String(size),easing:curve})
   }
   let x=first.x+lead*sign,y=first.y+lead*.85,t=0
   for(const [index,step] of steps.entries()){
    const drag=step.dragFrom>0,holding=!!steps[index+1]?.dragFrom
    if(drag){
     // La même courbe anime l’objet et la main. Aucun détour pendant un glisser.
     add(step.dragFrom,x,y,.91,slide)
     add(step.at,step.x,step.y,.91,ease)
    }else{
     // Un arc continu, sans palier à mi-chemin. Le doigt s'arrête avant le clic.
     const arrival=step.at-30,departure=Math.max(t,arrival-490)
     const dx=step.x-x,dy=step.y-y,length=Math.hypot(dx,dy)||1
     const bend=Math.min(length*.087,14)
     for(let i=0;i<=22;i++){
      const u=i/22,s=u*u*(3-2*u),a=4*s*(1-s)*bend/length
      add(departure+(arrival-departure)*u,x+dx*s+dy*a,y+dy*s-dx*a)
     }
     if(step.press){
      add(step.at,step.x,step.y,1,'ease-out')
      add(step.at+74,step.x,step.y,.91,ease)
     }
    }
    x=step.x;y=step.y
    t=step.at+176
    if(!holding)add(t,x,y)
   }
   add(end,x+sign*9,y+8)
   tween(cursor,frames,0,end,'linear')
   tween(cursor,[{opacity:0},{opacity:1,offset:138/end},{opacity:1,offset:1-236/end},{opacity:0}],0,end,'linear')
  }
  function screen(img){
   const ratio=(img.naturalWidth/img.naturalHeight)||(img.clientWidth/img.clientHeight)||1
   const w=Math.min(img.clientWidth,img.clientHeight*ratio),h=w/ratio
   const layer=span(img.parentElement,'glass')
   layers.push(layer)
   img.after(layer)
   if(!config.inset?.(img)){
    Object.assign(layer.style,{width:img.clientWidth+'px',height:img.clientHeight+'px',top:img.offsetTop+'px',left:img.offsetLeft+'px'})
   }
   const frame=span(layer,'frame')
   Object.assign(frame.style,{width:w+'px',height:h+'px',left:(img.clientWidth-w)/2+'px',top:(img.clientHeight-h)*(config.align?.(img)??.5)+'px'})
   function part(name,box,source,crop){
    const e=span(frame,name,box)
    if(source){
     const [x,y,a,b]=crop||box
     e.style.backgroundImage='url("'+source+'")'
     e.style.backgroundSize=10000/a+'% '+10000/b+'%'
     e.style.backgroundPosition=(a===100?0:100*x/(100-a))+'% '+(b===100?0:100*y/(100-b))+'%'
    }
    return e
   }
   return {part,src:img.currentSrc||img.src,w,h}
  }
  function overlay(parent,name,box){
   const el=span(parent,name,box)
   layers.push(el)
   return el
  }
  try{
   story({root,tween,pulse,flash,screen,aim,overlay,take,config,ease,slide})
   glide()
  }catch(error){clear();throw error}
  function clear(){
   for(const a of tracks)a.cancel()
   for(const e of layers)e.remove()
  }
  return {clear,tracks}
 }

 // Une même fin de jalon pilote le guide, la poignée et la pointe.
 function roadmap({root,aim,tween,pulse,overlay,flash,config,slide}){
  const [prototype,test,launch]=all(root,config.bars||'[data-cq-bar]')
  const board=$(root,config.track||'[data-cq-track]')||root
  if(!prototype||!test||!launch)return
  const origin=board.getBoundingClientRect()
  const b=prototype.getBoundingClientRect(),width=b.width,end=b.right-origin.left
  const stop=.635,drag=525,drop=1130
  const guide=overlay(board,'guide',[0,4,0,92])
  const grip=overlay(board,'grip')
  guide.style.left=grip.style.left=end+'px'
  grip.style.top=b.top+b.height/2-origin.top+'px'
  const goal=overlay(board,'goal')
  const final=launch.getBoundingClientRect(),shift=[-width*.23,-width*.16]
  goal.style.left=final.right-origin.left+shift[1]+Math.max(final.height*.8,6)+'px'
  goal.style.top=final.top+final.height/2-origin.top+'px'
  goal.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4 10-10"/></svg>'
  aim(prototype,420,true,width*.5)
  aim(prototype,drop,false,width*(stop-.5),0,drag)
  aim(test,1630,true,shift[0])
  aim(launch,2190,true,shift[1])
  flash(grip,280,1120)
  flash(guide,380,1140,.53)
  for(const el of [guide,grip]){
   tween(el,[{translate:'0px 0px'},{translate:width*(stop-1)+'px 0px'}],drag,drop-drag,slide)
  }
  function shiftHold(el,start,arrive,property,from,to){
   const finish=3180,d=finish-start
   tween(el,[
    {[property]:from,easing:slide},
    {[property]:to,offset:(arrive-start)/d},
    {[property]:to,offset:(2750-start)/d,easing:slide},
    {[property]:from}
   ],start,d,'linear')
  }
  shiftHold(prototype,drag,drop,'scale','1 1',stop+' 1')
  for(const [i,bar] of [test,launch].entries()){
   shiftHold(bar,880+i*185,1370+i*185,'translate','0px 0px',shift[i]+'px 0px')
   pulse(bar,1630+i*560,1.04)
  }
  flash(goal,2200,575)
  tween(goal,[{scale:'.84'},{scale:'1'}],2200,240)
  tween($(goal,'path'),[{strokeDashoffset:21},{strokeDashoffset:0}],2250,200)
 }
 // On suit une seule feuille du texte d’origine jusqu’au résultat de l’atelier.
 function workflow({root,tween,aim,pulse,overlay,flash,config}){
  const [input,agent,result]=all(root,config.nodes||'[data-cq-node]')
  if(!input||!agent||!result)return
  const plane=root.getBoundingClientRect()
  function center(el){
   const b=el.getBoundingClientRect()
   return [b.x+b.width/2-plane.x,b.y+b.height/2-plane.y]
  }
  const [x,y]=center(input),[mx,my]=center(agent),[tx,ty]=center(result)
  const size=input.getBoundingClientRect().height
  const sheet=overlay(root,'transfer'),w=size*.64,h=size*.82
  Object.assign(sheet.style,{width:w+'px',height:h+'px',left:x-w/2+'px',top:y-h/2+'px'})
  sheet.innerHTML='<i></i><i></i><i></i>'
  aim(input,430,true,size*.14,size*.15)
  aim(agent,1130,false,size*.24,size*.31)
  aim(result,2190,true,size*.18,size*.23)
  pulse(input,430)
  const fly=(dx,dy,angle=0)=>'translate('+dx+'px,'+dy+'px) rotate('+angle+'deg)'
  tween(sheet,[
   {transform:fly(0,0),opacity:0},
   {transform:fly((mx-x)*.12,-size*.24,-3),opacity:1,offset:.21},
   {transform:fly((mx-x)*.50,-size*.45,-3),offset:.5,opacity:1},
   {transform:fly((mx-x)*.88,my-y-size*.24),offset:.79,opacity:1},
   {transform:fly(mx-x,my-y),opacity:0}
  ],430,700,'ease-in-out')
  pulse(agent,1110,1.065)
  const halo=overlay(root,'orbit')
  const haloSize=size*1.35
  Object.assign(halo.style,{width:haloSize+'px',height:haloSize+'px',left:mx-haloSize/2+'px',top:my-haloSize/2+'px'})
  flash(halo,1100,620,.88)
  tween(halo,[{transform:'rotate(-45deg)'},{transform:'rotate(225deg)'}],1100,620,'ease-in-out')
  const done=overlay(root,'result')
  const d=size*.61
  Object.assign(done.style,{left:mx-d/2+'px',top:my-d/2+'px',width:d+'px',height:d+'px'})
  done.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"><path d="m5 10 3.2 3.2L15 6.8"/></svg>'
  tween(done,[
   {opacity:0,transform:fly(0,0)},
   {opacity:1,transform:fly((tx-mx)*.2,-size*.32),offset:.21},
   {opacity:1,transform:fly((tx-mx)*.64,-size*.43),offset:.53},
   {opacity:1,transform:fly((tx-mx)*.912,-size*.26),offset:.8},
   {opacity:0,transform:fly(tx-mx,ty-my)}
  ],1550,640,'ease-in-out')
  tween($(done,'path'),[{strokeDashoffset:17},{strokeDashoffset:0}],1660,270,'ease-out')
  pulse(result,2180,1.065)
  all(root,config.lines||'[data-cq-line]').forEach((el,i)=>{
   tween(el,[{scale:'1 1'},{scale:[1.14,.86,1.05][i%3]+' 1',offset:.27},{scale:[1.14,.86,1.05][i%3]+' 1',offset:.67},{scale:'1 1'}],2120+i*56,1030,'ease-in-out')
  })
  const highlight=$(root,config.word||'[data-cq-word]')
  if(highlight)tween(highlight,[{color:'var(--cq-ink,CanvasText)'},{color:'var(--cq-action,LinkText)',offset:.18},{color:'var(--cq-action,LinkText)',offset:.74},{color:'var(--cq-ink,CanvasText)'}],2180,1100,'linear')
 }
 function steps({root,tween,aim,pulse,config,slide}){
  const [a,b,c]=all(root,config.sketch||'[data-cq-step]')
  if(!a||!b||!c)return
  aim(a.children[1],490)
  all(a,'i').forEach((el,i)=>tween(el,[{scale:'1 1'},{scale:'.75 1',offset:.3},{scale:'1 1'}],490+i*88,570,'ease-in-out'))
  const tiles=all(b,config.tile||'[data-cq-tile]')
  aim(tiles[0],1170)
  aim(tiles.at(-1),1610,false)
  pulse(tiles[0],1170,1.06)
  tween($(b,config.arrow||'[data-cq-arrow]'),[{translate:'0 0'},{translate:'22% 0',offset:.52},{translate:'0 0'}],1280,420,slide)
  pulse(tiles.at(-1),1610,1.06)
  const check=$(c,'svg')
  aim(check,2210)
  all(c,'i').forEach((el,i)=>tween(el,[{scale:'1 1'},{scale:'.71 1',offset:.35},{scale:'1 1'}],1810+i*68,520,'ease-in-out'))
  pulse(check,2210,1.075)
  tween(check?.firstElementChild,[{opacity:1},{opacity:0,offset:.23},{opacity:1,offset:.77},{opacity:1}],1960,500,'linear')
  tween(check?.firstElementChild,[{clipPath:'inset(0)'},{clipPath:'inset(0 100% 0 0)',offset:.12},{clipPath:'inset(0)'}],2110,480,'ease-out')
 }
 function fan({root,tween,aim,pulse,config,ease,slide}){
  const items=all(root,config.items||'[data-cq-item]')
  all(root,config.sheets||'[data-cq-sheet]').forEach((el,i)=>{
   if(!items[i])return
   const at=[480,1010,1530,2110][i]??(2110+560*(i-3))
   aim($(items[i],config.logo||'[data-cq-logo]')||items[i],at)
   pulse($(items[i],config.logo||'[data-cq-logo]'),at,1.05)
   tween(el,[{translate:'0 0',easing:ease},{translate:'0 -5%',offset:.32},{translate:'0 -5%',offset:.56,easing:slide},{translate:'0 0'}],at,690,'linear')
  })
 }

// Chaque geste reçoit des éléments réels. Le cadre, les données et le contenu restent dans le projet.
function shutter({root,aim,tween,flash,pulse,slide,ease,take},{lens,panel,stack,after,roller,strip,cartridge,focus,button,light,print,needle},delay=0){
  if(!delay)aim(lens,410)
  const turn=[{transform:'rotate(0)',easing:slide},{transform:'rotate(110deg)'}]
  if(lens?.hasAttribute('data-cq-fixed'))tween(lens,[turn[0],{...turn[1],offset:.128},{...turn[1],offset:.88,easing:slide},{transform:'rotate(0deg)'}],410+delay,4050,'linear')
  else tween(lens,turn,410+delay,510,'linear')
  if(!lens?.hasAttribute('data-cq-fixed'))flash(lens,350+delay,720)
  if(needle)tween(needle,[turn[0],{...turn[1],offset:510/2060},{...turn[1],offset:.8,easing:slide},{transform:'rotate(0deg)'}],410,2060,'linear')
  if(!delay)aim(panel,1040)
  tween(stack,[{opacity:0},{opacity:1,offset:.068},{opacity:1,offset:.935},{opacity:0}],1040+delay,3660,'linear')
  tween(after,[{opacity:0},{opacity:1}],1790+delay,340,'ease-in-out')
  // La bande se cale sur le cran du sélecteur au moment où le filtre change.
  flash(roller,1740+delay,580)
  tween(strip,[{transform:'translateX('+(take%2?'-28':'28')+'%)'},{transform:'translateX(0)'}],1760+delay,420,ease)
  if(!delay)aim(cartridge,1760)
  if(!delay)aim(focus,2470)
  flash(focus,2470+delay,740)
  tween(focus,[{scale:'1.27'},{scale:'.98',offset:.65},{scale:'1'}],2470+delay,360)
  if(!delay)aim(button,3160)
  if(!button?.hasAttribute('data-cq-fixed'))flash(button,3110+delay,440)
  pulse(button,3160+delay,1.022)
  tween(light,[{opacity:0},{opacity:.33,offset:.2},{opacity:0}],3210+delay,265,'linear')
  const hold='translateY(-13%) rotate(-2.2deg)'
  tween(print,[
   {opacity:0,transform:'translateY(12%) scale(.96)',easing:ease},
   {opacity:1,transform:hold,offset:.28},
   {opacity:1,transform:hold,offset:.77,easing:'ease-in'},
   {opacity:0,transform:'translateY(1%) scale(.97)'}
  ],3300+delay,1230,'linear')
}
function drag({tween,aim,flash,slide},{ticket,slot,row}){
  if(!ticket||!slot)return
  const start=ticket.getBoundingClientRect(),end=slot.getBoundingClientRect()
  const dx=(end.left+end.width/2)-(start.left+start.width/2)
  const dy=(end.top+end.height/2)-(start.top+start.height/2)
  aim(ticket,490)
  aim(slot,1470,false,0,0,595)
  tween(ticket,[{opacity:0},{opacity:1,offset:.065},{opacity:1,offset:.88},{opacity:0}],490,1130,'linear')
  tween(ticket,[{translate:'0px 0px'},{translate:dx+'px '+dy+'px'}],595,875,slide)
  tween(ticket,[{scale:'1'},{scale:'1.044',offset:.17},{scale:'1.044',offset:.86},{scale:'1'}],490,1010,'ease-in-out')
  flash(row,1460,1190)
  tween(row,[{scale:'.28 1'},{scale:'1 1'}],1460,320)
}
function select({aim,flash,tween,slide},lines,delay=0,point=true){
  for(const [i,text] of lines.slice(0,2).entries()){
   const at=delay+480+i*400
   const width=text.getBoundingClientRect().width
   if(point){
    if(!i)aim(text,405,true,-width*.5)
    aim(text,at+330,false,width*.5,0,i?0:at+20)
   }
   flash(text,at,1110-i*400,.85)
   tween(text,[{scale:'0 1'},{scale:'1 1'}],at+20,310,slide)
  }
}
function detail({tween,pulse,flash,ease},{date,popup},at=540){
   flash(date,at,1300)
   pulse(date,at,1.06)
   flash(popup,at+100,1220)
   tween(popup,[{transform:'translateY(7%) scale(.97)',easing:ease},{transform:'none',offset:.22},{transform:'none',offset:.8,easing:'ease-in'},{transform:'translateY(3%) scale(.99)'}],at+100,1220,'linear')
}
function swapPane({tween,flash,ease},{tap,swap},at=540,direction='x'){
  const tablet=direction==='x',mac=direction==='fade'
  flash(tap,at,540)
  tween(tap,[{scale:'.64'},{scale:'1.33'}],at,420,'ease-out')
  if(mac){
   flash(swap,at+130,2850)
  }else{
   const inView=tablet?'8% 0':'0 7%'
   tween(swap,[
    {translate:inView,opacity:0,easing:ease},
    {translate:'0 0',opacity:1,offset:tablet?.125:.16},
    {translate:'0 0',opacity:1,offset:tablet?.91:.88,easing:'ease-in'},
    {translate:tablet?'3% 0':'0 3%',opacity:0}
   ],at+95,tablet?3020:2270,'linear')
  }
}
const gestures={shutter,drag,select,detail,swap:swapPane}

// Appeler après la mise à jour sémantique du mot et la mesure de ses voisins.
function roll({win,strip,outgoing,incoming,before,after,neighbours,from,to,dir=1,delay=0,duration=235,pitch=.96,easing=settings(win).roll}){
    if(!availableMotion())return []
    const size = Math.max(from,to)
    const timing = { duration, delay, easing: easing, fill: 'both' };
    win.style.width = size + 'px';
    const mask = width => 'inset(0 ' + (size-width) + 'px 0 0 round var(--cq-mention-radius,.27em))';
    const anims = [
      strip.animate([{ translate:'0 0' }, { translate:'0 '+(-dir*pitch)+'em' }],timing),
      outgoing.animate([{opacity:1},{opacity:0}],{...timing,duration:duration*.56,easing:'ease-in'}),
      incoming.animate([{opacity:0},{opacity:1}],{...timing,delay:delay+duration*.29,duration:duration*.7,easing:'ease-out'}),
      win.animate([{clipPath:mask(from)},{clipPath:mask(to)}],timing)
    ];
    neighbours.forEach((node,i)=>{
      const dx = before[i].x-after[i].x;
      if(Math.abs(dx)>.35)anims.push(node.animate([{translate:dx+'px 0'},{translate:'0px 0'}],timing));
    });
    return anims
}

/* Un tour désigne le même exemple pour toutes les pistes. Chaque groupe peut
   basculer à son propre instant. Le lecteur reste la seule horloge. */
function makeRotation(group){
 const {area,config}=group,stages=config.rotation
 if(!stages?.length)return null
 const count=stages[0].frames.length
 if(count<2||stages.some(s=>s.frames.length!==count||s.frames.some(f=>!area.contains(f)||!f.hasAttribute('data-cq-frame'))))return null
 const fr=(area.closest('[lang]')?.lang||'fr').startsWith('fr')
 const label=config.labels?.next||(fr?'Exemple suivant':'Next example')
 let current=Number.isInteger(config.initial)?Math.max(0,config.initial)%count:0,target=(current+1)%count
 const shown=new Map()
 const button=document.createElement('button')
 button.className='cq-next'
 button.type='button'
 button.setAttribute('aria-label',label)
 button.title=label
 button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8.5 5 7 7-7 7"/></svg>'
 const status=document.createElement('span')
 status.className='cq-motion-status'
 status.setAttribute('role','status')
 status.setAttribute('aria-atomic','true')
 function show(stage,index){
  if(shown.get(stage)===index)return
  shown.set(stage,index)
  stage.frames.forEach((frame,i)=>{
   frame.toggleAttribute('data-cq-current',i===index)
   frame.setAttribute('aria-hidden',String(i!==index))
  })
  stage.onChange?.(index)
 }
 const showAll=i=>stages.forEach(stage=>show(stage,i))
 function settle(){
  current=target
  showAll(current)
  target=(current+1)%count
 }
 function play({tween,ease}){
  const to=target,from=current,rev=group.generation
  for(const stage of stages){
   if(from===to)continue
   const at=stage.at??0,ms=stage.duration??settings(area).enter
   const old=stage.frames[from],next=stage.frames[to]
   const hidden={visibility:'hidden',opacity:0},visible={visibility:'visible',opacity:1}
   // Pour du texte, séparer les deux lectures. Les lettres ne se superposent jamais.
   const cut=stage.mode==='replace'
   const fromFrames=cut?[visible,{...hidden,offset:.42},hidden]:[visible,hidden]
   const toFrames=cut?[hidden,{...hidden,offset:.44},visible]:[hidden,visible]
   tween(old,fromFrames,at,ms,'ease-in-out')
   const arriving=tween(next,toFrames,at,ms,'ease-in-out')
   if(stage.offset){
    tween(next,[{translate:'0 '+stage.offset+'px'},{translate:'0 0'}],at+(cut?ms*.44:0),ms*(cut?.56:1),ease)
    tween(old,[{translate:'0 0'},{translate:'0 '+(-stage.offset*.48)+'px'}],at,ms,'ease-in')
   }
   arriving.finished.then(()=>{
    if(group.generation===rev)show(stage,to)
   },()=>{})
  }
 }
 function advance(){
  if(group.disabled||!groups.has(area))return
  // Le choix manuel garde la pause demandée. La lecture repart du début
  // de l’exemple choisi et ne saute pas au suivant lors d’une reprise.
  stop(group)
  current=target=(shown.get(stages[0])+1)%count
  group.position=null
  group.delay=0
  group.done=false
  showAll(current)
  const names=stages.map(s=>s.frames[current].getAttribute('data-cq-label')).filter(Boolean)
  status.textContent=names.join(' · ')||((current+1)+' / '+count)
  paint(group)
  if(!group.paused)cue(group,0)
 }
 function retain(){
  // Ne pas reculer à la variante précédente après une interruption.
  if(shown.get(stages[0])===target)reset()
 }
 function reset(){
  current=target=shown.get(stages[0])
  showAll(current)
 }
 function destroy(){
  button.remove()
  status.remove()
  for(const stage of stages)for(const item of stage.frames){
   item.removeAttribute('data-cq-current')
   item.removeAttribute('aria-hidden')
  }
  area.removeAttribute('data-cq-rotating')
 }
 area.setAttribute('data-cq-rotating','')
 showAll(current)
 button.addEventListener('click',advance)
 area.append(button,status)
 return {play,settle,advance,reset,retain,destroy,get target(){return target},get current(){return shown.get(stages[0])}}
}

 // L’animation qui finit en dernier tient lieu d’horloge. Une pause conserve
 // toutes les pistes, y compris celles dont le premier geste est encore à venir.
 const groups=new Map()
 const available=group=>group.visible&&group.area.isConnected&&!group.disabled&&!group.done&&!document.hidden&&availableMotion()
 const duration=a=>a.effect.getComputedTiming().endTime
 function stop(group){
  ++group.generation
  clearTimeout(group.next)
  group.next=group.due=0
  group.clock=null
  for(const film of group.films)film.clear()
  group.films=[]
  delete group.area.dataset.playing
 }
 function freeze(group){
  if(group.clock){
   group.position=group.clock.currentTime||0
   for(const film of group.films)for(const track of film.tracks){
    track.pause()
    track.currentTime=Math.min(group.position,duration(track))
   }
   delete group.area.dataset.playing
  }else{
   group.delay=group.due?Math.max(0,group.due-performance.now()):0
   stop(group)
  }
 }
 function resume(group){
  if(!available(group))return
  if(!group.clock)return cue(group,group.delay||0)
  group.area.dataset.playing='true'
  for(const film of group.films)for(const track of film.tracks){
   if(track.currentTime<duration(track))track.play()
  }
  group.position=null
 }
 function cue(group,delay){
  if(group.clock&&group.position==null)group.rotation?.retain()
  stop(group)
  if(!available(group)||(group.paused&&group.position==null))return
  group.due=performance.now()+delay
  const generation=group.generation
  group.next=setTimeout(async()=>{
   if(!available(group)||!group.area.clientWidth)return
   // Mesurer une fois les images décodées, avant de calculer les trajectoires.
   const images=all(group.area,group.config.images||'img:not([loading=lazy])')
   await Promise.all(images.filter(el=>el.clientWidth&&!el.complete).map(el=>el.decode().catch(()=>{})))
   if(generation!==group.generation||!available(group)||!group.area.clientWidth)return
   const take=group.position==null?group.take++:group.take-1
   try{
    const rotation=group.rotation
    const config=rotation?{...group.config,index:rotation.target}:group.config
    if(rotation)group.films.push(run(group.area,rotation.play,0,take,config))
    for(const [node,action,offset=0] of group.parts){
     group.films.push(run(node,action,offset,take,config))
    }
   }catch(error){
    stop(group)
    group.area.dispatchEvent(new CustomEvent('cq-motion-error',{detail:error,bubbles:true}))
    return
   }
   const tracks=group.films.flatMap(film=>film.tracks)
   if(group.rate!==1)for(const track of tracks)track.playbackRate=group.rate
   group.clock=tracks.reduce((a,b)=>a&&duration(a)>duration(b)?a:b,null)
   const clock=group.clock
   if(!clock){group.done=true;stop(group);paint(group);return}
   if(group.position!=null)for(const a of tracks)a.currentTime=Math.min(duration(a),group.position)
   if(group.paused)freeze(group)
   else{
    group.position=null
    group.area.dataset.playing='true'
   }
   paint(group)
   clock.finished.then(()=>{
    if(group.clock!==clock||group.paused)return
    group.rotation?.settle()
    if(group.loop)cue(group,group.rest)
    else{group.done=true;stop(group);paint(group)}
    group.area.dispatchEvent(new CustomEvent('cq-motion-end',{bubbles:true}))
   },()=>{}) // Une sortie d’écran annule les pistes en cours.
  },delay)
 }
 const watch=new Observer(entries=>{
  for(const entry of entries){
   const group=groups.get(entry.target)
   if(!group)continue
   const visible=entry.isIntersecting&&entry.intersectionRatio>=.25
   if(visible===group.visible)continue
   group.visible=visible
   cue(group,group.position!=null?0:group.take?380:group.start)
  }
 },{threshold:[0,.25]})
 const sizes=new WeakMap()
 const measure=window.ResizeObserver?new ResizeObserver(entries=>{
  for(const {target,contentRect:{width,height}} of entries){
   const prev=sizes.get(target),group=groups.get(target)
   sizes.set(target,[width,height])
   if(!prev||!group||!group.visible||Math.max(Math.abs(prev[0]-width),Math.abs(prev[1]-height))<.5)continue
   cue(group,group.position!=null?0:260)
  }
 }):null
 function paint(group){
  const button=group.button
  if(!button)return
  const fr=(group.area.closest('[lang]')?.lang||'fr').startsWith('fr')
  const labels=group.config.labels||{}
  const verb=group.done?'replay':group.paused?'resume':'pause'
  const french={replay:'Rejouer la démonstration',resume:'Reprendre la démonstration',pause:'Mettre la démonstration en pause'}
  const english={replay:'Replay demonstration',resume:'Resume demonstration',pause:'Pause demonstration'}
  const name=labels[verb]||(fr?french:english)[verb]
  button.hidden=group.disabled||!availableMotion()
  if(button.title===name)return
  button.title=name
  button.setAttribute('aria-label',name)
  const paths={resume:'M6 4v16l14-8Z',pause:'M6 5h4v14H6zM14 5h4v14h-4z',replay:'M12 3a9 9 0 1 1-8.8 11h2.1A7 7 0 1 0 7 7.1L10 10H2V2l3.5 3.5A9 9 0 0 1 12 3Z'}
  button.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+paths[verb]+'"/></svg>'
 }
 function player(area,parts,config={}){
  if(!area||!parts||!supported)return
  if(groups.has(area))return groups.get(area).api
  if(typeof parts==='function')parts=[[area,parts,0]]
  if(!parts.length)return
  const token=settings(area)
  const {start=token.delay,rest=token.rest,loop=false}=config
  const group={area,parts,config,start,rest,loop,rate:config.rate||1,visible:false,paused:false,done:false,disabled:false,films:[],next:0,take:0,generation:0,position:null}
  const alive=()=>groups.get(area)===group
  function pause(value=true){
   if(!alive()||group.done||group.paused===value)return
   group.paused=value
   if(value)area.setAttribute('data-entered','')
   area.toggleAttribute('data-paused',value)
   if(value)freeze(group)
   else resume(group)
   paint(group)
  }
  function replay(){
   if(!alive()||!availableMotion()||group.disabled)return
   group.rotation?.reset()
   group.done=group.paused=false
   group.position=null
   group.delay=0
   area.setAttribute('data-entered','')
   area.removeAttribute('data-paused')
   paint(group)
   cue(group,0)
  }
  function disable(value=true){
   if(!alive()||group.disabled===value)return
   group.disabled=value
   if(group.rotation)group.rotationButton.hidden=value
   if(value){group.position=null;stop(group)}
   else cue(group,group.start)
   paint(group)
  }
  function destroy(){
   if(!alive())return
   watch.unobserve(area)
   measure?.unobserve(area)
   sizes.delete(area)
   stop(group)
   groups.delete(area)
   group.button?.remove()
   group.rotation?.destroy()
   for(const a of ['data-cq-player','data-paused','data-entered'])area.removeAttribute(a)
  }
  group.api={pause,resume:()=>pause(false),replay,disable,destroy,get paused(){return group.paused},get playing(){return !!group.clock&&!group.paused}}
  group.api.setRate=rate=>{
   if(!alive()||![1,2,3].includes(rate))return
   group.rate=rate
   for(const film of group.films)for(const track of film.tracks)track.updatePlaybackRate(rate)
  }
  groups.set(area,group)
  area.setAttribute('data-cq-player','')
  if((loop||config.controls)&&!area.matches('button,a')){
   const button=group.button=document.createElement('button')
   button.className='cq-replay'
   button.type='button'
   button.addEventListener('click',()=>group.done?replay():pause(!group.paused))
   paint(group)
   area.append(button)
  }
  if(config.rotation&&!area.matches('button,a')){
   group.rotation=makeRotation(group)
   if(group.rotation){
    group.rotationButton=area.querySelector(':scope > .cq-next')
    group.api.next=group.rotation.advance
    Object.defineProperty(group.api,'index',{get:()=>group.rotation.current})
   }
  }
  watch.observe(area)
  measure?.observe(area)
  return group.api
 }
 function sync(){
  for(const group of groups.values()){
   if(!group.area.isConnected){group.api.destroy();continue}
   if(group.rotation&&reduced.matches&&!group.paused){group.position=null;group.rotation.reset()}
   paint(group)
   cue(group,group.position!=null?0:420)
  }
 }
 reduced.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 let windowWidth=innerWidth
 addEventListener('resize',()=>{if(innerWidth!==windowWidth){windowWidth=innerWidth;sync()}})
 addEventListener('pagehide',()=>groups.forEach(stop))
 addEventListener('pageshow',event=>{if(event.persisted)sync()})

// Les recettes ne connaissent ni l’adresse d’un fichier, ni la marque du projet.
function capture(ctx){
 const parts={}
 for(const name of ['lens','panel','stack','after','roller','strip','cartridge','focus','button','light','print','needle']){
  parts[name]=$(ctx.root,'[data-cq-part="'+name+'"]')
 }
 gestures.shutter(ctx,parts)
}
function slot(ctx){
 const source=$(ctx.root,'[data-cq-ticket]'),slot=$(ctx.root,'[data-cq-slot]')
 if(!source||!slot)return
 const base=ctx.root.getBoundingClientRect(),from=source.getBoundingClientRect()
 const ticket=ctx.overlay(ctx.root,'drag-clone')
 ticket.textContent=source.textContent
 const style=getComputedStyle(source)
 Object.assign(ticket.style,{left:(from.left-base.left-ctx.root.clientLeft)+'px',top:(from.top-base.top-ctx.root.clientTop)+'px',
  width:from.width+'px',height:from.height+'px',color:style.color,font:style.font,
  background:style.backgroundColor,borderRadius:style.borderRadius})
 ctx.tween(source,[{opacity:1},{opacity:.2,offset:.12},{opacity:.2,offset:.91},{opacity:1}],490,2240,'linear')
 ctx.flash($(ctx.root,'[data-cq-guide]'),760,860)
 gestures.drag(ctx,{ticket,slot,row:$(ctx.root,'[data-cq-row]')})
}
function selection(ctx){
 const lines=all(ctx.root,'[data-cq-highlight]')
 gestures.select(ctx,lines)
 const target=$(ctx.root,'[data-cq-check]')
 if(!target)return
 ctx.aim(target,1630)
 ctx.pulse(target,1630,1.08)
 ctx.flash($(target,'svg'),1630,1220)
}
function popover(ctx){
 const days=all(ctx.root,'[data-cq-date]'),notes=all(ctx.root,'[data-cq-note]')
 for(const [i,date] of days.entries()){
  const at=540+1410*i
  ctx.aim(date,at)
  gestures.detail(ctx,{date,popup:notes[i]},at)
 }
}
function swap(ctx){
 const tap=$(ctx.root,'[data-cq-tap]'),swap=$(ctx.root,'[data-cq-view]')
 ctx.aim(tap,540)
 gestures.swap(ctx,{tap,swap},540,ctx.root.dataset.cqDirection)
}
// Les chiffres se déplacent avec leur extrémité. Ils ne changent jamais d’échelle.
function bars(effects,root,{bar='[data-cq-column]',value='[data-cq-value]',horizontal=false}={}){
 const {move,rise,stagger,progress}=effects
 const list=all(root,bar),labels=all(root,value)
 const heights=list.map(el=>el.getBoundingClientRect().height)
 for(const [i,el] of list.entries()){
  if(horizontal){
   move(el,{translate:'-100% 0',clipPath:'inset(0 0 0 100%)'},{translate:'0% 0',clipPath:'inset(0)'},0,410+Math.min(i,4)*85,progress)
   rise(labels[i],0,360,6)
  }else{
   const duration=[475,590,760][i]||590
   move(el,{translate:'0 100%',clipPath:'inset(0 0 100% 0)'},{translate:'0 0%',clipPath:'inset(0)'},stagger(i),duration,progress)
   move(labels[i],{translate:'0 '+heights[i]+'px'},{translate:'0 0'},stagger(i),duration,progress)
  }
 }
}
function enterEffect(e,root,kind,delay=0){
 const {rise,pressIn,follow,move,sequence,progress}=e
 switch(kind){
  case 'rise':rise(root,delay);break
  case 'stamp':pressIn(root,delay);break
  case 'follow':follow(root,root.dir==='rtl'?-1:1,delay);break
  case 'stagger':sequence(root,':scope > *',rise,delay);break
  case 'title':
   rise(root,delay)
   pressIn($(root,'[data-cq-glyph],.cq-mention svg'),delay+100)
   break
  case 'reveal':
   all(root,'[data-cq-reveal]').forEach((el,i)=>{
    const at=delay+[0,85,155][i%3]
    move(el,{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'},at,480,progress)
   })
   break
  case 'trace':
   all(root,'[data-cq-path]').forEach((path,i)=>{
    if(!path.getTotalLength)return
    const len=path.getTotalLength()
    move(path,{strokeDasharray:len+' '+len,strokeDashoffset:len},{strokeDasharray:len+' '+len,strokeDashoffset:0},delay+i*235,i?240:440,progress)
   })
   break
  case 'route':
   all(root,'[data-cq-stop]').forEach((stop,i)=>{
    const at=delay+Math.min(i,5)*125
    pressIn($(stop,'[data-cq-dot]'),at,260)
    rise($(stop,'[data-cq-label]'),at+20,360,6)
    const line=$(stop,'[data-cq-line]')
    if(line)move(line,{clipPath:line.offsetHeight>line.offsetWidth?'inset(0 0 100% 0)':'inset(0 100% 0 0)'},{clipPath:'inset(0)'},at,355)
   })
   break
  case 'bars':bars(e,root,{horizontal:root.hasAttribute('data-cq-horizontal')});break
 }
}
let tabIndex=0
function connectTabs(root,e,signal){
 const tabs=all(root,'[data-cq-tab]'),panels=all(root,'[data-cq-panel]'),list=$(root,'[data-cq-tablist]')
 if(!tabs.length||!list||tabs.length!==panels.length)return
 const idx=++tabIndex
 const remember=[]
 function set(node,key,value){
  const was=node.getAttribute(key)
  remember.push(()=>was==null?node.removeAttribute(key):node.setAttribute(key,was))
  node.setAttribute(key,value)
 }
 set(list,'role','tablist')
 let current=Math.max(0,tabs.findIndex(t=>t.getAttribute('aria-selected')==='true'))
 function activate(index,instant){
  if(index===current)return
  const old=current
  current=index
  tabs.forEach((b,i)=>{
   b.tabIndex=i===index?0:-1
   b.setAttribute('aria-selected',String(i===index))
   panels[i].hidden=i!==index
  })
  tabs[index].focus({preventScroll:true})
  e.settle()
  e.underline(tabs[old],tabs[index],0,0,instant)
  if(!instant)e.follow(panels[index],Math.sign(index-old),0,220)
 }
 tabs.forEach((t,i)=>{
  let id='cq-switch-'+idx+'-'+i
  while(document.getElementById(id)||document.getElementById(id+'-panel'))id+='x'
  const panel=panels[i]
  set(t,'role','tab')
  set(t,'id',t.id||id)
  set(panel,'role','tabpanel')
  set(panel,'id',panel.id||id+'-panel')
  set(panel,'aria-labelledby',t.id)
  set(t,'aria-controls',panel.id)
  set(t,'aria-selected',String(i===current))
  set(t,'tabindex',i===current?'0':'-1')
  set(panel,'tabindex','0')
  set(panel,'hidden','')
  panel.hidden=i!==current
  t.addEventListener('click',ev=>activate(i,ev.detail===0),{signal})
  t.addEventListener('keydown',ev=>{
   const to={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[ev.key]
   if(Number.isInteger(to)){ev.preventDefault();activate(to,true)}
  },{signal})
 })
 signal.addEventListener('abort',()=>remember.reverse().forEach(fn=>fn()),{once:true})
}
function connectWords(root,signal){
 const find=key=>$(root,'[data-cq-'+key+']')
 const reels=all(root,'[data-cq-words]').map(el=>{
  const words=el.dataset.cqWords.split('|').map(x=>x.trim()).filter(Boolean)
  const original=el.textContent
  return {el,words,index:Math.max(0,words.indexOf(original.trim())),original}
 }).filter(r=>r.words.length>1)
 let visible=false,timer,paused=false,hover=false,manualPlay=false
 const token=settings(root),pause=find('toggle'),fr=(root.closest('[lang]')?.lang||'fr').startsWith('fr')
 const label=pause?.textContent
 const line=find('sentence')||root
 function clear(r){
  for(const a of r.running||[])a.cancel()
  r.running=null
  r.el.textContent=r.words[r.index]
 }
 function change(r,dir,manual=false,instant=false,delay=0){
  clear(r)
  const {el,words,index}=r
  const next=(index+dir+words.length)%words.length
  const neighbours=Array.from(line.children)
  const before=neighbours.map(el=>el.getBoundingClientRect())
  const from=el.getBoundingClientRect().width
  r.index=next
  el.textContent=words[next]
  const to=el.getBoundingClientRect().width
  const after=neighbours.map(el=>el.getBoundingClientRect())
  if(instant||!visible||!availableMotion()||document.hidden||before.some((r,i)=>Math.abs(r.y-after[i].y)>1))return
  const win=span(el,'word-mask'),strip=span(win,'word-strip')
  const outgoing=span(strip,'old-word'),incoming=span(strip,'new-word')
  outgoing.textContent=words[index]
  incoming.textContent=words[next]
  incoming.style.translate='0 '+dir*1.35+'em'
  const anims=r.running=roll({win,strip,outgoing,incoming,before,after,neighbours,from,to,dir,delay,duration:manual?235:token.reveal,pitch:1.35})
  anims[0]?.finished.then(()=>{if(r.running===anims)clear(r)},()=>{})
 }
 function schedule(){
  clearTimeout(timer)
  if(pause){
   pause.hidden=!availableMotion()
   pause.textContent=paused?(fr?'Reprendre':'Resume'):'Pause'
  }
  if(!visible||!availableMotion()||document.hidden||paused||!pause||!manualPlay&&(hover||root.contains(document.activeElement)))return
  timer=setTimeout(()=>{
   reels.forEach((r,i)=>change(r,1,false,false,i*token.stagger))
   schedule()
  },token.interval)
 }
 for(const r of reels){
  const step=(dir,instant)=>{manualPlay=false;paused=true;change(r,dir,true,instant);schedule()}
  r.el.addEventListener('click',e=>step(1,e.detail===0),{signal})
  r.el.addEventListener('keydown',e=>{
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();step(e.key==='ArrowDown'?1:-1,true)}
  },{signal})
 }
 function reset(){reels.forEach(clear);schedule()}
 pause?.addEventListener('click',()=>{paused=!paused;manualPlay=!paused;reset()},{signal})
 root.addEventListener('pointerenter',ev=>{if(ev.pointerType==='mouse'){manualPlay=false;hover=true;schedule()}},{signal})
 root.addEventListener('pointerleave',()=>{hover=false;schedule()},{signal})
 root.addEventListener('focusin',e=>{if(e.target!==pause)manualPlay=false;reels.forEach(clear);schedule()},{signal})
 root.addEventListener('focusout',()=>queueMicrotask(()=>{if(!signal.aborted)schedule()}),{signal})
 document.addEventListener('visibilitychange',reset,{signal})
 reduced.addEventListener('change',reset,{signal})
 addEventListener('resize',reset,{signal})
 const watch=new Observer(entries=>{
  visible=entries.at(-1).isIntersecting
  reset()
 })
 watch.observe(root)
 reset()
 signal.addEventListener('abort',()=>{
  clearTimeout(timer);watch.disconnect()
  for(const r of reels){clear(r);r.el.textContent=r.original}
  if(pause){pause.hidden=true;pause.textContent=label}
 },{once:true})
}

// Un seul minuteur par groupe. Les libellés accessibles énumèrent les variantes.
function mountPills(node){
 if(instances.has(node))return
 const words=all(node,'[data-cq-terms]').filter(g=>g.children.length>1)
 if(!words.length)return
 const toggle=$(node,'[data-cq-pause]'),next=$(node,'[data-cq-next]')
 const controller=new AbortController(),{signal}=controller
 const timing=(name,fallback)=>{
  const raw=getComputedStyle(node).getPropertyValue('--cq-'+name).trim()||defaults[name]
  return /^\d+(\.\d+)?m?s$/.test(raw)?parseFloat(raw)*(raw.endsWith('ms')?1:1000):fallback
 }
 let paused=false,visible=false,index=0,timer
 function advance(group){
  const prev=$(group,'.is-current')||group.firstElementChild
  const next=prev.nextElementSibling||group.firstElementChild
  const from=group.getBoundingClientRect().width
  group.getAnimations?.({subtree:true}).forEach(a=>a.cancel())
  $(group,'.is-leaving')?.classList.remove('is-leaving')
  prev.classList.remove('is-current')
  next.classList.add('is-current')
  group.setAttribute('data-ready','')
  const duration=timing('pill-duration',420)
  if(!availableMotion()||!duration)return
  const to=next.getBoundingClientRect().width
  const easing='cubic-bezier(.33,0,.2,1)'
  group.animate([{width:from+'px'},{width:to+'px'}],{duration,easing})
  prev.classList.add('is-leaving')
  const exit=prev.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-.32em)'}],{duration:duration*.32,fill:'forwards'})
  exit.onfinish=()=>{prev.classList.remove('is-leaving');exit.cancel()}
  next.animate([{opacity:0,transform:'translateY(.32em)'},{opacity:1,transform:'translateY(0)'}],{duration:duration*.66,delay:duration*.3,easing,fill:'backwards'})
 }
 function schedule(){
  clearTimeout(timer)
  if(toggle)toggle.hidden=!availableMotion()
  if(!toggle||!visible||paused||!availableMotion()||document.hidden||!node.isConnected)return
  timer=setTimeout(()=>{advance(words[index++%words.length]);schedule()},Math.max(800,timing('pill-interval',2100),timing('pill-duration',420)+300))
 }
 function disable(value=true){
  paused=value
  toggle?.setAttribute('aria-pressed',String(paused))
  schedule()
 }
 function replay(){words.forEach(advance);schedule()}
 const observer=new Observer(([entry])=>{visible=entry.isIntersecting;schedule()})
 observer.observe(node)
 toggle?.addEventListener('click',()=>disable(!paused),{signal})
 if(next){next.hidden=false;next.addEventListener('click',replay,{signal})}
 document.addEventListener('visibilitychange',schedule,{signal})
 reduced.addEventListener('change',schedule,{signal})
 instances.set(node,{replay,disable,destroy(){
  controller.abort();observer.disconnect();clearTimeout(timer)
  if(toggle)toggle.hidden=true
  if(next)next.hidden=true
  instances.delete(node)
 }})
 schedule()
}

// Les positions sont mesurées à chaque départ. Seules les copies sont animées.
function mountExchange(root){
 if(instances.has(root))return instances.get(root)
 const stage=$(root,'.cq-x-stage'),next=$(root,'[data-cq-next]'),pause=$(root,'[data-cq-pause]'),label=$(root,'.cq-x-label')
 if(!stage||!next||!pause||!label)return
 const items=all(stage,'[data-slot]')
 if(items.length<2||items.length>4)return
 const controller=new AbortController(),{signal}=controller
 let index=items.findIndex(i=>i.dataset.slot==='0'),timer,film,visible=!supported,paused=false
 if(index<0)return
 const auto=root.hasAttribute('data-cq-loop')
 const canPlay=()=>auto&&!paused&&visible&&!document.hidden&&availableMotion()
 function schedule(){
  clearTimeout(timer)
  if(canPlay()&&!film)timer=setTimeout(()=>advance(false),Math.max(1500,millis(root.dataset.cqRest,4400)))
 }
 function sync(){
  pause.hidden=!auto||!availableMotion()
  if(!availableMotion())film?.finish()
  if(film&&!film.manual)for(const a of film.animations)canPlay()?a.play():a.pause()
  schedule()
 }
 function advance(manual=true){
  film?.finish()
  clearTimeout(timer)
  const old=items[index],incoming=items[(index+1)%items.length],slot=incoming.dataset.slot
  const key=manual?'exchange-manual':'exchange-auto'
  const duration=getComputedStyle(root).getPropertyValue('--cq-'+key).trim()||defaults[key]
  const ms=parseFloat(duration)*(duration.endsWith('ms')?1:1000)
  const bounds=stage.getBoundingClientRect()
  const box=el=>{
   const r=el.getBoundingClientRect()
   return {x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top,w:r.width,h:r.height}
  }
  const small=box($(incoming,'.cq-x-icon')),full=box($(old,'.cq-x-face'))
  const update=()=>{
   old.dataset.slot=slot;incoming.dataset.slot='0'
   index=items.indexOf(incoming)
   label.textContent=incoming.dataset.label
  }
  if(!availableMotion()||!small.w||!full.w||!(ms>0)){update();schedule();return}
  const animations=[],layer=document.createElement('span')
  layer.className='cq-x-flight'
  stage.append(layer)
  const tween=(node,frames)=>animations.push(node.animate(frames,{duration:ms,fill:'both',easing:'linear'}))
  function travel(item,opening){
    const dx=full.x-small.x,dy=full.y-small.y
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
    const carrier=document.createElement('span'),tile=$(item,'.cq-x-icon').cloneNode(true),screen=$(item,'.cq-x-face').cloneNode(true)
    Object.assign(carrier.style,{position:'absolute',width:full.w+'px',height:full.h+'px',left:-full.w/2+'px',top:-full.h/2+'px'})
    carrier.append(tile,screen);layer.append(carrier)
    tween(carrier,keys);tween(screen,crop);tween(screen,fade)
    tween(tile,fade.map(k=>({opacity:Math.min(1,2-2*k.opacity)})))
  }
  travel(old,false);travel(incoming,true)
  old.style.visibility=incoming.style.visibility='hidden'
  const finish=()=>{
   if(film?.animations!==animations)return
   film=null
   animations.forEach(a=>a.cancel());layer.remove()
   old.style.visibility=incoming.style.visibility=''
   update();schedule()
  }
  film={animations,finish,manual}
  animations.at(-1).onfinish=finish
 }
 const observer=new Observer(entries=>{visible=entries.at(-1).isIntersecting;sync()})
 observer.observe(root)
 next.hidden=false
 next.addEventListener('click',()=>advance(),{signal})
 pause.addEventListener('click',()=>{
  paused=!paused;pause.setAttribute('aria-pressed',String(paused))
  pause.textContent=paused?'Reprendre':'Pause';sync()
 },{signal})
 reduced.addEventListener('change',sync,{signal})
 document.addEventListener('visibilitychange',sync,{signal})
 window.addEventListener('resize',()=>film?.finish(),{signal})
 const api={next:advance,destroy(){
  controller.abort();observer.disconnect();film?.finish();clearTimeout(timer)
  pause.hidden=next.hidden=true;pause.textContent='Pause';pause.setAttribute('aria-pressed','false');instances.delete(root)
 }}
 instances.set(root,api);sync()
 return api
}

const stories=Object.freeze({roadmap,workflow,steps,fan,capture,slot,selection,popover,swap})
const instances=new Map()
const within=(scope,selection)=>scope.matches?.(selection)?[scope,...all(scope,selection)]:all(scope,selection)
const storyOf=key=>Object.hasOwn(stories,key)?stories[key]:null
const millis=(value,fallback)=>value!=null&&value.trim()&&Number.isFinite(+value)&&+value>=0?Math.min(60000,+value):fallback
function scene(node){
 const name=node.dataset.cqScene
 if(name==='rotation'){
  const frames=Array.from(node.children).filter(el=>el.hasAttribute('data-cq-frame'))
  if(frames.length<2||node.matches('a,button'))return
  const at=millis(node.dataset.cqAt,950)
  const show=({tween,config,ease})=>{
   const selected=frames[config.index]
   const line=$(selected,'[data-cq-stroke]')
   if(line)tween(line,[{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],at+205,580,ease)
   else tween(selected,[{translate:'0 4px'},{translate:'0 0'}],at,330,ease)
  }
  return player(node,show,{loop:node.hasAttribute('data-cq-loop'),controls:true,
   start:millis(node.dataset.cqDelay,360),rest:Math.max(800,millis(node.dataset.cqRest,settings(node).rest)),
   rotation:[{frames,at,duration:320,mode:'replace'}]})
 }
 const parts=name==='series'?all(node,'[data-cq-act]').filter(n=>n.closest('[data-cq-scene]')===node&&storyOf(n.dataset.cqAct)).map(n=>[n,storyOf(n.dataset.cqAct),millis(n.dataset.cqAt,0)]):storyOf(name)
 if(!parts)return
 const token=settings(node)
 const loop=node.hasAttribute('data-cq-loop')
 if(loop&&node.matches('a,button'))return
 return player(node,parts,{
  start:millis(node.dataset.cqDelay,name==='series'?token.delay:360),
  rest:Math.max(800,millis(node.dataset.cqRest,token.rest)),loop,controls:node.hasAttribute('data-cq-controls')
 })
}
function enhance(node){
 if(node.dataset.cqInteraction==='exchange')return mountExchange(node)
 if(node.dataset.cqInteraction==="pills")return mountPills(node)
 if(instances.has(node))return
 const controller=new AbortController(),{signal}=controller
 const e=entrances(node)
 const kind=node.dataset.cqMotion,interaction=node.dataset.cqInteraction
 let disabled=false
 function replay(){
  if(!kind||!availableMotion()||disabled||!node.isConnected)return
  e.reset();e.settle()
  enterEffect(e,node,kind)
 }
 function ready(){
  if(disabled||!kind||!availableMotion())return
  if(node.hasAttribute('data-cq-immediate'))replay()
  else e.watch(node,(_,d)=>enterEffect(e,node,kind,d))
 }
 function disable(value=true){
  disabled=value
  if(disabled){e.reset();e.settle()}else ready()
 }
 const api={replay,disable,destroy(){
  if(!instances.has(node))return
  controller.abort();e.destroy();instances.delete(node)
 }}
 instances.set(node,api)
 if(interaction==='tabs')connectTabs(node,e,signal)
 if(interaction==='words')connectWords(node,signal)
 if(interaction==='fold'){
  const items=within(node,'details')
  for(const item of items)item.addEventListener('toggle',()=>{
   if(!item.open||item.querySelector(':focus-visible')||disabled)return
   e.rise($(item,':scope > :not(summary)'),0,settings(node).enter,6)
  },{signal})
 }
 if(interaction==='press'){
  for(const button of within(node,'button[aria-pressed]')){
   button.addEventListener('click',ev=>{
    const pressed=button.getAttribute('aria-pressed')!=='true'
    button.setAttribute('aria-pressed',String(pressed))
    if(!disabled&&ev.detail!==0)e.pressIn($(button,'svg'),0,settings(node).enter)
   },{signal})
  }
 }
 if(kind)reduced.addEventListener('change',()=>{if(!reduced.matches)ready()},{signal})
 ready()
}
function mount(scope=document){
 for(const node of within(scope,'[data-cq-scene]'))scene(node)
 for(const node of within(scope,'[data-cq-motion],[data-cq-interaction]'))enhance(node)
 return {destroy:()=>unmount(scope)}
}
function unmount(scope=document){
 for(const group of groups.values())if(scope.contains(group.area))group.api.destroy()
 for(const [el,api] of instances)if(scope.contains(el))api.destroy()
}
const api=Object.freeze({
 settings,run,player,span,stories,gestures,entrances,bars,roll,mount,unmount,
 get:el=>groups.get(el)?.api||instances.get(el)
})
window.CalqueMotion=api
if(window.Calque)window.Calque.motion=api
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mount(),{once:true})
else mount()

})()

(()=>{
 const $=s=>document.querySelector(s), views=[...document.querySelectorAll('.device-view')],buttons=[...document.querySelectorAll('[data-platform]')]
 const reel=$('.sx-reel'), toggle=$('.platforms .toggle'), reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let index=0,paused=false,visible=false,timer,animations=[]
 const base=document.currentScript.src,fr=document.documentElement.lang==='fr'
 const files=['','../v17/studio/dueday-ipad-insights-1400.webp','macbook/dark-1000.png','ret-consulting-'+(fr?'fr':'en')+'.png']
 const images=[]
 function preload(i){
  if(!files[i]||images[i])return
  const image=new Image()
  image.src=new URL(files[i],base)
  images[i]=image
 }
 const phone=matchMedia(document.querySelector('link[data-phone]').media)
 if(!phone.matches){
  files.forEach((_,i)=>preload(i))
  views.forEach(view=>view.querySelectorAll('img[loading=lazy]').forEach(img=>img.loading='eager'))
 }
 views.forEach(v=>v.insertAdjacentHTML('beforeend','<svg aria-hidden="true" data-cq-pointer viewBox="0 0 32 36"><path d="M2 2 28 21 16 22 9 33Z" fill="currentColor" stroke="white" stroke-width="2" stroke-linejoin="round"/></svg>'))
 let film
 function play(view,i){
  const img=view.querySelector('img')
  if(!img.naturalWidth||!view.clientWidth||reduced.matches)return
  film=CalqueMotion.run(view,({aim,screen,tween,flash,slide})=>{
   const {part,src,w,h}=screen(img)
   const target=(x,y)=>part('spot',[x-1,y-1,2,2])
   if(!i){
    const wheel=part('wheel',[19.7,45.2,30,30*w/h],src)
    wheel.style.borderRadius='50%'
    aim(target(22,52),710)
    aim(target(29,58),1386,false,0,0,810)
    flash(wheel,550,1800)
    tween(wheel,[{rotate:'0deg',easing:slide},{rotate:'-55deg',offset:.48,easing:slide},{rotate:'0deg'}],810,1200,'linear')
    aim(target(82,56),2150)
    const light=part('light',[0,0,100,100])
    light.style.background='white'
    flash(light,2200,180,.55)
   }else{
    const [x,y]=[[0,0],[85.5,9.4],[83.15,8.15],[fr?38.4:39.6,4.7]][i]
    aim(target(x,y),960)
    const next=part('result-screen',[0,0,100,100],images[i].src)
    tween(next,[{opacity:0,translate:i===1?'10% 0':i===3?'0 4%':'0 0'},{opacity:1,translate:'0 0'}],1040,380)
    if(i===1){
     tween(view.querySelector('.companion img+img'),[{opacity:0},{opacity:1}],1130,330)
     tween(view.querySelector('.companion'),[{translate:'0 0'},{translate:'0 -5px'},{translate:'0 0'}],970,620)
    }
    if(i===3||i===1)return
    aim(target(x,y),2440)
    tween(next,[{opacity:1},{opacity:0}],2520,340).effect.updateTiming({fill:'forwards'})
   }
  },400)
 }
 function schedule(){
  clearTimeout(timer)
  const running=visible&&!paused&&!document.hidden&&!reduced.matches&&!$('.device-stack').contains(document.activeElement)
  for(const a of film?.tracks||[]){
   if(!running)a.pause()
   else if(a.playState==='paused')a.play()
  }
  if(running)timer=setTimeout(()=>show((index+1)%views.length),3900)
 }
 let outgoing
 function show(i){
  preload(i)
  const before=views[index],view=views[i],changed=i!==index
  const motion=changed&&!reduced.matches&&!!view.animate
  const sameFrame=index>=2&&i>=2
  const dir=(i-index+4)%4===3?-1:1
  const from=reel.getBoundingClientRect().width
  outgoing?.remove()
  animations.forEach(a=>a.cancel());animations=[]
  if(motion){
   // Conserver l’écran tel qu’il était juste avant la fin du geste.
   outgoing=document.createElement('span')
   outgoing.className='device-out '+before.dataset.kind
   outgoing.inert=true
   outgoing.setAttribute('aria-hidden','true')
   for(const el of before.querySelectorAll(':scope > .screen,:scope > .companion,:scope > .caption')){
    const copy=el.cloneNode(true)
    const parts=el.querySelectorAll('*')
    copy.querySelectorAll('*').forEach((item,j)=>{
     if(!parts[j].getAnimations().length)return
     const style=getComputedStyle(parts[j])
     for(const prop of ['opacity','translate','rotate','scale','transform'])item.style[prop]=style[prop]
    })
    outgoing.append(copy)
   }
   $('.device-stack').append(outgoing)
  }
  film?.clear();film=null
  index=i
  views.forEach((v,j)=>{v.hidden=i!==j;buttons[j].setAttribute('aria-pressed',String(i===j))})
  reel.querySelector('i').className='sx-pico sx-pico--'+view.dataset.kind
  reel.querySelector('.sx-reel-word').textContent=view.dataset.label
  const frame=view.querySelector('img')
  if(!frame.complete&&phone.matches){
   frame.addEventListener('load',()=>{if(index===i){play(view,i);schedule()}},{once:true})
  }else play(view,i)
  if(motion){
   const ease='cubic-bezier(.22,.74,.19,1)'
   const animate=(el,frames,duration,delay=0,easing=ease)=>{
    const a=el.animate(frames,{duration,delay,easing,fill:'backwards'})
    animations.push(a)
    return a
   }
   const ghost=outgoing
   const old=ghost.querySelector('.screen'),next=view.querySelector('.screen')
   const phone=view.querySelector('.companion')
   const leave=(el,frames,duration,delay=0)=>{
    const a=animate(el,frames,duration,delay,'cubic-bezier(.44,0,.32,1)')
    a.effect.updateTiming({fill:'both'})
    return a
   }
   if(sameFrame){
    // Keep the laptop chassis still while the screen changes.
    leave(old,[{opacity:1},{opacity:0}],360).onfinish=()=>ghost.remove()
   }else if(ghost.classList.contains('iphone')&&phone&&phone.offsetWidth){
    const a=old.getBoundingClientRect(),b=phone.getBoundingClientRect()
    const move='translate('+(b.x-a.x+(b.width-a.width)/2)+'px,'+(b.y-a.y+(b.height-a.height)/2)+'px) scale('+b.width/a.width+')'
    leave(old,[{transform:'none'},{transform:move}],540)
    leave(old,[{opacity:1},{opacity:0}],175,425).onfinish=()=>ghost.remove()
    animate(phone,[{opacity:0},{opacity:1}],160,405)
    animate(next,[{opacity:0,transform:'translateX(-8%) scale(.82)'},{opacity:1,transform:'none'}],595,55)
   }else{
    const depth=(x,scale)=>'perspective(1050px) translateX('+x+'%) rotateY('+(-x*.55)+'deg) scale('+scale+')'
    leave(old,[{opacity:1,transform:'none'},{opacity:0,transform:depth(-dir*11,.84)}],320).onfinish=()=>ghost.remove()
    const small=ghost.querySelector('.companion')
    if(small)leave(small,[{opacity:1},{opacity:0,transform:'translate(-22%,8%) scale(.8)'}],240)
    animate(next,[{opacity:0,transform:depth(dir*10,.87)},{opacity:1,transform:'none'}],515,155)
    if(phone)animate(phone,[{opacity:0,transform:'translate(18%,8%) scale(.86)'},{opacity:1,transform:'none'}],420,245)
   }
   animate(reel,[{width:from+'px'},{width:reel.getBoundingClientRect().width+'px'}],460)
   animate(reel.firstElementChild,[{translate:'0 .22em',opacity:0},{translate:'0 0',opacity:1}],330,75)
   animate(ghost.querySelector('.caption'),[{opacity:1},{opacity:0}],135).effect.updateTiming({fill:'forwards'})
   animate(view.querySelector('.caption'),[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],320,145)
  }
  schedule()
 }
 function sync(){
  toggle.hidden=reduced.matches
  toggle.setAttribute('aria-label',document.documentElement.lang==='fr'?(paused?'Reprendre':'Mettre en pause'):(paused?'Resume':'Pause'))
  toggle.querySelector('path').setAttribute('d',paused?'M6 4l13 8-13 8z':'M8 5v14M16 5v14')
  schedule()
 }
 buttons.forEach((b,i)=>b.onclick=()=>show(i))
 toggle.onclick=()=>{paused=!paused;sync()}
 $('.platforms').hidden=false
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe($('.studio-show'))
 document.addEventListener('visibilitychange',schedule)
 $('.device-stack').addEventListener('focusin',schedule)
 $('.device-stack').addEventListener('focusout',()=>requestAnimationFrame(schedule))
 reduced.addEventListener('change',()=>{show(index);sync()})
 let width=0
 new ResizeObserver(([e])=>{
  if(e.contentRect.width!==width){width=e.contentRect.width;show(index)}
 }).observe($('.device-stack'))
 window.addEventListener('load',()=>show(index))
 show(0);sync()
})()

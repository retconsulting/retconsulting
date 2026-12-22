(()=>{
 const root=document.querySelector('.role-story'),value=document.querySelector('.role-value')
 const frames=[...root.querySelectorAll('.story-frame')],points=[...root.querySelectorAll('[data-step]')]
 const play=root.querySelector('.story-play'),controls=root.querySelector('.story-controls')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const period=6500,speed=period/3000,ease='cubic-bezier(.32,0,.2,1)'
 let index=0,tracks=[],paused=false,visible=false,clock,focused=false
 function animate(el,keys,delay,duration,easing=ease){
  const a=el.animate(keys,{delay:delay/speed,duration:duration/speed,easing,fill:'both'})
  tracks.push(a);return a
 }
 function run(){
  const moving=!paused&&visible&&!document.hidden&&!focused
  for(const a of tracks)if(a.playState!=='finished')moving?a.play():a.pause()
  play.toggleAttribute('data-paused',paused)
  play.setAttribute('aria-label',document.documentElement.lang==='fr'?(paused?'Reprendre la lecture':'Mettre en pause'):(paused?'Resume':'Pause'))
 }
 function show(n){
  tracks.forEach(a=>a.cancel());tracks=[]
  const frame=frames[n],from=value.getBoundingClientRect().width
  frames.forEach((f,j)=>{f.hidden=j!==n;points[j].setAttribute('aria-current',String(j===n))})
  const changed=index!==n
  index=n;value.textContent=points[n].getAttribute('aria-label')
  if(reduced.matches||paused||!frame.animate)return
  if(changed)animate(value,[{width:from+'px',opacity:0,translate:'0 .14em'},{opacity:1,translate:'0 0',offset:.72},{width:value.getBoundingClientRect().width+'px',opacity:1,translate:'0 0'}],0,420)
  const find=s=>frame.querySelector(s)
  animate(frame,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],0,350)
  if(n===0){
   const rows=frame.querySelectorAll('.priority'),hand=find('.hand')
   const pitch=rows[1].offsetTop-rows[0].offsetTop
   const move=y=>'translateY('+y+'px)'
   const drag=[{transform:move(2*pitch)},{transform:move(2*pitch)+' scale(1.035)',offset:.15,easing:ease},{transform:move(0)+' scale(1.035)',offset:.85},{transform:move(0)}]
   animate(rows[0],drag,1420,1420,'linear')
   animate(hand,[{opacity:0,translate:'18px 10px'},{opacity:1,translate:'0 0',offset:.22},{opacity:1,translate:'0 0',offset:.84},{opacity:0,translate:'16px 7px'}],650,2750)
   animate(hand,[{transform:move(2*pitch)},{transform:move(0)}],1633,994)
   for(let j=1;j<=2;j++)animate(rows[j],[{transform:move(-pitch)},{transform:move(0)}],j===2?1760:2060,580)
  }else if(n===1){
   animate(find('.client'),[{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],380,490)
   animate(find('.client span'),[{backgroundColor:'transparent'},{backgroundColor:'var(--cq-tint)'}],1180,550)
   frame.querySelectorAll('.phase').forEach((el,j)=>animate(el,[{opacity:0,translate:'-6px 0'},{opacity:1,translate:'0 0'}],1920+670*j,500))
  }else{
   frame.querySelectorAll('.rule').forEach((el,j)=>animate(el,[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],420+j*820,480))
   animate(find('.running'),[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.88},{opacity:0}],2060,1580,'linear')
   animate(find('.running i'),[{transform:'rotate(0)'},{transform:'rotate(720deg)'}],2060,1580,'linear')
   animate(find('.passed'),[{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 0'}],3630,320)
   const check=find('.passed path')
   check.setAttribute('pathLength','1')
   animate(check,[{strokeDasharray:1,strokeDashoffset:1},{strokeDasharray:1,strokeDashoffset:0}],3800,350)
  }
  clock=animate(frame,[{opacity:1},{opacity:0}],period-240,240)
  clock.effect.updateTiming({fill:'forwards'})
  clock.finished.then(()=>{if(tracks.includes(clock)&&!paused)show((index+1)%3)},()=>{})
  run()
 }
 points.forEach((el,j)=>el.onclick=()=>show(j))
 root.querySelector('[data-story-next]').onclick=()=>show((index+1)%3)
 play.onclick=()=>{paused=!paused;if(!paused&&!tracks.length)show(index);run()}
 function init(){play.hidden=reduced.matches||!value.animate;controls.hidden=false;show(index)}
 reduced.addEventListener('change',init)
 document.addEventListener('visibilitychange',run)
 root.querySelector('.story-stage').addEventListener('focusin',()=>{focused=true;run()})
 root.querySelector('.story-stage').addEventListener('focusout',()=>{focused=false;run()})
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;run()}).observe(root)
 init()
})()

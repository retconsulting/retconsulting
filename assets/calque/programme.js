(() => {
  const root = document.querySelector('#programme #finder');
  if (!root) return;
  const fr = document.documentElement.lang === 'fr';
  const t = (a,b) => fr ? a : b;
  const el = (selector, host=root) => host.querySelector(selector);
  const all = (selector, host=root) => [...host.querySelectorAll(selector)];
  const steps = ['tool','team','level','format'];
  const panes = [...steps, 'result'].map(key => el(`[data-cf-step="${key}"]`));
  const dots = all('[data-cf-for]');
  const choices = new Map();
  const back=el('[data-cf-back]'), restart=el('[data-cf-restart]'), count=el('[data-cf-count]');
  const card=el('.cf-pick'), copy=el('[data-cf-copy]'), said=el('[data-cf-said]');
  const copyLabel=el('span',copy).textContent;
  const form=document.getElementById('contact-form');
  const custom=el('#cf-tool-name'), other=el('.cf-other'), entry=el('#cf-tool-entry');
  const identify=btn=>btn.dataset.key || btn.dataset.value;
  const find=(index,id)=>all('[data-value]',panes[index]).find(b=>identify(b)===id);
  let customAnswer='';
  function revealOther(visible,focus=false){
    entry.hidden=!visible;
    custom.disabled=!visible;
    other.setAttribute('aria-expanded',String(visible));
    if(focus && visible)custom.focus();
  }
  function selected(){
    const values=Object.fromEntries([...choices].map(([key,b])=>[key,identify(b)]));
    if(values.tool==='other')values.other=customAnswer;
    values.goal=goal.value;
    return values;
  }
  function label(button,answer=customAnswer){
    return button===other ? answer : button.dataset.label;
  }
  const example = document.getElementById('learning');
  let at=0, editing=false, timer;
  const goal=el('#training-goal'), panel=el('.cf-goal');
  // Sur mobile, le champ reste entre les quatre réponses et le bouton de préremplissage.
  const compact=matchMedia('(max-width:860px)');
  function placeGoal(){
    const focused=panel.contains(document.activeElement)?document.activeElement:null;
    if(compact.matches)el('.cf-summary').after(panel);
    else el('.cf-intro').append(panel);
    focused?.focus({preventScroll:true});
  }
  placeGoal();
  compact.addEventListener('change',placeGoal);
  function result(){
    for(const key of steps){
      const btn=el(`[data-edit="${key}"]`);
      el('b',btn).textContent=label(choices.get(key));
      btn.setAttribute('aria-label',t('Modifier','Change')+' · '+el('small',btn).textContent+' · '+label(choices.get(key)));
      if(key==='tool'){
        const logo=el('img,.vp-mark',choices.get(key));
        const holder=el('.cf-symbol',btn);
        holder.querySelector('svg').toggleAttribute('hidden',!!logo);
        holder.querySelector('img,.vp-mark')?.remove();
        if(logo)holder.append(logo.cloneNode(true));
      }
    }
    resetCopy();
  }
  function resetCopy(){
    clearTimeout(timer);
    el('span',copy).textContent=copyLabel;
    said.textContent='';
  }
  goal.addEventListener('input',resetCopy);
  function show(next,move=true){
    at=next;
    revealOther(next===0 && choices.get('tool')===other);
    const complete=next===steps.length;
    root.classList.toggle('cf-complete',complete);
    el('.cf-overview').hidden=complete;
    panel.hidden=!complete;
    // L’exemple animé s’efface dès que la personne a commencé son propre programme.
    example.hidden=next!==0||editing;
    panes.forEach((pane,i)=>pane.hidden=i!==next);
    for(const [i,key] of steps.entries()){
      const dot=dots[i], answer=el('[data-cf-answer]',dot);
      const current=choices.get(key);
      answer.textContent=current ? label(current) : answer.dataset.empty;
      dot.classList.toggle('is-done',!!current);
      if(next===i) dot.setAttribute('aria-current','step');
      else dot.removeAttribute('aria-current');
      for(const b of all('[data-value]',panes[i]))b.setAttribute('aria-pressed',String(b===current));
    }
    back.hidden=!editing&&next===0;
    restart.hidden=!complete;
    count.textContent=complete?'':count.dataset.template.replace('{i}',next+1);
    if(complete)result();
    if(!move)return;
    const question=complete&&!compact.matches?el('#goal-heading'):el('.vp-builder-q',panes[next]);
    question.focus({preventScroll:true});
    const visibleArea=complete&&!compact.matches?root:card;
    const box=visibleArea.getBoundingClientRect();
    const top=(document.querySelector('.topbar')?.getBoundingClientRect().bottom||0)+16;
    if(box.top<top||box.bottom>innerHeight-10)visibleArea.scrollIntoView({block:'start',behavior:'instant'});
  }
  // Un bloc par réponse. Seules les chaînes produites par la page changent de langue.
  function summary(values){
    const rows=[t('Je souhaite organiser une formation pour mon équipe.','I would like to arrange training for my team.')];
    for(const [i,key] of steps.entries()){
      const button=find(i,values[key]);
      if(!button)return null;
      rows.push(el('b',dots[i]).textContent+' · '+label(button,values.other));
    }
    const task=values.goal.trim();
    if(task)rows.push(t('Objectif','Goal')+' · '+task);
    return rows;
  }
  function draft(){
    const [opening,...rows]=summary(selected());
    return [opening,'',...rows.slice(0,4),...(rows[4]?['',rows[4]]:[])].join('\n');
  }
  form.addEventListener('ret:snapshot',({detail})=>{
    if(at===0 && !editing && entry.hidden && !choices.size)return;
    detail.active=true;
    detail.finder={at,editing,values:selected(),input:custom.value,open:!entry.hidden};
  });
  form.addEventListener('ret:restore',({detail})=>{
    // Le brouillon peut encore exister après « Recommencer ».
    if(detail.previous?.values)detail.localRows=summary(detail.previous.values);
    if(detail.pending?.values)detail.localPending=summary(detail.pending.values);
    const state=detail.finder;
    if(!state || !panes[state.at] || !state.values)return;
    choices.clear();
    customAnswer=state.values.other || '';
    custom.value=state.input;
    goal.value=state.values.goal;
    for(const [i,key] of steps.entries()){
      const button=find(i,state.values[key]);
      if(button)choices.set(key,button);
    }
    editing=state.editing && choices.size===steps.length;
    show(choices.size===steps.length?state.at:Math.min(state.at,nextQuestion(0)),false);
    if(at===0)revealOther(state.open);
  });
  async function copyRequest(){
    const note=draft();
    let done=false;
    try{await navigator.clipboard.writeText(note);done=true;}
    catch{
      const field=document.createElement('textarea');
      field.className='cf-field';
      field.value=note;
      root.append(field);
      field.readOnly=true;
      field.select();
      try{done=document.execCommand('copy');}catch{}
      field.remove();
      copy.focus({preventScroll:true});
    }
    said.textContent=el('span',copy).textContent=done?t('Copié','Copied'):t('Copie indisponible','Copy unavailable');
    clearTimeout(timer);
    timer=setTimeout(resetCopy,2400);
  }
  function useChoice(button){
    choices.set(steps[at],button);
    const next=editing?steps.length:nextQuestion(at+1);
    editing=false;
    show(next);
  }
  function confirmOther(){
    custom.setCustomValidity(custom.value.trim() ? '' : t('Indiquez le nom de l’outil.','Enter the tool name.'));
    if(!custom.reportValidity())return;
    customAnswer=custom.value.trim();
    useChoice(other);
  }
  custom.addEventListener('input',()=>custom.setCustomValidity(''));
  custom.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.isComposing){event.preventDefault();confirmOther();}
  });
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-value') && panes[at].contains(button)){
      if(button===other)revealOther(entry.hidden,true);
      else useChoice(button);
    }else if(button.hasAttribute('data-cf-continue')){
      confirmOther();
    }else if(button.dataset.edit){
      editing=true;
      show(steps.indexOf(button.dataset.edit));
    }else if(button===back){
      const next=editing?steps.length:Math.max(0,at-1);
      editing=false;
      show(next);
    }else if(button===restart){
      choices.clear();
      goal.value=customAnswer=custom.value='';
      custom.setCustomValidity('');
      editing=false;
      show(0);
    }else if(button===copy)copyRequest();
    else if(button.hasAttribute('data-cf-ask') && at===steps.length){
      const values=selected();
      form.dispatchEvent(new CustomEvent('ret:programme',{detail:{values,rows:summary(values)}}));
    }
  });
  function nextQuestion(index){
    while(index<steps.length && choices.has(steps[index]))index++;
    return index;
  }
  const params=new URLSearchParams(location.search);
  for(const [i,key] of ['builder','team','level','format'].entries()){
    const raw=params.get(key);
    const mapped=({chatgpt:'openai',dev:'development','Project delivery':'project',Executive:'leadership'})[raw]||raw;
    const candidate=find(i,mapped)||all('[data-value]',panes[i]).find(b=>b.dataset.value===mapped);
    if(candidate===other)continue;
    if(!candidate)continue;
    choices.set(steps[i],candidate);
  }
  root.hidden=false;
  show(nextQuestion(0),false);
  // Sans JavaScript, le lien reste sur la section et son accès au formulaire.
  document.querySelector('.vp-open .vp-actions a[href="#programme"]')?.setAttribute('href','#finder');
  if(location.hash==='#finder')root.scrollIntoView({block:'start',behavior:'instant'});
})();

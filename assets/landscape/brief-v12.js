(() => {
  // The page language decides every word this script writes. Form values stay as they are: they are keys.
  const FR = document.documentElement.lang === 'fr';
  const t = (en, fr) => FR ? fr : en;
  const home = t('/', '/fr/');
  const form = document.getElementById('contact-form');
  const section = document.getElementById('contact');
  const enquiry = form.closest('details');
  const {name, email, need, message} = form.elements;
  const picker = document.getElementById('contact-topic');
  const topic = document.getElementById('brief-topic');
  const fallback = document.getElementById('contact-fallback');
  const preview = document.getElementById('contact-message');
  const copy = document.getElementById('contact-copy');
  const errorBox = document.getElementById('contact-error');
  const services = new Map([['advisory','RET Consulting'],['studio','RET Studio'],['learning','RET Learning']]);
  const pageService = services.get(section.dataset.service) || '';
  need.value = pageService;
  let personalService = pageService;
  const sessions = new Map(Array.from(document.querySelectorAll('.workshop-sheet [data-session]'),
    panel => [panel.dataset.session, panel.querySelector('h3').textContent]));
  for (const link of document.querySelectorAll('[data-session-brief]')) {
    link.href = home + '?service=learning&session=' + link.closest('[data-session]').dataset.session + '#contact';
  }
  function resetPreview() {
    fallback.classList.remove('is-open');
    preview.textContent = '';
    copy.textContent = t('Copy the message', 'Copier le message');
  }
  function topicId(){
    return picker.selectedOptions[0]?.dataset.topic || (picker.value===picker.dataset.team?'product-team':picker.value);
  }
  function showReference(text) {
    picker.querySelector('[data-context]')?.remove();
    const match=Array.from(picker.options).find(o=>o.dataset.service===need.value&&
      (o.dataset.topic===text||o.dataset.alternate===text||o.value===text));
    if(match)text=match.value;
    else if(need.value==='RET Consulting'){
      if(['product-team','Rôle produit dans votre équipe','Embedded product role','Renfort pour mon équipe produit','Support for my product team'].includes(text))text=picker.dataset.team;
      if(['Autre','Other'].includes(text))text=picker.querySelector('[data-topic="other-consulting"]').value;
    }
    if (text && !Array.from(picker.options).some(o => o.value === text && o.dataset.service === need.value)) {
      const entry = new Option(text,text);
      entry.dataset.context = '';
      entry.dataset.service = need.value;
      picker.add(entry,1);
      picker.selectedIndex = 1;
    } else picker.value = text;
    topic.textContent = picker.selectedOptions[0].text;
    resetPreview();
  }
  function applyLink(url) {
    const service = services.get(url.searchParams.get('service'));
    if (!service || url.hash !== '#contact') return false;
    const session = url.searchParams.get('session')?.toUpperCase();
    const sessionId = service === 'RET Learning' && /^[SLB]\d{2}$/.test(session || '') ? session : '';
    const detail = (url.searchParams.get('topic') || '').replace(/\s+/g,' ').trim().slice(0,160);
    need.value = service;
    showReference([sessionId, detail || sessions.get(sessionId)].filter(Boolean).join(' · '));
    enquiry.open = true;
    return true;
  }
  function neutralContext() {
    need.value = personalService;
    showReference('');
  }
  function syncLink() {
    const url = new URL(location.href);
    if (!url.searchParams.has('service') || url.hash !== '#contact') return;
    url.searchParams.delete('session');
    url.searchParams.delete('topic');
    const selected = [...services].find(([, label]) => label === need.value);
    if (selected && picker.value) url.searchParams.set('topic',topicId());
    if (selected) url.searchParams.set('service', selected[0]);
    else url.searchParams.delete('service');
    history.replaceState(history.state, '', url);
  }
  enquiry.hidden = false;
  if (applyLink(new URL(location.href))) {
    // Native fragment scrolling can begin before the expanded form and web fonts have settled.
    const showContact = () => {if (location.hash === '#contact') section.scrollIntoView({behavior:'instant'});};
    showContact();
    window.addEventListener('load', showContact, {once:true});
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href);
    // Links to this page's own #contact (or to the home page's, from the home page) stay on the page.
    const page = path => path.replace(/index\.html$/, '');
    if (url.origin !== location.origin || page(url.pathname) !== page(location.pathname) || !url.hash) return;
    const destination = document.getElementById(url.hash.slice(1));
    if (!destination) return;
    const contextual = applyLink(url);
    // Revisiting a plain homepage anchor from a service URL must keep the visitor's typed draft.
    if (!contextual && (url.search !== '' || !new URL(location.href).searchParams.has('service'))) return;
    if (!contextual) neutralContext();
    event.preventDefault();
    if (url.href !== location.href) history.pushState(null, '', url);
    if (contextual) enquiry.querySelector('summary').focus({preventScroll:true});
    else {
      if (!destination.hasAttribute('tabindex')) destination.tabIndex = -1;
      destination.focus({preventScroll:true});
    }
    destination.scrollIntoView({behavior:'instant'});
  });
  window.addEventListener('popstate', () => {
    if (!applyLink(new URL(location.href))) neutralContext();
  });
  need.addEventListener('change', () => {
    personalService = need.value;
    showReference('');
    syncLink();
  });
  picker.addEventListener('change', () => {
    const option = picker.selectedOptions[0];
    need.value = option.dataset.service || pageService;
    personalService = need.value;
    showReference(option.value);
    syncLink();
  });

  // Amélioration progressive. Le select conserve la valeur et les événements du formulaire.
  function enhanceSubjects(){
    const field = picker.closest('label')
    const wrap = document.createElement('div')
    wrap.className = 'subject-picker'
    wrap.dataset.brand = 'consulting'
    const make = (tag,cls,parent,text) => {
      const el = document.createElement(tag)
      el.className = cls
      if(tag==='button') el.type='button'
      if(text) el.textContent=text
      parent.append(el)
      return el
    }
    const trigger = make('button','brief-reference',wrap)
    trigger.id='brief-reference'
    trigger.setAttribute('aria-controls','subject-panel')
    trigger.setAttribute('aria-expanded','false')
    trigger.append(field.querySelector('span'),field.querySelector('svg'))
    topic.removeAttribute('aria-hidden')
    picker.hidden = true
    wrap.append(picker)
    field.replaceWith(wrap)
    const panel = make('div','subject-panel',wrap)
    panel.id='subject-panel'
    panel.hidden=true
    const filters = make('div','subject-filters',panel)
    filters.setAttribute('role','group')
    filters.setAttribute('aria-label',t('Services','Services'))
    const choices = make('div','subject-choices',panel)
    choices.setAttribute('role','group')
    const clear = make('button','subject-clear',panel,t('Clear subject','Effacer l’objet'))
    const groups = Array.from(picker.querySelectorAll('optgroup'))
    const key = group => group.firstElementChild.dataset.service
    const marks={"consulting":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"currentColor\" width=\"24\" height=\"24\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.25\"><ellipse cx=\"9\" cy=\"12\" rx=\"6\" ry=\"9\" transform=\"rotate(32 9 12)\"/><ellipse cx=\"15\" cy=\"12\" rx=\"6\" ry=\"9\" transform=\"rotate(32 15 12)\"/></g></svg>","studio":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"currentColor\" width=\"24\" height=\"24\"><path d=\"M12 0C11.3 8.6 9 11 0 12c9 1 11.3 3.4 12 12 1-8.6 3.3-11 12-12C15.3 11 13 8.6 12 0Z\"/><circle cx=\"20\" cy=\"4\" r=\"2.4\"/></svg>","learning":"<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\" fill=\"currentColor\" width=\"24\" height=\"24\"><path d=\"M1 4Q6 3 11 7V22Q6 18 1 19Z\"/><path d=\"M13 7Q18 3 23 4V19Q18 18 13 22Z\" fill-opacity=\".72\"/><path d=\"M12 6Q14 2 19 0v2q-4 0-7 4\"/></svg>"}
    const icons={
      consulting:['M4 5h16v14H4z M4 10h16M9 10v9','M5 6h14M5 12h14M5 18h14M8 4v4m8 2v4m-6 2v4','M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6'],
      studio:['M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2M11 19h2','M3 4h18v13H3z M12 17v3m-4 0h8','M3 4h18v16H3zM3 9h18M6 6.5h.2M9 6.5h.2'],
      learning:['M15 21v-2a6 5 0 0 0-12 0v2M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 5a3 3 0 0 1 0 6m1 4q4 1 4 5','M9 8l3-3a5 5 0 0 1 7 7l-3 3M15 16l-3 3a5 5 0 0 1-7-7l3-3M9 15l6-6']
    }
    const buttons = groups.map(group=>{
      const button=make('button','',filters,group.label.replace(/^RET /,''))
      button.dataset.brand=group.dataset.key
      button.insertAdjacentHTML('afterbegin',marks[group.dataset.key])
      button.onclick=()=>render(group)
      return button
    })
    function render(group){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(groups[i]===group)))
      choices.dataset.brand=group.dataset.key
      choices.replaceChildren()
      choices.setAttribute('aria-label',group.label)
      for(const option of picker.options){
        if(option.dataset.service!==key(group))continue
        const row=make('button','subject-choice',choices,option.text)
        const index=Array.from(group.children).indexOf(option)
        const path=index<0?'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3':icons[group.dataset.key][index]||'M5 12h.2M12 12h.2M19 12h.2'
        row.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(index===group.children.length-1?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>')
        row.setAttribute('aria-pressed',String(option.selected))
        row.onclick=()=>choose(option.index)
      }
      clear.hidden=!picker.value
    }
    function close(focus=false){
      panel.hidden=true
      trigger.setAttribute('aria-expanded','false')
      if(focus)trigger.focus({preventScroll:true})
    }
    function choose(index){
      picker.selectedIndex=index
      picker.dispatchEvent(new Event('change',{bubbles:true}))
      close(true)
    }
    clear.onclick=()=>choose(0)
    function open(){
      render(groups.find(g=>key(g)===need.value)||groups[0])
      panel.hidden=false
      trigger.setAttribute('aria-expanded','true')
      const box=trigger.getBoundingClientRect()
      const limit=window.visualViewport?.height||innerHeight
      const up=limit-box.bottom<panel.scrollHeight+18 && box.top-90>limit-box.bottom
      panel.classList.toggle('above',up)
      panel.style.maxHeight=Math.max(150,Math.min(limit-104,up?box.top-90:limit-box.bottom-16))+'px'
      panel.scrollTop=0
    }
    trigger.onclick=()=>panel.hidden?open():close()
    wrap.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close(true);return}
      if(e.target===trigger&&['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault()
        if(panel.hidden)open()
        choices.querySelector('[aria-pressed=true],:only-child')?.focus()
        if(document.activeElement===trigger)choices.firstElementChild.focus()
        return
      }
      if(panel.hidden||e.target===trigger)return
      const horizontal=filters.contains(e.target)
      const list=horizontal?buttons:[...choices.children]
      const i=list.indexOf(e.target)
      if(i<0)return
      if(horizontal&&e.key==='ArrowDown'){e.preventDefault();choices.firstElementChild.focus();return}
      const next={Home:0,End:list.length-1,[horizontal?'ArrowLeft':'ArrowUp']:(i+list.length-1)%list.length,[horizontal?'ArrowRight':'ArrowDown']:(i+1)%list.length}[e.key]
      if(next===undefined)return
      e.preventDefault()
      if(horizontal)render(groups[next])
      list[next].focus()
    })
    document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))close()})
    document.addEventListener('focusin',e=>{if(!wrap.contains(e.target))close()})
    enquiry.addEventListener('toggle',()=>{if(!enquiry.open)close()})
    window.addEventListener('popstate',()=>close())
  }
  enhanceSubjects()

  // Ce module est inclus dans le script classique pour fonctionner aussi en file://.
function draftText(rows){
  return [rows[0],'',...rows.slice(1,5),...(rows[5]?['',rows[5]]:[])].join('\n');
}

// Les réponses générées ont des clés stables. Un visiteur peut modifier n’importe
// quelle ligne, y compris au milieu du bloc, ou ajouter un mot avant et après.
function reviseDraft(current, oldRows, rows, translating=false){
  const next=draftText(rows);
  if(!oldRows)return {text:current.trim()?current+'\n\n'+next:next};
  if(!current.trim())return {text:translating?current:next};
  const old=draftText(oldRows);
  // Une note sur la dernière ligne est une modification de cette réponse.
  // Chercher le bloc entier entre deux sauts de ligne, pas un simple préfixe.
  const body='\n'+current+'\n', full='\n'+old+'\n';
  if(body.includes(full))return {text:body.replace(full,()=>'\n'+next+'\n').slice(1,-1)};
  const kept=current.split('\n'), updated=[...kept];
  let conflict=false, recognised=false;
  const prefix=line=>line.includes(' · ')?line.slice(0,line.indexOf(' · ')+3):'';
  // Travailler à rebours pour préserver les indices quand l’objectif est multiligne.
  for(let i=oldRows.length-1;i>=0;i--){
    const before=oldRows[i], after=rows[i]||'';
    const parts=before.split('\n');
    const exact=kept.findIndex((value,k)=>value===parts[0]&&parts.every((s,j)=>kept[k+j]===s));
    if(exact>=0){
      recognised=true;
      const removeGap=!after && i===5 && kept[exact-1]==='';
      const start=removeGap?exact-1:exact, count=parts.length+Number(removeGap);
      for(const lines of [kept,updated])lines.splice(start,count,...(after?[after]:[]));
      continue;
    }
    const label=prefix(before);
    const index=label?kept.findIndex(line=>line.startsWith(label)):-1;
    if(index>=0)recognised=true;
    if(translating){
      // Si la valeur est personnalisée, ne traduire que son libellé.
      if(index>=0)kept[index]=prefix(after)+kept[index].slice(label.length);
    }else if(after!==before && (index<0 || kept[index]!==after)){
      conflict=true;
      if(index>=0 && after)updated[index]=after;
      else if(index>=0){
        updated.splice(index,1);
        if(i===5 && updated[index-1]==='')updated.splice(index-1,1);
      }else if(after){
        const prev=prefix(oldRows[i-1]||'');
        const anchor=prev?updated.findIndex(line=>line.startsWith(prev)):-1;
        updated.splice(anchor<0?updated.length:anchor+1,0,after);
      }
    }
  }
  if(!translating&&!recognised)return {text:current,alternative:next};
  if(!oldRows[5]&&rows[5]){
    for(const lines of [kept,updated]){
      const index=lines.indexOf(rows[4]);
      lines.splice(index<0?lines.length:index+1,0,'',rows[5]);
    }
  }
  return {text:kept.join('\n'),alternative:conflict?updated.join('\n'):undefined};
}

  // Le résumé envoyé au formulaire et les quatre choix en cours peuvent différer.
  // Les deux états sont conservés séparément lors d’un changement de langue.
  let previous=null, pending=null;
  const conflict=document.getElementById('draft-conflict');
  function resizeMessage(){
    message.rows=Math.min(12,Math.max(6,message.value.split('\n').length+1));
    const height=parseFloat(getComputedStyle(message).lineHeight);
    if(height && message.scrollHeight>message.clientHeight){
      message.rows=Math.min(16,message.rows+Math.ceil((message.scrollHeight-message.clientHeight)/height));
    }
    message.scrollTop=0;
  }
  function finish(text,source){
    pending=null;
    conflict.hidden=true;
    previous=source;
    message.value=text;
    message.dispatchEvent(new Event('input',{bubbles:true}));
    resizeMessage();
    const first=[name,email].find(field=>!field.value.trim())||message;
    first.focus({preventScroll:true});
    enquiry.scrollIntoView({block:'start',behavior:'instant'});
    if(first.getBoundingClientRect().bottom>innerHeight)first.scrollIntoView({block:'center',behavior:'instant'});
  }
  function prefill(source,selectTopic=true){
    if(pageService!=='RET Learning'||!source?.rows)return;
    if(selectTopic){
      need.value=personalService='RET Learning';
      showReference('training');
    }
    enquiry.open=true;
    const result=reviseDraft(message.value,previous?.rows,source.rows);
    if(result.alternative===undefined){finish(result.text,source);return;}
    pending=source;
    conflict.hidden=false;
    conflict.querySelector('button').focus({preventScroll:true});
    conflict.scrollIntoView({block:'center',behavior:'instant'});
  }
  if(conflict){
    form.addEventListener('ret:programme',event=>prefill(event.detail));
    conflict.addEventListener('click',event=>{
      const choice=event.target.closest('button');
      if(!pending||!choice)return;
      // Relire la saisie au moment du choix, même si elle a changé entre-temps.
      const result=reviseDraft(message.value,previous?.rows,pending.rows);
      finish(choice.hasAttribute('data-new')?result.alternative??result.text:result.text,pending);
    });
  }

  // Un changement de langue annulé ne doit pas créer de copie du formulaire.
  // Seule la page qui quitte réellement l’écran effectue le transfert.
  const key='ret:language:1';
  const pageId=path=>path.replace(/index\.html$/,'');
  const lifetime=30000;
  let transfer=null, expiry;
  function cancelTransfer(){
    clearTimeout(expiry);
    transfer=null;
  }
  function cleanExpired(){
    if(transfer && transfer.until<=Date.now())cancelTransfer();
    try{
      const data=sessionStorage.getItem(key);
      if(!data)return;
      const until=JSON.parse(data)?.until;
      if(!(Number.isFinite(until) && until>Date.now() && until<=Date.now()+lifetime))sessionStorage.removeItem(key);
    }catch{
      try{sessionStorage.removeItem(key);}catch{/* Stockage désactivé. */}
    }
  }
  document.addEventListener('click',event=>{
    cancelTransfer();
    const lang=event.target.closest('.rc-langtoggle a:not(.is-active)');
    if(!lang || lang.target || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
    const dest=new URL(lang.href);
    if(dest.protocol!==location.protocol || dest.origin!==location.origin || lang.hreflang!==t('fr','en'))return;
    transfer={event,path:pageId(dest.pathname),lang:lang.hreflang,until:Date.now()+lifetime};
    expiry=setTimeout(cleanExpired,lifetime);
  });
  window.addEventListener('pagehide',()=>{
    const intent=transfer;
    cancelTransfer();
    if(!intent || intent.event.defaultPrevented || intent.until<=Date.now())return;
    const state={
      path:intent.path,lang:intent.lang,until:intent.until,
      name:name.value,email:email.value,message:message.value,service:need.value,
      topic:topicId(),open:enquiry.open,previous,pending
    };
    form.dispatchEvent(new CustomEvent('ret:snapshot',{detail:state}));
    if(!state.active&&!state.open&&!state.topic&&!state.name&&!state.email&&!state.message)return;
    try{
      sessionStorage.setItem(key,JSON.stringify(state));
      // Un onglet suspendu peut reprendre sans nouvelle lecture du formulaire.
      setTimeout(cleanExpired,Math.max(0,intent.until-Date.now()));
    }catch{/* La navigation reste possible. */}
  });
  window.addEventListener('pageshow',cleanExpired);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)cleanExpired();
  });
  function takeSnapshot(){
    try{
      const data=sessionStorage.getItem(key);
      if(!data)return;
      sessionStorage.removeItem(key);
      const state=JSON.parse(data);
      const now=Date.now();
      if(state?.path!==pageId(location.pathname) || state.lang!==document.documentElement.lang ||
        !Number.isFinite(state.until) || state.until<=now || state.until>now+lifetime)return;
      if(['name','email','message','service'].every(k=>typeof state[k]==='string'))return state;
    }catch{/* La navigation reste utilisable sans stockage. */}
  }
  function restore(){
    const state=takeSnapshot();
    if(!state)return;
    form.dispatchEvent(new CustomEvent('ret:restore',{detail:state}));
    name.value=state.name;
    email.value=state.email;
    message.value=state.message;
    need.value=personalService=state.service;
    showReference(state.topic);
    enquiry.open=state.open;
    if(state.previous && state.localRows){
      message.value=reviseDraft(state.message,state.previous.rows,state.localRows,true).text;
      previous={values:state.previous.values,rows:state.localRows};
      resizeMessage();
    }
    if(state.pending&&state.localPending)prefill({values:state.pending.values,rows:state.localPending},false);
    for(const field of [name,message])checkWhitespace(field);
    const focus=state.open?enquiry:state.active?document.querySelector('#finder .cf-pick'):null;
    if(focus)window.addEventListener('load',()=>requestAnimationFrame(()=>{
      if(!location.hash||['#contact','#programme','#finder','#learning'].includes(location.hash)){
        focus.scrollIntoView({block:'start',behavior:'instant'});
      }
    }),{once:true});
  }

  const checks = new Map([
    [name, t('Enter your name.', 'Indiquez votre nom.')],
    [email, t('Enter a valid email address.', 'Indiquez une adresse e-mail valide.')],
    [message, t('Tell me in one sentence what you’d like to do.', 'Décrivez en une phrase ce que vous souhaitez faire.')]
  ]);
  function checkWhitespace(field) {
    if (field === name || field === message) field.setCustomValidity(field.value && !field.value.trim() ? checks.get(field) : '');
  }
  function mark(field, invalid) {
    const help = document.getElementById(field.getAttribute('aria-describedby'));
    field.closest('.au-field__box').classList.toggle('au-field__box--error', invalid);
    help.classList.toggle('au-field__help--error', invalid);
    help.textContent = invalid ? checks.get(field) : '';
    help.hidden = !invalid;
    if (invalid) field.setAttribute('aria-invalid','true');
    else field.removeAttribute('aria-invalid');
    errorBox.hidden = !form.querySelector('[aria-invalid="true"]');
  }
  form.addEventListener('invalid', event => {if (checks.has(event.target)) mark(event.target, true);}, true);
  form.addEventListener('input', event => {
    checkWhitespace(event.target);
    if (event.target.hasAttribute('aria-invalid')) mark(event.target, !event.target.validity.valid);
    resetPreview();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if(pending){conflict.querySelector('button').focus();return;}
    checkWhitespace(name);
    checkWhitespace(message);
    if (!form.reportValidity()) return;
    for (const field of checks.keys()) if (field.hasAttribute('aria-invalid')) mark(field, false);
    const service = need.value;
    const label = picker.value || t('Contact request','Demande de contact');
    const subject = `[${service || 'RET Consulting'}] ${label} — ${name.value.trim()}`;
    const lines = [
      t('Name: ', 'Nom\u00a0: ') + name.value.trim(),
      t('Email: ', 'E-mail\u00a0: ') + email.value.trim()
    ];
    if (service) lines.push(t('Service: ', 'Service\u00a0: ') + service);
    if (picker.value) lines.push(t('Subject: ', 'Objet\u00a0: ') + picker.value);
    const body = [...lines, '', t('Your request:', 'Votre demande\u00a0:'), message.value.trim().replace(/\r?\n/g,'\r\n')].join('\r\n');
    const to = 'retbaz@retconsulting.be';
    preview.textContent = `${t('To:', 'À\u00a0:')} ${to}\n${t('Subject:', 'Objet\u00a0:')} ${subject}\n\n${body}`;
    fallback.classList.add('is-open');
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  restore();
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(preview.textContent);
        copy.textContent = t('Copied', 'Copié');
      } catch {
        preview.focus();
        const range = document.createRange();
        range.selectNodeContents(preview);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = t('Select and copy the message', 'Sélectionnez et copiez le message');
      }
    });
  }
})();

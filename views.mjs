import {icon as i} from './icons.mjs'
import {rank,left,MIN,day,reversible} from './model.mjs'
import {permission} from './alerts.mjs'

const nav=[['home','LayoutGrid','Übersicht'],['tasks','ListChecks','Aufgaben'],['history','History','Verlauf'],['settings','Settings','Einstellungen']]
const lang='de-DE'
export const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const petName=c=>c.petName?.trim()||(c.pet?'Fuchs':'Drache')
const dateText=t=>new Date(t).toLocaleDateString(lang,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
export const clock=ms=>{
  const sec=Math.ceil(ms/1000)
  return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export const star='<img class="star" src="assets/star.png" alt="">'
export const item=n=>`<img class="item" src="assets/task${n}.webp" alt="">`
export const pet=(type,stage=0)=>`<img class="pet" src="assets/pet${type}${stage}.webp" alt="${type?'Fuchs':'Drache'}">`
const btn=(action,body,cls='',label='')=>`<button type="button" class="${cls}" data-do="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${body}</button>`
const edit=(action,label)=>btn(action,i('Pencil',17),'circle',label)
const add=(action,label)=>btn(action,i('Plus',18)+label,'soft')
const tab=(id,name,active)=>btn('pick:'+id,name,'tab '+(active?'active':''))
const avatar=(s,c)=>`<span class="avatar p${c.pet}">${pet(c.pet,rank(s,c).stage)}</span>`
function selection(s,ui,all=false) {
  return `<div class="tabs">${all?tab('all','Alle',ui.filter==='all'):''}${s.children.map(c=>tab(c.id,avatar(s,c)+'<span>'+esc(c.name)+'</span>'+(c.running&&!all?'<small data-count="'+c.id+'">'+clock(c.balance)+'</small>':''),(all?ui.filter:ui.selected)===c.id)).join('')}</div>`
}
export function header(s,ui) {
  const dark=s.settings.theme==='dark'
  const themeToggle=btn('theme',i(dark?'Sun':'Moon',20),'bell theme-toggle',dark?'Hellmodus aktivieren':'Dark Mode aktivieren')
  return `<div class="shell toolbar"><div class="brand">${star}Level<span>bande</span></div>
    ${ui.kids?'':`<nav>${nav.map(([key,icon,label])=>btn('page:'+key,i(icon,19)+label,ui.page===key?'current':'')).join('')}</nav>`}
    <div class="right">
      ${themeToggle}${ui.kids?btn('parent',i('Users')+'<span>Eltern</span>','soft','Elternbereich'):btn('notifications',i(s.settings.notify?'BellRing':'Bell',21),'bell','Benachrichtigungen')+btn('kids',i('Gamepad2',21)+'<span>Kinderansicht</span>','soft mode','Kinderansicht')}
    </div></div>`
}
function scene(s,c,childView=false) {
  const r=rank(s,c)
  return `<div class="scene p${c.pet}">
    <div class="identity"><div class="name"><h2 class="${c.name.length>9?'long':''}">${esc(c.name)}</h2><span class="level">${star} Level ${r.number}</span></div>
      <div class="xp"><div class="track"><div style="width:${r.fraction*100}%"></div></div>
      <strong>${c.xp} ${r.next?'/ '+r.next+' XP':'XP · Max.'}</strong></div>
      ${childView?'':`<div class="pet-caption">${esc(petName(c))}</div>`}
    </div>
    <button class="hero" data-do="evolution:${c.id}" aria-label="Entwicklung von ${esc(petName(c))}">${pet(c.pet,r.stage)}${childView?`<span class="pet-nametag"><span>${esc(petName(c))}</span> ${i('ChevronRight',15)}</span>`:''}</button>
    ${childView?'':btn('profile:'+c.id,i('Ellipsis',21),'more','Profil von '+c.name+' bearbeiten')}
    </div>`
}
function rewards(s,c,kids){
  return s.rewards.map((r,j)=>{
    const total=r.limits[rank(s,c).index],avail=left(s,c,r)
    return `<div class="reward">
      <div>${j?i('Gift'):item(8)}<span>${esc(r.name)}</span><strong>${avail} / ${total}</strong></div>
      ${kids?'<span>heute übrig</span>':`<button data-do="redeem:${c.id}:${r.id}" ${!avail?'disabled':''}>${avail?'Einlösen':'Verbraucht'}${avail?i('ChevronRight',16):''}</button>`}
    </div>`
  }).join('')
}
export function hint(s,c) {
  if(c.running)return 'Läuft bis '+new Date(c.anchor+c.balance).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit',second:'2-digit'})+' Uhr'
  if(c.balance>=rank(s,c).cap*MIN)return 'Zeitkonto voll'
  return '+1 Min. in '+clock(s.settings.factor*MIN-c.carry)
}
function handheld(s,c){
  const cap=rank(s,c).cap*MIN
  return `<div class="handheld ${c.running?'playing':''}">
    <div class="handheld-grip left-grip" aria-hidden="true"><div class="dpad"></div><div class="speaker"></div></div>
    <div class="handheld-screen">
      <div class="display-top"><span>${i('Gamepad2',16)} Spielzeit</span><span class="display-status">${i(c.running?'Play':'Zap',13)}<span data-status>${c.running?'Spielt':c.balance>=cap?'Voll':'Lädt'}</span></span></div>
      <strong data-clock>${clock(c.balance)}</strong>
      <div class="energy" role="img" aria-label="Spielzeit-Guthaben"><div data-energy style="width:${c.balance/cap*100}%"></div></div>
    </div>
    <div class="handheld-grip right-grip" aria-hidden="true"><div class="action-buttons"><b></b><b></b><b></b></div><div class="speaker"></div></div>
  </div>`
}
function card(s,c){
  const r=rank(s,c)
  return `<article class="card ${c.running?'running':''}" data-child="${c.id}">
  ${scene(s,c)}
  <div class="white">
    <div class="parent-timer">
      ${handheld(s,c)}
      <div class="timer-actions">
        <div class="timer-adjust">
          ${btn('adjust:'+c.id+':minus',i('Minus',19),'circle','Spielzeit abziehen für '+c.name)}
          ${btn('adjust:'+c.id+':plus',i('Plus',19),'circle','Spielzeit hinzufügen für '+c.name)}
          <small>max. ${r.cap} Min.</small>
        </div>
        <button class="primary start" data-do="toggle:${c.id}" ${!c.balance?'disabled':''}>${i(c.running?'Pause':'Play',18)}${c.running?'Pause':'Timer starten'}</button>
      </div>
      <small class="timer-hint">${i(c.running?'Clock3':'RefreshCw',14)} <span data-hint>${hint(s,c)}</span></small>
    </div>
    ${rewards(s,c,false)}
  </div></article>`
}
export const benefits=t=>`<span class="benefits">${t.xp?'<b>'+star+'+'+t.xp+' XP</b>':''}${t.minutes?'<b>'+i('Clock3',15)+'+'+t.minutes+' Min.</b>':''}</span>`
function tasks(s,ui,kids=false) {
  return `<div class="taskgrid">${s.tasks.map(t=>{
    const content=item(t.icon)+'<span class="taskname">'+esc(t.name)+benefits(t)+'</span>'
    if(kids)return '<div class="task">'+content+'</div>'
    return btn('grant:'+t.id,content+'<span class="circle">'+i('Plus',18)+'</span>','task','Für '+s.children.find(c=>c.id===ui.selected).name+' abschließen – '+t.name)
  }).join('')}</div>${!s.tasks.length?(kids?'':add('task','Aufgabe hinzufügen')):''}`
}
function dashboard(s,ui){
  return `<div class="heading"><h1>Familienübersicht</h1><span class="date">${i('CalendarDays',18)}${dateText(Date.now())}</span></div>
    <div class="mobileSelect">${selection(s,ui)}</div>
    <section class="cards">${s.children.map(c=>card(s,c)).join('')}</section>
    <div class="section-title"><h2>Aufgaben <span class="desktop-label">vergeben</span><span class="mobile-label">für ${esc(s.children.find(c=>c.id===ui.selected).name)}</span></h2>${selection(s,ui)}
      ${btn('page:tasks','Verwalten'+i('ChevronRight',17),'link')}</div>
    ${tasks(s,ui)}`
}
function kidView(s,ui){
  const c=s.children.find(c=>c.id===ui.selected)
  const r=rank(s,c)
  return `<section class="children kid-world">${selection(s,ui)}
    <div class="kid-playground ${c.running?'running':''}" data-child="${c.id}">
      <div class="kid-scene">${scene(s,c,true)}</div>
      <div class="kid-game">
        ${handheld(s,c)}
        <div class="kid-timer-status">${i(c.running?'Clock3':'RefreshCw',15)} <span data-hint>${hint(s,c)}</span></div>
      </div>
      ${s.rewards.length?`<div class="kid-rewards">${s.rewards.map((reward,j)=>{
        const n=left(s,c,reward)
        return `<div class="kid-reward" aria-label="${esc(reward.name)}: ${n} übrig">${j?i('Gift',40):item(8)}<div><div class="reward-count">× ${n}</div><span>${esc(reward.name)}</span></div></div>`
      }).join('')}</div>`:''}
    </div>
    ${s.tasks.length?`<div class="kid-section"><h2>${i('ListChecks',23)} Aufgaben</h2><div class="kid-taskgrid">
      ${s.tasks.map(t=>`<div class="kid-task" title="${esc(t.name)}">
        ${item(t.icon)}
        <div class="kid-taskname">${esc(t.name)}</div>
        <div class="kid-prizes">${t.xp?`<span aria-label="${t.xp} Erfahrungspunkte">${star}+${t.xp}</span>`:''}${t.minutes?`<span aria-label="${t.minutes} Bonusminuten">${i('Clock3',15)}+${t.minutes}′</span>`:''}</div>
      </div>`).join('')}
    </div></div>`:''}</section>`
}
function row(icon,body,actions=''){
  return `<div class="row">${icon}<div class="grow">${body}</div>${actions}</div>`
}
function manageTasks(s){
  return `<div class="heading"><h1>Aufgaben</h1>${add('task','Neue Aufgabe')}</div>
    <section class="panel">${s.tasks.map(t=>row(item(t.icon),esc(t.name)+benefits(t),edit('task:'+t.id,t.name+' bearbeiten'))).join('')||'Noch keine Aufgaben'}</section>`
}
function log(s,ui){
  const entries=s.history.filter(e=>ui.filter==='all'||e.child===ui.filter).sort((a,b)=>b.time-a.time)
  let last=''
  return `<div class="heading"><h1>Verlauf</h1>${selection(s,ui,true)}</div>
    ${!entries.length?'<div class="panel empty">'+i('History',34)+'Hier erscheinen erledigte Aufgaben, Spielzeiten und Belohnungen.</div>':''}
    ${entries.slice(0,ui.limit).map(e=>{
      const c=s.children.find(c=>c.id===e.child)
      const title=day(e.time)!==last?'<h3 class="logday">'+dateText(e.time)+'</h3>':''
      last=day(e.time)
      return title+row(e.type==='task'?item(e.icon):i(e.type==='gift'?'Gift':e.type==='alarm'?'AlarmClock':'Gamepad2',26),
      esc(e.title)+'<small>'+esc(c?.name||e.name)+' · '+new Date(e.time).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})+' Uhr '+(e.detail?' · '+esc(e.detail):'')+'</small>',
      c&&reversible(s,c)===e?btn('undo:'+e.id,i('Undo2',18),'circle','Rückgängig'):'')
    }).join('')}
    ${entries.length>ui.limit?btn('more','Mehr anzeigen','soft'):''}`
}
function settings(s){
  return `<div class="heading"><h1>Einstellungen</h1></div>
    <div class="settings">
    <section class="panel"><div class="panelhead"><h2>Kinder</h2>${add('profile','Kind')}</div>
    ${s.children.map(c=>row(avatar(s,c),esc(c.name)+'<small>'+esc(petName(c))+' · '+c.age+' Jahre · Level '+rank(s,c).number+' · '+c.xp+' XP</small>',edit('profile:'+c.id,c.name+' bearbeiten'))).join('')}
    </section>
    <section class="panel"><h2>Spielzeit & Alarm</h2>
      ${row(i('RefreshCw'),'Aufladen<small>'+s.settings.factor+' Min. Pause für 1 Min. Spielzeit</small>',edit('factor','Aufladen ändern'))}
      ${row(i(s.settings.theme==='dark'?'Moon':'Sun'),'Erscheinungsbild<small>'+(s.settings.theme==='dark'?'Dunkel':'Hell')+'</small>',btn('theme',s.settings.theme==='dark'?'Hell':'Dunkel','soft',s.settings.theme==='dark'?'Hellmodus wählen':'Dark Mode wählen'))}
      ${row(i('Bell'),'Benachrichtigungen<small>'+(s.settings.notify&&permission()==='granted'?'Aktiv':'Aus')+' · Ton '+(s.settings.sound?'an':'aus')+'</small>',edit('notifications','Alarm einstellen'))}
    </section>
    <section class="panel"><div class="panelhead"><h2>Level</h2>${s.levels.length<100?add('newlevel','Level'):''}</div>
    <p>Die XP gelten insgesamt. Das Zeitkonto wächst bis zur jeweiligen Grenze.</p>
    ${s.levels.map((l,n)=>row(star,'Level '+(n+1)+'<small>Ab '+l.xp+' XP · max. '+l.cap+' Min.</small>',edit('level:'+n,'Level '+(n+1)+' bearbeiten'))).join('')}
    </section>
    <div class="stack">
    <section class="panel"><div class="panelhead"><h2>Belohnungen</h2>${add('reward','Neu')}</div>
    <p>Jeden Tag um Mitternacht wieder verfügbar.</p>
    ${s.rewards.map((r,n)=>row(n?i('Gift'):item(8),esc(r.name)+'<small>Pro Level festlegen</small>',edit('reward:'+r.id,r.name+' bearbeiten'))).join('')}
    </section>
    <section class="panel"><h2>Lokale Daten</h2>
    <p>Alles bleibt in diesem Browser. Sichere deinen Stand vor einem Gerätewechsel oder dem Löschen von Websitedaten.</p>
    <div class="actions">${btn('export',i('Download',18)+'Sichern','soft')}${btn('import',i('Upload',18)+'Einlesen','soft')}</div>
    <input id="importfile" type="file" accept=".json,application/json" hidden></section>
    </div></div>`
}
export function content(s,ui){
  if(ui.kids)return kidView(s,ui)
  return ({home:dashboard,tasks:manageTasks,history:log,settings})[ui.page](s,ui)
}

const num=(label,key,value,min=0,max=1440)=>`<label>${label}<input type="number" inputmode="numeric" name="${key}" required value="${value}" min="${min}" max="${max}"></label>`
const nameInput=(value,max=44)=>`<label>Name<input name="name" required pattern=".*\\S.*" maxlength="${max}" value="${esc(value||'')}" autocomplete="off"></label>`
const radio=(key,index,checked,label)=>`<label class="choice"><input type="radio" name="${key}" value="${index}" ${checked?'checked':''}>${label}</label>`
const check=(key,on,label)=>`<label class="check"><input type="checkbox" name="${key}" ${on?'checked':''}>${label}</label>`
export function modal(title,body,save='Speichern',del=false){
  return `<form><div class="panelhead"><h2 id="modal-title">${title}</h2>${btn('close',i('X'),'circle','Schließen')}</div>
    ${body}<p class="error" role="alert" hidden></p>
    <div class="form-actions">${del?btn('delete',i('Trash2',18)+'Löschen','danger'):''}
      ${save?`<button class="primary" type="submit">${save}</button>`:''}</div></form>`
}
export function formView(s,action,key,arg){
  const c=s.children.find(c=>c.id===key)
  switch(action){
    case 'profile':return modal(c?'Profil bearbeiten':'Kind hinzufügen',nameInput(c?.name,24)+
      `<div class="pair">${num('Alter','age',c?.age??6,0,99)}
      <label>Geschlecht<select name="sex">${[['w','Weiblich'],['m','Männlich'],['x','Offen']].map(([value,label])=>`<option value="${value}" ${c?.sex===value?'selected':''}>${label}</option>`).join('')}</select></label></div>
      <fieldset><legend>Begleiter</legend><div class="pair">${[0,1].map(n=>radio('pet',n,(c?.pet??0)===n,pet(n)+(n?'Fuchs':'Drache'))).join('')}</div></fieldset><label>Name des Begleiters<input name="petName" maxlength="24" value="${esc(c?.petName||'')}" placeholder="z. B. Funkel" autocomplete="off"></label>`,'Speichern',c&&s.children.length>1)
    case 'task':{
      const t=s.tasks.find(t=>t.id===key)
      return modal(t?'Aufgabe bearbeiten':'Neue Aufgabe',nameInput(t?.name)+
        '<div class="pair">'+num('XP','xp',t?.xp??10,0,9999)+num('Bonusminuten','minutes',t?.minutes??0)+'</div>'+
        '<fieldset><legend>Symbol</legend><div class="choices">'+Array.from({length:9},(_,n)=>radio('icon',n,(t?.icon??0)===n,item(n)+'<span class="sr">Symbol '+(n+1)+'</span>')).join('')+'</div></fieldset>','Speichern',!!t)
    }
    case 'adjust':return modal(esc(c.name)+' · Spielzeit',
      '<p>Aktuell '+clock(c.balance)+' von '+rank(s,c).cap+' Minuten. Änderungen gelten bis zur Levelgrenze.</p><div class="pair">'+
      radio('sign',-1,arg==='minus',i('Minus',17)+'Abziehen')+radio('sign',1,arg==='plus',i('Plus',17)+'Hinzufügen')+'</div>'+
      num('Minuten','minutes',5,1)+'<div class="actions">'+[1,5,10,15,30].map(n=>btn('minutes:'+n,n+'','soft')).join('')+'</div>','Anwenden')
    case 'factor':return modal('Spielzeit aufladen',num('Minuten Pause für 1 Minute Spielzeit','factor',s.settings.factor,1,120)+'<p>Während ein Timer läuft, lädt sich sein Konto nicht auf.</p>')
    case 'level':case 'newlevel':{
      const n=key===undefined?s.levels.length:Number(key)
      const l=s.levels[n],prev=s.levels[n-1]
      return modal('Level '+(n+1), (n?num('Ab insgesamt so vielen XP','xp',l?.xp??prev.xp+100,prev.xp+1,s.levels[n+1]?.xp-1||9999999):'<p>Jedes Kind beginnt bei 0 XP.</p>')+
        num('Maximale Spielzeit in Minuten','cap',l?.cap??Math.min(1440,prev.cap+15),1)+
        '<p>Sinkt die Grenze, wird überschüssige Spielzeit gekürzt.</p>','Speichern',n>0&&n===s.levels.length-1)
    }
    case 'reward':{
      const r=s.rewards.find(r=>r.id===key)
      return modal(r?'Belohnung bearbeiten':'Neue Belohnung',nameInput(r?.name,32)+
        '<p>Wie oft darf jedes Kind die Belohnung pro Tag einlösen?</p><div class="pair">'+s.levels.map((_,n)=>num('Level '+(n+1),'limit'+n,r?.limits[n]??1,0,99)).join('')+'</div>','Speichern',!!r)
    }
    case 'notifications':{
      const p=permission()
      return modal('Timer & Alarm',
        check('sound',s.settings.sound,'Signalton und Vibration')+check('awake',s.settings.awake,'Bildschirm beim Spielen wach halten')+
        (p==='unsupported'?'<p>Dieser Browser unterstützt keine Benachrichtigungen.</p>':
        p==='denied'?'<p>Benachrichtigungen sind gesperrt. Bitte erlaube sie in den Website-Einstellungen deines Browsers.</p>':
        check('notify',s.settings.notify && p==='granted','Browser-Benachrichtigungen'))+
        '<p>Lass die App für einen pünktlichen Alarm im Vordergrund. Bei gesperrtem Handy oder geschlossenem Browser kann die Meldung erst beim Öffnen erscheinen. Die Zeit läuft weiter.</p>'+btn('test',i('Volume2',17)+'Alarm testen','soft'))
    }
    case 'evolution':{
      const r=rank(s,c)
      return modal(esc(petName(c)),'<div class="stages">'+[1,3,5].map((level,n)=>`<div class="${r.stage===n?'active':''} ${r.stage<n?'future':''}">${pet(c.pet,n)}Level ${level}</div>`).join('')+'</div>'+
        '<p>'+esc(c.name)+' · '+c.xp+' XP'+(r.stage===2?' · Voll entwickelt!':s.levels[r.stage?4:2]?' · Noch '+(s.levels[r.stage?4:2].xp-c.xp)+' XP bis zur nächsten Entwicklung.':'')+'</p>',null)
    }
  }
}

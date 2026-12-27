import {icon as i} from './icons.mjs'
import {rank,left,MIN,day,reversible,valuesAt,attrText,modText,attributeTypes,attrUnit,dailyRewards,customValues,isSystem,rubyParts,heartParts,staminaRings,MAX_PRICE,MAX_TASK_RUBIES,MAX_PIECES,PIECES_PER_RING,RUBY_DENOMINATIONS} from './model.mjs'
import {permission} from './alerts.mjs'

const nav=[['home','LayoutGrid','Übersicht'],['tasks','ListChecks','Aufgaben'],['history','History','Verlauf'],['settings','Settings','Einstellungen']]
const lang='de-DE'
export const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const heroName=c=>c.heroName?.trim()||(c.hero?'Abenteurer':'Abenteurerin')
const dateText=t=>new Date(t).toLocaleDateString(lang,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
export const clock=ms=>{
  const sec=Math.ceil(ms/1000)
  return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export const star='<img class="star" src="assets/star.png" alt="">'
const gem=color=>`<span class="gem gem-${color}" aria-hidden="true"><span></span></span>`
export const coin=gem('green')
const rubyValue=n=>(n/100).toLocaleString(lang,{style:'currency',currency:'EUR'})
export function gems(n){
  const parts=rubyParts(n)
  return `<span class="gem-set" role="img" aria-label="${n} Rubine">${parts.length?parts.map(g=>`<span class="gem-pair" title="${g.name}: ${g.value} Rubine">${gem(g.color)}${g.count>1?`<small>×${coinAmount(g.count)}</small>`:''}</span>`).join(''):'<span class="gem-empty">'+gem('clear')+'<small>0</small></span>'}</span>`
}

const coinAmount=n=>n.toLocaleString(lang)
export const item=n=>`<img class="item" src="assets/task${n}.webp" alt="">`
export const heroSprite=(type,stage=0)=>`<img class="pet hero-sprite" src="assets/hero${type}${stage}.webp" alt="${type?'Abenteurer':'Abenteurerin'}">`
const btn=(action,body,cls='',label='')=>`<button type="button" class="${cls}" data-do="${action}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${body}</button>`
const edit=(action,label)=>btn(action,i('Pencil',17),'circle',label)
const add=(action,label)=>btn(action,i('Plus',18)+label,'soft')
const tab=(id,name,active)=>btn('pick:'+id,name,'tab '+(active?'active':''))
const avatar=(s,c)=>`<span class="avatar p${c.hero}">${heroSprite(c.hero,rank(s,c).stage)}</span>`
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
export function heartGem(fraction=1,cls=''){
  return `<span class="heart-gem ${cls}" style="--heart-fill:${Math.max(0,Math.min(1,fraction))*100}%" aria-hidden="true"><span class="heart-core"><span class="heart-liquid"></span></span></span>`
}
export function hearts(r,next=true){
  const shown=Math.min(r.number,8),more=r.number-shown
  return `<div class="heart-rack" role="img" aria-label="${r.number} Herzcontainer${next&&r.next?', '+Math.floor(r.fraction*100)+' Prozent bis zum nächsten':''}">
    <div class="earned-hearts">${heartGem().repeat(shown)}${more?`<span class="heart-more" aria-hidden="true">+${more}</span>`:''}</div>
    ${next&&r.next?`<div class="growing-heart">${heartGem(r.fraction,'active-heart')}</div>`:''}</div>`
}
function heartReward(s,c,xp){
  const parts=heartParts(s,c,xp)
  const full=parts.filter(p=>p>=1).length
  const partial=parts.filter(p=>p<1)
  return `<span class="heart-reward" role="img" aria-label="+${xp} Erfahrungspunkte">${full?heartGem()+(full>1?`<small>×${full}</small>`:''):''}${partial.map(p=>heartGem(p)).join('')}${!parts.length?heartGem(0):''}</span>`
}
const smallStamina=(fraction=1)=>`<span class="mini-stamina" style="--fill:${Math.min(1,Math.max(0,fraction))*100}%" aria-hidden="true"></span>`
function timeReward(minutes){
  const full=Math.floor(minutes/60),partial=(minutes%60)/60
  return `<span class="time-reward" aria-label="+${minutes} Minuten Ausdauer">${full?smallStamina()+(full>1?`<small>×${full}</small>`:''):''}${partial?smallStamina(partial):''}<small>${minutes}′</small></span>`
}
function fragmentReward(pieces){
  return `<span class="fragment-reward" aria-label="${pieces} Ausdauerfragmente">${smallStamina((pieces%PIECES_PER_RING||PIECES_PER_RING)/PIECES_PER_RING)}<small>♦${pieces}</small></span>`
}
function sceneWallet(c,kids){
  const balance=coin+'<strong data-wallet>'+coinAmount(c.wallet)+'</strong>'
  return kids?btn('shop:'+c.id,balance+i('ChevronRight',13),'scene-wallet','Laden für '+c.name):
    '<div class="scene-wallet" aria-label="'+esc(c.name)+': '+coinAmount(c.wallet)+' Rubine">'+balance+'</div>'
}
function scene(s,c,childView=false) {
  const r=rank(s,c)
  return `<div class="scene p${c.hero}">
    <div class="identity"><div class="name"><h2 class="${c.name.length>9?'long':''}">${esc(c.name)}</h2></div>
      ${sceneWallet(c,childView)}
      ${hearts(r)}
      ${childView?'':`<div class="xp xp-numeric"><strong>${c.xp} ${r.next?'/ '+r.next+' XP':'XP · Max.'}</strong></div>`}
    </div>
    <button class="hero" data-do="evolution:${c.id}" aria-label="Entwicklung von ${esc(heroName(c))}">${heroSprite(c.hero,r.stage)}<span class="pet-nametag"><span>${esc(heroName(c))}</span> ${i('ChevronRight',12)}</span></button>
    ${childView?'':btn('profile:'+c.id,i('Ellipsis',21),'more','Profil von '+c.name+' bearbeiten')}
    </div>`
}
const attrIcon=(a,size=24)=>a.kind==='time'?i('Gamepad2',size):a.kind==='recharge'?i('RefreshCw',size):a.kind==='currency'?coin:a.kind==='daily'?(a.name.toLowerCase()==='süßigkeiten'?item(8):i('Gift',size)):i('Star',size)
function rewards(s,c,kids){
  const values=rank(s,c).values
  return dailyRewards(s).map(r=>{
    const total=values[r.id],avail=left(s,c,r)
    return `<div class="reward">
      <div>${attrIcon(r)}<span>${esc(r.name)}</span><strong>${avail} / ${total}</strong></div>
      ${kids?'<span>heute übrig</span>':`<button data-do="redeem:${c.id}:${r.id}" ${!avail?'disabled':''}>${avail?'Einlösen':'Verbraucht'}${avail?i('ChevronRight',16):''}</button>`}
    </div>`
  }).join('')
}
export function hint(s,c) {
  if(c.running)return 'Läuft bis '+new Date(c.anchor+c.balance).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit',second:'2-digit'})+' Uhr'
  if(c.balance>=rank(s,c).cap*MIN)return 'Ausdauer voll'
  return '+1 Min. in '+clock(rank(s,c).factor*MIN-c.carry)
}
export function staminaStatus(c,cap){
  return c.running?'Spielt':!c.balance?'Leer':c.balance>=cap?'Voll':'Regeneriert'
}
// Highlight exactly the ring currently charging or draining; full resting meters are still.
export function staminaFlow(rings,running){
  const index=running?rings.findLastIndex(r=>r.fill>0):rings.findIndex(r=>r.fill<r.capacity)
  return {index,mode:index<0?'idle':running?'draining':'charging'}
}
function staminaRing(r,n,count,flow,extra=false){
  return `<span class="stamina-ring ${extra?'extra-ring':''}" data-ring="${n}" data-flow="${n===flow.index?flow.mode:'idle'}" style="--fill:${r.fill*100}%;--capacity:${r.capacity*100}%;--tip:${r.fill*360}deg;--ring-index:${n};--ring-count:${count}" aria-hidden="true"></span>`
}
function stamina(s,c){
  const r=rank(s,c),cap=r.cap*MIN,pct=c.balance/cap*100,rings=staminaRings(r.cap,c.balance),shown=Math.min(4,rings.length),fragments=c.staminaPieces%PIECES_PER_RING,flow=staminaFlow(rings,c.running)
  return `<div class="stamina-board ${c.running?'playing':''}" data-stamina data-empty="${!c.balance}" data-low="${pct<15}" data-flow="${flow.mode}">
    <div class="stamina-dial" data-energy style="--rings:${shown}" role="progressbar" aria-label="Ausdauer" aria-valuemin="0" aria-valuemax="${r.cap*60}" aria-valuenow="${Math.ceil(c.balance/1000)}">
      ${rings.slice(0,shown).map((ring,n)=>staminaRing(ring,n,shown,flow)).join('')}
      <div class="stamina-center"><strong data-clock>${clock(c.balance)}</strong></div>
    </div>
    <div class="stamina-readout">
      <div class="stamina-kicker">${i('Gamepad2',19)}<span>Spielzeit</span></div>
      <strong class="stamina-status" data-status>${staminaStatus(c,cap)}</strong>
      <span class="stamina-cap">max. ${r.cap} Min.</span>
      <small class="regen-rate">${i('RefreshCw',15)} 1 Min. / ${r.factor} Min.</small>
      <span class="fragment-progress" title="Vier Ausdauerfragmente ergeben einen zusätzlichen Stundenring" aria-label="${fragments} von 4 Ausdauerfragmenten">${Array.from({length:PIECES_PER_RING},(_,n)=>`<span class="fragment-diamond ${n<fragments?'filled':''}" aria-hidden="true"></span>`).join('')}<small>${fragments}/4</small></span>
    </div>
    ${rings.length>shown?`<div class="extra-rings">${rings.slice(shown).map((ring,n)=>staminaRing(ring,n+shown,shown,flow,true)).join('')}</div>`:''}
  </div>`
}
function wallet(s,c){
  const r=rank(s,c)
  return `<div class="wallet">
    <div class="wallet-value"><div class="wallet-gems">${gems(c.wallet)}<small>${rubyValue(c.wallet)} virtuell · +${r.allowance} täglich</small></div></div>
    <div class="wallet-actions">${btn('coins:'+c.id,i('SlidersHorizontal',19),'circle','Rubine ändern für '+c.name)}
      ${btn('shop:'+c.id,i('Gift',19)+'Laden','soft','Laden für '+c.name)}</div>
  </div>`
}
function card(s,c){
  const r=rank(s,c)
  return `<article class="card ${c.running?'running':''}" data-child="${c.id}">
  ${scene(s,c)}
  <div class="white">
    <div class="parent-timer">
      ${stamina(s,c)}
      <div class="timer-actions">
        <div class="timer-adjust">
          ${btn('adjust:'+c.id+':minus',i('Minus',19),'circle','Spielzeit abziehen für '+c.name)}
          ${btn('adjust:'+c.id+':plus',i('Plus',19),'circle','Spielzeit hinzufügen für '+c.name)}

        </div>
        <button class="primary start" data-do="toggle:${c.id}" ${!c.balance?'disabled':''}>${i(c.running?'Pause':'Play',18)}${c.running?'Pause':'Timer starten'}</button>
      </div>
      <small class="timer-hint">${i(c.running?'Clock3':'RefreshCw',14)} <span data-hint>${hint(s,c)}</span></small>
    </div>
    ${wallet(s,c)}
    ${rewards(s,c,false)}
    ${customValues(s).map(a=>`<div class="reward stat-value"><div>${attrIcon(a)}<span>${esc(a.name)}</span></div><strong>${esc(attrText(a,r.values[a.id]))}</strong></div>`).join('')}
  </div></article>`
}
export const benefits=t=>`<span class="benefits">${t.xp?'<b>'+heartGem()+'+'+t.xp+' XP</b>':''}${t.minutes?'<b>'+smallStamina(t.minutes/60)+'+'+t.minutes+' Min.</b>':''}${t.coins?'<b class="coin-benefit">'+gems(t.coins)+'+'+t.coins+'</b>':''}${t.pieces?'<b>'+fragmentReward(t.pieces)+'</b>':''}</span>`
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
        ${stamina(s,c)}
        <button type="button" class="primary kid-timer-button" data-do="toggle:${c.id}" ${!c.balance?'disabled':''}>${i(c.running?'Pause':'Play',22)}${c.running?'Pause':'Timer starten'}</button>
        <div class="kid-timer-status">${i(c.running?'Clock3':'RefreshCw',15)} <span data-hint>${hint(s,c)}</span></div>
      </div>
      ${dailyRewards(s).length||customValues(s).length?`<div class="kid-rewards">${dailyRewards(s).map(reward=>{
        const n=left(s,c,reward)
        return `<div class="kid-reward" aria-label="${esc(reward.name)}: ${n} übrig">${attrIcon(reward,40)}<div><div class="reward-count">× ${n}</div><span>${esc(reward.name)}</span></div></div>`
      }).join('')}${customValues(s).map(a=>`<div class="kid-reward">${attrIcon(a,40)}<div><div class="reward-count">${esc(attrText(a,r.values[a.id]))}</div><span>${esc(a.name)}</span></div></div>`).join('')}</div>`:''}
    </div>
    ${s.tasks.length?`<div class="kid-section"><h2>${i('ListChecks',23)} Aufgaben</h2><div class="kid-taskgrid">
      ${s.tasks.map(t=>`<div class="kid-task" title="${esc(t.name)}">
        ${item(t.icon)}
        <div class="kid-taskname">${esc(t.name)}</div>
        <div class="kid-prizes">${t.xp?heartReward(s,c,t.xp):''}${t.minutes?timeReward(t.minutes):''}${t.coins?gems(t.coins):''}${t.pieces?fragmentReward(t.pieces):''}</div>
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
      return title+row(['task','purchase'].includes(e.type)?item(e.icon):['allowance','coin'].includes(e.type)?coin:i(e.type==='gift'?'Gift':e.type==='alarm'?'AlarmClock':'Gamepad2',26),
      esc(e.title)+'<small>'+esc(c?.name||e.name)+' · '+new Date(e.time).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})+' Uhr '+(e.detail?' · '+esc(e.detail):'')+'</small>',
      c&&reversible(s,c)===e?btn('undo:'+e.id,i('Undo2',18),'circle','Rückgängig'):'')
    }).join('')}
    ${entries.length>ui.limit?btn('more','Mehr anzeigen','soft'):''}`
}
function settings(s){
  return `<div class="heading"><h1>Einstellungen</h1></div>
    <div class="settings">
    <section class="panel"><div class="panelhead"><h2>Kinder</h2>${add('profile','Kind')}</div>
    ${s.children.map(c=>row(avatar(s,c),esc(c.name)+'<small>'+esc(heroName(c))+' · '+c.age+' Jahre · Level '+rank(s,c).number+' · '+c.xp+' XP</small>',edit('profile:'+c.id,c.name+' bearbeiten'))).join('')}
    </section>
    <section class="panel"><h2>Anzeige & Alarm</h2>
      ${row(i(s.settings.theme==='dark'?'Moon':'Sun'),'Erscheinungsbild<small>'+(s.settings.theme==='dark'?'Dunkel':'Hell')+'</small>',btn('theme',s.settings.theme==='dark'?'Hell':'Dunkel','soft',s.settings.theme==='dark'?'Hellmodus wählen':'Dark Mode wählen'))}
      ${row(i('Bell'),'Benachrichtigungen<small>'+(s.settings.notify&&permission()==='granted'?'Aktiv':'Aus')+' · Ton '+(s.settings.sound?'an':'aus')+'</small>',edit('notifications','Alarm einstellen'))}
    </section>
    <section class="panel attr-panel"><div class="panelhead"><h2>Level 0 · Basiswerte</h2>${add('attribute','Attribut')}</div>
    <p>Gemeinsame Ausgangswerte für alle Kinder. Level verändern diese Werte.</p>
    ${s.attributes.map(a=>row(attrIcon(a),esc(a.name)+'<small>'+esc(attributeTypes[a.kind].label)+' · <b>'+esc(attrText(a,a.base))+'</b></small>',edit('attribute:'+a.id,a.name+' bearbeiten'))).join('')}
    </section>
    <section class="panel level-panel"><div class="panelhead"><h2>Level</h2>${s.levels.length<100?add('newlevel','Level'):''}</div>
    <p>Modifikatoren werden aufaddiert und an alle folgenden Level vererbt.</p>
    ${s.levels.map((l,n)=>{
      const values=valuesAt(s,n)
      const changes=s.attributes.filter(a=>l.mods[a.id]).map(a=>'<span class="mod-chip">'+esc(a.name)+' <b>'+esc(modText(a,l.mods[a.id]))+'</b></span>').join('')
      return `<div class="level-line"><div class="level-line-title">${heartGem(1,'level-heart')}<div><b>Level ${n+1}</b><small>Ab ${l.xp} XP</small></div>${edit('level:'+n,'Level '+(n+1)+' bearbeiten')}</div>
      <div class="mod-chips">${changes||'<small>Keine Änderungen</small>'}</div>
      <details class="effective-details"><summary>Effektive Werte</summary>${valueTable(s,values)}</details></div>`
    }).join('')}
    </section>
    <div class="stack">
    <section class="panel"><div class="panelhead"><h2>Belohnungsladen</h2>${add('product','Artikel')}</div>
    <p>Preise in virtuellen Rubinen. 100 Rubine entsprechen 1 € virtuellem Taschengeld.</p>
    <details class="ruby-legend"><summary>Rubinwerte</summary><div class="ruby-legend-grid">${[...RUBY_DENOMINATIONS].reverse().map(g=>`<div>${gem(g.color)}<div><b>${g.value}</b><small>${rubyValue(g.value)}</small></div></div>`).join('')}</div></details>
    ${s.shop.map(p=>row(item(p.icon),esc(p.name)+'<small>'+p.price+' Rubine</small>',edit('product:'+p.id,p.name+' bearbeiten'))).join('')||'<p>Noch keine Artikel.</p>'}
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
function valueTable(s,values){
  return `<dl class="effective-values">${s.attributes.map(a=>`<div><dt>${esc(a.name)}</dt><dd>${esc(attrText(a,values[a.id]))}</dd></div>`).join('')}</dl>`
}
export function modifierRow(s,n,a,delta){
  const before=valuesAt(s,n-1)[a.id]
  return `<div class="modifier-row" data-mod-row="${a.id}">
    <div class="modifier-heading">${attrIcon(a,20)}<strong>${esc(a.name)}</strong>${btn('removeMod:'+a.id,i('X',17),'circle',a.name+' entfernen')}</div>
    <div class="modifier-edit"><span class="modifier-value"><small>Vorher</small><b>${esc(attrText(a,before))}</b></span>
    <div class="modifier-input"><label for="mod-${a.id}">Änderung${attrUnit(a)?' ('+esc(attrUnit(a))+')':''}</label><div class="signed-input"><select name="sign:${a.id}" aria-label="Vorzeichen für ${esc(a.name)}"><option value="1" ${delta>=0?'selected':''}>+</option><option value="-1" ${delta<0?'selected':''}>−</option></select><input id="mod-${a.id}" type="number" inputmode="numeric" name="mod:${a.id}" value="${Math.abs(delta)}" min="0" max="${attributeTypes[a.kind].max}" required></div></div>
    <span class="modifier-value"><small>Danach</small><b data-mod-result="${a.id}">${esc(attrText(a,before+delta))}</b></span></div>
    </div>`
}
export function modifierOptions(s,chosen){
  return '<option value="">Attribut auswählen …</option>'+s.attributes.filter(a=>!chosen.includes(a.id)).map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('')
}
export function modifierPreview(s,n,mods){
  const values=valuesAt(s,n-1)
  for(const a of s.attributes)values[a.id]+=mods[a.id]||0
  return valueTable(s,values)
}
export function formView(s,action,key,arg){
  const c=s.children.find(c=>c.id===key)
  switch(action){
    case 'profile':return modal(c?'Profil bearbeiten':'Kind hinzufügen',nameInput(c?.name,24)+
      `<div class="pair">${num('Alter','age',c?.age??6,0,99)}
      <label>Geschlecht<select name="sex">${[['w','Weiblich'],['m','Männlich'],['x','Offen']].map(([value,label])=>`<option value="${value}" ${c?.sex===value?'selected':''}>${label}</option>`).join('')}</select></label></div>
      <fieldset><legend>Held wählen</legend><div class="pair">${[0,1].map(n=>radio('hero',n,(c?.hero??0)===n,heroSprite(n)+(n?'Abenteurer':'Abenteurerin'))).join('')}</div></fieldset><label>Name des Helden<input name="heroName" maxlength="24" value="${esc(c?.heroName||'')}" placeholder="z. B. Funkel" autocomplete="off"></label>`,'Speichern',c&&s.children.length>1)
    case 'task':{
      const t=s.tasks.find(t=>t.id===key)
      return modal(t?'Aufgabe bearbeiten':'Neue Aufgabe',nameInput(t?.name)+
        '<div class="pair">'+num('XP','xp',t?.xp??10,0,9999)+num('Bonusminuten','minutes',t?.minutes??0)+num('Bonusrubine','coins',t?.coins??10,0,MAX_TASK_RUBIES)+num('Ausdauerfragmente (4 = 1 Ring)','pieces',t?.pieces??0,0,MAX_PIECES)+'</div>'+
        '<fieldset><legend>Symbol</legend><div class="choices">'+Array.from({length:9},(_,n)=>radio('icon',n,(t?.icon??0)===n,item(n)+'<span class="sr">Symbol '+(n+1)+'</span>')).join('')+'</div></fieldset>','Speichern',!!t)
    }
    case 'product':{
      const p=s.shop.find(p=>p.id===key)
      return modal(p?'Artikel bearbeiten':'Neuer Artikel',nameInput(p?.name,32)+num('Preis in Rubinen','price',p?.price??100,1,MAX_PRICE)+
        '<fieldset><legend>Symbol</legend><div class="choices">'+Array.from({length:9},(_,n)=>radio('icon',n,(p?.icon??3)===n,item(n)+'<span class="sr">Symbol '+(n+1)+'</span>')).join('')+'</div></fieldset>','Speichern',!!p)
    }
    case 'coins':return modal(esc(c.name)+' · Rubine',
      '<p>Guthaben: '+coinAmount(c.wallet)+' Rubine. 100 Rubine entsprechen 1 € virtuellem Taschengeld.</p><div class="pair">'+
      radio('sign',-1,false,i('Minus',17)+'Abziehen')+radio('sign',1,true,i('Plus',17)+'Hinzufügen')+'</div>'+
      num('Rubine','coins',50,1,MAX_PRICE),'Anwenden')
    case 'shop':return modal(esc(c.name)+' · Laden',
      `<div class="shop-balance">${gems(c.wallet)}<strong>${coinAmount(c.wallet)}</strong><span>Rubine</span></div>
      <div class="shop-list">${s.shop.map(p=>`<div class="shop-product">${item(p.icon)}<div><strong>${esc(p.name)}</strong><small>${gems(p.price)} <span>${coinAmount(p.price)} Rubine${arg==='view'?'':' · '+rubyValue(p.price)+' virtuell'}</span></small></div>
        ${arg==='view'?'<span class="shop-availability">'+(c.wallet>=p.price?i('ListChecks',20):i('Clock3',20))+'</span>':`<button type="button" class="soft" data-do="buy:${c.id}:${p.id}" aria-label="${esc(p.name)} kaufen" ${p.price>c.wallet?'disabled':''}>Kaufen</button>`}</div>`).join('')||'<p>Der Laden ist noch leer.</p>'}</div>`,null)
    case 'adjust':return modal(esc(c.name)+' · Spielzeit',
      '<p>Aktuell '+clock(c.balance)+' von '+rank(s,c).cap+' Minuten. Änderungen gelten bis zur Levelgrenze.</p><div class="pair">'+
      radio('sign',-1,arg==='minus',i('Minus',17)+'Abziehen')+radio('sign',1,arg==='plus',i('Plus',17)+'Hinzufügen')+'</div>'+
      num('Minuten','minutes',5,1)+'<div class="actions">'+[1,5,10,15,30].map(n=>btn('minutes:'+n,n+'','soft')).join('')+'</div>','Anwenden')
    case 'level':case 'newlevel':{
      const n=key===undefined?s.levels.length:Number(key)
      const l=s.levels[n],prev=s.levels[n-1],mods=l?.mods||{}
      return modal('Level '+(n+1),(n?num('Ab insgesamt so vielen XP','xp',l?.xp??prev.xp+100,prev.xp+1,s.levels[n+1]?.xp-1||9999999):'<p>Startlevel ab 0 XP. Ohne Änderungen gelten die Basiswerte aus Level 0.</p>')+
        '<section class="modifier-section"><h3>Modifikatoren</h3><p>Positive und negative Änderungen zum vorherigen Level.</p><div id="modifier-rows">'+
        s.attributes.filter(a=>Object.hasOwn(mods,a.id)).map(a=>modifierRow(s,n,a,mods[a.id])).join('')+
        '</div><div class="modifier-add"><label class="sr" for="modifier-select">Attribut zuweisen</label><select id="modifier-select">'+modifierOptions(s,Object.keys(mods))+'</select>'+btn('addMod',i('Plus',18),'soft','Modifikator hinzufügen')+'</div></section>'+
        '<section class="effective-preview"><h3>Wirksam auf diesem Level</h3><div id="modifier-preview">'+modifierPreview(s,n,mods)+'</div></section>'+
        '<p>Sinkt die maximale Ausdauer, wird überschüssige Spielzeit gekürzt.</p>','Speichern',n>0&&n===s.levels.length-1)
    }
    case 'attribute':{
      const a=s.attributes.find(a=>a.id===key),system=a&&isSystem(a)
      const kind=a?.kind||'daily',type=attributeTypes[kind]
      const kindLabels={daily:'Tageskontingent (einlösbar)',value:'Freier Zahlenwert'}
      return modal(a?'Basiswert bearbeiten':'Neues Attribut',
        (system?'<h3>'+esc(a.name)+'</h3>':nameInput(a?.name,32))+
        (a?'<p>'+esc(type.label)+(kind==='time'?' · Maximale Ausdauer (Spielzeit in Minuten).':kind==='recharge'?' · Minuten Pause je 1 Minute Spielzeit. Kleinere Werte laden schneller.':kind==='currency'?' · Tägliche Gutschrift auf das Rubinkonto. Nicht ausgegebene Rubine bleiben erhalten.':kind==='daily'?' · Wird täglich um Mitternacht aufgefüllt.':' · Wird in der Übersicht angezeigt.')+'</p>':
        '<label>Attributtyp<select name="kind">'+Object.entries(kindLabels).map(([v,label])=>`<option value="${v}">${label}</option>`).join('')+'</select></label><p data-kind-help>Jeden Tag verfügbar und im Elternbereich einlösbar.</p>')+
        num('Basiswert'+(attrUnit(a||{kind})?' ('+esc(attrUnit(a||{kind}))+')':''),'base',a?.base??1,type.min,type.max)+
        (!a||kind==='value'?'<label data-unit-field '+(kind==='value'?'':'hidden')+'>Einheit (optional)<input name="unit" maxlength="16" value="'+esc(a?.unit||'')+'" placeholder="z. B. Sterne"></label>':'')+
        '<p>Alle folgenden Level übernehmen den Basiswert und ihre Modifikatoren.</p>','Speichern',!!a&&!system)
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
      return modal(esc(heroName(c)),'<div class="stages">'+[1,3,5].map((level,n)=>`<div class="${r.stage===n?'active':''} ${r.stage<n?'future':''}">${heroSprite(c.hero,n)}Level ${level}</div>`).join('')+'</div>'+
        '<p>'+esc(c.name)+' · '+c.xp+' XP'+(r.stage===2?' · Waldwächter-Stufe erreicht!':s.levels[r.stage?4:2]?' · Noch '+(s.levels[r.stage?4:2].xp-c.xp)+' XP bis zur nächsten Entwicklung.':'')+'</p>',null)
    }
  }
}

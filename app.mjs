import {MIN,id,day,profile,fresh,rank,record,settle,changeTime,signedTime,grant,redeem,undo,verify,migrate,valuesAt,attrText,attributeTypes,attributeIssues,rebaseCarry,calendarDay,adjustCoins,purchase,signedCoins,staminaRings} from './model.mjs'
import {content,header,modal,formView,esc,heroSprite,hint,clock,star,modifierRow,modifierOptions,modifierPreview,hearts,staminaStatus,staminaFlow} from './views.mjs'
import {keepAwake,permission,unlockSound,alertUser} from './alerts.mjs'
import {icon} from './icons.mjs'

const $=q=>document.querySelector(q)
const dialog=$('#modal'), box=$('#toast'), key='levelbande.v4', legacyKeys=['levelbande.v3','levelbande.v2','levelbande.v1']
const ui={page:'home',kids:false,filter:'all',limit:50}
let state, previous, context, backup, toastTimer, storage=true
function warn(message){
  $('#warning').hidden=false
  $('#warning').textContent=message
}
function persist(){
  if(!storage)return
  try{
    previous=JSON.stringify(state)
    localStorage.setItem(key,previous)
  }catch{
    storage=false
    warn('Keine dauerhafte Speicherung möglich. Bitte sichere deine Daten unter Einstellungen.')
  }
}
// Optional first-run setup stays in the URL fragment. Never send names to the host.
function firstRun(){
  const initial=new URLSearchParams(location.hash.slice(1)).getAll('kind')
  if(!initial.length)return
  history.replaceState(null,'',location.pathname+location.search)
  const profiles=initial.slice(0,10).map(p=>p.split(',')).map(([name,age,sex])=>[name?.trim(),Number(age),sex])
  if(profiles.every(([n,a,g])=>n&&n.length<=24&&Number.isInteger(a)&&a>=0&&a<100&&['m','w','x'].includes(g)))return profiles
}
function start(){
  const profiles=firstRun()
  try{
    previous=localStorage.getItem(key)
    const saved=previous??legacyKeys.map(k=>localStorage.getItem(k)).find(v=>v!==null)
    if(saved){
      const loaded=JSON.parse(saved)
      if(!verify(loaded))throw Error()
      const migrated=migrate(loaded)
      if(!verify(migrated))throw Error()
      state=migrated
    }
  }catch{
    storage=false
    warn('Lokale Daten sind nicht lesbar. Änderungen bleiben nur bis zum Schließen erhalten. Bitte sichere deinen Stand.')
  }
  state??=fresh(Date.now(),profiles)
  ui.selected=state.children[0].id
  sync()
  persist()
  render()
}
function toast(message,event){
  clearTimeout(toastTimer)
  box.innerHTML='<span>'+esc(message)+'</span>'+(event?`<button data-do="undo:${event.id}">${icon('Undo2',17)}Rückgängig</button>`:'')
  box.classList.add('visible')
  toastTimer=setTimeout(hideToast, event?5500:3300)
}
function hideToast(){
  box.classList.remove('visible')
  box.replaceChildren()
}
function fail(message) {
  const err=dialog.querySelector('.error')
  if(!err)return toast(message)
  err.textContent=message
  err.hidden=false
  err.scrollIntoView({block:'nearest'})
}
function open(html,action,key,arg){
  context={action,key,arg}
  dialog.innerHTML=html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
  if(['level','newlevel'].includes(action))refreshModifiers()
}
function alarm(c,expiry){
  const text='Spielzeit vorbei für '+c.name+'!'
  const tag=c.id+'-'+expiry
  const el=document.createElement('div')
  el.innerHTML=icon('AlarmClock')+'<span>'+esc(text)+'</span><button data-do="dismiss">OK</button>'
  $('#alerts').append(el)
  alertUser(state.settings,text,tag)
}
function sync(){
  const now=Date.now()
  let changed=false,save=false
  if(storage){
    try{
      const data=localStorage.getItem(key)
      if(data && data!==previous){
        const loaded=JSON.parse(data)
        if(verify(loaded)){
          previous=data
          state=migrate(loaded)
          if(dialog.open)dialog.close()
          if(loaded.version!==state.version)save=true
          changed=true
        }
      }
    }catch{warn('Browserdaten konnten nicht abgeglichen werden.')}
  }
  for(const c of state.children){
    const wasEmpty=c.balance===0, yesterday=c.date!==day(now)||c.coinDay<calendarDay(now)
    const expiry=settle(state,c,now)
    if(expiry!==null)alarm(c,expiry)
    if(expiry!==null||yesterday||wasEmpty!==!c.balance){changed=true;save=true}
  }
  if(save)persist()
  if(changed)render()
  return now
}
function tick(){
  sync()
  for(const badge of document.querySelectorAll('[data-count]')){
    const c=state.children.find(c=>c.id===badge.dataset.count)
    if(c)badge.textContent=clock(c.balance)
  }
  for(const el of document.querySelectorAll('[data-child]')){
    const c=state.children.find(c=>c.id===el.dataset.child)
    if(!c)continue
    el.querySelector('[data-clock]').textContent=clock(c.balance)
    const hintNode=el.querySelector('[data-hint]')
    const cap=rank(state,c).cap*MIN
    if(hintNode)hintNode.textContent=hint(state,c)
    const meter=el.querySelector('[data-energy]')
    if(meter){
      const rings=staminaRings(cap/MIN,c.balance),flow=staminaFlow(rings,c.running)
      el.querySelector('[data-stamina]').dataset.flow=flow.mode
      for(const node of el.querySelectorAll('[data-ring]')){
        const ring=rings[Number(node.dataset.ring)]
        if(ring){
          node.style.setProperty('--fill',ring.fill*100+'%')
          node.style.setProperty('--capacity',ring.capacity*100+'%')
          node.style.setProperty('--tip',ring.fill*360+'deg')
          node.dataset.flow=Number(node.dataset.ring)===flow.index?flow.mode:'idle'
        }
      }
      meter.setAttribute('aria-valuenow',String(Math.ceil(c.balance/1000)))
    }
    const stamina=el.querySelector('[data-stamina]')
    if(stamina){stamina.dataset.empty=String(c.balance===0);stamina.dataset.low=String(c.balance/cap<.15)}
    const status=el.querySelector('[data-status]')
    if(status)status.textContent=staminaStatus(c,cap)
  }
}
function wake(){keepAwake(state.settings.awake&&state.children.some(c=>c.running))}
function render(){
  if(!state.children.some(c=>c.id===ui.selected))ui.selected=state.children[0].id
  const theme=state.settings.theme==='dark'?'dark':'light'
  document.documentElement.dataset.theme=theme
  document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#162522':'#f4f1e7'
  $('#top').innerHTML=header(state,ui)
  $('#main').innerHTML=content(state,ui)
  document.body.classList.toggle('kids',ui.kids)
  document.querySelectorAll('[data-child]').forEach(el=>el.classList.toggle('selected',el.dataset.child===ui.selected))
  for(const el of document.querySelectorAll('.tabs .active'))el.parentNode.scrollLeft=el.offsetLeft-el.parentNode.offsetLeft-30
  wake()
}
function save(){persist();render()}
function drawLevel(c,event){
  const r=rank(state,c)
  const old=rank(state,{...c,xp:Math.max(0,c.xp-event.xp),staminaPieces:c.staminaPieces-(event.pieces??0)})
  const changes=state.attributes.filter(a=>old.values[a.id]!==r.values[a.id])
  const benefits=changes.length?`<div class="effective-preview"><h3>Neue Werte</h3><dl class="effective-values">${changes.map(a=>`<div><dt>${esc(a.name)}</dt><dd>${esc(attrText(a,old.values[a.id]))} → ${esc(attrText(a,r.values[a.id]))}</dd></div>`).join('')}</dl></div>`:''
  open(modal(event.up?'Level '+r.number+' erreicht!':'Neuer Ausdauerring!',
    `<div class="celebrate p${c.hero}">${heroSprite(c.hero,r.stage)}</div>
     ${event.up?`<div class="level-up-hearts">${hearts(r,false)}<strong>+ ${r.number-old.number} Herzcontainer</strong></div>`:''}<h3>Stark, ${esc(c.name)}!</h3><p>${esc(event.detail)}</p>${benefits}`,'Weiter'),'celebration',event.id)
}
function exportData(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}))
  a.download='Levelbande-'+day(Date.now())+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='importfile')return
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
    if(file.size>5e6)throw Error()
    const parsed=JSON.parse(await file.text())
    if(!verify(parsed))throw Error()
    backup=migrate(parsed)
    if(!verify(backup))throw Error()
    open(modal('Sicherung einlesen','<p>Der aktuelle Stand wird durch die Sicherung mit '+parsed.children.length+' Kinderprofilen ersetzt. Laufende Timer werden bis jetzt abgerechnet.</p>','Stand ersetzen'),'restore')
  }catch{toast('Diese Datei ist keine gültige Levelbande-Sicherung.')}
})
async function notificationSettings(form){
  const notify=form.has('notify')
  if(notify&&permission()==='default')await Notification.requestPermission()
  return {notify:notify&&permission()==='granted',sound:form.has('sound'),awake:form.has('awake')}
}
document.addEventListener('click',async e=>{
  const button=e.target.closest('button[data-do]')
  if(!button)return
  unlockSound()
  const [action,k,arg]=button.dataset.do.split(':')
  const now=sync()
  const s=state,c=s.children.find(c=>c.id===k),sel=s.children.find(c=>c.id===ui.selected)
  if(ui.kids&&!['pick','parent','close','evolution','dismiss','theme','shop','toggle'].includes(action))return
  if(ui.kids&&action==='toggle'&&c?.id!==ui.selected)return
  switch(action){
    case 'theme':s.settings.theme=s.settings.theme==='dark'?'light':'dark';save();return
    case 'dismiss':button.parentElement.remove();return
    case 'close':dialog.close();return
    case 'page':ui.page=k;ui.filter='all';ui.limit=50;break
    case 'more':ui.limit+=50;render();return
    case 'kids':case 'parent':ui.kids=action==='kids';ui.page='home';hideToast();break
    case 'pick':
      if(ui.page==='history'){ui.filter=k;ui.limit=50}
      else ui.selected=k
      render();return
    case 'toggle':
      if(!c?.balance)return
      ui.selected=c.id
      c.running=!c.running
      record(s,c,now,c.running?'Timer gestartet':'Timer pausiert',clock(c.balance)+' übrig','timer')
      save();return
    case 'minutes':dialog.querySelector('[name=minutes]').value=k;return
    case 'addMod':{
      if(!dialog.open||!['level','newlevel'].includes(context.action))return
      const select=dialog.querySelector('#modifier-select'),a=s.attributes.find(a=>a.id===select.value)
      if(!a)return
      dialog.querySelector('#modifier-rows').insertAdjacentHTML('beforeend',modifierRow(s,levelIndex(),a,0))
      refreshModifiers()
      dialog.querySelector('[name="mod:'+a.id+'"]').focus()
      return
    }
    case 'removeMod':{
      if(!dialog.open||!['level','newlevel'].includes(context.action))return
      dialog.querySelector('[data-mod-row="'+k+'"]')?.remove()
      refreshModifiers()
      return
    }
    case 'grant':{
      const t=s.tasks.find(t=>t.id===k)
      if(!t)return
      const event=grant(s,sel,t,now)
      save()
      if(event.up||event.unlocked)drawLevel(sel,event)
      else toast(sel.name+' · '+event.detail,event)
      const sprite=$('.selected .hero')
      if(sprite&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
        sprite.animate([{transform:'translateY(0)'},{transform:'translateY(-13px)'},{transform:'translateY(0)'}],{duration:420})
      return
    }
    case 'shop':
      if(c)open(formView(s,'shop',c.id,ui.kids?'view':'buy'),'shop',c.id,ui.kids?'view':'buy')
      return
    case 'buy':{
      const product=s.shop.find(p=>p.id===arg)
      if(!c||!product)return
      const ev=purchase(s,c,product,now)
      if(!ev)return fail('Nicht genug Rubine.')
      dialog.close();save();toast(c.name+' · '+product.name+' gekauft',ev)
      return
    }
    case 'redeem':{
      const r=s.attributes.find(r=>r.id===arg)
      if(!r||!c)return
      const ev=redeem(s,c,r,now)
      if(ev){save();toast(c.name+' · '+r.name+' eingelöst',ev)}
      return
    }
    case 'undo':{
      const event=s.history.find(e=>e.id===k)
      const owner=s.children.find(c=>c.id===event?.child)
      if(owner&&undo(s,owner,event,now)){save();toast('Eintrag rückgängig gemacht.')}
      else toast('Nur der letzte Eintrag pro Kind lässt sich zurücknehmen.')
      return
    }
    case 'export':exportData();return
    case 'import':$('#importfile').click();return
    case 'delete':{
      const {action,key}=context
      const warning=action==='profile'?'Das Profil wird mit allen zugehörigen Einträgen gelöscht.':action==='product'?'Die Belohnung wird aus dem Laden entfernt. Bisherige Käufe bleiben im Verlauf.':action==='attribute'?'Das Attribut und seine Modifikatoren werden aus allen Leveln entfernt. Der bisherige Verlauf bleibt erhalten.':'Der Eintrag wird entfernt. Diese Änderung kann nicht rückgängig gemacht werden.'
      open(modal('Wirklich löschen?','<p>'+warning+'</p>','Jetzt löschen'),'erase',key,action)
      return
    }
    case 'test':{
      const cfg=await notificationSettings(new FormData(dialog.querySelector('form')))
      const sent=await alertUser(cfg,'Dein Timer-Alarm funktioniert.','test',true)
      const result=dialog.querySelector('.error')
      result.hidden=false
      result.textContent=sent?'Testbenachrichtigung gesendet.':cfg.sound?'Signalton getestet. Keine Browser-Meldung gesendet.':'Bitte erlaube Meldungen oder aktiviere den Ton.'
      return
    }
    default:open(formView(s,action,k,arg),action,k,arg);return
  }
  render()
  window.scrollTo(0,0)
})
function levelIndex(){
  return context.action==='newlevel'?state.levels.length:Number(context.key)
}
function readModifiers(form){
  const data=new FormData(form)
  return Object.fromEntries([...data].filter(([k])=>k.startsWith('mod:')).map(([k,v])=>[k.slice(4),Number(v)*Number(data.get('sign:'+k.slice(4)))]))

}
function refreshModifiers(updateOptions=true){
  const mods=readModifiers(dialog.querySelector('form')),n=levelIndex(),before=valuesAt(state,n-1)
  if(updateOptions){
    const select=dialog.querySelector('#modifier-select')
    select.innerHTML=modifierOptions(state,Object.keys(mods))
    select.disabled=Object.keys(mods).length===state.attributes.length
    dialog.querySelector('[data-do="addMod"]').disabled=select.disabled
  }
  for(const a of state.attributes){
    const el=dialog.querySelector('[data-mod-result="'+a.id+'"]')
    if(el)el.textContent=attrText(a,before[a.id]+(mods[a.id]||0))
  }
  dialog.querySelector('#modifier-preview').innerHTML=modifierPreview(state,n,mods)
}
dialog.addEventListener('input',e=>{
  if(e.target.name?.startsWith('mod:')||e.target.name?.startsWith('sign:'))refreshModifiers(false)
})
dialog.addEventListener('change',e=>{
  if(e.target.name?.startsWith('sign:'))refreshModifiers(false)
  if(e.target.name!=='kind')return
  const kind=e.target.value,type=attributeTypes[kind],value=dialog.querySelector('[name=base]')
  value.min=type.min
  value.max=type.max
  dialog.querySelector('[data-unit-field]').hidden=kind!=='value'
  dialog.querySelector('[data-kind-help]').textContent=kind==='daily'?'Jeden Tag verfügbar und im Elternbereich einlösbar.':'Ein eigener Zahlenwert, sichtbar für Eltern und Kinder.'
})
dialog.addEventListener('submit',async e=>{
  e.preventDefault()
  const now=sync()
  if(!dialog.open)return
  const {action,key:k,arg}=context, data=new FormData(e.target)
  const config=['newlevel','level','attribute'].includes(action)||(action==='erase'&&['attribute','level'].includes(arg))
  const oldFactors=config?new Map(state.children.map(c=>[c.id,rank(state,c).factor])):null
  const s=config?structuredClone(state):state
  const n=key=>Number(data.get(key)), name=data.get('name')?.trim()
  const c=s.children.find(c=>c.id===k)
  let message='Gespeichert'
  if(data.has('name')&&!name)return fail('Bitte gib einen Namen ein.')
  switch(action){
    case 'celebration':dialog.close();toast('Fortschritt gespeichert',s.history.find(e=>e.id===k));return
    case 'profile':{
      const age=n('age'),sex=data.get('sex'),hero=n('hero'),heroName=String(data.get('heroName')||'').trim()
      if(c)Object.assign(c,{name,age,sex,hero,heroName})
      else {
        const r=rank(s,{xp:0})
        const child=profile(name,age,sex,hero,now,r.cap,r.allowance)
        child.heroName=heroName
        s.children.push(child);ui.selected=child.id
      }
      break
    }
    case 'task':{
      const t={name,xp:n('xp'),minutes:n('minutes'),coins:n('coins'),pieces:n('pieces'),icon:n('icon')}
      if(!t.xp&&!t.minutes&&!t.coins&&!t.pieces)return fail('Vergib XP, Bonusminuten, Rubine oder Ausdauerfragmente.')
      if(k)Object.assign(s.tasks.find(t=>t.id===k),t)
      else s.tasks.push({...t,id:id()})
      break
    }
    case 'newlevel':case 'level':{
      const mods=Object.fromEntries(Object.entries(readModifiers(e.target)).filter(([,v])=>v!==0))
      const l={xp:n('xp'),mods}
      if(action==='newlevel')s.levels.push(l)
      else s.levels[k]=l
      break
    }
    case 'attribute':{
      const a=s.attributes.find(a=>a.id===k),kind=a?.kind||data.get('kind')
      if(a)Object.assign(a,{base:n('base'),name:name??a.name,...(kind==='value'?{unit:String(data.get('unit')||'').trim()}: {})})
      else s.attributes.push({id:id(),name,kind,base:n('base'),...(kind==='value'?{unit:String(data.get('unit')||'').trim()}: {})})
      break
    }
    case 'product':{
      const product={name,price:n('price'),icon:n('icon')}
      if(k)Object.assign(s.shop.find(p=>p.id===k),product)
      else s.shop.push({...product,id:id()})
      break
    }
    case 'coins':{
      const ev=adjustCoins(s,c,n('sign')*n('coins'),now)
      dialog.close()
      save()
      toast(ev?c.name+' · '+signedCoins(ev.coins):'Keine Änderung',ev)
      return
    }
    case 'adjust':{
      const running=c.running
      const delta=changeTime(s,c,n('sign')*n('minutes')*MIN)
      if(running&&!c.running)alarm(c,now)
      if(delta)record(s,c,now,'Spielzeit angepasst',signedTime(delta),'time')
      message=c.name+' · '+(delta?signedTime(delta):'Grenze erreicht')
      break
    }
    case 'notifications':{
      const settings=await notificationSettings(data)
      if(!dialog.open||s!==state)return
      Object.assign(s.settings,settings)
      if(data.has('notify')&&!settings.notify)message='Benachrichtigungen wurden nicht erlaubt.'
      break
    }
    case 'erase':
      if(arg==='profile'&&s.children.length>1){
        s.children=s.children.filter(c=>c.id!==k)
        s.history=s.history.filter(e=>e.child!==k)
      }
      if(arg==='task')s.tasks=s.tasks.filter(t=>t.id!==k)
      if(arg==='product')s.shop=s.shop.filter(p=>p.id!==k)
      if(arg==='attribute'&&s.attributes.some(a=>a.id===k&&['daily','value'].includes(a.kind))){
        s.attributes=s.attributes.filter(a=>a.id!==k)
        for(const l of s.levels)delete l.mods[k]
        for(const child of s.children)delete child.redeemed[k]
      }
      if(arg==='level'&&s.levels.length>1&&Number(k)===s.levels.length-1){
        s.levels.pop()
      }
      message='Gelöscht'
      break
    case 'restore':
      state=backup
      backup=null
      state.settings.notify&&=permission()==='granted'
      ui.selected=state.children[0].id
      ui.page='home'
      message='Sicherung geladen'
      break
  }
  if(config){
    const issue=attributeIssues(s)
    if(issue)return fail(issue)
    if(!verify(s))return fail('Bitte prüfe die XP-Schwellen und Attributwerte.')
    for(const child of s.children)rebaseCarry(s,child,oldFactors.get(child.id))
    state=s
  }
  for(const child of state.children){
    const expiry=settle(state,child,Date.now())
    if(expiry!==null)alarm(child,expiry)
  }
  dialog.close()
  save()
  toast(message)
})
document.addEventListener('visibilitychange',()=>{tick();wake()})
window.addEventListener('storage',e=>{if(e.key===key)tick()})
window.addEventListener('pageshow',tick)
document.addEventListener('pointerdown',unlockSound,{once:true})
start()
setInterval(tick,500)

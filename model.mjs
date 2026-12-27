export const MIN = 60000
export const TIME = '00000000-0000-4000-8000-000000000001'
export const RECHARGE = '00000000-0000-4000-8000-000000000002'
export const attributeTypes = {
  time:{label:'Spielzeit-Limit',unit:'Min.',min:1,max:1440},
  recharge:{label:'Aufladeintervall',unit:'Min.',min:1,max:120},
  daily:{label:'Tageskontingent',unit:'',min:0,max:99},
  value:{label:'Freier Zahlenwert',unit:'',min:0,max:999999}
}
export const dailyRewards=s=>s.attributes.filter(a=>a.kind==='daily')
export const customValues=s=>s.attributes.filter(a=>a.kind==='value')
export const attrUnit=a=>attributeTypes[a.kind].unit||a.unit||''
export const attrText=(a,v)=>v+(attrUnit(a)?' '+attrUnit(a):'')
export const modText=(a,v)=>(v>=0?'+':'−')+attrText(a,Math.abs(v))
export function baseAttributes(cap=60,factor=4) {
  return [
    {id:TIME,kind:'time',name:'Max. Spielzeit',base:cap},
    {id:RECHARGE,kind:'recharge',name:'Aufladeintervall',base:factor}
  ]
}
// Level 0 is the configuration baseline; the first playable rank stays Level 1.
// Each rank adds only its own deltas, inherited cumulatively by following ranks.
export function valuesAt(s,index) {
  const values=Object.fromEntries(s.attributes.map(a=>[a.id,a.base]))
  for(let n=0;n<=index;n++)for(const [key,delta] of Object.entries(s.levels[n].mods))values[key]+=delta
  return values
}
export function attributeIssues(s) {
  for(let n=-1;n<s.levels.length;n++){
    const values=valuesAt(s,n)
    for(const a of s.attributes){
      const {min,max}=attributeTypes[a.kind]
      if(!Number.isSafeInteger(values[a.id])||values[a.id]<min||values[a.id]>max)
        return a.name+' liegt bei Level '+(n+1)+' außerhalb des erlaubten Bereichs ('+min+'–'+max+').'
    }
  }
  return ''
}
export function migrate(s) {
  if(s.version===2)return s
  const attributes=[...baseAttributes(s.levels[0].cap,s.settings.factor),
    ...s.rewards.map(r=>({id:r.id,name:r.name,kind:'daily',base:r.limits[0]}))]
  const levels=s.levels.map((l,n)=>{
    const mods={}
    if(n){
      const cap=l.cap-s.levels[n-1].cap
      if(cap)mods[TIME]=cap
      for(const r of s.rewards){
        const delta=r.limits[n]-r.limits[n-1]
        if(delta)mods[r.id]=delta
      }
    }
    return {xp:l.xp,mods}
  })
  const {factor,...settings}=s.settings
  const {rewards,...rest}=s
  return {...rest,version:2,settings,attributes,levels}
}

export const id = () => crypto.randomUUID()
export function day(time) {
  const d = new Date(time)
  return [d.getFullYear(), d.getMonth()+1, d.getDate()].join('-')
}

export function profile(name, age, sex, pet, now, cap = 60) {
  return {id:id(), name, age, sex, pet, petName:'', xp:0, balance: Math.min(30,cap)*MIN,
    anchor:now, carry:0, running:false, redeemed:{}, date:day(now)}
}
export function fresh(now, profiles) {
  const candy={name:'Süßigkeiten',id:id(),kind:'daily',base:1}
  return {
    version:2, settings:{ sound:true, notify:false, awake:true, theme:'light'},
    children:(profiles || [['Lina',6,'w'],['Ben',4,'m']]).map(([name,age,sex],i)=>profile(name,age,sex,i%2,now)),
    tasks:[
      ['Arbeitsblatt',20,5],['Heftseite',15,5],['Lesen',10,3],
      ['Zimmer aufräumen',15,5],['Alleine spielen',10,5],['Zähne putzen',5,0],
      ['Alleine anziehen',5,0],['Pünktlich ins Bett',10,0]
    ].map(([name,xp,minutes],icon)=>({name,xp,minutes,icon,id:id()})),
    attributes:[...baseAttributes(),candy],
    levels:[0,100,250,450,700,1000,1400,1900,2500,3200].map((xp,i)=>({xp,mods:{...(i?{[TIME]:15}:{}),...(i===2?{[candy.id]:1}:{})}})),
    history:[]
  }
}

export function rank(state, child) {
  const index = state.levels.findLastIndex(l=>l.xp<=child.xp)
  const {xp} = state.levels[index]
  const values=valuesAt(state,index)
  const next = state.levels[index+1]?.xp
  return {index, number:index+1, cap:values[TIME], factor:values[RECHARGE], values, next, fraction: next ? (child.xp-xp)/(next-xp) : 1,
    stage:index>=4?2:index>=2?1:0}
}
export function record(state,c,now,title,detail='',type='task',more={}) {
  const event={id:id(),time:now,child:c.id,name:c.name,title,detail,type,...more}
  state.history.unshift(event)
  state.history.length = Math.min(3000,state.history.length)
  return event
}
// Running and resting share one timestamp. Never count suspended time twice.
// Only whole minutes recharge. Fractional rest survives short play sessions.
export function settle(s,c,now) {
  if(c.date!==day(now)) { c.redeemed={}; c.date=day(now) }
  const cap=rank(s,c).cap*MIN
  c.balance=Math.min(cap,c.balance)
  const elapsed=Math.max(0,now-c.anchor)
  let ended=null
  if(c.running) {
    if(elapsed<c.balance){
      c.balance-=elapsed
      c.anchor=Math.max(now,c.anchor)
      return null
    }
    ended=c.anchor+c.balance
    c.anchor=ended
    c.running=false
    c.balance=0
    record(s,c,ended,'Spielzeit abgelaufen','','alarm')
  }
  const step = rank(s,c).factor*MIN
  const rest = c.carry+Math.max(0,now-c.anchor)
  c.balance=Math.min(cap,c.balance+Math.floor(rest/step)*MIN)
  c.carry=c.balance===cap ? 0 : rest%step
  c.anchor=Math.max(now,c.anchor)
  return ended
}
export function changeTime(s,c,delta) {
  const cap=rank(s,c).cap*MIN
  const before=c.balance
  c.balance=Math.min(cap, Math.max(0,before+delta))
  if(c.balance===cap)c.carry=0
  if(c.balance===0)c.running=false
  return c.balance-before
}
export function signedTime(ms) {
  const sec=Math.round(Math.abs(ms)/1000)
  return ((ms<0?'−':'+')+(sec>=60?Math.floor(sec/60)+' Min. ':'')+(sec%60||sec===0?(sec%60)+' Sek.':'')).trim()
}
export function rebaseCarry(s,c,previousFactor){
  const next=rank(s,c).factor
  if(next!==previousFactor)c.carry=Math.floor(c.carry*next/previousFactor)
}
export function grant(s,c,t,now) {
  const old=rank(s,c)
  c.xp+=t.xp
  const current=rank(s,c)
  rebaseCarry(s,c,old.factor)
  changeTime(s,c,0) // Apply a potentially reduced cap before granting bonus time.
  const extra=changeTime(s,c,t.minutes*MIN)
  let detail=['+'+t.xp+' XP']
  if(t.minutes)detail.push(extra ? signedTime(extra) : 'Zeitkonto voll')
  if(old.index!==current.index)detail.push('Level '+current.number+' erreicht!')
  return record(s,c,now,t.name,detail.join(' · '),'task',{xp:t.xp,extra,icon:t.icon,up:old.index!==current.index})
}
export function left(s,c,r) {
  return Math.max(0,rank(s,c).values[r.id]-(c.redeemed[r.id]||0))
}
export function redeem(s,c,r,now) {
  if(r.kind!=='daily'||!left(s,c,r))return
  c.redeemed[r.id]=(c.redeemed[r.id]||0)+1
  return record(s,c,now,r.name,'1 eingelöst','gift',{reward:r.id})
}
export function reversible(s,c) {
  return s.history.find(e=>e.child===c.id && (e.type==='task'||e.type==='gift'))
}
export function undo(s,c,event,now) {
  if(!event || reversible(s,c)!==event)return false
  if(event.type==='task') {
    const oldFactor=rank(s,c).factor
    c.xp=Math.max(0,c.xp-event.xp)
    rebaseCarry(s,c,oldFactor)
    changeTime(s,c,-event.extra)
  } else if(day(event.time)===day(now) && c.redeemed[event.reward]) c.redeemed[event.reward]--
  s.history.splice(s.history.indexOf(event),1)
  return true
}

export function verify(s) {
  const int=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=min&&v<=max
  const label=v=>typeof v==='string' && v.trim().length>0 && v.length<=80
  const key=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)
  const list=(a,test)=>Array.isArray(a)&&a.every(x=>x&&key(x.id)&&label(x.name)&&test(x))&&new Set(a.map(x=>x.id)).size===a.length
  if(!s||![1,2].includes(s.version)||!s.settings)return false
  const validLevels=Array.isArray(s.levels)&&s.levels.length>0&&s.levels.length<=100&&
    s.levels.every((l,i)=>l&&int(l.xp)&&(!i?l.xp===0:l.xp>s.levels[i-1].xp))
  if(!validLevels)return false
  const validAttributes=s.version===1?
    int(s.settings.factor,1,120)&&s.levels.every(l=>int(l.cap,1,1440))&&
      list(s.rewards,r=>Array.isArray(r.limits)&&r.limits.length===s.levels.length&&r.limits.every(v=>int(v,0,99))):
    list(s.attributes,a=>Object.hasOwn(attributeTypes,a.kind)&&
      int(a.base,attributeTypes[a.kind].min,attributeTypes[a.kind].max)&&
      (a.kind==='time'?a.id===TIME:a.kind==='recharge'?a.id===RECHARGE:![TIME,RECHARGE].includes(a.id))&&
      (a.unit===undefined||(typeof a.unit==='string'&&a.unit.length<=16)))&&
      s.attributes.some(a=>a.id===TIME)&&s.attributes.some(a=>a.id===RECHARGE)&&
      s.levels.every(l=>l.mods&&typeof l.mods==='object'&&!Array.isArray(l.mods)&&
        Object.entries(l.mods).every(([k,v])=>s.attributes.some(a=>a.id===k)&&int(v,-999999,999999)))&&
      !attributeIssues(s)
  return validAttributes &&

    (s.settings.theme===undefined||['light','dark'].includes(s.settings.theme)) &&
    ['sound','awake','notify'].every(k=>typeof s.settings[k]==='boolean') &&
    list(s.tasks,t=>int(t.xp,0,9999)&&int(t.minutes,0,1440)&&int(t.icon,0,8)) &&
    list(s.children,c=>int(c.age,0,99)&&['w','m','x'].includes(c.sex)&&int(c.pet,0,1)&&(c.petName===undefined||(typeof c.petName==='string'&&c.petName.length<=24))&&int(c.xp)&&
      typeof c.running==='boolean'&&int(c.balance,0,1440*MIN)&&int(c.anchor)&&int(c.carry,0,120*MIN)&&
      c.redeemed&&Object.entries(c.redeemed).every(([k,v])=>key(k)&&int(v))) && s.children.length>0 &&
    list(s.history,e=>key(e.child)&&int(e.time)&&label(e.title)&&typeof e.detail==='string'&&
      ['task','timer','gift','alarm','time'].includes(e.type)&&
      (e.type!=='task'||(int(e.xp)&&int(e.icon,0,8)&&int(e.extra)))&&(e.type!=='gift'||key(e.reward)))
}

export const MIN = 60000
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
  return {
    version:1, settings:{factor:4, sound:true, notify:false, awake:true, theme:'light'},
    children:(profiles || [['Lina',6,'w'],['Ben',4,'m']]).map(([name,age,sex],i)=>profile(name,age,sex,i%2,now)),
    tasks:[
      ['Arbeitsblatt',20,5],['Heftseite',15,5],['Lesen',10,3],
      ['Zimmer aufräumen',15,5],['Alleine spielen',10,5],['Zähne putzen',5,0],
      ['Alleine anziehen',5,0],['Pünktlich ins Bett',10,0]
    ].map(([name,xp,minutes],icon)=>({name,xp,minutes,icon,id:id()})),
    levels:[0,100,250,450,700,1000,1400,1900,2500,3200].map((xp,i)=>({xp,cap:60+15*i})),
    rewards:[{name:'Süßigkeiten',id:id(),limits:[1,1,2,2,2,2,2,2,2,2]}],
    history:[]
  }
}

export function rank(state, child) {
  const index = state.levels.findLastIndex(l=>l.xp<=child.xp)
  const {xp,cap} = state.levels[index]
  const next = state.levels[index+1]?.xp
  return {index, number:index+1, cap, next, fraction: next ? (child.xp-xp)/(next-xp) : 1,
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
  const step = s.settings.factor*MIN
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
export function grant(s,c,t,now) {
  const old=rank(s,c)
  c.xp+=t.xp
  const current=rank(s,c)
  const extra=changeTime(s,c,t.minutes*MIN)
  let detail=['+'+t.xp+' XP']
  if(t.minutes)detail.push(extra ? signedTime(extra) : 'Zeitkonto voll')
  if(old.index!==current.index)detail.push('Level '+current.number+' erreicht!')
  return record(s,c,now,t.name,detail.join(' · '),'task',{xp:t.xp,extra,icon:t.icon,up:old.index!==current.index})
}
export function left(s,c,r) {
  return Math.max(0,r.limits[rank(s,c).index]-(c.redeemed[r.id]||0))
}
export function redeem(s,c,r,now) {
  if(!left(s,c,r))return
  c.redeemed[r.id]=(c.redeemed[r.id]||0)+1
  return record(s,c,now,r.name,'1 eingelöst','gift',{reward:r.id})
}
export function reversible(s,c) {
  return s.history.find(e=>e.child===c.id && (e.type==='task'||e.type==='gift'))
}
export function undo(s,c,event,now) {
  if(!event || reversible(s,c)!==event)return false
  if(event.type==='task') {
    c.xp=Math.max(0,c.xp-event.xp)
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
  return s?.version===1 && int(s.settings?.factor,1,120) &&
    (s.settings.theme===undefined||['light','dark'].includes(s.settings.theme)) &&
    ['sound','awake','notify'].every(k=>typeof s.settings[k]==='boolean') &&
    Array.isArray(s.levels) && s.levels.length>0 && s.levels.length<=100 &&
    s.levels.every((l,i)=>int(l.cap,1,1440)&&int(l.xp)&&(!i?l.xp===0:l.xp>s.levels[i-1].xp)) &&
    list(s.tasks,t=>int(t.xp,0,9999)&&int(t.minutes,0,1440)&&int(t.icon,0,8)) &&
    list(s.rewards,r=>Array.isArray(r.limits)&&r.limits.length===s.levels.length&&r.limits.every(v=>int(v,0,99))) &&
    list(s.children,c=>int(c.age,0,99)&&['w','m','x'].includes(c.sex)&&int(c.pet,0,1)&&(c.petName===undefined||(typeof c.petName==='string'&&c.petName.length<=24))&&int(c.xp)&&
      typeof c.running==='boolean'&&int(c.balance,0,1440*MIN)&&int(c.anchor)&&int(c.carry,0,120*MIN)&&
      c.redeemed&&Object.entries(c.redeemed).every(([k,v])=>key(k)&&int(v))) && s.children.length>0 &&
    list(s.history,e=>key(e.child)&&int(e.time)&&label(e.title)&&typeof e.detail==='string'&&
      ['task','timer','gift','alarm','time'].includes(e.type)&&
      (e.type!=='task'||(int(e.xp)&&int(e.icon,0,8)&&int(e.extra)))&&(e.type!=='gift'||key(e.reward)))
}

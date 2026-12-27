import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,settle,rank,changeTime,grant,redeem,undo,verify,left,MIN,TIME,RECHARGE,migrate,valuesAt,attributeIssues,dailyRewards,CURRENCY,calendarDay,purchase,adjustCoins,changeCoins,MAX_WALLET} from '../model.mjs'
import {content,clock,formView,hearts,staminaStatus} from '../views.mjs'

const start=new Date(2026,1,1,10).getTime()
const setup=()=>{const s=fresh(start);return [s,...s.children]}

test('recharge at 4:1, cap and discard excess idle time',()=>{
 const [s,c]=setup()
 settle(s,c,start+4*MIN-1)
 assert.equal(c.balance,30*MIN)
 settle(s,c,start+4*MIN)
 assert.equal(c.balance,31*MIN)
 settle(s,c,start+501*MIN)
 assert.equal(c.balance,60*MIN)
 assert.equal(changeTime(s,c,5*MIN),0)
 assert.equal(changeTime(s,c,-5*MIN),-5*MIN)
 settle(s,c,start+504*MIN)
 assert.equal(c.balance,55*MIN)
})
test('running, reload and offline expiry issue exactly one event, then recharge',()=>{
 const [s,c]=setup()
 c.running=true
 settle(s,c,start+13*MIN)
 assert.equal(c.balance,17*MIN)
 const after=JSON.parse(JSON.stringify(s)), restored=after.children[0]
 assert.equal(settle(after,restored,start+39*MIN),start+30*MIN)
 assert.equal(restored.running,false)
 assert.equal(restored.balance,2*MIN)
 assert.equal(settle(after,restored,start+42*MIN),null)
 assert.equal(restored.balance,3*MIN)
 assert.equal(after.history.length,1)
 assert.ok(verify(after))
})
test('two timers are independent and paused fractions survive',()=>{
 const [s,c,d]=setup()
 d.running=true
 settle(s,c,start+2*MIN)
 c.running=true
 for(const x of [c,d])settle(s,x,start+5*MIN)
 c.running=false
 settle(s,c,start+7*MIN)
 assert.equal(c.balance,28*MIN)
 assert.equal(d.balance,25*MIN)
 assert.equal(clock(d.balance-1234),'24:59')
 assert.equal(changeTime(s,d,-40*MIN),-25*MIN)
 assert.equal(d.running,false)
 assert.equal(d.xp,0)
})
test('task bonus now, repeat worksheets, level-up, evolution and undo',()=>{
 const [s,c]=setup()
 for(let n=0;n<4;n++)grant(s,c,s.tasks[0],start)
 assert.equal(c.balance,50*MIN)
 assert.equal(c.xp,80)
 changeTime(s,c,10*MIN)
 const e=grant(s,c,s.tasks[0],start)
 assert.equal(e.up,true)
 assert.equal(rank(s,c).cap,75)
 assert.equal(c.balance,65*MIN)
 assert.equal(undo(s,c,e,start),true)
 assert.equal(c.balance,60*MIN)
 assert.equal(c.xp,80)
 assert.equal(undo(s,c,e,start),false)
 grant(s,c,{...s.tasks[1],xp:170},start)
 assert.equal(rank(s,c).stage,1)
 grant(s,c,{...s.tasks[1],xp:450},start)
 assert.equal(rank(s,c).stage,2)
 assert.equal(verify(s),true)
})
test('no over-credit, no deduction for uncredited bonus, no negative time',()=>{
 const [s,c]=setup()
 changeTime(s,c,29*MIN)
 const event=grant(s,c,s.tasks[0],start)
 assert.equal(event.extra,MIN)
 undo(s,c,event,start)
 assert.equal(c.balance,59*MIN)
 c.running=true
 settle(s,c,start+59*MIN)
 assert.equal(c.balance,0)
 assert.equal(c.xp,0)
})
test('reward limits per child reset at local midnight without resetting XP',()=>{
 const [s,c,d]=setup(), r=dailyRewards(s)[0]
 grant(s,c,s.tasks[0],start)
 const e=redeem(s,c,r,start)
 assert.equal(left(s,c,r),0)
 assert.equal(left(s,d,r),1)
 assert.equal(redeem(s,c,r,start),undefined)
 undo(s,c,e,start)
 assert.equal(left(s,c,r),1)
 redeem(s,c,r,start)
 settle(s,c,new Date(2026,1,2).getTime())
 assert.equal(left(s,c,r),1)
 assert.equal(c.xp,20)
})
test('backup validation rejects malformed inputs',()=>{
 const [s,c]=setup()
 assert.ok(verify(JSON.parse(JSON.stringify(s))))
 c.id='" onclick="'
 assert.equal(verify(s),false)
 c.id=crypto.randomUUID()
 s.levels[1].xp=0
 assert.equal(verify(s),false)
})
test('views render escaped names, child view hides controls',()=>{
 const [s,c]=setup(), ui={selected:c.id,page:'home',limit:50,filter:'all'}
 c.name='<script>'
 grant(s,c,s.tasks[1],start)
 for(const page of ['home','settings','tasks','history']){
   const html=content(s,{...ui,page})
   assert.doesNotMatch(html,/<script>|undefined|NaN/)
 }
 const html=content(s,{...ui,kids:true})
 assert.doesNotMatch(html,/data-do="(toggle|grant|redeem|adjust|profile)/)
 assert.match(html,/&lt;script&gt;/)
 assert.match(formView(s,'level',0),/60/)
})

test('old saves keep their XP and remain valid without theme or pet name',()=>{
 const [s,c]=setup()
 grant(s,c,s.tasks[0],start)
 delete s.settings.theme
 for(const child of s.children)delete child.petName
 assert.equal(verify(s),true)
 assert.equal(c.xp,20)
 assert.equal(c.balance,35*MIN)
 s.settings.theme='dark'
 c.petName='Funkel & Flamme'
 assert.equal(verify(s),true)
 const ui={selected:c.id,page:'home',limit:50,filter:'all',kids:true}
 const html=content(s,ui)
 assert.match(html,/Funkel &amp; Flamme/)
 assert.match(html,/data-clock/)
 assert.match(html,/data-energy/)
 assert.match(html,/kid-taskgrid/)
 c.petName='<script>'
 assert.doesNotMatch(content(s,ui),/<script>/)
 s.settings.theme='invalid'
 assert.equal(verify(s),false)
})


test('cumulative modifiers inherit across levels and use the shared baseline',()=>{
 const [s,c]=setup(), candy=dailyRewards(s)[0], extra={id:crypto.randomUUID(),kind:'value',name:'Mut',unit:'Punkte',base:2}
 s.attributes.push(extra)
 assert.deepEqual(Object.keys(s.levels[0].mods),[])
 s.levels[1].mods[extra.id]=3
 s.levels[2].mods[RECHARGE]=-1
 s.levels[2].mods[candy.id]=2
 c.xp=250
 assert.equal(rank(s,c).values[extra.id],5)
 assert.equal(rank(s,c).factor,3)
 assert.equal(left(s,c,candy),3)
 assert.equal(rank(s,c).cap,90)
 s.attributes.find(a=>a.id===TIME).base=45
 assert.equal(rank(s,c).cap,75)
 assert.equal(valuesAt(s,-1)[TIME],45)
 c.xp=450
 assert.equal(rank(s,c).values[extra.id],5)
 assert.equal(rank(s,c).cap,90)
 assert.ok(verify(s))
})

test('old saves migrate exact limits, XP, reward IDs, timer and history',()=>{
 const [s,c]=setup(),r=dailyRewards(s)[0]
 grant(s,c,s.tasks[0],start)
 redeem(s,c,r,start)
 c.running=true
 const legacy={...s,version:1,settings:{...s.settings,factor:7},
   levels:s.levels.map((l,i)=>({xp:l.xp,cap:i===2?50:60+i*15})),
   rewards:[{id:r.id,name:r.name,limits:[1,0,3,2,2,4,0,1,1,9]}]}
 delete legacy.attributes
 delete legacy.shop
 legacy.children=legacy.children.map(({wallet,coinDay,...child})=>child)
 legacy.tasks=legacy.tasks.map(({coins,...task})=>task)
 legacy.history=legacy.history.map(({coins,...event})=>event)
 assert.ok(verify(legacy))
 const restored=migrate(JSON.parse(JSON.stringify(legacy)),start)
 assert.ok(verify(restored))
 assert.deepEqual(restored.children.map(({wallet,coinDay,...child})=>child),legacy.children)
 assert.deepEqual(restored.history,legacy.history)
 assert.equal(dailyRewards(restored)[0].id,r.id)
 legacy.levels.forEach((l,i)=>{
   const rankValues=rank(restored,{xp:l.xp})
   assert.equal(rankValues.cap,l.cap)
   assert.equal(rankValues.factor,7)
   assert.equal(rankValues.values[r.id],legacy.rewards[0].limits[i])
 })
 assert.equal(left(restored,restored.children[0],dailyRewards(restored)[0]),0)
})

test('invalid cumulative values and dangling attribute references are rejected',()=>{
 const [s]=setup()
 s.levels[1].mods[RECHARGE]=-4
 assert.match(attributeIssues(s),/Level 2/)
 assert.equal(verify(s),false)
 s.levels[1].mods[RECHARGE]=-1
 assert.equal(verify(s),true)
 s.levels[1].mods[crypto.randomUUID()]=1
 assert.equal(verify(s),false)
})

test('level changes recharge fraction proportionally, and shrinking cap does not record negative task bonus',()=>{
 const [s,c]=setup()
 s.levels[1].mods[RECHARGE]=-2
 s.levels[1].mods[TIME]=-30
 // Compensate subsequent levels so all values remain in valid range.
 c.xp=80
 c.balance=40*MIN
 settle(s,c,start+2*MIN)
 const e=grant(s,c,s.tasks[0],start+2*MIN)
 assert.equal(c.carry,0) // new lower time cap is already full
 assert.equal(c.balance,30*MIN)
 assert.equal(e.extra,0)
 assert.ok(verify(s))
 undo(s,c,e,start+2*MIN)
 assert.equal(rank(s,c).factor,4)
 c.balance=20*MIN
 settle(s,c,start+4*MIN)
 assert.equal(c.carry,2*MIN)
 grant(s,c,{...s.tasks[0],minutes:0},start+4*MIN)
 assert.equal(c.carry,MIN)
 settle(s,c,start+5*MIN)
 assert.equal(c.balance,21*MIN)
})


test('coins are per child, can be earned, purchased and undone',()=>{
 const [s,c,d]=setup()
 assert.equal(c.wallet,3)
 assert.equal(purchase(s,c,s.shop[0],start),undefined)
 const task=grant(s,c,s.tasks[0],start)
 assert.equal(task.coins,2)
 assert.equal(c.wallet,5)
 assert.equal(d.wallet,3)
 const order=purchase(s,c,s.shop[0],start)
 assert.equal(order.coins,-5)
 assert.equal(c.wallet,0)
 assert.equal(purchase(s,c,s.shop[0],start),undefined)
 assert.equal(undo(s,c,task,start),false)
 assert.ok(undo(s,c,order,start))
 assert.equal(c.wallet,5)
 assert.ok(undo(s,c,task,start))
 assert.equal(c.wallet,3)
 assert.equal(c.xp,0)
 const change=adjustCoins(s,c,-10,start)
 assert.equal(change.coins,-3)
 assert.ok(undo(s,c,change,start))
 assert.equal(c.wallet,3)
 assert.ok(verify(s))
})

test('daily coins accumulate once per local calendar day at effective level rate',()=>{
 const [s,c,d]=setup()
 c.xp=100
 assert.equal(rank(s,c).allowance,4)
 const next=new Date(2026,1,2,2).getTime()
 settle(s,c,next)
 assert.equal(c.wallet,7)
 assert.equal(d.wallet,3)
 assert.equal(s.history[0].type,'allowance')
 settle(s,c,next+MIN)
 assert.equal(c.wallet,7)
 settle(s,c,new Date(2026,1,4,10).getTime())
 assert.equal(c.wallet,15)
 settle(s,c,next)
 assert.equal(c.wallet,15)
 assert.ok(verify(s))
})

test('v2 migration preserves prior attributes, bonuses, profiles and records',()=>{
 const [s,c]=setup()
 c.xp=250
 const old={...s,version:2,attributes:s.attributes.filter(a=>a.id!==CURRENCY),levels:s.levels.map(l=>{const {[CURRENCY]:coin,...mods}=l.mods;return {...l,mods}}),
   children:s.children.map(({wallet,coinDay,...child})=>child),tasks:s.tasks.map(({coins,...task})=>task)}
 delete old.shop
 assert.ok(verify(old))
 const migrated=migrate(old,start)
 assert.ok(verify(migrated))
 assert.equal(migrated.children[0].xp,250)
 assert.equal(migrated.children[0].balance,c.balance)
 assert.equal(rank(migrated,migrated.children[0]).factor,4)
 assert.equal(migrated.children[0].wallet,5)
 assert.equal(migrated.children[0].coinDay,calendarDay(start))
 assert.equal(migrate(migrated,start),migrated)
 assert.equal(migrated.shop.length,2)
})

test('wallet and price validation reject invalid data and clamp exact credited coins',()=>{
 const [s,c]=setup()
 c.wallet=MAX_WALLET-1
 const event=grant(s,c,s.tasks[0],start)
 assert.equal(event.coins,1)
 assert.equal(c.wallet,MAX_WALLET)
 assert.ok(undo(s,c,event,start))
 assert.equal(c.wallet,MAX_WALLET-1)
 s.shop[0].price=0
 assert.equal(verify(s),false)
 s.shop[0].price=5
 c.wallet=-1
 assert.equal(verify(s),false)
 c.wallet=0
 assert.equal(changeCoins(c,-20),0)
 assert.ok(verify(s))
})


test('hearts represent earned levels and stamina represents the real timer balance',()=>{
 const [s,c]=setup()
 c.xp=250
 const r=rank(s,c)
 const html=hearts(r)
 assert.match(html,/3 Herzcontainer/)
 assert.equal((html.match(/class="heart" aria-hidden/g)||[]).length,3)
 assert.match(html,/heart-next/)
 c.balance=0
 const ui={selected:c.id,page:'home',limit:50,filter:'all'}
 assert.equal(staminaStatus(c,r.cap*MIN),'Leer')
 assert.match(content(s,ui),/data-empty="true"/)
 assert.match(content(s,ui),/aria-valuenow="0"/)
 c.balance=5*MIN
 c.running=true
 assert.equal(staminaStatus(c,r.cap*MIN),'Spielt')
 assert.match(content(s,{...ui,kids:true}),/data-low="true"/)
})

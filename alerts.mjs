let audio, wake, requesting=false
const registration = 'serviceWorker' in navigator ? navigator.serviceWorker.register('./sw.js')
  .then(()=>navigator.serviceWorker.ready).catch(()=>null) : Promise.resolve(null)
export const permission = ()=>'Notification' in window ? Notification.permission : 'unsupported'
export function unlockSound() {
  try {
    audio ??= new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  } catch {}
}
function beep() {
  if(!audio)return
  for(const delay of [0,.28,.56,1.1,1.38,1.66]){
    const osc=audio.createOscillator(), gain=audio.createGain()
    const start=audio.currentTime+delay
    osc.frequency.value=880
    gain.gain.setValueAtTime(0,start)
    gain.gain.linearRampToValueAtTime(.17,start+.015)
    gain.gain.exponentialRampToValueAtTime(.0001,start+.21)
    osc.connect(gain).connect(audio.destination)
    osc.start(start)
    osc.stop(start+.22)
  }
}
export async function alertUser(settings,body,tag,testing=false) {
  if(settings.sound){
    beep()
    navigator.vibrate?.([220,140,220])
  }
  if(!settings.notify||permission()!=='granted')return false
  const options={tag:'levelbande-'+tag,body,icon:'./assets/icon192.png',silent:!settings.sound}
  const title=testing?'Levelbande · Test':'Spielzeit vorbei!'
  try{
    const sw=await registration
    if(sw)await sw.showNotification(title,options)
    else new Notification(title,options)
    return true
  } catch { return false }
}
export async function keepAwake(needed){
  if(!navigator.wakeLock)return
  if(!needed||document.hidden){
    if(wake)await wake.release().catch(()=>{})
    return
  }
  if(wake||requesting)return
  requesting=true
  try{
    wake=await navigator.wakeLock.request('screen')
    wake.addEventListener('release',()=>{wake=null},{once:true})
  }catch{}finally{requesting=false}
}

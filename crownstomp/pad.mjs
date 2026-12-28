import {createPad} from './pad-ui.mjs'
import {modes,label,peerId,startPeer,token,send,destroy} from './channel.mjs'

let session=null,hold=0,wake=null
const pad=createPad({connect,send(value){
 hold=value
 if(session?.live)send(session.line,value)
},disconnect:()=>end()})
function end(detail){
 const prior=session
 session=null
 hold=0
 if(prior){
   clearInterval(prior.timer)
   if(prior.live){send(prior.line,0);send(prior.line,'bye')}
   destroy(prior.peer)
 }
 wake?.release().catch(()=>{})
 wake=null
 pad.status(detail?'error':'idle',detail)
}
async function keepAwake(){
 if(document.hidden||!session?.live||wake&&!wake.released)return
 try{
   const locked=await navigator.wakeLock?.request('screen')
   if(!session?.live)locked?.release().catch(()=>{})
   else wake=locked
 }catch{}
}
async function connect(code,secret=''){
 if(!/^\d{8}$/.test(code))return
 end()
 const s=session={live:false,until:performance.now()+20000}
 pad.status('connecting')
 function fail(){if(session===s)end('Could not connect. On your computer, open Controllers and get a new code.')}
 s.timer=setInterval(()=>{
   if(s!==session)return
   if(performance.now()>s.until)return fail()
   if(s.live)send(s.line,document.hidden?0:hold)
 },100)
 try{
   const peer=await startPeer('cs-phone-'+token())
   if(session!==s){destroy(peer);return}
   s.peer=peer
   peer.on('error',()=>{if(!s.live)fail()})
   peer.on('open',()=>{
    if(s!==session||s.line)return
    const c=s.line=peer.connect(peerId(code),{reliable:true,serialization:'json',label})
    c.on('open',()=>{if(s===session)send(c,{hello:1,secret})})
    c.on('data',msg=>{
     if(s!==session)return
     if(msg==='denied')return end('The request was declined. Use a new code to try again.')
     if(msg==='bye')return end()
     if(!s.live&&/^\d{4}$/.test(msg?.check)){
       s.until=performance.now()+35000
       pad.status('approval','Match '+msg.check+' on the game screen, then choose Allow on that screen.')
     }
     if(modes.includes(msg?.mode)){
       s.until=performance.now()+6000
       if(!s.live){s.live=true;pad.status('connected');keepAwake()}
       pad.mode(msg.mode)
     }
    })
    c.on('close',fail);c.on('error',fail)
   })
 }catch{fail()}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)pad.reset()
 else if(session?.live){session.until=performance.now()+3000;keepAwake()}
})
window.addEventListener('pagehide',()=>end())
const qr=/^#(\d{8})\.([0-9a-f]{32})$/.exec(location.hash)
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
if(qr)connect(qr[1],qr[2])

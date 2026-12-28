import {bindControllers} from './physical.mjs'
import {label,peerId,token,digits,startPeer,send,close,destroy,drawQR,modes} from './channel.mjs'
const $=id=>document.getElementById('cs-'+id)
const online=!!document.querySelector('#bellwakeLobby')
const phoneURL=new URL('pad.html',import.meta.url)
const playURL=new URL('../crownstomp.html?v=11',import.meta.url)
const shell=document.createElement('template')
shell.innerHTML=`
<button id="cs-controls" type="button" title="Controllers (F2)" aria-label="Controllers" aria-haspopup="dialog" aria-keyshortcuts="F2">
<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h8c3 0 4 2 5 7l1 4c.4 3-2.6 4.2-4.4 2.3L15 15H9l-2.6 3.3C4.6 20.2 1.6 19 2 16l1-4c1-5 2-7 5-7Z"/><path d="M6 10h4M8 8v4M15 11h.3M18 9h.3"/></svg>
<span>Controllers</span><small>F2</small></button>
<dialog id="cs-dialog" aria-labelledby="cs-heading">
<div class="cs-heading"><div><p class="cs-kicker">CROWNSTOMP</p><h2 id="cs-heading">Controllers</h2></div><button class="cs-btn" id="cs-close" aria-label="Close controllers" type="button">×</button></div>
<div class="cs-switch" role="group" aria-label="Controller type">
<button type="button" class="cs-btn" data-cs="phone" aria-pressed="true">Phone pad</button>
<button type="button" class="cs-btn" data-cs="physical" aria-pressed="false">Gamepad</button>
<button type="button" class="cs-btn" data-cs="mobile" aria-pressed="false">Play on phone</button>
</div>
<section id="cs-phone">
<p id="cs-status" class="cs-copy" role="status" aria-live="polite"></p>
<div id="cs-info"><p class="cs-copy">Turn your phone into a wireless controller. Keep the game on this screen and use your thumbs to move, jump and boost.</p>
<p class="cs-sub">One phone per screen. Pairing uses ArcadeBridge’s PeerJS service. The phone sends button presses only.</p></div>
<button type="button" class="cs-btn cs-yes" id="cs-pair">Pair a phone</button>
<div id="cs-linking" class="cs-grid" hidden>
<a id="cs-qr-link" aria-label="Open phone controller" target="_blank" rel="noopener noreferrer"><canvas class="cs-qr" id="cs-qr" aria-label="Phone controller pairing QR code" hidden></canvas></a>
<div><span id="cs-code"></span><p class="cs-sub">Or open the controller link on your phone and enter the code above.</p><a id="cs-manual" class="cs-link" target="_blank" rel="noopener noreferrer">Phone controller</a><p class="cs-sub" id="cs-clock"></p></div>
</div>
<div id="cs-ask" hidden><strong id="cs-check"></strong><p class="cs-copy">Only allow the phone showing these four digits.</p>
<div class="cs-line"><button type="button" class="cs-btn" id="cs-decline">Decline</button><button type="button" class="cs-btn cs-yes" id="cs-approve">Allow phone</button></div></div>
<div class="cs-line"><button type="button" id="cs-end" class="cs-btn" hidden>Cancel pairing</button><button type="button" id="cs-done" class="cs-btn cs-yes" hidden>Back to game</button></div>
</section>
<section id="cs-physical" hidden></section>
<section id="cs-mobile" hidden><p class="cs-copy">Scan to play directly on your phone. Turn sideways for the full game and touch controls.</p>
<div class="cs-grid"><canvas class="cs-qr" id="cs-playqr" hidden aria-label="Play Crownstomp on this phone"></canvas>
<div><a class="cs-link" id="cs-direct" target="_blank" rel="noopener noreferrer">Play solo on phone</a><p class="cs-sub">Your browser saves progress on that device. To add an iPhone icon, open Safari’s Share menu and choose Add to Home Screen.</p></div></div></section>
<div class="cs-line cs-footer"><a class="cs-link" href="./index.html">Arcade home</a><a class="cs-link" href="./crownstomp-online.html?v=11">Online lobby</a><span class="cs-sub"><kbd>F2</kbd> Controls</span></div>
</dialog>`
document.body.append(shell.content)
const dialog=$('dialog'),button=$('controls')
if(online){
 button.classList.add('cs-online')
 document.querySelector('#monitor .monitor-actions')?.prepend(button)
}
$('manual').href=phoneURL.href
$('manual').textContent=phoneURL.host+phoneURL.pathname
$('direct').href=playURL.href
bindControllers($('physical'))
let mode=online?'title':'cover',session=null,mask=0,frames=[],heldOff=false
function zero(){mask=0;frames.length=0}
function receive(value){
 if(heldOff||dialog.open||document.hidden){if(!value)heldOff=false;zero();return}
 if(mask===value)return
 const old=mask
 mask=value
 // Keep distinct action edges between two simulation frames, including a fast tap.
 if(((old^mask)&240)!==0||mode!=='play'&&mode!=='kart'){
    if(frames.length>=6)frames.splice(0,frames.length-1)
    frames.push(value)
 }
}
function feed(nextMode){
 if(modes.includes(nextMode)&&nextMode!==mode){
   mode=nextMode
   const play=mode==='play'||mode==='kart'||mode==='map'
   button.dataset.playing=String(play)
   if(session?.live){
     heldOff=mask!==0
     zero()
     send(session.line,{mode})
   }
 }
 if(!session?.live||dialog.open||document.hidden)return 0
 if(performance.now()-session.last>650)zero()
 return frames.length?frames.shift():mask
}
globalThis.crownControls={read:feed,blocked:()=>dialog.open,state:()=>({connected:!!session?.live,mode,mask})}
function status(message,step='idle'){
 const idle=step==='idle',live=step==='live'
 $('status').textContent=message
 $('status').hidden=!message
 $('info').hidden=!idle
 $('pair').hidden=!idle
 $('linking').hidden=step!=='link'
 $('ask').hidden=step!=='ask'
 $('end').hidden=idle
 $('end').textContent=live?'Disconnect':'Cancel pairing'
 $('done').hidden=!live
 button.dataset.live=String(live)
 button.querySelector('span').textContent=live?'Phone linked':'Controllers'
}
function eraseCode(){
 $('qr-link').removeAttribute('href')
 $('qr').hidden=true
 $('qr').width=1
 $('code').textContent=''
}
function stop(message=''){
 const s=session
 session=null
 if(s){
   clearInterval(s.timer)
   if(s.live)send(s.line,'bye')
   destroy(s.peer)
 }
 eraseCode()
 zero();heldOff=false
 status(message)
}
function accept(s,c){
 if(s!==session||s.live||!c.open)return
 s.live=true;s.line=c;s.pending=null;s.secret=null;s.last=performance.now()
 for(const candidate of [...s.candidates])if(candidate!==c)close(candidate)
 eraseCode();zero();heldOff=false
 send(c,{mode})
 status('Phone connected. Use the controls on your phone to play.','live')
 if(dialog.open)dialog.close()
}
function ticking(s){
 $('clock').textContent='Expires in '+Math.ceil(Math.max(0,s.until-performance.now())/1000)+' seconds'
}
function decline(s){
 if(!s?.pending)return
 const c=s.pending
 s.pending=null
 send(c,'denied')
 setTimeout(()=>close(c),100)
 status('Scan this QR code with your phone camera.','link')
}
async function pair(){
 stop()
 const s=session={secret:token(),digits:digits(8),candidates:new Set(),until:performance.now()+17500,live:false}
 status('Creating a private pairing code…','wait')
 const fail=(text='Could not pair. Check your connection and try again.')=>{if(session===s)stop(text)}
 s.timer=setInterval(()=>{
   if(s!==session)return
   const now=performance.now()
   if(s.live){
     if(now-s.last>650)zero()
     if(now-s.last>12000)return fail('Phone disconnected. Pair again to continue.')
     if(now-(s.lastMode||0)>=1000){send(s.line,{mode});s.lastMode=now}
   }else{
     if(now>s.until)return fail(s.ready?'That code expired. Start a new pairing.':undefined)
     if(s.pending&&now>s.approveUntil)decline(s)
     if(s.ready)ticking(s)
   }
 },200)
 try{
   const p=await startPeer(peerId(s.digits))
   if(session!==s){destroy(p);return}
   s.peer=p
   p.on('error',err=>{if(!s.live&&err.type!=='peer-unavailable')fail()})
   p.on('open',()=>{
     if(s!==session||s.ready)return
     s.ready=true;s.until=performance.now()+120000
     const q=new URL(phoneURL);q.hash=s.digits+'.'+s.secret
     $('qr-link').href=q.href
     $('code').textContent=s.digits.replace(/(....)(....)/,'$1 $2')
     ticking(s)
     drawQR($('qr'),q.href).catch(()=>{if(session===s&&!s.live)status('Enter the code below on your phone.','link')})
     status('Scan this QR code with your phone camera.','link')
   })
   p.on('connection',c=>{
     if(s!==session||s.live||!s.ready||s.candidates.size>=3||c.label!==label||c.serialization!=='json'){close(c);return}
     s.candidates.add(c)
     let first=true
     const helloTimer=setTimeout(()=>{if(first)close(c)},6500)
     const lost=()=>{
       clearTimeout(helloTimer);s.candidates.delete(c)
       if(s!==session)return
       if(s.line===c)fail('Phone disconnected. Pair again to continue.')
       else if(s.pending===c){s.pending=null;status('Scan this QR code with your phone camera.','link')}
     }
     c.on('close',lost);c.on('error',lost)
     c.on('data',msg=>{
       if(s!==session||!c.open)return
       if(s.live){
         if(c!==s.line)return close(c)
         if(msg==='bye')return stop()
         if(!Number.isInteger(msg)||msg<0||msg>255)return
         s.last=performance.now();receive(msg)
         return
       }
       if(!first||performance.now()>s.until||msg?.hello!==1)return close(c)
       first=false;clearTimeout(helloTimer)
       if(msg.secret===s.secret)return accept(s,c)
       if(msg.secret!==''||s.pending||!dialog.open)return close(c)
       s.pending=c;s.approveUntil=performance.now()+30000
       const check=digits(4)
       $('check').textContent=check
       status('Allow this phone to control Crownstomp?','ask')
       send(c,{check})
     })
   })
 }catch{fail()}
}
function selectTab(tab){
 if(tab!=='phone'&&session&&!session.live)stop()
 for(const b of dialog.querySelectorAll('[data-cs]')){
   const show=b.dataset.cs===tab
   b.setAttribute('aria-pressed',String(show))
   $(b.dataset.cs).hidden=!show
 }
 if(tab==='mobile')drawQR($('playqr'),playURL.href).catch(()=>{})
}
for(const b of dialog.querySelectorAll('[data-cs]'))b.onclick=()=>selectTab(b.dataset.cs)
function show(){
 if(dialog.open)return dialog.close()
 if(document.querySelector('dialog[open]'))return
 zero()
 window.dispatchEvent(new Event('cs-settings-open'))
 selectTab('phone');dialog.showModal();dialog.scrollTop=0
}
button.onclick=show
$('close').onclick=$('done').onclick=()=>dialog.close()
$('pair').onclick=pair
$('end').onclick=()=>stop()
$('approve').onclick=()=>{if(session?.pending)accept(session,session.pending)}
$('decline').onclick=()=>decline(session)
dialog.addEventListener('close',()=>{
 if(session&&!session.live)stop()
 zero();button.blur()
 window.dispatchEvent(new Event('cs-settings-close'))
})
window.addEventListener('keydown',e=>{
 if(e.key==='F2'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)show()
 }else if(dialog.open)e.stopImmediatePropagation()
},true)
window.addEventListener('blur',()=>{zero();heldOff=true})
document.addEventListener('visibilitychange',()=>{zero();heldOff=true})
window.addEventListener('pagehide',()=>stop())
status('')

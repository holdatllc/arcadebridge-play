// Pairing and multiplayer use separate PeerJS IDs and independent data channels.
// A phone can send only eight controller bits. No browser events or files are relayed.
export const modes=['cover','title','menu','map','play','kart','pause']
export const label='crownstomp-buttons-v1'
export const peerId=code=>'cs-game-'+code
export function token(){
 return [...crypto.getRandomValues(new Uint8Array(16))].map(v=>v.toString(16).padStart(2,'0')).join('')
}
export function digits(n){
 return Array.from(crypto.getRandomValues(new Uint32Array(n)),v=>v%10).join('')
}
export async function startPeer(id){
 if(!globalThis.RTCPeerConnection)throw Error('WebRTC is unavailable in this browser.')
 await import('./vendor/peerjs-1.5.5.js')
 return new window.Peer(id,{secure:true,host:'0.peerjs.com',port:443,path:'/',debug:0})
}
export function send(c,data){
 if(!c?.open)return false
 try{c.send(data);return true}catch{return false}
}
export function destroy(peer){
 if(!peer)return
 try{peer.destroy()}catch{}
}
export function close(c){
 try{c?.close()}catch{}
}
export function drawQR(canvas,text){
 return import('./vendor/qr.mjs').then(({default:qrcode})=>{
   const qr=qrcode(0,'M')
   qr.addData(text,'Byte')
   qr.make()
   const n=qr.getModuleCount(), px=8
   canvas.width=canvas.height=(n+8)*px
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.fillStyle='#091425'
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*px,(y+4)*px,px,px)
   canvas.hidden=false
 })
}

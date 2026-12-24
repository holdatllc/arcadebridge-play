const screen=document.getElementById('screen'),statusNode=document.getElementById('status');
const worker=new Worker('./gba-worker.mjs',{type:'module'}),pending=new Map(),ctx=screen.getContext('2d');let rid=0,running=false,mask=0,busy=false,exclusivePending=false,frame=0,last=0,acc=0;
const setStatus=s=>statusNode.textContent=s;
const keys={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,KeyX:16,KeyZ:32,KeyQ:64,KeyW:128,ShiftRight:256,ShiftLeft:256,Enter:512};
const rpc=(op,other={},transfers=[])=>new Promise((resolve,reject)=>{const id=++rid;pending.set(id,{resolve,reject});worker.postMessage({rid:id,op,...other},transfers);});
worker.onmessage=e=>{const m=e.data,p=pending.get(m.rid);if(!p)return;pending.delete(m.rid);m.ok?p.resolve(m.value):p.reject(Error(m.error));};
function render(v){frame=v.frame;ctx.putImageData(new ImageData(new Uint8ClampedArray(v.pixels),240,160),0,0);screen.dataset.frame=frame;}
const file=document.getElementById('rom'),start=document.getElementById('start'),reset=document.getElementById('reset');
function pause(){running=false;mask=0;start.textContent='Play';}
async function exclusive(fn){pause();if(exclusivePending)return;exclusivePending=true;while(busy)await new Promise(r=>setTimeout(r,8));busy=true;try{await fn();}catch(e){setStatus(e.message);}finally{busy=false;exclusivePending=false;}}
file.onchange=()=>exclusive(async()=>{start.disabled=reset.disabled=true;const f=file.files[0];if(!f)return;if(f.size>32*1024*1024)throw Error('File too large');const bytes=await f.arrayBuffer();const v=await rpc('load',{bytes},[bytes]);render(v);setStatus('Your game is ready. Press Play.');start.disabled=reset.disabled=false;});
start.onclick=()=>{if(exclusivePending)return;if(running)pause();else{running=true;last=performance.now();acc=0;start.textContent='Pause';}};
reset.onclick=()=>exclusive(async()=>{render(await rpc('restart'));setStatus('Restarted');});
window.addEventListener('keydown',e=>{if(keys[e.code]&&running){e.preventDefault();mask|=keys[e.code];}});
window.addEventListener('keyup',e=>{if(keys[e.code])mask&=~keys[e.code];});window.addEventListener('blur',()=>mask=0);
document.getElementById('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await screen.requestFullscreen();}catch(e){setStatus('Fullscreen unavailable');}};
function gamepadMask(){let m=0;const gp=Array.from(navigator.getGamepads?.()||[]).find(x=>x?.connected&&x.mapping==='standard');if(!gp)return m;const buttons=[14,15,12,13,0,1,4,5,8,9];for(let i=0;i<buttons.length;i++)if(gp.buttons[buttons[i]]?.pressed)m|=1<<i;const [x=0,y=0]=gp.axes;if(x<-.45)m|=1;if(x>.45)m|=2;if(y<-.45)m|=4;if(y>.45)m|=8;return m;}
const frameMs=280896/16777216*1000;
async function tick(now){requestAnimationFrame(tick);if(!running||busy)return;acc+=Math.min(80,now-last);last=now;const n=Math.min(4,Math.floor(acc/frameMs));if(!n)return;acc-=n*frameMs;busy=true;try{let m=mask|gamepadMask();if((m&3)===3)m&=~3;if((m&12)===12)m&=~12;render(await rpc('tick',{mask:m,frames:n}));if(running)setStatus('Playing locally');}catch(e){pause();setStatus(e.message);}finally{busy=false;}}
requestAnimationFrame(tick);

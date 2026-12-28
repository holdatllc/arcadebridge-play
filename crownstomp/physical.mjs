// Physical controls shared between the solo game and the ArcadeBridge room.
// Gamepad indices can change on reconnect. Remember the model and its layout.
const storeKey='crownstomp.controllers.v1'
const actions=[
  ['left','Move left','b14','a0-'], ['right','Move right','b15','a0+'],
  ['up','Up / look back','b12','a1-'], ['down','Down / brake','b13','a1+'],
  ['bottom','Jump / kart gas','b0'], ['leftFace','Run / hold / drift','b2'],
  ['rightFace','Spin / kart item','b1'], ['start','Start / pause','b9'],
  ['select','Reserve / map zoom','b8'], ['top','Alternate run','b3'],
  ['l','Look left / item','b4'], ['r','Look right / drift','b5'],
  ['lt','Kart brake','b6'], ['rt','Kart gas','b7']
]
const names=actions.map(([name])=>name)
const panels=new WeakMap()
const identity=g=>JSON.stringify([String(g.id||''),g.mapping||'',g.buttons?.length||0,g.axes?.length||0])
const standard=g=>Object.fromEntries(actions.map(([name,label,...bindings])=>[name,g.mapping==='standard'?bindings:[]]))
const profiles=new Map()
function load(){
  try{
    const parsed=JSON.parse(localStorage.getItem(storeKey)||'[]')
    if(!Array.isArray(parsed))return
    const next=new Map()
    for(const entry of parsed){
      if(!Array.isArray(entry))continue
      const [key,map]=entry
      if(typeof key!=='string'||!map||!names.every(n=>Array.isArray(map[n])&&map[n].length<=2&&map[n].every(id=>typeof id==='string'&&/^(b\d{1,3}|a\d{1,3}[-+])$/.test(id))))continue
      next.set(key,map)
    }
    profiles.clear()
    for(const [key,map] of next)profiles.set(key,map)
  }catch{} // Private browsing can disable storage while leaving gamepads usable.
}
load()
globalThis.addEventListener('storage',e=>{if(e.key===storeKey||e.key===null)load()})
function save(){
  try{localStorage.setItem(storeKey,JSON.stringify([...profiles]));return true}
  catch{return false}
}
function held(g,id){
  if(id[0]==='b'){
    const b=g.buttons?.[Number(id.slice(1))]
    return !!(b?.pressed||b?.value>=.5)
  }
  return (g.axes?.[Number(id.slice(1,-1))]||0)*(id.endsWith('+')?1:-1)>=.5
}
function inputs(g){
  const active=[]
  for(let i=0;i<g.buttons.length;i++)if(held(g,'b'+i))active.push('b'+i)
  for(let i=0;i<g.axes.length;i++)if(Math.abs(g.axes[i])>=.5)active.push('a'+i+(g.axes[i]>0?'+':'-'))
  return active
}
const describe=id=>id[0]==='b'?'B'+(Number(id.slice(1))+1):'Axis '+(Number(id.slice(1,-1))+1)+id.slice(-1)
// The host calls this on every poll. Null defers to its existing profile/defaults.
globalThis.crownPadProfile=g=>{
  const profile=g&&profiles.get(identity(g))
  if(!profile)return null
  return name=>Array.isArray(profile[name])&&profile[name].some(id=>held(g,id))
}
const element=(tag,cls,text)=>{
  const el=document.createElement(tag)
  el.className='cp-'+cls
  if(text)el.textContent=text
  return el
}
function button(text,fn,cls='button'){
  const el=element('button',cls,text)
  el.type='button'
  el.addEventListener('click',fn)
  return el
}
function pads(){
  try{return Array.from(navigator.getGamepads?.()||[]).filter(g=>g&&g.connected!==false)}
  catch{return []}
}
export function bindControllers(container){
  if(panels.has(container))return panels.get(container)
  const root=element('div','controller')
  const dock=element('div','dock')
  const picker=element('select','device')
  picker.setAttribute('aria-label','Controller to configure')
  const message=element('div','message')
  message.setAttribute('role','status')
  const live=element('div','live')
  const toolbar=element('div','toolbar')
  const grid=element('div','grid')
  const hint=element('p','hint','Press a button or move a stick to test. Choose an action below to change it. This layout follows the controller model.')
  const configure=button('Set up all',()=>begin(0,true),'primary')
  const undo=button('Back',()=>begin(step-1,true))
  const skip=button('Skip',advance)
  const clear=button('Unbind',()=>assign(''))
  const stop=button('Done',()=>end())
  const reset=button('Reset layout',()=>{
    profiles.delete(identity(gamepad))
    end(save()?'Default layout restored.':'Reset for this session only.')
  })
  toolbar.append(configure,undo,skip,clear,stop,reset)
  dock.append(picker,message,toolbar,live)
  const rows=actions.map(([name,label],i)=>{
    const row=button('',()=>begin(i,false),'row')
    const tag=element('span','tag')
    row.append(element('span','label',label),tag)
    row.dataset.action=name
    grid.append(row)
    return {row,tag,name}
  })
  root.append(dock,hint,grid)
  container.append(root)
  let gamepad=null, signature='', model='', profile=null, step=-1, sequence=false
  let previous=new Set(), armed=false, quiet=0, persisted=true, notice='', frame=0
  function say(text){if(message.textContent!==text)message.textContent=text}
  function refresh(){
    const idle=step<0
    const connected=!!gamepad
    hint.hidden=grid.hidden=toolbar.hidden=live.hidden=!connected
    picker.disabled=!connected
    configure.hidden=reset.hidden=!idle
    undo.hidden=skip.hidden=idle||!sequence
    undo.disabled=step<=0
    clear.hidden=stop.hidden=idle
    stop.textContent=sequence?'Done':'Cancel'
    if(!connected){
      say(navigator.getGamepads?'Pair a controller in Bluetooth settings or connect by USB, then press a button.':'This browser cannot read controllers. Try a secure browser window.')
      return
    }
    const custom=profiles.get(model)
    profile=custom||standard(gamepad)
    reset.disabled=!custom
    if(idle)say(notice||(custom?'Custom layout':gamepad.mapping==='standard'?'Standard layout':'Choose Set up all to map this controller.'))
    else say((sequence?(step+1)+' / '+actions.length+'   ':'')+actions[step][1]+'  ·  '+(armed?'Press a button or move a stick.':'Release controls.'))
    for(const [i,{row,tag,name}] of rows.entries()){
      row.classList.toggle('cp-listening',i===step)
      tag.textContent=profile[name].map(describe).join(' / ')||'—'
    }
  }
  function end(msg=''){
    step=-1;sequence=false;armed=false;notice=msg;refresh()
  }
  function begin(n,all){
    if(!gamepad||n<0||n>=actions.length)return
    step=n;sequence=all;notice='';armed=false;quiet=0
    previous=new Set(inputs(gamepad))
    refresh()
  }
  function advance(){
    if(sequence&&step<actions.length-1)begin(step+1,true)
    else end(!persisted?'Saved for this session only.':profiles.has(model)?'Layout saved. Try your controls below.':'')
  }
  function assign(id){
    if(step<0||!gamepad)return
    const name=names[step], prior=profile[name], next={...profile}
    // Swapping an occupied control keeps both actions usable after a remap.
    if(!id)next[name]=[]
    else if(!prior.includes(id)){
      const source=names.find(n=>profile[n].includes(id))
      if(source)next[source]=[...profile[source].filter(x=>x!==id),...prior.slice(0,1)]
      next[name]=[id]
    }
    profiles.set(model,next)
    persisted=save()
    advance()
  }
  function select(devices){
    gamepad=devices.find(g=>String(g.index)===picker.value)||devices[0]||null
    model=gamepad?identity(gamepad):''
    if(gamepad)picker.value=String(gamepad.index)
    persisted=true
    end()
  }
  picker.addEventListener('change',()=>select(pads()))
  function update(){
    const devices=pads(), key=JSON.stringify(devices.map(g=>[g.index,identity(g)]))
    if(signature!==key){
      const selected=picker.value
      signature=key
      picker.replaceChildren(...devices.map(g=>new Option((g.index+1)+'  ·  '+(g.id||'Controller'),String(g.index))))
      if(!devices.length)picker.append(new Option('No controller connected',''))
      picker.value=selected
      select(devices)
    }else if(gamepad){
      gamepad=devices.find(g=>String(g.index)===picker.value)
      if(gamepad&&(profiles.get(model)||null)!==(seen||null))refresh()
    }
    seen=profiles.get(model)
    if(!gamepad)return
    const active=inputs(gamepad)
    const feedback=active.length?'Input   '+active.map(describe).join('  +  '):'Live test   ·   Waiting for input'
    if(live.textContent!==feedback)live.textContent=feedback
    for(const {row,name} of rows)row.classList.toggle('cp-held',profile[name].some(id=>active.includes(id)))
    if(step<0)return
    // Some USB triggers and hat switches rest at either end of an axis.
    // Accept stable nonstandard axes as a baseline, never a held button.
    if(!armed){
      const released=active.every(id=>id.startsWith('a')&&previous.has(id)&&gamepad.mapping!=='standard')
      quiet=released?quiet+1:0
      if(quiet>=(active.length?15:3)){armed=true;refresh()}
    }else{
      const id=active.find(id=>!previous.has(id))
      if(id){assign(id);return}
    }
    previous=new Set(active)
  }
  let seen=null
  const dialog=container.closest('dialog')
  function run(){
    frame=0
    if(!root.isConnected||document.hidden||dialog&&!dialog.open||!container.getClientRects().length){
      if(step>=0)end()
      return
    }
    update()
    frame=requestAnimationFrame(run)
  }
  function wake(){if(!frame)frame=requestAnimationFrame(run)}
  const observer=new MutationObserver(wake)
  for(let node=container;node;node=node.parentElement){
    observer.observe(node,{attributes:true,attributeFilter:['hidden','class','style','open']})
    if(node===dialog)break
  }
  document.addEventListener('visibilitychange',wake)
  const dispose=()=>{
    if(frame)cancelAnimationFrame(frame)
    observer.disconnect()
    document.removeEventListener('visibilitychange',wake)
    panels.delete(container)
    root.remove()
  }
  panels.set(container,dispose)
  refresh();wake()
  return dispose
}

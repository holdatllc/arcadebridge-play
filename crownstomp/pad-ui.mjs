// All input is a level-triggered bitmask. Each finger contributes independently.
const start = ['Start', 128, 'start'], pause = ['Pause', 128, 'pause']
const enter = ['Enter', 16, 'check'], back = ['Back', 32, 'back']
const layouts = {
  // Mode, center buttons, upper pair, lower pair
  play: ['Adventure', pause, ['Reserve',72,'box'], ['Spin',64,'spin'], ['Boost + Jump',48,'bolt'], ['Boost',32,'boost'], ['Jump',16,'jump']],
  kart: ['Kart', pause, ['Look back',4,'view'], ['Item',64,'box'], ['Brake',8,'brake'], ['Drift',32,'spin'], ['Gas',16,'boost']],
  map: ['World map', start, null, ['Zoom',64,'view'], ['Locker',80,'box'], back, enter],
  cover: ['Crownstomp', start, null, ['Try gate',64,'view'], null, ['Demos',32,'menu'], ['Play now',16,'check']],
  title: ['Choose hero', start, null, ['Map',64,'menu'], ['Initials',4,'jump'], ['Side',32,'spin'], ['Start',128,'start']],
  menu: ['Menu', start, null, ['Title',64,'menu'], null, ['Retry',32,'spin'], ['Continue',16,'check']],
  pause: ['Paused', null, null, null, null, ['Title',32,'menu'], ['Resume',128,'start']]
}
const states = {
  idle: ['Pairing','Pair your phone','Enter the 8-digit code on your game screen.'],
  connecting: ['Connecting','Connecting…','Keep the game open on your computer.'],
  approval: ['Pairing','Waiting for approval','Approve this phone on your game screen.'],
  connected: ['Connected','',''],
  error: ['Offline','Try again','Check the code and try connecting again.']
}

export function createPad({ connect, send, disconnect }) {
  const $ = id => document.getElementById(id)
  const buttons = ['start','extra','red','blue','gold','green'].map($)
  const code = $('code'), stick = $('stick'), knob = $('knob')
  const holds = new Map()
  let current, active = false, last = 0

  function flush() {
    let mask = 0
    for (const h of holds.values()) mask |= h.mask
    const dedicated=[...holds.values()].find(h=>h.mask===72||h.mask===80)
    if(dedicated)mask=dedicated.mask
    else if(current==='play'&&(mask&64))mask&=~12
    for (const b of buttons) {
      const bits = Number(b.dataset.bits)
      b.classList.toggle('pressed', !!bits && (mask & bits) === bits)
    }
    if (last !== mask) {
      last = mask
      send(mask)
    }
  }

  function reset() {
    holds.clear()
    stick.classList.remove('pressed')
    knob.style.transform = ''
    flush()
  }

  function mode(next) {
    if (!Object.hasOwn(layouts, next)) next = 'play'
    if (current === next) return
    reset()
    current = next
    const [name, ...actions] = layouts[next]
    $('mode').textContent = name
    $('deck').dataset.mode = next
    $('hint').textContent = 'Turn sideways for more room'
    buttons.forEach((b,i) => {
      const action = actions[i]
      b.hidden = !action
      b.replaceChildren()
      delete b.dataset.bits
      if (!action) return
      const [text, bits, icon] = action
      b.dataset.bits = bits
      b.setAttribute('aria-label', text)
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const use = document.createElementNS(svg.namespaceURI,'use')
      use.setAttribute('href','#ic-' + icon)
      svg.setAttribute('aria-hidden','true')
      svg.append(use)
      const label = document.createElement('span')
      label.textContent = text
      b.append(svg,label)
    })
  }

  function status(state, detail = '') {
    if (!Object.hasOwn(states, state)) state = 'error'
    const [signal,heading,help] = states[state]
    const busy = state === 'connecting' || state === 'approval'
    if (state !== 'connected') reset()
    active = state === 'connected'
    document.body.dataset.state = state
    $('signal').textContent = signal
    $('heading').textContent = heading
    $('detail').textContent = detail || help
    $('pair').hidden = active
    $('deck').hidden = !active
    $('waiting').hidden = !busy
    $('join').hidden = busy || active
    $('leave').hidden = !busy && !active
    $('leave').textContent = active ? 'Disconnect' : 'Cancel'
    if (active || busy) code.blur()
    if (active) code.value = ''
  }

  function digits() { return code.value.replace(/\D/g, '') }
  code.addEventListener('input', () => {
    const v = digits().slice(0,8)
    code.value = v.length > 4 ? v.slice(0,4) + ' ' + v.slice(4) : v
  })
  $('join').addEventListener('submit', e => {
    e.preventDefault()
    if ($('join').hidden) return
    const pin = digits()
    if (pin.length !== 8) {
      $('detail').textContent = 'Enter all 8 digits from your game screen.'
      code.focus()
      return
    }
    status('connecting')
    try {
      Promise.resolve(connect(pin)).catch(() => status('error'))
    } catch { status('error') }
  })
  $('leave').addEventListener('click', () => {
    reset()
    status('idle')
    disconnect()
  })

  function move(h, e) {
    if (h.el === stick) {
      const rect = stick.getBoundingClientRect()
      const r = rect.width / 2
      if (!r) return
      const dx = e.clientX - rect.left - r, dy = e.clientY - rect.top - r
      const distance = Math.hypot(dx,dy)
      const scale = Math.min(1, .49*r / Math.max(distance,1))
      knob.style.transform = 'translate(' + dx*scale + 'px,' + dy*scale + 'px)'
      const was = h.mask
      h.mask = 0
      if (distance < r * (was ? .14 : .21)) return
      const x = Math.abs(dx), y = Math.abs(dy)
      const horizontal = dx < 0 ? 1 : 2, vertical = dy < 0 ? 4 : 8
      if (current !== 'play' && current !== 'kart') {
        h.mask = x >= y ? horizontal : vertical
      } else {
        if (x > y*.5) h.mask |= horizontal
        if (y > x*(current === 'kart' ? 1.25 : .78)) h.mask |= vertical
      }
    } else {
      const base = Number(h.el.dataset.bits)
      h.mask = base
      // Roll a single thumb to Jump without dropping a held shell or the run-up.
      if (current === 'play' && base === 32) {
        const under = document.elementFromPoint(e.clientX,e.clientY)
        if (under === $('green') || under === $('blue')) h.mask |= 16
      }
      // Keep the accelerator down when sliding to drift or fire.
      if (current === 'kart' && base === 16) {
        const under = document.elementFromPoint(e.clientX,e.clientY)
        if (under === $('gold')) h.mask |= 32
        if (under === $('red')) h.mask |= 64
      }
    }
  }

  function release(id) {
    const h = holds.get(id)
    if (!h) return
    holds.delete(id)
    if (h.el === stick) {
      stick.classList.remove('pressed')
      knob.style.transform = ''
    }
    flush()
  }
  for (const el of [stick,...buttons]) {
    el.addEventListener('pointerdown', e => {
      if (!active || el.hidden || e.button !== 0) return
      e.preventDefault()
      if (el === stick) {
        if (stick.classList.contains('pressed')) return
        stick.classList.add('pressed')
      }
      const h = {el,mask:0}
      holds.set(e.pointerId,h)
      if (el.hasPointerCapture(e.pointerId) === false && e.isTrusted) el.setPointerCapture(e.pointerId)
      move(h,e)
      flush()
    })
    el.addEventListener('lostpointercapture',e => release(e.pointerId))
    if (el !== stick) {
      el.addEventListener('keydown',e => {
        if (!active || el.hidden || !['Space','Enter'].includes(e.code)) return
        e.preventDefault()
        if (!e.repeat) {
          holds.set(e.code,{el,mask:Number(el.dataset.bits)})
          flush()
        }
      })
    }
  }
  window.addEventListener('keyup',e => release(e.code))
  window.addEventListener('pointermove', e => {
    const h = holds.get(e.pointerId)
    if (h) { move(h,e); flush() }
  })
  for (const event of ['pointerup','pointercancel']) window.addEventListener(event,e => release(e.pointerId))
  for (const event of ['blur','pagehide','orientationchange']) window.addEventListener(event,reset)
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset() })
  for (const event of ['contextmenu','gesturestart','gesturechange','dblclick']) {
    document.addEventListener(event,e => { if (active) e.preventDefault() },{passive:false})
  }
  mode('play')
  status('idle')
  return {status,mode,reset}
}

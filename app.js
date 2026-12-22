import {importSecret, code} from './totp.js'
const el = id => document.getElementById(id)
const field = el('secret'), result = el('result'), copy = el('copy')
let key, version = 0, frame, step = -1, timer

function visibility(show) {
  field.type = show ? 'text' : 'password'
  el('eye').setAttribute('aria-label', show ? 'Скрыть ключ' : 'Показать ключ')
  el('eye').setAttribute('aria-pressed', String(show))
}
function reset() {
  version++
  key = null
  cancelAnimationFrame(frame)
  step = -1
  result.hidden = true
  el('submit').hidden = false
  el('clear').hidden = !field.value
  el('current').textContent = el('next').textContent = el('error').textContent = ''
  copy.textContent = 'Скопировать'
}
function clearAll() {
  field.value = ''
  visibility(false)
  reset()
}
field.oninput = reset
el('eye').onclick = () => visibility(field.type === 'password')
el('clear').onclick = () => { clearAll(); field.focus() }
window.addEventListener('pagehide', clearAll)
clearAll()

async function tick(id) {
  if (id !== version) return
  const now = Date.now(), period = Math.floor(now / 30000)
  if (step !== period) {
    copy.disabled = true
    try {
      const pair = await Promise.all([code(key, period), code(key, period+1)])
      if (id !== version) return
      if (Math.floor(Date.now()/30000) !== period) return tick(id)
      step = period
      el('current').textContent = pair[0]
      el('next').textContent = pair[1]
      copy.disabled = false
      copy.textContent = 'Скопировать'
      el('submit').hidden = true
      result.hidden = false
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        el('current').animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],220)
    } catch {
      if (id === version) {
        reset()
        el('error').textContent = 'Не удалось создать код. Попробуйте обновить браузер.'
      }
      return
    }
  }
  const left = 30000 - now % 30000
  el('bar').style.transform = 'scaleX(' + left / 30000 + ')'
  result.classList.toggle('urgent',left <= 5000)
  const seconds = Math.ceil(left/1000) + ' с'
  if (el('time').textContent !== seconds) el('time').textContent = seconds
  frame = requestAnimationFrame(() => tick(id))
}

el('form').onsubmit = async event => {
  event.preventDefault()
  reset()
  const id = version
  try {
    const imported = await importSecret(field.value)
    if (version !== id) return
    key = imported
    visibility(false)
    field.blur()
    tick(id)
  } catch (error) {
    if (version === id) el('error').textContent = error.message
  }
}
copy.onclick = async () => {
  const id = version, at = step
  if (at !== Math.floor(Date.now()/30000)) return
  try {
    await navigator.clipboard.writeText(el('current').textContent)
    if (id !== version || at !== step) return
    copy.textContent = 'Скопировано'
    clearTimeout(timer)
    timer = setTimeout(() => copy.textContent = 'Скопировать', 1600)
  } catch {
    el('error').textContent = 'Браузер запретил копирование. Выделите код и скопируйте вручную.'
  }
}

function stars() {
  const sky = document.querySelector('canvas')
  const ctx = sky.getContext('2d')
  sky.width = innerWidth
  sky.height = innerHeight
  for (let i=0;i<sky.width*sky.height/2100;i++) {
    const x=Math.random()*sky.width, y=Math.random()*sky.height
    ctx.globalAlpha=Math.random()*.55+.12
    ctx.fillStyle='#ffdeea'
    ctx.beginPath()
    ctx.arc(x,y,Math.random()+.2,0,Math.PI*2)
    ctx.fill()
    if(i%27===0) ctx.fillText('✦',x-4,y+4)
  }
}
stars()
window.addEventListener('resize', stars)

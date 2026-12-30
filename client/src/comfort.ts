import { onLanguage, t } from './i18n.ts'
import { manualHeights } from './view.ts'

const key = 'babelion.comfort'
export const comfort = { x: 100, y: 100, limit: 0, fov: 0, pixels: 0, motion: 'soft', invertX: false, invertY: false }
export const shapes = ['None', 'Dot', 'Four', 'Cross']
export const colors = { White: '#fff', Black: '#000', Green: '#40ff60', Red: '#ff3535', Blue: '#367aff',
  Yellow: '#ffef36', Pink: '#ff77ba', Orange: '#ff932e', Purple: '#b376ff', Cyan: '#28ffff' }
export const options = {
  motion: ['soft', 'normal', 'off'], limit: [0, 90, 180, 270, 360, 540, 720],
  x: [25, 50, 75, 100, 125, 150, 200], y: [25, 50, 75, 100, 125, 150, 200],
  fov: [0, 45, 50, 55, 60, 65, 68, 70, 75, 80, 85, 90], pixels: [0, ...manualHeights],
}

// The selected settings, saved or not; setupComfort adds what only the panel knows.
let selected = (): Record<string, unknown> => ({ ...comfort })
export function currentComfort(): Record<string, unknown> {
  return selected()
}

export function setupComfort(resize: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const panel = document.querySelector<HTMLDialogElement>('#comfort')!
  const sight = document.querySelector<HTMLElement>('#sight')!
  const outline = document.querySelector<HTMLInputElement>('#outline')!
  const tuning = document.querySelector<HTMLElement>('#tuning')!
  const done = document.querySelector<HTMLButtonElement>('#continue')!
  let saved: Record<string, unknown> = {}
  try {
    const data = JSON.parse(localStorage.getItem(key) || 'null')
    if (data && typeof data === 'object') saved = data
  } catch { /* Defaults also work without storage. */ }
  let preference = 'soft'
  let shape = shapes.find(name => name === saved.shape) ?? 'None'
  let color = Object.keys(colors).find(name => name === saved.color) ?? 'White'
  outline.checked = saved.outline !== false
  selected = () => ({ ...comfort, motion: preference, shape, color, outline: outline.checked })
  const buttons = new Map<string, HTMLButtonElement>()
  function update() {
    for (const [name, button] of buttons) button.ariaPressed = String(name === shape || name === color)
    sight.className = shape
    document.body.style.setProperty('--ink', colors[color as keyof typeof colors])
    document.body.style.setProperty('--edge', outline.checked ? color === 'Black' || color === 'Blue' ? 'white' : 'black' : 'transparent')
  }
  function choices(id: string, names: string[], choose: (value: string) => void) {
    const group = document.getElementById(id)!
    for (const name of names) {
      const button = document.createElement('button')
      buttons.set(name, button)
      if (id === 'shapes') {
        const icon = document.createElement('i')
        icon.className = name
        icon.ariaHidden = 'true'
        button.append(icon)
      } else button.style.setProperty('--swatch', colors[name as keyof typeof colors])
      button.onclick = () => { choose(name); update() }
      group.append(button)
    }
  }
  choices('shapes', shapes, name => { shape = name })
  choices('colors', Object.keys(colors), name => { color = name })
  outline.onchange = update
  // New keys on purpose: the earlier `direct` and `directX` saves are ignored, so a stored false cannot invert.
  for (const name of ['invertX', 'invertY'] as const) {
    const box = document.querySelector<HTMLInputElement>('#' + name)!
    box.checked = comfort[name] = saved[name] === true
    box.onchange = () => { comfort[name] = box.checked }
  }
  update()

  // The stored choice below takes priority, including an explicit Auto.
  if (!matchMedia('(pointer: coarse)').matches) comfort.pixels = 360
  const units = { x: '%', y: '%', limit: '°/s', fov: '°', pixels: 'p' }
  for (const name of Object.keys(options) as (keyof typeof options)[]) {
    const label = document.createElement('label')
    const text = document.createElement('span')
    text.dataset.t = 'c' + name[0].toUpperCase() + name.slice(1)
    const field = document.createElement('select')
    field.id = name
    for (const value of options[name]) {
      const item = new Option('', String(value))
      if (typeof value === 'string') item.dataset.t = value === 'normal' ? 'cFull' : value === 'soft' ? 'cSoft' : 'cOff'
      else if (!value) item.dataset.t = name === 'limit' ? 'cNone' : 'cAuto'
      else item.textContent = value + units[name as keyof typeof units]
      if (value === comfort[name]) item.selected = true
      field.add(item)
    }
    if (options[name].some(value => value === saved[name])) field.value = String(saved[name])
    function apply() {
      if (name === 'motion') {
        comfort.motion = reduced.matches ? 'off' : preference
        field.disabled = reduced.matches
        field.value = comfort.motion
        document.body.dataset.motion = comfort.motion
      } else comfort[name] = Number(field.value)
    }
    if (name === 'motion') {
      preference = field.value
      reduced.addEventListener('change', apply)
    }
    field.onchange = () => {
      if (name === 'motion') preference = field.value
      apply()
      if (name === 'fov' || name === 'pixels') resize()
    }
    apply()
    label.append(text, field)
    tuning.append(label)
  }
  function localize() {
    for (const [name, button] of buttons) button.ariaLabel = button.title = t('c' + name)
    for (const el of tuning.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = t(el.dataset.t!)
  }
  localize()
  onLanguage(localize)
  function show(first: boolean) {
    tuning.hidden = first
    panel.showModal()
    panel.scrollTop = 0
  }
  document.getElementById('settings')!.onclick = () => show(false)
  done.onclick = () => panel.close()
  panel.onclose = () => {
    try { localStorage.setItem(key, JSON.stringify(currentComfort())) } catch { /* Session only. */ }
  }
  if (saved.shape !== shape) show(true)
  return panel
}

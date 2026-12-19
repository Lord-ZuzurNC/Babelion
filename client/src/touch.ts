import './touch.css'

export function setupTouch(press: (key: string, down: boolean) => void) {
  if (!matchMedia('(any-pointer: coarse)').matches) return
  const pad = document.createElement('div')
  pad.className = 'touch'
  pad.setAttribute('role', 'group')
  pad.setAttribute('aria-label', 'Déplacements')
  for (const [key, label, symbol] of [
    ['w', 'Avancer', '↑'], ['a', 'Pas à gauche', '←'],
    ['s', 'Reculer', '↓'], ['d', 'Pas à droite', '→'], ['shift', 'Courir'],
  ]) {
    const button = document.createElement('button')
    button.dataset.key = key
    button.textContent = symbol ?? label
    button.setAttribute('aria-label', label)
    const held = new Set<number>()
    button.onpointerdown = event => {
      if (event.button !== 0) return
      event.preventDefault()
      button.setPointerCapture(event.pointerId)
      held.add(event.pointerId)
      press(key, true)
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = event => {
      if (held.delete(event.pointerId) && !held.size) press(key, false)
    }
    button.oncontextmenu = event => event.preventDefault()
    pad.append(button)
  }
  document.querySelector('footer')!.append(pad)
}

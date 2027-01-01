import { t, onLanguage } from './i18n.ts'
import './touch.css'

export function setupTouch(press: (key: string, down: boolean) => void) {
  if (!matchMedia('(any-pointer: coarse)').matches) return
  const pad = document.createElement('div')
  pad.className = 'touch'
  pad.setAttribute('role', 'group')
  pad.ariaLabel = t('pMove')
  onLanguage(() => { pad.ariaLabel = t('pMove') })
  for (const [key, label, symbol] of [
    ['w', 'pForward', '↑'], ['a', 'pLeft', '←'],
    ['s', 'pBackward', '↓'], ['d', 'pRight', '→'], ['shift', 'pRun'],
  ] as const) {
    const button = document.createElement('button')
    button.dataset.key = key
    function translate() {
      button.textContent = symbol ?? t(label)
      button.ariaLabel = t(label)
    }
    translate()
    onLanguage(translate)
    button.oncontextmenu = event => event.preventDefault()
    pad.append(button)
    if (key === 'shift') {
      // Run toggles, so one thumb can steer while another looks; it only changes speed, never walks.
      button.ariaPressed = 'false'
      const toggle = () => {
        const on = button.ariaPressed !== 'true'
        button.ariaPressed = String(on)
        press(key, on)
      }
      button.onpointerdown = event => {
        if (event.button !== 0) return
        event.preventDefault()
        toggle()
      }
      // Keyboard and assistive activations click with no pointer count; a tap already toggled on pointerdown.
      button.onclick = event => { if (!event.detail) toggle() }
      window.addEventListener('runreset', () => { button.ariaPressed = 'false' })
      continue
    }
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
  }
  document.querySelector('footer')!.append(pad)
}

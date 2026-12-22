import { comfort } from './comfort.ts'
import { t } from './i18n.ts'
import { departure } from './departure.ts'
import './exit.css'

const duration = 2150
const part = (from: number, to: number, p: number) => Math.min(1, Math.max(0, (p - from) / (to - from)))
function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, name?: string) {
  const el = parent.appendChild(document.createElement(tag))
  if (name) el.className = name
  return el
}

export function setupExit(isLobby: () => boolean, begin: () => void) {
  // Nothing is built until the visitor opens the question, then confirms.
  let q: { ask: HTMLDialogElement, question: HTMLElement, yes: HTMLElement, no: HTMLElement } | undefined
  let v: ReturnType<typeof overlay> | undefined
  let active = false, done = false, lobby = false, motion = 'soft'
  let started: number | undefined, timer: number | undefined
  let step: ((p: number) => void) | undefined
  const phone = document.querySelector<HTMLDialogElement>('dialog.phone')!

  function dialog() {
    const ask = add(document.body, 'dialog')
    ask.id = 'exitAsk'
    ask.setAttribute('aria-labelledby', 'exitQuestion')
    const question = add(ask, 'p')
    question.id = 'exitQuestion'
    const yes = add(ask, 'button')
    const no = add(ask, 'button')
    no.autofocus = true
    yes.onclick = confirm
    no.onclick = () => ask.close()
    return { ask, question, yes, no }
  }

  function overlay() {
    const root = add(document.body, 'div')
    root.id = 'exit'
    root.hidden = true
    const left = add(root, 'i')
    const right = add(root, 'i')
    const canvas = add(root, 'canvas')
    const dark = add(root, 'div', 'dark')
    const end = add(root, 'div')
    end.id = 'exitEnd'
    end.setAttribute('role', 'alert')
    end.hidden = true
    const ended = add(end, 'p')
    const again = add(end, 'button')
    again.onclick = () => location.reload()
    return { root, left, right, canvas, dark, end, ended, again }
  }

  function paint(p: number) {
    // The arms carry the phone away; the dark rises under it, then it shows Ø and goes out last.
    step?.(p)
    v!.dark.style.opacity = String(part(.69, .82, p))
    phone.classList.toggle('blank', p >= .77)
    phone.classList.toggle('off', p >= .93)
    phone.style.opacity = String(1 - part(.93, 1, p))
  }

  function over() {
    phone.classList.remove('exitView', 'blank', 'off')
    phone.style.opacity = ''
    const { end, ended, again } = v!
    ended.textContent = t('qEnded')
    again.textContent = t('qAgain')
    end.hidden = false
    again.focus()
  }

  function finish() {
    clearTimeout(timer)
    done = true
    const core = (window as { __TAURI__?: { core?: { invoke(command: string): Promise<unknown> } } }).__TAURI__?.core
    // A plain browser cannot close itself.
    if (!core) return over()
    try {
      core.invoke('quit_app').catch(error => { console.error(error); over() })
    } catch (error) {
      console.error(error)
      over()
    }
  }

  function confirm() {
    if (active) return
    q!.ask.close()
    lobby = isLobby()
    motion = comfort.motion
    active = true
    // Switch off the real lamp (this also removes its drawn flame) before everything goes inert.
    if (!lobby) document.querySelector<HTMLElement>('#lamp[aria-pressed=true]')?.click()
    v ??= overlay()
    for (const el of document.body.children) if (el !== v.root) (el as HTMLElement).inert = true
    document.body.classList.add('exiting')
    v.root.className = lobby ? 'lobby' : 'room'
    v.root.hidden = false
    const fromFountain = !phone.open
    begin()
    // The real phone, closed by begin(), is shown again so it can leave and go dark.
    v.left.hidden = v.right.hidden = v.canvas.hidden = motion === 'off'
    if (motion !== 'off') {
      // Measured as the plain phone, from its top: no keypad, no scroll, so Ø lands in the visible screen.
      phone.classList.add('exitView')
      phone.classList.remove('dial')
      phone.querySelector('.shell')!.scrollTop = 0
      step = departure(phone, v.left, v.right, v.canvas, lobby, motion === 'soft', fromFountain)
      // Placed before the first paint: unplaced arms would sit in the top left corner until the first tick.
      step(0)
    }
    // A hidden tab stops animation frames: the ending must not depend on them.
    timer = window.setTimeout(() => {
      if (done) return
      paint(1)
      finish()
    }, duration + 200)
  }

  return {
    ask() {
      if (active || q?.ask.open) return
      q ??= dialog()
      q.question.textContent = t('qAsk')
      q.yes.textContent = t('qYes')
      q.no.textContent = t('cancel')
      q.ask.showModal()
      q.no.focus()
    },
    get active() { return active },
    tick(now: number) {
      if (!active) return 0
      if (done) return 1
      started ??= now
      const p = motion === 'off' ? 1 : Math.min(1, (now - started) / duration)
      paint(p)
      if (p === 1) finish()
      return p
    },
  }
}

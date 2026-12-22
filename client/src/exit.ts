import { comfort } from './comfort.ts'
import { t } from './i18n.ts'
import './exit.css'

const duration = 1800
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
  let started: number | undefined, drawn = -Infinity, timer: number | undefined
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
    const dark = add(root, 'div', 'dark')
    const snow = add(root, 'canvas')
    snow.width = 160
    snow.height = 90
    const end = add(root, 'div')
    end.id = 'exitEnd'
    end.setAttribute('role', 'alert')
    end.hidden = true
    const ended = add(end, 'p')
    const again = add(end, 'button')
    again.onclick = () => location.reload()
    const context = snow.getContext('2d')!
    return { root, dark, snow, end, ended, again, context, pixels: context.createImageData(snow.width, snow.height) }
  }

  function noise(max: number) {
    const { context, pixels } = v!
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i + 1] = data[i + 2] = Math.random() * max
      data[i + 3] = 255
    }
    context.putImageData(pixels, 0, 0)
  }

  function paint(p: number, now: number) {
    const { dark, snow } = v!
    if (lobby) {
      // The monolith falls in plain view (real progress .75); the fade and the snow only follow.
      dark.style.opacity = String(part(.73, .9, p))
      const level = part(.73, .8, p) * (1 - part(.9, 1, p)) * (motion === 'soft' ? .5 : 1)
      snow.style.opacity = String(level)
      if (level && now - drawn >= (motion === 'soft' ? 80 : 33)) {
        noise(motion === 'soft' ? 110 : 255)
        drawn = now
      }
    } else {
      // The lit room fades first; only then does the phone show Ø, and it goes out last.
      dark.style.opacity = String(part(0, .37, p))
      phone.classList.toggle('blank', p >= .48)
      phone.classList.toggle('off', p >= .8)
      phone.style.opacity = String(1 - part(.8, 1, p))
    }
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
    begin()
    // The real phone, closed by begin(), is shown again so its screen can go dark.
    if (!lobby && motion !== 'off') phone.classList.add('exitView')
    // A hidden tab stops animation frames: the ending must not depend on them.
    timer = window.setTimeout(() => {
      if (done) return
      paint(1, performance.now())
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
      paint(p, now)
      if (p === 1) finish()
      return p
    },
  }
}

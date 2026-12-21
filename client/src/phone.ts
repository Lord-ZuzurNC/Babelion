import { t, onLanguage } from './i18n.ts'
import { setupServer } from './server.ts'
import { setupNavigation } from './navigation.ts'
import type { Pose } from './geo.ts'
import './presence.css'
import { simulatedSessions } from './fountain.ts'
import { groups, strokes } from './numerals.ts'

export function setupPhone(dialog: HTMLDialogElement, input: HTMLInputElement, go: (address: string, source?: 'favorite') => void, favorite: (address: string, removed: boolean) => void) {
  setupServer()
  const keys = '0123456789ABCDEF.⌫'
  const pad = document.querySelector<HTMLElement>('#pad')!
  const home = document.querySelector<HTMLButtonElement>('#home')!
  const mark = document.querySelector<HTMLButtonElement>('#mark')!
  const engraving = document.querySelector('#engraving')!
  engraving.removeAttribute('aria-hidden')
  engraving.setAttribute('role', 'img')
  const stamp = document.querySelector('#stamp')!
  const counts = document.createElement('span')
  stamp.after(counts)
  let aleph = true
  function presence() {
    const total = simulatedSessions
    engraving.replaceChildren()
    const scope = aleph ? 'Aleph' : t('pBuilding')
    // shortcut: dummy local shares until Nexus supplies zone counts.
    const local = total === null ? null : Math.floor(total / (aleph ? 2 : 4))
    const text = total === null ? t('pOffline') : t('pCounts', { total, scope, local: local! })
    counts.textContent = ' · ' + text
    engraving.setAttribute('aria-label', text)
    for (const count of [total, local]) {
      if (count === null) break
      const slot = document.createElement('div')
      for (const n of groups(count)) {
        const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        glyph.setAttribute('viewBox', '-1.5 -2.5 3 5')
        const path = document.createElementNS(glyph.namespaceURI, 'path')
        path.setAttribute('d', strokes(n).map(([a, b, c, d]) => `M${a} ${-b}L${c} ${-d}`).join(''))
        glyph.append(path)
        slot.append(glyph)
      }
      engraving.append(slot)
    }
  }
  onLanguage(presence)
  stamp.addEventListener('sample', () => { if (dialog.open) presence() })

  const navigation = setupNavigation(dialog, go, favorite)
  function dial(open: boolean) {
    dialog.classList.toggle('dial', open)
    pad.inert = !open
    document.querySelector<HTMLElement>('#apps')!.inert = open
    home.hidden = !open
    if (!open) document.querySelector('#message')!.textContent = ''
  }
  input.onfocus = () => dial(true)
  home.onclick = () => {
    navigation.close()
    dial(false)
    dialog.querySelector<HTMLButtonElement>('nav button')!.focus()
  }
  dialog.oncancel = event => {
    if (navigation.back()) event.preventDefault()
    else if (!pad.inert) {
      event.preventDefault()
      home.click()
    }
  }

  function light(key: HTMLElement) {
    key.animate([{ background: '#ffbd55', color: '#100c05', boxShadow: '0 0 12px #ffad37' }, {}], 300)
  }
  function type(key: HTMLButtonElement, value: string) {
    key.onclick = () => {
      input.focus()
      const start = input.selectionStart!, end = input.selectionEnd!
      const erase = value === '⌫'
      input.setRangeText(erase ? '' : value, erase && start === end ? Math.max(0, start - 1) : start, end, 'end')
      light(key)
    }
  }
  type(mark, '::')
  for (const value of keys) {
    const key = document.createElement('button')
    key.textContent = value
    if (value === '⌫') {
      key.ariaLabel = t('pErase')
      onLanguage(() => { key.ariaLabel = t('pErase') })
    }
    type(key, value)
    pad.append(key)
  }
  dialog.onkeydown = event => {
    if (event.target instanceof HTMLInputElement && event.target !== input) return
    if (dialog.classList.contains('browsing') || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return
    const key = event.key
    if (!/^[0-9a-f.:*~]$/i.test(key) && key !== 'Backspace') return
    if (event.target !== input) input.focus()
    const button = key === ':' ? mark : pad.children[keys.indexOf(key === 'Backspace' ? '⌫' : key.toUpperCase())]
    if (button instanceof HTMLElement) light(button)
  }
  return (address: string, pose: Pose) => {
    navigation.close(pose)
    aleph = pose.geo === 0n
    presence()
    dial(false)
    for (const details of dialog.querySelectorAll('details')) details.open = false
    document.querySelector('#here')!.textContent = address
    dialog.showModal()
  }
}

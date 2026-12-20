import { strokes } from './numerals.ts'

export function setupPhone(dialog: HTMLDialogElement, input: HTMLInputElement) {
  const keys = '0123456789ABCDEF.⌫'
  const pad = document.querySelector<HTMLElement>('#pad')!
  const home = document.querySelector<HTMLButtonElement>('#home')!
  const mark = document.querySelector<HTMLButtonElement>('#mark')!
  const engraving = document.querySelector('#engraving')!
  for (const n of [29, 40, 80, 410]) {
    const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    glyph.setAttribute('viewBox', '-1.5 -2.5 3 5')
    const path = document.createElementNS(glyph.namespaceURI, 'path')
    path.setAttribute('d', strokes(n).map(([a, b, c, d]) => `M${a} ${-b}L${c} ${-d}`).join(''))
    glyph.append(path)
    engraving.append(glyph)
  }

  function dial(open: boolean) {
    dialog.classList.toggle('dial', open)
    pad.inert = !open
    document.querySelector<HTMLElement>('#apps')!.inert = open
    home.hidden = !open
    if (!open) document.querySelector('#message')!.textContent = ''
  }
  input.onfocus = () => dial(true)
  home.onclick = () => {
    dial(false)
    dialog.querySelector<HTMLButtonElement>('nav button')!.focus()
  }
  dialog.oncancel = event => {
    if (!pad.inert) {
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
    if (value === '⌫') key.ariaLabel = 'Effacer'
    type(key, value)
    pad.append(key)
  }
  dialog.onkeydown = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return
    const key = event.key
    if (!/^[0-9a-f.:*~]$/i.test(key) && key !== 'Backspace') return
    if (event.target !== input) input.focus()
    const button = key === ':' ? mark : pad.children[keys.indexOf(key === 'Backspace' ? '⌫' : key.toUpperCase())]
    if (button instanceof HTMLElement) light(button)
  }
  return (address: string) => {
    dial(false)
    for (const details of dialog.querySelectorAll('details')) details.open = false
    document.querySelector('#here')!.textContent = address
    dialog.showModal()
  }
}

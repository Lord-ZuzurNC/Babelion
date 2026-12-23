import { language, names, onLanguage, setLanguage, t, type Language } from './i18n.ts'
import { letters, sweep } from './scramble.ts'
import './start.css'
import './pwa.ts'

const key = 'babelion.language'
const intro = document.querySelector<HTMLElement>('#intro')!
const picker = document.querySelector<HTMLElement>('#languages')!
const motto = document.querySelector<HTMLElement>('#motto')!
const select = document.querySelector<HTMLSelectElement>('#language')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const skipMotion = () => reduced.matches || document.body.dataset.motion === 'off'
let saved: Language | undefined
try {
  const value = localStorage.getItem(key)
  if (value && Object.hasOwn(names, value)) saved = value as Language
  if (JSON.parse(localStorage.getItem('babelion.comfort') || 'null')?.motion === 'off') document.body.dataset.motion = 'off'
} catch { /* The picker also works without storage. */ }

function translate(lang: Language) {
  document.documentElement.lang = select.value = lang
  setLanguage(lang)
  try { localStorage.setItem(key, lang) } catch { /* Session only. */ }
}

onLanguage(() => {
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) el.textContent = t(el.dataset.t!)
  for (const [data, attr] of [['aria', 'aria-label'], ['title', 'title'], ['placeholder', 'placeholder']]) {
    for (const el of document.querySelectorAll<HTMLElement>('[data-' + data + ']')) el.setAttribute(attr, t(el.dataset[data]!))
  }
})

type Band = { el: HTMLElement, count: number, text?: HTMLElement }
function band(parent: HTMLElement, count: number): Band {
  const el = document.createElement('span')
  el.className = 'noise'
  el.ariaHidden = 'true'
  parent.append(el)
  return { el, count }
}

function scramble(bands: Band[], change: () => void, finish: () => void, interrupted?: AbortSignal) {
  function clear() {
    for (const { el, text } of bands) {
      el.remove()
      text?.remove()
    }
    bands.length = 0
    for (const el of document.querySelectorAll('.muted-word')) el.classList.remove('muted-word')
  }
  const start = performance.now()
  let changed = false, tick = -1, pending = 0
  function interrupt() {
    cancelAnimationFrame(pending)
    frame(start + 2000)
  }
  interrupted?.addEventListener('abort', interrupt)
  function frame(now: number) {
    const ms = skipMotion() ? 2000 : now - start
    const { left, right } = sweep(ms)
    if (!changed && right === 1) {
      if (interrupted) clear()
      change()
      changed = true
    }
    if (left === 1) {
      clear()
      interrupted?.removeEventListener('abort', interrupt)
      finish()
      return
    }
    const next = Math.floor(ms / 70)
    for (const [i, { el, count, text }] of bands.entries()) {
      if (text) text.style.clipPath = changed ? `inset(0 ${100 - left * 100}% 0 0)` : `inset(0 0 0 ${right * 100}%)`
      if (next !== tick) el.textContent = letters(count, next + i * 31)
      el.style.clipPath = `inset(0 ${100 - right * 100}% 0 ${left * 100}%)`
    }
    tick = next
    pending = requestAnimationFrame(frame)
  }
  frame(start)
}

function enter(lang: Language) {
  picker.inert = true
  picker.style.visibility = 'hidden'
  const text = document.createElement('span')
  text.textContent = motto.textContent
  motto.replaceChildren(text)
  scramble([{ ...band(motto, Math.ceil(innerWidth / 6)), text }], () => {
    translate(lang)
    text.textContent = t('motto')
  }, () => {
    motto.replaceChildren(text)
    function arrive() {
      intro.remove()
      void import('./main.ts')
    }
    if (skipMotion()) arrive()
    else setTimeout(arrive, 550)
  })
}

const suggested = navigator.language.split('-')[0]
for (const lang of Object.keys(names) as Language[]) {
  select.add(new Option(names[lang], lang))
  if (saved) continue
  const button = document.createElement('button')
  button.lang = button.dataset.lang = lang
  button.textContent = names[lang]
  if (lang === suggested) button.className = 'suggested'
  button.onclick = () => enter(lang)
  picker.append(button)
}
if (saved) {
  picker.hidden = true
  document.documentElement.lang = saved
  setLanguage(saved)
  motto.textContent = t('motto')
  if (skipMotion()) enter(saved)
  else setTimeout(enter, 850, saved)
} else {
  const choice = picker.querySelector<HTMLButtonElement>('.suggested') ?? picker.querySelector('button')
  choice?.focus()
}

// Measure words, excluding hidden settings, GEO values and player input.
function words() {
  const range = document.createRange()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const result = new Map<HTMLElement, { rect: DOMRect, word: string }[]>()
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = node.parentElement!
    if (parent.closest('script,option,svg,.noise,#coordinates,#stamp,#location,#pad,#notebook,nav b') || !parent.getClientRects().length) continue
    if (parent.closest('details:not([open])') && !parent.closest('summary')) continue
    const style = getComputedStyle(parent)
    if (style.visibility !== 'visible') continue
    const clip = parent.closest('.shell')?.getBoundingClientRect()
    for (const match of node.textContent!.matchAll(/\p{L}+/gu)) {
      range.setStart(node, match.index)
      range.setEnd(node, match.index + match[0].length)
      const rect = range.getBoundingClientRect()
      if (!rect.width || rect.top < (clip?.top ?? 0) || rect.bottom > (clip?.bottom ?? innerHeight)) continue
      if (!result.has(parent)) result.set(parent, [])
      result.get(parent)!.push({ rect, word: match[0] })
    }
  }
  const context = document.createElement('canvas').getContext('2d')!
  for (const field of document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('#geo:placeholder-shown, .shell select')) {
    if (field.closest('details:not([open])')) continue
    const rect = field.getBoundingClientRect()
    const clip = field.closest('.shell')!.getBoundingClientRect()
    if (rect.width && rect.top >= clip.top && rect.bottom <= clip.bottom) {
      const text = field instanceof HTMLInputElement ? field.placeholder : field.selectedOptions[0]?.text
      if (!text) continue
      const style = getComputedStyle(field)
      const height = parseFloat(style.fontSize)
      context.font = style.font
      const width = Math.min(rect.width - 10, context.measureText(text).width)
      result.set(field, [{ rect: new DOMRect(rect.x + 5, rect.y + (rect.height - height) / 2, width, height), word: text }])
    }
  }
  return result
}

select.onchange = () => {
  const lang = select.value as Language
  if (reduced.matches) return translate(lang)
  // Measure both layouts synchronously before the browser paints the first frame.
  const previous = language
  const old = words()
  setLanguage(lang)
  const next = words()
  setLanguage(previous)
  const bands: Band[] = []
  // The masks use screen coordinates. End the effect as soon as the layout moves.
  const controller = new AbortController()
  const { signal } = controller
  for (const event of ['scroll', 'resize', 'close', 'pointerdown', 'keydown', 'toggle']) {
    window.addEventListener(event, () => controller.abort(), { signal, capture: true })
  }
  function cover(current: typeof old, other: typeof old) {
    for (const parent of new Set([...current.keys(), ...other.keys()])) {
      const a = current.get(parent) ?? []
      const b = other.get(parent) ?? []
      const style = getComputedStyle(parent)
      const holder = parent.closest('dialog') ?? document.body
      if (a.length) parent.classList.add('muted-word')
      let end = 0, row = -1
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const { rect, word } = a[i] ?? b[i]
        // Merge overlapping noise when two words translate to one.
        const wider = b[i]?.rect.width > rect.width ? b[i].rect : rect
        const start = Math.min(rect.left, Math.max(rect.right - wider.width, wider.left))
        const left = Math.max(start, rect.top === row ? end : 0)
        const width = Math.max(0, start + wider.width - left)
        row = rect.top
        end = left + width
        const mask = band(holder, Math.ceil(width / 5))
        Object.assign(mask.el.style, {
          left: left + 'px', top: rect.top + 'px',
          width: width + 'px', height: rect.height + 'px', fontSize: style.fontSize,
        })
        if (a[i]) {
          const copy = mask.el.cloneNode() as HTMLElement
          copy.textContent = word
          Object.assign(copy.style, { color: style.color, fontFamily: style.fontFamily, fontWeight: style.fontWeight })
          copy.style.left = rect.left + 'px'
          copy.style.width = rect.width + 'px'
          holder.append(copy)
          mask.text = copy
        }
        bands.push(mask)
      }
    }
  }
  cover(old, next)
  scramble(bands, () => {
    translate(lang)
    if (!signal.aborted) cover(next, old)
  }, () => {
    controller.abort()
  }, signal)
}

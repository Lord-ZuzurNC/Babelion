import { language, names, onLanguage, setLanguage, t, type Language } from './i18n.ts'
import { letters, sweep } from './scramble.ts'
import './start.css'

const key = 'babelion.language'
const intro = document.querySelector<HTMLElement>('#intro')!
const picker = document.querySelector<HTMLElement>('#languages')!
const motto = document.querySelector<HTMLElement>('#motto')!
const select = document.querySelector<HTMLSelectElement>('#language')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let saved: Language | undefined
try {
  const value = localStorage.getItem(key)
  if (value && Object.hasOwn(names, value)) saved = value as Language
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

type Band = { el: HTMLElement, count: number }
function band(parent: HTMLElement, count: number): Band {
  const el = document.createElement('span')
  el.className = 'noise'
  el.ariaHidden = 'true'
  parent.append(el)
  return { el, count }
}

function scramble(first: boolean, bands: Band[], change: () => void, finish: () => void) {
  const start = performance.now()
  let changed = false, tick = -1
  function frame(now: number) {
    const ms = now - start
    const { left, right } = sweep(ms, first)
    if (!changed && (right === 1 || reduced.matches)) {
      change()
      changed = true
    }
    if (left === 1 || reduced.matches) {
      for (const { el } of bands) el.remove()
      finish()
      return
    }
    const next = Math.floor(ms / 70)
    for (const [i, { el, count }] of bands.entries()) {
      if (next !== tick) el.textContent = letters(count, next + i * 31)
      el.style.clipPath = `inset(0 ${100 - right * 100}% 0 ${left * 100}%)`
    }
    tick = next
    requestAnimationFrame(frame)
  }
  frame(start)
}

function enter(lang: Language) {
  picker.inert = true
  picker.style.visibility = 'hidden'
  scramble(!saved, [band(motto, Math.ceil(innerWidth / 6))], () => {
    translate(lang)
    motto.firstChild!.textContent = t('motto')
  }, () => {
    intro.remove()
    void import('./main.ts')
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
  motto.textContent = t('motto')
  if (reduced.matches) enter(saved)
  else setTimeout(enter, 850, saved)
}

// Measure words, excluding hidden settings, GEO values and player input.
function words() {
  const range = document.createRange()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const result = new Map<HTMLElement, DOMRect[]>()
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = node.parentElement!
    if (parent.closest('script,option,svg,.noise,#here,#stamp') || !parent.getClientRects().length) continue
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
      result.get(parent)!.push(rect)
    }
  }
  const context = document.createElement('canvas').getContext('2d')!
  for (const field of document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('#geo:placeholder-shown, .shell select')) {
    const rect = field.getBoundingClientRect()
    const clip = field.closest('.shell')!.getBoundingClientRect()
    if (rect.width && rect.top >= clip.top && rect.bottom <= clip.bottom) {
      const text = field instanceof HTMLInputElement ? field.placeholder : field.selectedOptions[0]?.text
      if (!text) continue
      context.font = getComputedStyle(field).font
      const width = Math.min(rect.width - 10, context.measureText(text).width)
      result.set(field, [new DOMRect(rect.x + 5, rect.y + 5, width, rect.height - 10)])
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
  select.disabled = true
  function cover(current: typeof old, other: typeof old) {
    for (const { el } of bands) el.remove()
    bands.length = 0
    for (const parent of new Set([...current.keys(), ...other.keys()])) {
      const a = current.get(parent) ?? []
      const b = other.get(parent) ?? []
      const fontSize = getComputedStyle(parent).fontSize
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const rect = a[i] ?? b[i]
        const width = Math.max(rect.width, b[i]?.width ?? 0)
        const mask = band(parent.closest('dialog') ?? document.body, Math.ceil(width / 5))
        Object.assign(mask.el.style, {
          left: rect.left + (rect.width - width) / 2 + 'px', top: rect.top + 'px',
          width: width + 'px', height: rect.height + 'px', fontSize,
        })
        bands.push(mask)
      }
    }
  }
  cover(old, next)
  scramble(false, bands, () => {
    translate(lang)
    cover(next, old)
  }, () => { select.disabled = false })
}

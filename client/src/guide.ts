import { t, onLanguage } from './i18n.ts'
import { advance, instruction, steps, type Action, type Step } from './tour.ts'
import type { Pose } from './geo.ts'
import { page } from './notebook.ts'
import './guide.css'

export function setupGuide(current: () => Pose, openPhone: () => void, refresh: () => void) {
  const button = (id: string) => document.querySelector<HTMLButtonElement>('#' + id)!
  const dialog = document.querySelector<HTMLDialogElement>('dialog.phone')!
  const card = document.querySelector<HTMLElement>('#guide')!
  const task = document.querySelector<HTMLElement>('#guideTask')!
  const talk = button('talk')
  const hint = button('hint')
  const key = 'babelion.guide'
  let step: Step | undefined, entry: string | undefined
  // talking: the phone was opened by speaking to the Guide and is still open.
  let paused = false, invited = false, talking = false
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (steps.includes(saved?.step)) {
      step = saved.step === 'put' ? 'book' : saved.step
      if (step === 'home') step = 'random'
      if (step === 'return') step = 'reopen'
      paused = saved.paused === true
      entry = saved.entry
    }
  } catch { /* An unreadable save must never block exploration. */ }

  function render() {
    const active = step && !paused
    talk.hidden = !!step || current().geo !== 0n
    hint.hidden = !active
    card.hidden = !invited && !step
    task.dataset.step = step ?? ''
    const text = step ? t(instruction(step, current())) : t('gIntro')
    task.textContent = text
    hint.textContent = t('gTitle') + ' · ' + text
    button('guideStart').hidden = button('guideDecline').hidden = !invited
    button('guidePause').hidden = !active || step === 'end'
    button('guideLeave').hidden = !step || step === 'end'
    button('guideResume').hidden = !paused
    button('guideDone').hidden = step !== 'end'
    refresh()
  }

  function commit() {
    try {
      if (step) localStorage.setItem(key, JSON.stringify({ step, paused, entry }))
      else localStorage.removeItem(key)
    } catch { /* Session-only progress. */ }
    render()
  }

  function act(action: Action, previous?: string) {
    if (!step || paused) {
      talk.hidden = !!step || current().geo !== 0n
      return
    }
    const next = advance(step, action, current(), entry, previous)
    if (next === 'wing' && step === 'atrium') entry = previous
    if (step !== next) {
      step = next
      commit()
    } else render()
  }

  function talkToGuide() {
    invited = !step
    render()
    openPhone()
    talking = dialog.open
    if (dialog.open) {
      if (invited) button('guideStart').focus()
      card.scrollIntoView({ block: 'nearest' })
    }
  }
  talk.onclick = hint.onclick = talkToGuide
  dialog.addEventListener('close', () => {
    talking = false
    if (invited) {
      invited = false
      render()
    }
  })
  button('guideDecline').onclick = () => dialog.close()
  button('guideStart').onclick = () => {
    invited = false
    step = 'origin'
    commit()
    document.querySelector<HTMLButtonElement>('nav button')!.focus()
  }
  button('guideLeave').onclick = button('guideDone').onclick = () => {
    step = entry = undefined
    paused = false
    commit()
    dialog.close()
  }
  button('guidePause').onclick = button('guideResume').onclick = () => {
    paused = !paused
    if (!paused) {
      if (step === 'put' && button('book').hidden) step = 'book'
      if (step === 'home' || step === 'return') step = advance(step, 'arrive', current())
    }
    commit()
    if (!paused) void checkFavorite()
    button(paused ? 'guideResume' : 'guidePause').focus()
  }
  onLanguage(render)
  render()
  // Temporary favorites can disappear on reload, and the player can delete one while paused.
  async function checkFavorite() {
    if (step !== 'reopen' && step !== 'return') return
    const { entries } = await page('stars')
    if (!entries.some(item => item.address === 'b::')) act('remove')
  }
  void checkFavorite()
  return { talk, hint, talkToGuide, act, render, checkFavorite,
    get active() { return paused ? undefined : step },
    get entry() { return entry },
    get talking() { return talking },
  }
}

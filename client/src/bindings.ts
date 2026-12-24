import { t, onLanguage } from './i18n.ts'
const actions = ['w', 'a', 's', 'd', 'shift']
const labels = ['pForward', 'pLeft', 'pBackward', 'pRight', 'pRun'] as const
const defaults = ['z/w', 'q/a', 's', 'd', 'shift']
const choices = [...'abcdefghijklmnopqrstuvwxyz', 'shift']
const storage = 'babelion.keys'

function bindings(values: string[]) {
  if (values.length !== actions.length) return
  const keys = new Map([
    ['arrowup', 'w'], ['arrowdown', 's'],
    ['arrowleft', 'arrowleft'], ['arrowright', 'arrowright'],
  ])
  for (const [i, value] of values.entries()) {
    if (value !== defaults[i] && !choices.includes(value)) return
    for (const key of value.split('/')) {
      if (keys.has(key)) return
      keys.set(key, actions[i])
    }
  }
  return keys
}

// The stored form: five comma-separated values. Pure, so save.ts can check a file with it.
export function validKeys(text: string) {
  return !!bindings(text.split(','))
}

let active = bindings(defaults)!
export function actionFor(key: string) {
  return active.get(key)
}

export function setupBindings(container: HTMLElement) {
  const status = document.createElement('p')
  status.role = 'status'
  let message: 'pUnavailable' | 'pUpdated' | 'pSession' | 'pTaken' | undefined
  let values = defaults
  try {
    const saved = window.localStorage.getItem(storage)?.split(',')
    if (saved && bindings(saved)) values = saved
  } catch {
    message = 'pUnavailable'
  }
  active = bindings(values)!
  const selects = labels.map((text, i) => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    for (const key of new Set([defaults[i], ...choices])) {
      select.add(new window.Option(key === 'shift' ? t('pShift') : key.toUpperCase(), key))
    }
    select.value = values[i]
    select.onchange = () => update(selects.map(input => input.value))
    label.append(t(text), select)
    onLanguage(() => {
      label.firstChild!.textContent = t(text)
      select.querySelector('option[value=shift]')!.textContent = t('pShift')
    })
    container.append(label)
    return select
  })

  function update(next: string[]) {
    const keys = bindings(next)
    if (keys) {
      active = keys
      values = next
      message = 'pUpdated'
      try {
        window.localStorage.setItem(storage, values.join(','))
      } catch {
        message = 'pSession'
      }
    } else message = 'pTaken'
    status.textContent = t(message)
    selects.forEach((select, i) => { select.value = values[i] })
  }

  const reset = document.createElement('button')
  function translate() {
    reset.textContent = t('pReset')
    if (message) status.textContent = t(message)
  }
  translate()
  onLanguage(translate)
  reset.onclick = () => update(defaults)
  container.append(reset, status)
}

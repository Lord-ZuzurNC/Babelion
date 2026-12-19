const actions = ['w', 'a', 's', 'd', 'shift']
const labels = ['Avancer', 'Aller à gauche', 'Reculer', 'Aller à droite', 'Courir']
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

let active = bindings(defaults)!
export function actionFor(key: string) {
  return active.get(key)
}

export function setupBindings(container: HTMLElement) {
  const status = document.createElement('p')
  status.role = 'status'
  let values = defaults
  try {
    const saved = window.localStorage.getItem(storage)?.split(',')
    if (saved && bindings(saved)) values = saved
  } catch {
    status.textContent = 'Stockage local indisponible.'
  }
  active = bindings(values)!
  const selects = labels.map((text, i) => {
    const label = document.createElement('label')
    const select = document.createElement('select')
    for (const key of new Set([defaults[i], ...choices])) {
      select.add(new window.Option(key === 'shift' ? 'Maj' : key.toUpperCase(), key))
    }
    select.value = values[i]
    select.onchange = () => update(selects.map(input => input.value))
    label.append(text, select)
    container.append(label)
    return select
  })

  function update(next: string[]) {
    const keys = bindings(next)
    if (keys) {
      active = keys
      values = next
      status.textContent = 'Touches mises à jour.'
      try {
        window.localStorage.setItem(storage, values.join(','))
      } catch {
        status.textContent = 'Touches modifiées pour cette session seulement.'
      }
    } else status.textContent = 'Touche déjà utilisée. Choisissez une autre touche.'
    selects.forEach((select, i) => { select.value = values[i] })
  }

  const reset = document.createElement('button')
  reset.textContent = 'Réinitialiser les touches'
  reset.onclick = () => update(defaults)
  container.append(reset, status)
}

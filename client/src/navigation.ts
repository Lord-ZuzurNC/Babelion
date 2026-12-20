import { page } from './notebook.ts'
import { type Pose, formatGeo } from './geo.ts'

export function setupNavigation(dialog: HTMLDialogElement, go: (address: string) => void) {
  const panel = document.querySelector<HTMLElement>('#notebook')!
  const home = document.querySelector<HTMLButtonElement>('#home')!
  const coordinates = document.querySelector<HTMLButtonElement>('#coordinates')!
  let pose: Pose
  let previous: (() => void) | undefined
  let version = 0

  function close(current?: Pose) {
    if (current) pose = current
    version++
    panel.hidden = home.hidden = true
    panel.replaceChildren()
    dialog.classList.remove('browsing')
    previous = undefined
  }

  function show(title: string, back: () => void) {
    previous = back
    panel.hidden = home.hidden = false
    dialog.classList.remove('dial')
    dialog.classList.add('browsing')
    const heading = document.createElement('button')
    heading.textContent = '‹ ' + title
    heading.ariaLabel = 'Retour · ' + title
    heading.onclick = back
    panel.replaceChildren(heading)
    heading.focus()
    return ++version
  }

  function action(label: string, run: () => void) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = run
    panel.append(button)
    return button
  }

  function note(text: string) {
    const line = document.createElement('p')
    line.textContent = text
    panel.append(line)
    return line
  }

  async function list(key: 'recent' | 'stars') {
    const history = key === 'recent'
    const id = show(history ? 'Historique' : 'Favoris', () => home.click())
    const { entries, temporary } = await page(key)
    if (id !== version) return
    if (temporary) note('Stockage indisponible · session uniquement')
    if (!entries.length) note(history ? 'Aucune salle visitée.' : 'Ouvrez vos coordonnées pour ajouter un favori.')
    for (const { address, name } of entries) {
      action(name ? name + '\n' + address : address, () => details(address, () => list(key)))
    }
    if (history && entries.length) {
      const clear = action('Effacer l’historique', async () => {
        if (clear.textContent !== 'Confirmer l’effacement') {
          clear.textContent = 'Confirmer l’effacement'
          return
        }
        await page(key, () => [])
        if (id === version) list(key)
      })
    }
  }

  async function details(address: string, back: () => void) {
    const id = show('Coordonnées', back)
    const geo = note(address)
    geo.className = 'address'
    if (pose.zone || address !== formatGeo(pose.geo)) action('Voyager', () => go(address))
    const feedback = note('')
    feedback.role = 'status'
    action('Copier la GEO', async () => {
      try {
        await navigator.clipboard.writeText(address)
        feedback.textContent = 'Adresse copiée.'
      } catch {
        if (version !== id) return
        window.getSelection()?.selectAllChildren(geo)
        feedback.textContent = 'Copiez manuellement le texte sélectionné.'
      }
    })
    if (navigator.share) action('Partager', async () => {
      try {
        await navigator.share({ text: address })
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) feedback.textContent = 'Partage impossible. Utilisez Copier.'
      }
    })
    if (address === '::') return
    const { entries, temporary } = await page('stars')
    if (id !== version) return
    if (temporary) note('Stockage indisponible · session uniquement')
    const favorite = entries.find(item => item.address === address)
    const name = document.createElement('input')
    name.placeholder = 'Nom du favori'
    name.ariaLabel = name.placeholder
    name.maxLength = 64
    name.value = favorite?.name ?? ''
    panel.append(name)
    async function save(remove: boolean) {
      const label = name.value.trim()
      if (!remove && !label) {
        name.focus()
        feedback.textContent = 'Donnez un nom au favori.'
        return
      }
      await page('stars', saved => {
        const rest = saved.filter(item => item.address !== address)
        return remove ? rest : [{ address, name: label }, ...rest]
      })
      if (id === version) list('stars')
    }
    const add = action(favorite ? 'Renommer' : '☆ Ajouter aux favoris', () => save(false))
    name.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault()
        add.click()
      }
    }
    if (favorite) action('Retirer des favoris', () => save(true))
  }

  coordinates.onclick = () => {
    if (pose.zone) {
      show('Coordonnées', () => home.click())
      note('Ce passage n’a pas d’adresse GEO. Rejoignez une salle pour la partager.')
    } else details(formatGeo(pose.geo), () => home.click())
  }
  for (const key of ['recent', 'stars'] as const) {
    document.querySelector<HTMLButtonElement>('#' + key)!.onclick = () => list(key)
  }
  return { close, back() {
    if (!previous) return false
    previous()
    return true
  } }
}

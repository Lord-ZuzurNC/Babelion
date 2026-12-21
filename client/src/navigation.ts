import { t } from './i18n.ts'
import { page } from './notebook.ts'
import { type Pose, formatGeo } from './geo.ts'

export function setupNavigation(dialog: HTMLDialogElement, go: (address: string, source?: 'favorite') => void, onFavorite: (address: string, removed: boolean) => void) {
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
    panel.ariaLabel = title
    dialog.classList.remove('dial')
    dialog.classList.add('browsing')
    const heading = document.createElement('button')
    heading.textContent = '‹ ' + title
    heading.ariaLabel = t('pBack') + ' · ' + title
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
    const id = show(history ? t('pRecent') : t('pStars'), () => home.click())
    const { entries, temporary } = await page(key)
    if (id !== version) return
    if (temporary) note(t('pTemporary'))
    if (!entries.length) note(history ? t('pNoRooms') : t('pNoStars'))
    for (const { address, name } of entries) {
      action(name ? name + '\n' + address : address, () => details(address, () => list(key), !history))
    }
    if (history && entries.length) {
      let confirming = false
      const clear = action(t('pClear'), async () => {
        if (!confirming) {
          confirming = true
          clear.textContent = t('pConfirm')
          return
        }
        await page(key, () => [])
        if (id === version) list(key)
      })
    }
  }

  async function details(address: string, back: () => void, fromStars = false) {
    const id = show(t('pCoordinates'), back)
    const geo = note(address)
    geo.className = 'address'
    if (pose.zone || address !== formatGeo(pose.geo)) action(t('pTravel'), () => go(address, fromStars ? 'favorite' : undefined))
    const feedback = note('')
    feedback.role = 'status'
    action(t('pCopy'), async () => {
      try {
        await navigator.clipboard.writeText(address)
        feedback.textContent = t('pCopied')
      } catch {
        if (version !== id) return
        window.getSelection()?.selectAllChildren(geo)
        feedback.textContent = t('pManual')
      }
    })
    if (navigator.share) action(t('pShare'), async () => {
      try {
        await navigator.share({ text: address })
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) feedback.textContent = t('pShareFail')
      }
    })
    if (address === '::') return
    const { entries, temporary } = await page('stars')
    if (id !== version) return
    if (temporary) note(t('pTemporary'))
    const favorite = entries.find(item => item.address === address)
    if (favorite && !fromStars) onFavorite(address, false)
    const name = document.createElement('input')
    name.placeholder = t('pName')
    name.ariaLabel = name.placeholder
    name.maxLength = 64
    name.value = favorite?.name ?? ''
    panel.append(name)
    async function save(remove: boolean) {
      const label = name.value.trim()
      if (!remove && !label) {
        name.focus()
        feedback.textContent = t('pRequired')
        return
      }
      await page('stars', saved => {
        const rest = saved.filter(item => item.address !== address)
        return remove ? rest : [{ address, name: label }, ...rest]
      })
      onFavorite(address, remove)
      if (id === version) list('stars')
    }
    const add = action(favorite ? t('pRename') : '☆ ' + t('pAdd'), () => save(false))
    name.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault()
        add.click()
      }
    }
    if (favorite) action(t('pRemove'), () => save(true))
  }

  coordinates.onclick = () => {
    if (pose.zone) {
      show(t('pCoordinates'), () => home.click())
      note(t('pPassage'))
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

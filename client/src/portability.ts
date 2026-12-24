import { currentComfort } from './comfort.ts'
import { onLanguage, t } from './i18n.ts'
import type { Pose } from './geo.ts'
import { exportSave, importSave } from './save.ts'

const limit = 4 * 1024 * 1024
type Values = Parameters<typeof t>[1]

export function setupPortability(pose: () => Pose) {
  const find = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>('#' + id)!
  // The Pages demo keeps player data in memory only: nothing to save, nothing to persist.
  if ('__babelionDemoStorage' in globalThis) {
    find('saveTools').hidden = true
    find('saveDemo').hidden = false
    return
  }
  const status = find('saveStatus')
  const kept = find('persistState')
  const exporter = find<HTMLButtonElement>('saveExport')
  const importer = find<HTMLButtonElement>('saveImport')
  const file = find<HTMLInputElement>('saveFile')
  const confirm = find('saveConfirm')
  const persist = find<HTMLButtonElement>('persist')
  const panel = find<HTMLDialogElement>('comfort')

  // Keep each shown message's key so a language change retranslates it.
  const said = new Map<HTMLElement, [string, Values]>()
  function say(el: HTMLElement, key?: string, values?: Values) {
    el.textContent = key ? t(key, values) : ''
    if (key) said.set(el, [key, values])
    else said.delete(el)
  }
  onLanguage(() => { for (const [el, [key, values]] of said) el.textContent = t(key, values) })

  exporter.onclick = async () => {
    try {
      const data = await exportSave(pose(), currentComfort())
      const core = (window as { __TAURI__?: { core?: { invoke(command: string, args: object): Promise<string> } } }).__TAURI__?.core
      if (core) return say(status, 'sSaved', { path: await core.invoke('export_save', { data }) })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      link.download = 'babelion-save.json'
      link.click()
      // Some browsers start the download after the click returns.
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
      say(status, 'sExported')
    } catch (error) {
      console.error(error)
      say(status, 'sExportFail')
    }
  }

  let chosen: File | undefined
  function ask(next?: File) {
    chosen = next
    confirm.hidden = !next
    if (next) say(status, 'sAsk', { name: next.name })
  }
  importer.onclick = () => file.click()
  file.onchange = () => {
    const picked = file.files?.[0]
    file.value = '' // the same file can be chosen again
    if (!picked || !panel.open) return
    if (picked.size > limit) {
      ask()
      return say(status, 'sTooBig')
    }
    ask(picked)
    find('saveCancel').focus() // the safe answer
  }
  find('saveCancel').onclick = () => {
    importer.focus()
    ask()
    say(status)
  }
  find('saveReplace').onclick = async () => {
    const picked = chosen
    importer.focus()
    ask()
    if (!picked) return
    // Closing the panel writes its settings: nothing may close or touch it while the import replaces them.
    panel.inert = true
    panel.setAttribute('closedby', 'none')
    panel.oncancel = event => event.preventDefault()
    try {
      await importSave(await picked.text())
    } catch (error) {
      console.error(error)
      panel.inert = false
      panel.removeAttribute('closedby')
      panel.oncancel = null
      importer.focus()
      return say(status, 'sImportFail')
    }
    window.location.reload()
  }
  // A choice left pending must not survive the panel.
  panel.addEventListener('close', () => {
    ask()
    say(status)
  })

  // Absent on insecure origins and older browsers.
  const storage = navigator.storage as StorageManager | undefined
  if (!storage?.persisted || !storage.persist) return say(kept, 'sNoPersist')
  function show(granted: boolean, asked = false) {
    if (granted && document.activeElement === persist) exporter.focus()
    persist.hidden = granted
    say(kept, granted ? 'sPersisted' : asked ? 'sDenied' : 'sVolatile')
  }
  storage.persisted().then(show, () => say(kept, 'sNoPersist'))
  persist.onclick = () => storage.persist().then(granted => show(granted, true), () => show(false, true))
}

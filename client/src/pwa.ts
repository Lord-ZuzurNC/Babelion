// Imported statically by start.ts: beforeinstallprompt can fire before `load`, so listen at once.
const install = document.querySelector<HTMLButtonElement>('#install')
const ready = document.querySelector<HTMLElement>('#offline')
let offered: (Event & { prompt(): Promise<unknown> }) | undefined

// Tauri serves the bundle itself, so it never needs a worker or an install prompt.
const tauri = '__TAURI__' in window || '__TAURI_INTERNALS__' in window
  || location.protocol === 'tauri:' || /(^|\.)tauri\.localhost$/.test(location.hostname)

if (!tauri && install) {
  addEventListener('beforeinstallprompt', event => {
    // Without our button the browser keeps its own prompt.
    event.preventDefault()
    offered = event as typeof offered
    install.hidden = false
  })
  addEventListener('appinstalled', () => {
    offered = undefined
    install.hidden = true
  })
  install.onclick = async () => {
    const prompt = offered
    offered = undefined
    install.hidden = true
    try { await prompt?.prompt() } catch { /* The browser can offer it again later. */ }
  }
}

// Secure context covers https and http://localhost or 127.0.0.1; dev has no built worker.
if (!tauri && import.meta.env.PROD && 'serviceWorker' in navigator && isSecureContext
  && /^https?:$/.test(location.protocol)) {
  const register = () => {
    navigator.serviceWorker.register('./sw.js').then(async registration => {
      // `ready` also resolves on later visits, offline included, once a worker is active.
      const active = await navigator.serviceWorker.ready
      if (ready && active.scope === registration.scope) ready.hidden = false
    }).catch(() => { /* Offline support is optional. */ })
  }
  if (document.readyState === 'complete') register()
  else addEventListener('load', register, { once: true })
}

export {}

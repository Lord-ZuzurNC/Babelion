export function healthURL(address: string) {
  const url = new URL(address)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || url.pathname !== '/') throw Error('Invalid origin')
  return new URL('/health', url)
}

export async function probe(url: URL) {
  const response = await fetch(url, {
    credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
    cache: 'no-store', signal: AbortSignal.timeout(5000),
  })
  if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) throw Error('HTTP')
  const { version } = await response.json()
  if (typeof version !== 'string' || version.length > 64 || !/^\d+\.\d+\.\d+([-+][\w.+-]+)?$/.test(version)) throw Error('Version')
  return version
}

export function setupServer() {
  const form = document.querySelector<HTMLFormElement>('#server form')!
  const input = form.querySelector('input')!
  const button = form.querySelector('button')!
  const result = document.querySelector('#server p')!
  const link = document.querySelector('#link')!
  try { input.value = localStorage.getItem('babelion.server') ?? '' } catch { /* Optional storage. */ }
  input.oninput = () => {
    result.textContent = 'Le jeu reste local.'
    link.textContent = 'Jeu local'
    if (!input.value) {
      try { localStorage.removeItem('babelion.server') } catch { /* Optional storage. */ }
    }
  }
  form.onsubmit = async event => {
    event.preventDefault()
    let url
    try { url = healthURL(input.value) } catch {
      result.textContent = 'Indique une adresse HTTP ou HTTPS sans chemin ni identifiants.'
      return
    }
    input.readOnly = button.disabled = true
    link.textContent = 'Test…'
    result.textContent = 'Connexion en cours…'
    const start = performance.now()
    try {
      const version = await probe(url)
      result.textContent = 'Serveur ' + version + ' · ' + Math.round(performance.now() - start) + ' ms HTTP'
      link.textContent = 'Test réussi'
      try { localStorage.setItem('babelion.server', url.origin) } catch { /* Optional storage. */ }
    } catch {
      link.textContent = 'Jeu local'
      result.textContent = 'Serveur inaccessible ou réponse invalide. Vérifie l’adresse et le protocole.'
    } finally {
      input.readOnly = button.disabled = false
    }
  }
}

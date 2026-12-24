// GitHub Pages demo build. Copied to client/pages.vite.mjs of each archived version, then:
//   DEMO_CHANNEL=fallback|stable|beta DEMO_VERSION='v0.1.0-beta.7 preview' npx --no-install vite build --config pages.vite.mjs
// Player data lives only in the page's memory: no localStorage, IndexedDB, cache, worker or install.
// From beta.7 the client sees globalThis.__babelionDemoStorage and turns its save API off
// (export, import, persistent storage request): that switch is the client's, at run time.

const channel = process.env.DEMO_CHANNEL
const version = process.env.DEMO_VERSION?.trim()
if (!['fallback', 'stable', 'beta'].includes(channel)) throw new Error('DEMO_CHANNEL must be fallback, stable or beta')
if (!version) throw new Error('DEMO_VERSION is required, e.g. v0.1.0-beta.5')

// Global name the storage defines point to; the real storage globals are never touched.
const store = '__babelionDemoStorage'

// [beta label, stable label, no stable yet, temporary progress, to the beta, to the main demo]
const words = {
  en: ['Beta demo', 'Stable demo', 'No stable version yet.', 'Temporary progress: nothing is saved.', 'Try the beta preview', 'Back to the main demo'],
  fr: ['Démo bêta', 'Démo stable', 'Pas encore de version stable.', 'Progression temporaire : rien n’est enregistré.', 'Essayer l’aperçu bêta', 'Retour à la démo principale'],
  de: ['Beta-Demo', 'Stabile Demo', 'Noch keine stabile Version.', 'Vorübergehender Fortschritt: Nichts wird gespeichert.', 'Beta-Vorschau testen', 'Zurück zur Hauptdemo'],
  es: ['Demo beta', 'Demo estable', 'Aún no hay versión estable.', 'Progreso temporal: no se guarda nada.', 'Probar la vista previa beta', 'Volver a la demo principal'],
  it: ['Demo beta', 'Demo stabile', 'Non c’è ancora una versione stabile.', 'Progressi temporanei: nulla viene salvato.', 'Prova l’anteprima beta', 'Torna alla demo principale'],
  pt: ['Demo beta', 'Demo estável', 'Ainda não há versão estável.', 'Progresso temporário: nada é guardado.', 'Experimentar a pré-visualização beta', 'Voltar à demo principal'],
}
// Per language: [gold label, note, link text]. The fallback root says beta and "no stable yet", never "stable".
const texts = Object.fromEntries(Object.entries(words).map(([lang, [beta, stable, none, temporary, toBeta, toMain]]) => [lang, [
  `${channel === 'stable' ? stable : beta} · ${version}`,
  (channel === 'fallback' ? none + ' ' : '') + temporary,
  channel === 'beta' ? toMain : toBeta,
]]))

const style = `<style>
main#intro { align-content: safe center; }
#demo-note { margin: 0; padding: 0 12px 8px; max-width: min(92vw, 450px); font: 12px/1.6 monospace; color: #ffefb9; text-wrap: balance; }
#demo-note b { color: #ffca64; font-weight: normal; }
#demo-note b::after { content: ' — '; }
#demo-note a { color: inherit; white-space: nowrap; }
#demo-note a:hover { color: #ffca64; }
#demo-note a:focus-visible { outline: 2px solid #50dfcf; outline-offset: 2px; }
@media (min-width: 480px) { #demo-note { font-size: 13px; } }
@media (prefers-reduced-motion: no-preference) { #demo-note { animation: appear .22s .85s both; } }
</style>`

// A classic script runs before the deferred modules, so the store exists before any module reads it.
// It sits after #languages and focuses nothing: start.ts still focuses the suggested language.
const note = `
    <p id="demo-note"><b></b><span></span> <a href="${channel === 'beta' ? '../' : './beta/'}"></a></p>
    <script>(() => {
      const map = new Map()
      globalThis.${store} = {
        getItem: key => map.get(String(key)) ?? null,
        setItem: (key, value) => { map.set(String(key), String(value)) },
        removeItem: key => { map.delete(String(key)) },
      }
      const texts = ${JSON.stringify(texts).replace(/</g, '\\u003c')}
      const note = document.getElementById('demo-note')
      const lang = navigator.language.split('-')[0]
      note.lang = Object.hasOwn(texts, lang) ? lang : 'en'
      for (const [i, el] of [...note.children].entries()) el.textContent = texts[note.lang][i]
    })()</script>`

function demo() {
  return {
    name: 'babelion-pages-demo',
    enforce: 'pre',
    // Newer sources import src/pwa.ts (install prompt, service worker); beta.5 has no such module.
    load(id) {
      if (id.split('?')[0].endsWith('/src/pwa.ts')) return 'export {}'
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const marker = /(<div id="languages"[^>]*><\/div>)/
        if (!marker.test(html) || !html.includes('</head>')) throw new Error('pages demo: index.html has no #languages or </head>')
        return html
          .replace(/^\s*<link rel="(manifest|apple-touch-icon)"[^>]*>\n?/gm, '')
          .replace('</head>', style + '\n</head>')
          .replace(marker, '$1' + note)
      },
    },
    // Self-check: the build fails if any persistent storage or worker survives in the output.
    generateBundle(_, bundle) {
      const forbidden = /\b(localStorage|sessionStorage|indexedDB|serviceWorker|caches)\b|rel="(manifest|apple-touch-icon)"/
      for (const [name, file] of Object.entries(bundle)) {
        const found = String(file.code ?? file.source).match(forbidden)
        if (/\.(js|html)$/.test(name) && found) this.error(`pages demo: ${name} still contains ${found[0]}`)
      }
    },
  }
}

export default {
  base: './',
  publicDir: false,
  define: {
    'window.localStorage': store,
    localStorage: store,
    // Every spelling, so a guarded globalThis.indexedDB is neutralised instead of tripping the self-check.
    ...Object.fromEntries(['', 'window.', 'globalThis.', 'self.'].map(owner => [owner + 'indexedDB', 'undefined'])),
  },
  plugins: [demo()],
}

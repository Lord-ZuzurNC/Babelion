import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')

// Writes dist/sw.js: the ./sw.js template prefixed with the closed { path: sha256 } list of dist.
function serviceWorker(): Plugin {
  return {
    name: 'babelion-sw',
    apply: 'build',
    enforce: 'post',
    // writeBundle: chunks, index.html and public/ are already on disk.
    writeBundle(options) {
      const dir = options.dir!
      // shortcut: paths are not URL-encoded, a name with # or ? would fail the install; encode if one appears.
      const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
        .filter(path => path !== 'sw.js' && !path.endsWith('.map'))
        .sort()
      const files = Object.fromEntries(paths.map(path => [path, sha256(readFileSync(join(dir, path)))]))
      for (const path of ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'])
        if (!files[path]) this.error(`sw: ${path} missing from build`)
      const template = readFileSync(join(import.meta.dirname, 'sw.js'), 'utf8')
      // The template is hashed too: a worker-only change must get its own cache, never the active one.
      const build = sha256(JSON.stringify(files) + template).slice(0, 16)
      writeFileSync(join(dir, 'sw.js'), `const MANIFEST = ${JSON.stringify({ build, files })}\n${template}`)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
})

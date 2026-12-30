// Run on a fresh server build only. Keep the PWA zip and worker manifest free of sidecars.
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.argv[2]
for (const path of readdirSync(root, { recursive: true })) {
  if (!/\.(?:html|css|js|webmanifest|svg|wasm)$/.test(path)) continue
  const file = join(root, path)
  const data = readFileSync(file)
  const variants = [['br', brotliCompressSync(data)], ['gz', gzipSync(data, { level: 9 })]]
  for (const [suffix, encoded] of variants) {
    if (encoded.length < data.length) writeFileSync(file + '.' + suffix, encoded)
  }
}

import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from '../../client/node_modules/vite/dist/node/index.js'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const [root = 'client', mode = 'batch', height = '180'] = process.argv.slice(2)
assert(['batch', 'individual'].includes(mode) && ['90', '180'].includes(height))
const bundle = await build({
  configFile: false, logLevel: 'error',
  resolve: { alias: { three: resolve('client/node_modules/three/build/three.module.js'), game: resolve(root, 'src') } },
  build: { write: false, lib: { entry: 'scripts/perf/render.js', name: 'bench', formats: ['iife'] } },
})
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  console.log('height,mode,layout,users,peers,calls,triangles,submitP50ms,p50ms,p95ms,p99ms,totalMs,fps,checksum')
  for (const layout of ['Aleph', 'spread', 'isolated']) {
    for (const users of [1, 10, 32, 64, 100]) {
      const page = await browser.newPage()
      await page.setContent('<input id="motion"><input id="sample" value="' + users + '"><span id="counter"></span><span id="stamp"></span>')
      await page.addScriptTag({ content: bundle[0].output[0].code })
      const peers = layout === 'Aleph' ? users - 1 : layout === 'spread' ? Math.floor((users - 1) / 4) : 0
      const result = await page.evaluate(args => window.bench.run(...args), [layout === 'Aleph', peers, mode === 'batch', Number(height)])
      assert(result.every(Number.isFinite) && result[0] > peers * (mode === 'individual' ? 1 : 0))
      console.log([height, mode, layout, users, peers, ...result].join(','))
      await page.close()
    }
  }
} finally {
  await browser.close()
}

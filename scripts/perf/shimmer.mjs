// Shimmer demo + bench of the real Aleph scene (createScene(true, art) + guardian). Page code: shimmer.js.
// Variants: reference (previous floor art), base (default art), stable (base + snapped camera), integer (base + whole scale).
//   PLAYWRIGHT_PATH=... node scripts/perf/shimmer.mjs [outDir=/tmp/babel6]
// Pass 1: 240 native-size PNGs per variant. Pass 2: separate hot bench per variant (CSV on stdout).
// Scale with nearest in ffmpeg (see end of file). Run from the repo root.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from '../../client/node_modules/vite/dist/node/index.js'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const out = process.argv[2] || '/tmp/babel6'
const variants = ['reference', 'base', 'stable', 'integer']
const declared = v => (v === 'integer' ? '384x160' : '432x180')

const bundle = await build({
  configFile: false, logLevel: 'error',
  resolve: { alias: { three: resolve('client/node_modules/three/build/three.module.js'), game: resolve('client/src') } },
  build: { write: false, lib: { entry: 'scripts/perf/shimmer.js', name: 'shimmer', formats: ['iife'] } },
})
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
async function fresh(variant) {
  const p = await browser.newPage()
  p.on('pageerror', e => { throw e })
  // DOM the fountain queries at creation.
  await p.setContent('<input id="sample" value="6"><span id="counter"></span><span id="stamp"></span>')
  await p.addScriptTag({ content: bundle[0].output[0].code })
  await p.evaluate(v => { window.view = window.shimmer.open(v) }, variant)
  return p
}
try {
  { // production default: 1003 = Nearest min and mag, no generated or explicit mipmaps
    const p = await fresh('base')
    assert.deepEqual(await p.evaluate(() => window.shimmer.production()), { min: 1003, mag: 1003, generate: false, mips: 0 })
    await p.close()
  }
  for (const variant of variants) { // pass 1: frames
    const dir = resolve(out, variant)
    mkdirSync(dir, { recursive: true })
    const p = await fresh(variant)
    for (let i = 0; i < 240; i++) {
      const url = await p.evaluate(i => window.view.shot(i), i)
      writeFileSync(resolve(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(url.split(',')[1], 'base64'))
    }
    await p.close()
  }
  console.log('variant,size,canvas,buffer,minFilter,floorMips,calls,triangles,p50ms,p95ms,p99ms,totalMs')
  for (const variant of variants) { // pass 2: bench, fresh page per variant
    const p = await fresh(variant)
    const proof = await p.evaluate(() => window.view.proof())
    const size = declared(variant)
    assert.equal(proof.canvas, size) // declared == real canvas
    assert.equal(proof.buffer, size) // == GL drawing buffer
    assert.equal(proof.filter, '1003') // 1003 = Nearest, in reference and base alike
    assert.equal(proof.mips, 'none') // no mip chain built
    const [calls, triangles, ...ms] = await p.evaluate(() => window.view.bench())
    assert([calls, triangles, ...ms].every(n => Number.isFinite(n) && n > 0)) // a blank or skipped render fails here
    console.log([variant, size, proof.canvas, proof.buffer, proof.filter, proof.mips, calls, triangles,
      ...ms.map(n => n.toFixed(2))].join(','))
    await p.close()
  }
} finally {
  await browser.close()
}
// ffmpeg (nearest, 1680x720 screen; 432x180 and 384x160 both land on 1536x640):
//   reference/base/stable (x3.5556 non-integer):
//     ffmpeg -framerate 30 -i /tmp/babel6/base/%04d.png -vf scale=1536:640:flags=neighbor,pad=1680:720:72:40 -pix_fmt yuv420p base.mp4
//   integer (x4 exact):
//     ffmpeg -framerate 30 -i /tmp/babel6/integer/%04d.png -vf scale=1536:640:flags=neighbor,pad=1680:720:72:40 -pix_fmt yuv420p integer.mp4

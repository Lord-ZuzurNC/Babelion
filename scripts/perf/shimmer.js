import * as THREE from 'three'
import { createScene } from 'game/scene.ts'
import { guardian } from 'game/guardian.ts'
import { verticalFov, renderSize } from 'game/view.ts'
import { alephScale } from 'game/aleph.ts'

const FPS = 30, FRAMES = 240, POS_STEP = 1 / 32
// Start pose = `arrival` in client/src/main.ts. Progress a(i): slow out, fast out, fast back, slow back.
const start = { x: -2.8 * alephScale, z: 6.4 * alephScale, yaw: -.14, pitch: .14 }
const knots = [[0, 0], [80, .2], [120, 1], [160, .2], [240, 0]]
const progress = i => {
  const k = Math.max(1, knots.findIndex(([f]) => f >= i))
  const [f0, a0] = knots[k - 1], [f1, a1] = knots[k]
  return a0 + (a1 - a0) * (i - f0) / (f1 - f0)
}
const snap = (v, q) => Math.round(v / q) * q

// Aleph floor exactly as production builds it: createScene(true), default art.
export function production() {
  let map
  createScene(true).scene.traverse(o => { if (o.userData.floor) map = o.material.map })
  return { min: map.minFilter, mag: map.magFilter, generate: map.generateMipmaps, mips: map.mipmaps.length }
}

export function open(variant) {
  const whole = variant === 'integer'
  // Same sizing as the game for a 1536x640 CSS box at dpr 1: auto (pixels 0) = whole factor, else fixed 180 rows.
  const { width: w, height: h } = renderSize(1536, 640, 1, whole ? 0 : 180)
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
  const gl = renderer.getContext()
  // `reference` = previous floor art; every other variant renders the default art.
  const { scene, animate } = createScene(true, variant === 'reference' ? 'reference' : 'base')
  guardian(scene)
  const floors = []
  scene.traverse(o => { if (o.userData.floor) floors.push(o) })
  if (!floors.length || floors.some(f => !f.material.map)) throw Error('floor map not found')
  const camera = new THREE.PerspectiveCamera(verticalFov(w / h, 0), w / h, .05, 32 * alephScale)
  const pixel = camera.fov * Math.PI / 180 / h // angle of one render pixel at screen centre
  const sync = new Uint8Array(4) // preallocated: readPixels forces the GPU to finish

  function draw(i) {
    const a = progress(i)
    let x = start.x + 6 * a, z = start.z - 8 * a, yaw = start.yaw - .7 * a, pitch = start.pitch
    if (variant === 'stable') {
      x = snap(x, POS_STEP); z = snap(z, POS_STEP); yaw = snap(yaw, pixel); pitch = snap(pitch, pixel)
    }
    camera.position.set(x, 1.65, z)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    animate?.(i / FPS * 1000) // same simulated time in every variant
    renderer.render(scene, camera)
  }
  const percentile = (v, p) => v[Math.ceil(v.length * p) - 1]
  return {
    width: w, height: h,
    // Effective sizes after one real render: canvas, GL drawing buffer, floor filter and mip chain as the scene built them.
    proof() {
      draw(0)
      const el = renderer.domElement
      if (!renderer.info.memory.textures) throw Error('no texture uploaded')
      const mips = floors.map(f => f.material.map.mipmaps.map(m => m.width).join('/') || 'none')
      return { canvas: `${el.width}x${el.height}`, buffer: `${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`,
        filter: [...new Set(floors.map(f => f.material.map.minFilter))].join('/'), mips: [...new Set(mips)].join('|') }
    },
    shot(i) {
      draw(i)
      return renderer.domElement.toDataURL('image/png') // same task as render: buffer still valid
    },
    bench() {
      for (let i = 0; i < 30; i++) draw(i) // warm-up: uploads, shader compile
      const times = []
      for (let k = 0; k < 120; k++) { // every 2nd path frame so the whole path is covered
        const t0 = performance.now()
        draw(k * 2 % FRAMES)
        gl.finish()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sync)
        times.push(performance.now() - t0)
      }
      if (gl.getError() || gl.isContextLost()) throw Error('WebGL failure')
      const total = times.reduce((s, v) => s + v)
      const sorted = [...times].sort((p, q) => p - q)
      const { calls, triangles } = renderer.info.render
      return [calls, triangles, ...[.5, .95, .99].map(p => percentile(sorted, p)), total]
    },
  }
}

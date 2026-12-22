import * as THREE from 'three'
import { createScene } from 'game/scene.ts'
import { guardian } from 'game/guardian.ts'
import { verticalFov } from 'game/view.ts'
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

// Mip chain by pure texel decimation (smoothing off): no averaging, no new colours.
function nearestMips(texture) {
  const levels = [texture.image]
  for (let size = texture.image.width >> 1; size >= 1; size >>= 1) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(levels.at(-1), 0, 0, size, size)
    levels.push(canvas)
  }
  texture.mipmaps = levels
  texture.generateMipmaps = false
  texture.minFilter = THREE.NearestMipmapNearestFilter
  texture.needsUpdate = true
}

export function open(variant) {
  const [w, h] = variant === 'integer' ? [384, 160] : [432, 180]
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
  const gl = renderer.getContext()
  const { scene, animate } = createScene(true)
  guardian(scene)
  if (variant === 'lod') {
    const floors = []
    scene.traverse(o => { if (o.userData.floor) floors.push(o) })
    if (!floors.length || floors.some(f => !f.material.map)) throw Error('floor map not found')
    floors.forEach(f => nearestMips(f.material.map))
  }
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

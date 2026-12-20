import { t, language, onLanguage } from './i18n.ts'
import * as THREE from 'three'
import { groups, strokes } from './numerals.ts'

export let simulatedSessions: number | null = null

export function fountain(scene: THREE.Scene, water: THREE.Texture, face: number, gold: number, tower: THREE.Group, drift: (time: number) => void) {
  const cube = new THREE.BoxGeometry()
  const streams = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ map: water }), 6)
  scene.add(streams)
  const pool: THREE.Group[] = []
  const columns = new THREE.Group()
  columns.name = 'monolith'
  scene.add(columns)
  const material = new THREE.MeshBasicMaterial({ color: gold })
  water.wrapT = THREE.RepeatWrapping
  const local = new THREE.Matrix4()
  const faces = Array.from({ length: 6 }, (_, i) => {
    const rotation = new THREE.Matrix4().makeRotationY(face + i * Math.PI / 3)
    local.makeScale(.085, 3.23, .065).setPosition(-.403, 1.98, .785)
    streams.setMatrixAt(i, local.premultiply(rotation))
    return rotation
  })

  function draw(count: number | null, depth: number) {
    const levels = count === null ? [null] : groups(count).reverse()
    const scale = levels.length === 1 ? 1 : .58
    streams.scale.y = scale
    streams.position.y = .38 * (1 - scale)
    while (columns.children.length > levels.length) columns.remove(columns.children[levels.length])
    for (const [level, group] of levels.entries()) {
      if (!pool[level]) {
        const column = tower.clone()
        // Six faces, each with a stem and up to twelve strokes.
        column.add(new THREE.InstancedMesh(cube, material, 6 * 13))
        pool.push(column)
      }
      const column = pool[level]
      if (!column.parent) columns.add(column)
      column.scale.y = scale
      if (!level) column.position.y = .61 + 1.49 * scale
      const relief = column.children[2] as THREE.InstancedMesh
      relief.count = 0
      if (group === null) continue
      const unit = .61
      for (const [x, y, u, v] of strokes(group)) {
        const dx = (u - x) * .32, dy = (v - y) * unit
        local.makeRotationZ(Math.atan2(dy, dx))
        local.scale(size.set(Math.hypot(dx, dy) + .065, .119, .06))
        local.setPosition((u + x) * .16, (y + v) * unit / 2, .726 + depth * .09)
        for (const rotation of faces) relief.setMatrixAt(relief.count++, world.multiplyMatrices(rotation, local))
      }
      relief.instanceMatrix.needsUpdate = true
      relief.computeBoundingSphere()
    }
  }

  const size = new THREE.Vector3(), world = new THREE.Matrix4()
  const motion = document.querySelector<HTMLInputElement>('#motion')!
  motion.checked = !matchMedia('(prefers-reduced-motion: reduce)').matches
  const sample = document.querySelector<HTMLSelectElement>('#sample')!
  const stamp = document.querySelector('#stamp')!
  const counter = document.querySelector('#counter')!
  const sequence = [6, 9, 15, 32, 127, 4321, 9999, 10000, 5, 0]
  let index = 0, next = 0, frame = -1, changed = -Infinity
  let current: number | null = null, previous: number | null = null
  let sampledAt: Date
  function describe() {
    counter.textContent = current === null ? t('wOffline') :
      // French counts zero as singular.
      t(current === 1 || language === 'fr' && current === 0 ? 'wSession' : 'wSessions', { count: current })
    stamp.textContent = current === null ? t('wDisconnected') : sampledAt.toLocaleTimeString(language)
  }
  onLanguage(describe)
  sample.onchange = () => { next = -1 }
  motion.onchange = () => { frame = -1 }

  return (now: number) => {
    const tick = Math.floor(now / 100)
    if (now >= next) {
      previous = current
      current = sample.value === 'auto' ? sequence[index++ % sequence.length]
        : sample.value === 'offline' ? null : Number(sample.value)
      simulatedSessions = current
      changed = next !== 0 && current !== previous && current !== null ? now : -Infinity
      next = sample.value === 'auto' ? now + 5000 : Infinity
      sampledAt = new Date()
      describe()
      stamp.dispatchEvent(new Event('sample'))
      frame = -1
    }
    if (frame !== -1 && (!motion.checked || tick === frame)) return false
    const refresh = frame === -1
    frame = tick
    const phase = motion.checked ? (now - changed) / 800 : Infinity
    if (refresh || changed !== -Infinity) {
      draw(phase < 1 ? previous : current, Math.min(1, Math.abs(phase - 1)))
      if (phase >= 2) changed = -Infinity
    }
    const time = motion.checked ? tick / 12 : 0
    drift(time)
    for (let i = 1; i < columns.children.length; i++) {
      columns.children[i].position.y = .61 + 1.49 * .58 + i * 2.45 + .095 * Math.sin(time)
    }
    water.offset.y = motion.checked ? tick % 32 / 32 : 0
    return true
  }
}

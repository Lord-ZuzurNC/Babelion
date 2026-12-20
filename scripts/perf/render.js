import { exits } from 'game/circulation.ts'
import * as THREE from 'three'
import { createScene } from 'game/scene.ts'

export function run(lobby, peers, batch, height) {
  const renderer = new THREE.WebGLRenderer()
  const width = height * 16 / 9
  renderer.setSize(width, height)
  const gl = renderer.getContext()
  const { scene, configure, animate } = createScene(lobby)
  if (!lobby) {
    configure(1n)
    const paths = exits(1n)
    for (const door of scene.children) {
      if (door.userData.door !== undefined) door.visible = paths.has(door.userData.door)
    }
  }
  const camera = new THREE.PerspectiveCamera(68, 16 / 9, .05, 96)
  camera.position.set(0, 1.65, lobby ? 19 : 6)
  const box = new THREE.BoxGeometry(.55, 1.7, .45)
  const material = new THREE.MeshLambertMaterial({ color: 0xc89256 })
  const crowd = new THREE.InstancedMesh(box, material, peers)
  const people = batch ? [] : Array.from({ length: peers }, () => new THREE.Mesh(box, material))
  if (peers) scene.add(...(batch ? [crowd] : people))
  crowd.frustumCulled = false
  const pose = new THREE.Matrix4()
  const scale = 1 / scene.scale.x
  pose.makeScale(scale, scale, scale)
  const pixel = new Uint8Array(4)
  const times = [], submits = []
  for (let frame = -30; frame < 120; frame++) {
    const start = performance.now()
    const t = (frame + 30) / 60
    camera.rotation.set(.08, .5 * Math.sin(t * 3), 0, 'YXZ')
    animate?.(t * 1000)
    for (let i = 0; i < peers; i++) {
      const a = i * 2.4 + t * .2
      const r = (lobby ? 6 + i % 10 : 2 + i % 4) * scale
      pose.setPosition(r * Math.cos(a), .85 * scale, r * Math.sin(a))
      if (batch) crowd.setMatrixAt(i, pose)
      else {
        people[i].matrixAutoUpdate = false
        people[i].matrix.copy(pose)
        people[i].frustumCulled = false
      }
    }
    if (batch) crowd.instanceMatrix.needsUpdate = true
    renderer.render(scene, camera)
    const submitted = performance.now()
    // Force completion even when the browser would queue another frame.
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    if (frame >= 0) {
      times.push(performance.now() - start)
      submits.push(submitted - start)
    }
  }
  const pixels = new Uint8Array(width * height * 4)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  if (gl.getError() || gl.isContextLost()) throw Error('WebGL failure')
  const checksum = pixels.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261) >>> 0
  const total = times.reduce((a, b) => a + b)
  const percentile = (values, p) => values.sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
  const { calls, triangles } = renderer.info.render
  return [calls, triangles, percentile(submits, .5), ...[.5, .95, .99].map(p => percentile(times, p)),
    total, times.length * 1000 / total, checksum].map(n => Math.round(n * 100) / 100)
}

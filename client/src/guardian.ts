import * as THREE from 'three'

// One static draw. The origin is the seat on the basin rim.
export function guardian(scene: THREE.Scene): THREE.Object3D {
  const skin = 0xf0c3a0, shade = 0xdda283, blush = 0xec9a8f, eye = 0x1d1a2b, lip = 0xb8545a, paper = 0xfff3d6
  const robe = 0x245477, trim = 0xffc258, hair = 0x5b3920, book = 0x8e2f3a, frame = 0x2b1b14, ink = 0x101329
  // Center, dimensions in voxels, color, then optional X and Z tilt. Positive Z faces the visitor.
  const blocks: number[][] = []
  const add = (...b: number[]) => blocks.push(b)
  const pair = (x: number, ...b: number[]) => { add(x, ...b); add(-x, ...b) }

  // Seated body, hands on an open book tilted toward the face. Mitten hands, no fingers.
  add(0, 1.5, 1, 10, 3, 7, robe)
  pair(2.4, 1.5, 4.5, 4.4, 3, 6, robe)
  pair(2.4, -4, 6.6, 3.2, 7, 3.2, ink)
  pair(2.4, -8, 7.6, 3.4, 1.4, 5, 0x2b1d14)
  add(0, 7.5, 0, 9, 9, 5, robe)
  add(0, 11.3, 0, 10.5, 1.6, 5.4, robe)
  add(0, 12.8, 0, 3, 1.6, 3, skin)
  pair(5.6, 8.5, .3, 2.6, 6, 3.2, robe)
  pair(4.6, 5.2, 3.2, 2.6, 2.6, 5.5, robe)
  pair(4.5, 5.2, 6.1, 2.8, 2.8, .8, trim)
  pair(3.9, 5.6, 7.1, 2, 2.2, 1.6, skin)
  add(0, 6, 7.6, 7.4, .5, 5, book, -.55)
  add(0, 6.3, 7.42, 7, .6, 4.6, paper, -.55)
  add(0, 6.6, 7.24, .35, .2, 4.6, book, -.55)

  // Teal robe with gold stole, center-parted straight hair, bold square glasses, calm reading smile.
  add(0, 10.5, 2.6, 3, 3, .4, 0xffefc6)
  add(0, -1.5, 7.2, 10, 4, 1.2, robe)
  add(0, -3.4, 7.85, 10, .5, .2, trim)
  add(0, 4.2, 0, 9.4, 1.2, 5.4, 0x2da8a9)
  pair(1.6, 7.5, 2.6, .6, 7, .3, trim)

  add(0, 17, .5, 8, 8, 7, skin)
  add(0, 15.6, 4.3, .7, 1.1, .7, shade)
  pair(2.8, 15.2, 4.05, 1.3, .6, .25, blush)
  add(0, 21.4, .2, 8.8, 1.4, 7.8, hair)
  add(0, 15, -3.6, 9, 14, 1.4, hair)
  pair(4.3, 17.6, .2, 1, 7.4, 7.4, hair)
  pair(2.2, 20, 4.2, 3.8, 2, .6, hair)
  pair(4.4, 13, 2.2, 1.6, 9, 2.6, hair)
  add(0, 9, -3.4, 10, 3, 1.8, hair)
  pair(1.6, 16.5, 4.1, 1.1, .8, .3, eye)
  add(1.7, 18.3, 4.1, 2, .45, .3, hair, 0, .12)
  add(-1.7, 18.3, 4.1, 2, .45, .3, hair, 0, -.12)
  add(0, 14.3, 4.1, 2, .45, .3, lip)
  pair(1.1, 14.55, 4.1, .45, .45, .3, lip)
  pair(1.6, 17.8, 4.5, 3, .55, .4, frame)
  pair(1.6, 15.6, 4.5, 3, .45, .4, frame)
  pair(2.95, 16.7, 4.5, .4, 2.6, .4, frame)
  pair(.25, 16.7, 4.5, .4, 2.6, .4, frame)
  add(0, 17.3, 4.5, .5, .35, .35, frame)

  const guide = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), blocks.length)
  const matrix = new THREE.Matrix4(), tint = new THREE.Color(), turn = new THREE.Quaternion(), tilt = new THREE.Euler()
  const at = new THREE.Vector3(), size = new THREE.Vector3()
  blocks.forEach(([x, y, z, w, h, d, color, rx = 0, rz = 0], i) => {
    guide.setMatrixAt(i, matrix.compose(at.set(x!, y!, z!), turn.setFromEuler(tilt.set(rx, 0, rz)), size.set(w!, h!, d!)))
    guide.setColorAt(i, tint.setHex(color!))
  })
  guide.position.set(-.95, .33, .66)
  guide.rotation.y = -.5
  guide.scale.setScalar(.036)
  scene.add(guide)
  return guide
}

import * as THREE from 'three'

// One static draw. The origin is the seat on the basin rim.
export function guardian(scene: THREE.Scene): THREE.Object3D {
  const ink = 0x101329, blue = 0x245477, teal = 0x2da8a9, gold = 0xffc258, ivory = 0xffefc6
  // Center and dimensions in voxels. Positive Z faces the visitor.
  const blocks = [
    [0, 0, 1, 10, 2, 8, ink],
    [0, 5, 0, 9, 9, 6, blue],
    [0, 9, 0, 13, 3, 7, teal],
    [0, 11, 0, 10, 2, 7, gold],
    [0, 14, 0, 10, 7, 8, ivory],
    [0, 18, -1, 8, 2, 6, ivory],
    [0, 19, -2, 4, 2, 4, ivory],
    [0, 14, 4, 8, 6, 1, ink],
    [0, 1, 6, 11, 3, 7, blue],
    [0, -2, 8, 10, 6, 3, blue],
    [0, -5, 8, 10, 1, 3, gold],
    [0, 4, 7, 1, 2, 5, gold],
  ]
  for (const side of [-1, 1]) {
    const x = side * 3
    blocks.push(
      [side * 2, 14, 4.5, 2, 2, 1, gold],
      [side * 5, 6, 1, 4, 6, 6, blue],
      [side * 6, 5, 4, 3, 3, 3, gold],
      [x, 4, 7, 5, 2, 5, ivory],
      [x, -2, 10, 1, 5, 1, teal],
      [x, -7, 9, 3, 3, 5, ink],
    )
  }
  const guide = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), blocks.length)
  const matrix = new THREE.Matrix4(), tint = new THREE.Color()
  blocks.forEach(([x, y, z, w, h, d, color], i) => {
    guide.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z))
    guide.setColorAt(i, tint.setHex(color))
  })
  guide.position.set(-.95, .33, .66)
  guide.rotation.y = -.5
  guide.scale.setScalar(.036)
  scene.add(guide)
  return guide
}

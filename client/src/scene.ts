import * as THREE from 'three'

const doors = ['Origine', 'Hasard', 'Découvertes', 'Expéditions', 'Observatoire', 'Réminiscence']
const turn = Math.PI / 3
const gold = 0xffcf76
const stone = 0x38474e
const shadow = 0x161e23

function texture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  draw(canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.minFilter = map.magFilter = THREE.NearestFilter
  map.generateMipmaps = false
  return map
}

function portal(i: number, lobby: boolean) {
  const closed = lobby ? i >= 2 && i <= 4 : i === 2
  const map = texture(ctx => {
    ctx.beginPath()
    ctx.arc(64, 48, 62, Math.PI, 2 * Math.PI)
    ctx.lineTo(126, 128)
    ctx.lineTo(2, 128)
    const light = ctx.createLinearGradient(0, 0, 0, 128)
    light.addColorStop(0, '#12171b')
    light.addColorStop(.8, '#080d11')
    light.addColorStop(1, closed ? '#191e20' : '#94633a')
    ctx.fillStyle = light
    ctx.fill()
    ctx.strokeStyle = ctx.fillStyle = closed ? '#b6c7cc' : '#f6cb72'
    ctx.lineWidth = 3
    ctx.stroke()
    const digits = ['111101101101111', '010110010010111', '111001111100111',
      '111001111001111', '101101111001001', '111100111001111']
    const glyph = lobby ? digits[i] : closed ? '000101010101000' : '000101000101000'
    for (let j = 0; j < 15; j++) {
      if (glyph[j] === '1') ctx.fillRect(43 + j % 3 * 14, 24 + Math.floor(j / 3) * 10, 14, 10)
    }
  })
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.4),
    new THREE.MeshBasicMaterial({ map, alphaTest: .5, fog: false }))
  if (lobby || !closed) door.userData.door = i
  door.userData.label = lobby ? doors[i] + (closed ? ' · Fermé' : '') : closed ? 'Passage fermé' : 'Accueil'
  door.position.set(0, 2.2, -7.94)
  return door
}

export function createScene(lobby: boolean): THREE.Scene {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x536672)
  scene.fog = new THREE.Fog(0x536672, 8, 24)
  const sun = new THREE.DirectionalLight(0xffe6bc, 2.3)
  sun.position.set(-4, 8, 3)
  scene.add(sun, new THREE.HemisphereLight(0xf3faff, 0xada5a2, 2.8))

  const paving = texture(ctx => {
    ctx.fillStyle = '#242f36'
    ctx.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = ['#435158', '#45545b', '#48575d'][i * 7 % 5 % 3]!
      ctx.fillRect(i % 4 * 32, Math.floor(i / 4) * 32, 31, 31)
    }
  })
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping
  paving.repeat.set(2, 2)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16 / Math.sqrt(3), 6),
    new THREE.MeshBasicMaterial({ map: paving }))
  floor.rotation.x = -Math.PI / 2
  floor.userData.floor = true
  scene.add(floor)

  // Batch masonry, trim and book spines in a single draw.
  const blocks: { matrix: THREE.Matrix4, color: number }[] = []
  const pivot = new THREE.Object3D()
  const block = new THREE.Object3D()
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    block.position.set(x, y, z)
    block.scale.set(w, h, d)
    block.rotation.z = tilt
    block.updateMatrix()
    blocks.push({ matrix: pivot.matrix.clone().multiply(block.matrix), color })
  }

  const height = lobby ? 6 : 7
  for (let i = 0; i < 6; i++) {
    pivot.rotation.y = -i * turn
    pivot.updateMatrix()
    box(0, height / 2, -8.25, 9.3, height, .5, stone)
    box(0, .16, -7.92, 9.2, .32, .16, shadow)
    box(0, height - .35, -7.88, 9.2, .5, .45, shadow)
    box(0, height - .56, -7.64, 9.2, .055, .05, gold)
    for (let y = height; y < height + 16; y += 4) {
      box(0, y + 2, -9, 10.5, 4, .2, shadow)
      box(0, y, -8, 9.3, .4, 2, stone)
      for (let j = -4; j <= 4; j++) {
        box(j, y + .55, -7.65, .075, 1, .075, stone)
        if (j % 2 === 0) box(j, y + 2, -8, .47, 4, .6, stone)
      }
      box(0, y + 1, -7.65, 9, .1, .12, stone)
    }
    const passage = lobby || i === 2 || i === 3
    const pillar = height - .4
    for (const side of [-1, 1]) {
      box(side * 4.2, pillar / 2, -7.93, .64, pillar, .43, shadow)
      box(side * 4.2, pillar / 2, -7.75, .4, pillar, .28, 0x51626b)
      if (passage) {
        box(side * 3.42, 2.6, -7.88, .33, 2.3, .25, shadow)
        box(side * 3.42, 2.65, -7.73, .16, 1.65, .14, gold)
      }
    }

    if (passage) {
      const door = portal(i, lobby)
      door.applyMatrix4(pivot.matrix)
      scene.add(door)
      for (const side of [-1, 1]) {
        box(side * 1.83, 1.39, -7.85, .45, 2.78, .3, shadow)
        box(side * 1.83, 2.75, -7.83, .64, .22, .45, 0x748087)
        box(side * 1.83, .32, -7.83, .68, .64, .45, stone)
      }
      for (let j = 0; j < 13; j++) {
        const a = j * Math.PI / 12
        box(1.84 * Math.cos(a), 2.76 + 1.84 * Math.sin(a), -7.85, .46, .45, .32,
          j === 6 && (lobby || i === 3) ? gold : shadow, a)
      }
    } else {
      const bindings = [0x773f31, 0xc98a53, 0x38585c, 0x94afa9, 0x472e2c, 0xe2c393]
      box(0, 3.3, -7.93, 7.8, 6.2, .16, shadow)
      box(0, 6.25, -7.7, 7.8, .14, .4, 0x865737)
      for (let row = 0; row < 5; row++) {
        const base = .35 + row * 1.18
        box(0, base, -7.7, 7.8, .14, .4, 0x865737)
        for (let col = 0; col < 32; col++) {
          const index = (col * 41 + row * 37 + i * 13) % 104
          const h = .78 + index % 7 * .04
          const x = (col - 15.5) * .24
          const z = -7.7 - index % 4 * .015
          box(x, base + .07 + h / 2, z, .21, h, .3, bindings[index % bindings.length]!)
          box(x, base + h - .12, z + .16, .17, .08, .025, gold)
        }
      }
    }
  }

  if (lobby) {
    const water = texture(ctx => {
      ctx.fillStyle = '#448b94'
      ctx.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 3 ? '#6cbac0' : '#b6e4dc'
        ctx.fillRect(i * 83 % 127, i * i * 19 % 131, 7, 2)
      }
    })
    for (const [r, h, y, color] of [
      [1.4, .16, .08, shadow], [1.3, .4, .34, stone], [1.36, .08, .55, gold],
      [1.36, .1, .64, shadow], [1.25, .02, .7, 0xffffff], [.54, .12, .78, gold],
      [.43, 1.96, 1.8, shadow], [.44, .07, 2.8, gold],
    ] as const) {
      const part = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6, 1, false, Math.PI / 6),
        color === 0xffffff ? new THREE.MeshBasicMaterial({ map: water }) : new THREE.MeshLambertMaterial({ color }))
      part.position.y = y
      scene.add(part)
    }
    for (let i = 0; i < 6; i++) {
      pivot.rotation.y = i * turn
      pivot.updateMatrix()
      box(.36, 1.8, .21, .03, 1.96, .03, gold)
      // Cistercian units occupy the upper right of the stem.
      box(-.12, 1.85, .38, .042, .95, .04, gold)
      box(.06, 2.31, .38, .4, .04, .04, gold)
      box(.06, 2.12, .38, .04, .53, .04, gold, -Math.PI / 4)
    }
  }

  const masonry = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), blocks.length)
  blocks.forEach(({ matrix, color }, i) => {
    masonry.setMatrixAt(i, matrix)
    masonry.setColorAt(i, new THREE.Color(color))
  })
  scene.add(masonry)
  return scene
}

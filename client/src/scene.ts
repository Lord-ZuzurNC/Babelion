import { strokes } from './numerals.ts'
import { exits, level } from './circulation.ts'
import { fountain } from './fountain.ts'
import { alephScale } from './aleph.ts'
import { libraryStyle } from './style-seed.ts'
import * as THREE from 'three'

const doors = ['wOrigin', 'wRandom', 'wDiscover', 'wExpeditions', 'wObservatory', 'wRecall']
const turn = Math.PI / 3
const palettes = {
  warm: { stone: 0x945636, shadow: 0x311a1a, wood: 0x9e5936, trim: 0xffcb69, light: 0xffdbac, mist: 0x84472d,
    books: [0x773f31, 0xc98a53, 0x38585c, 0x94afa9, 0x472e2c, 0xe2c393] },
  cold: { stone: 0x7197b0, shadow: 0x162640, wood: 0x507691, trim: 0xb5eaff, light: 0xafe3ff, mist: 0xa2bdca,
    books: [0x314158, 0x7d9bb5, 0xcad3dc, 0x375979, 0x99babc, 0x536688] },
  noble: { stone: 0x8e7189, shadow: 0x2a1328, wood: 0x582040, trim: 0xffcc66, light: 0xffead5, mist: 0x69577b,
    books: [0x7a1942, 0xba9152, 0x53204a, 0xe1bb87, 0x362445, 0xac3945] },
  ruin: { stone: 0x777e58, shadow: 0x202c27, wood: 0x5d503b, trim: 0xb6ac72, light: 0xd9e4b7, mist: 0x788977,
    books: [0x535543, 0x818768, 0x745a42, 0xaca288, 0x424837, 0x697361] },
}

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

function portalMaterial(i?: number, closed = false) {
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
    const glyph = i === undefined ? '010101010000000' : digits[i]
    for (let j = 0; j < 15; j++) {
      if (glyph[j] === '1') ctx.fillRect(43 + j % 3 * 14, 24 + Math.floor(j / 3) * 10, 14, 10)
    }
  })
  return new THREE.MeshBasicMaterial({ map, alphaTest: .5, fog: false })
}

// Mip chain by pure texel decimation (smoothing off): distant floor picks a coarser level, no averaging, no new colours.
function nearestMips(map: THREE.CanvasTexture) {
  const canvas = map.image as HTMLCanvasElement
  const levels = [canvas]
  for (let size = canvas.width >> 1; size >= 1; size >>= 1) {
    const level = document.createElement('canvas')
    level.width = level.height = size
    const ctx = level.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(levels.at(-1)!, 0, 0, size, size)
    levels.push(level)
  }
  map.mipmaps = levels
  map.minFilter = THREE.NearestMipmapNearestFilter
  map.needsUpdate = true
}

// `mips` only affects the Aleph floor; pass false to bench it without LOD.
export function createScene(lobby: boolean, mips = true) {
  const scene = new THREE.Scene()
  let gold = 0xffcc69, stone = 0x385174, shadow = 0x101931
  if (lobby) scene.scale.setScalar(alephScale)
  const fog = new THREE.Fog(0x0c2046, 12 * scene.scale.x, 31 * scene.scale.x)
  scene.fog = fog
  if (lobby) scene.background = texture(ctx => {
    const glow = ctx.createLinearGradient(0, 0, 0, 128)
    glow.addColorStop(0, '#02051a')
    glow.addColorStop(.49, '#21497d')
    glow.addColorStop(.8, '#081536')
    glow.addColorStop(1, '#020514')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 128, 128)
  })
  const sun = new THREE.DirectionalLight(0xffe6bc, 2.3)
  sun.position.set(-4, 8, 3)
  const sky = new THREE.HemisphereLight(0xc3dfff, 0x7787ae, 2.5)
  scene.add(sun, sky)

  const paving = texture(ctx => {
    ctx.fillStyle = '#242f36'
    ctx.fillRect(0, 0, 128, 128)
    const tiles = lobby ? 16 : 8
    const width = 128 / tiles
    for (let i = 0; i < tiles * tiles; i++) {
      ctx.fillStyle = ['#435158', '#45545b', '#48575d'][i * 7 % 5 % 3]!
      ctx.fillRect(i % tiles * width, Math.floor(i / tiles) * width, width - .5, width - .5)
    }
    if (lobby) {
      const pool = ctx.createRadialGradient(64, 64, 8, 64, 64, 55)
      pool.addColorStop(0, '#14babb99')
      pool.addColorStop(.35, '#14315c33')
      pool.addColorStop(1, '#04051b88')
      ctx.fillStyle = pool
      ctx.fillRect(0, 0, 128, 128)
      ctx.strokeStyle = '#b29358'
      for (let i = 0; i < 6; i++) {
        ctx.save()
        ctx.translate(64, 64)
        ctx.rotate(i * turn)
        ctx.fillStyle = '#17203766'
        ctx.fillRect(-6, 15, 12, 41)
        ctx.fillStyle = '#af915a'
        ctx.fillRect(-1, 47, 2, 6)
        ctx.restore()
      }
      for (const r of [16, 18, 50]) {
        ctx.beginPath()
        for (let i = 0; i < 6; i++) ctx.lineTo(64 + r * Math.cos(i * turn), 64 + r * Math.sin(i * turn))
        ctx.closePath()
        ctx.stroke()
      }
    }
  })
  paving.wrapS = paving.wrapT = THREE.RepeatWrapping
  if (!lobby) paving.repeat.set(2, 2)
  else if (mips) nearestMips(paving)
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16 / Math.sqrt(3), 6),
    new THREE.MeshBasicMaterial({ map: paving, color: 0xb6d6ff }))
  floor.rotation.x = -Math.PI / 2
  floor.userData.floor = true
  scene.add(floor)

  // Batch masonry, trim and book spines in a single draw.
  let count = 0
  const masonry = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), lobby ? 512 : 2048)
  // Build away from the displayed room. This batch is never uploaded to the GPU.
  const draft = lobby ? masonry : new THREE.InstancedMesh(masonry.geometry, masonry.material, 2048)
  const tint = new THREE.Color()
  const pivot = new THREE.Object3D()
  const block = new THREE.Object3D()
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tilt = 0) {
    block.position.set(x, y, z)
    block.scale.set(w, h, d)
    block.rotation.z = tilt
    block.updateMatrix()
    if (count >= masonry.instanceMatrix.count) throw new RangeError('Scene exceeds instance capacity')
    draft.setMatrixAt(count, block.matrix.premultiply(pivot.matrix))
    draft.setColorAt(count++, tint.setHex(color))
  }

  function arch(open: boolean) {
    for (const side of [-1, 1]) {
      box(side * 1.83, 1.39, -7.85, .45, 2.78, .5, shadow)
      box(side * 1.83, 2.75, -7.83, .64, .22, .62, open ? gold : stone)
      box(side * 1.83, .32, -7.83, .68, .64, .6, stone)
      if (open) box(side * 1.65, 1.5, -7.58, .08, 2.5, .08, gold)
    }
    for (let j = 0; j < 13; j++) {
      const a = j * Math.PI / 12
      box(1.84 * Math.cos(a), 2.76 + 1.84 * Math.sin(a), -7.85, .46, .45, .54,
        j === 6 && open ? gold : j % 2 ? stone : shadow, a)
    }
  }

  const floats: ((time: number, amplitude: number) => void)[] = []
  function suspend(start: number, door?: THREE.Object3D) {
    const end = count
    const base = door?.position.y ?? 0
    const data = masonry.instanceMatrix.array
    const heights = Array.from({ length: end - start }, (_, i) => data[(start + i) * 16 + 13])
    floats.push((time, amplitude) => {
      const dy = .18 * amplitude * Math.sin(time + start)
      if (door) door.position.y = base + dy
      for (let i = start; i < end; i++) data[i * 16 + 13] = heights[i - start] + dy
    })
  }
  const plane = new THREE.PlaneGeometry(3.2, 4.4)
  const passageMaterial = lobby ? null : portalMaterial()
  // Instance range and mesh of each lobby portal, for the exit collapse.
  const portals: { door: THREE.Mesh, start: number, end: number }[] = []
  for (let i = 0; i < 6; i++) {
    pivot.rotation.y = -i * turn
    pivot.updateMatrix()
    let base = count
    if (lobby) {
      // Each portal floats beyond the walkable hexagon on its own basalt outcrop.
      const gap = [3, 7, 9, 5, 11, 4][i]
      const rise = [0, 1.7, 3, .7, 4, .4][i]
      box(0, -.2, -7.96, 9.24, .42, .16, stone)
      for (let j = 1; j < gap; j++) {
        box(0, rise * j / gap - .1, -8 - j, 2.2, .22, .68, stone)
      }
      suspend(base + 1)
      for (let j = 0; j < 8; j++) {
        base = count
        const k = i * 8 + j
        const x = (k % 2 ? 1 : -1) * (4 + k * 7 % 10)
        const y = (k * 17 % 23) - 8
        const z = -13 - k * 13 % 15
        const size = .4 + (k * 11 % 7) * .45
        box(x, y, z, size, size * .5, size, stone)
        box(x, y - size * .57, z, size * .64, size * .8, size * .8, shadow)
        if (j % 2 === 0) {
          for (let n = 1; n <= 6; n++) box(x + size / 2 + n * .64, y + size / 4 + n * .32, z, .5, .17, 1, stone)
        }
        suspend(base)
      }
      base = count
      const altitude = 12 + i * 1.8
      box(-3, altitude, -8, 3.6, 1, 3, stone)
      box(-3, altitude - 1.2, -8, 2.4, 2, 1.8, shadow)
      for (let n = 0; n < 4; n++) box(-.5 + n, altitude + n * .5, -8, .8, .26, 1.6, stone)
      suspend(base)
      base = count
      pivot.translateZ(-gap)
      pivot.position.y = rise
      pivot.updateMatrix()
      box(0, -.24, -8, 5, .5, 2.5, stone)
      for (let n = -2; n <= 2; n++) {
        const h = 3.8 - Math.abs(n) + .4 * Math.sin(i + n)
        box(n, -.5 - h / 2, -8, .97, h, 2, n % 2 ? stone : shadow)
      }
    }
    const closed = lobby && i >= 2 && i <= 4
    const door = new THREE.Mesh(plane, passageMaterial ?? portalMaterial(i, closed))
    door.userData.door = i
    door.userData.label = lobby ? doors[i] : i === 2 ? 'wNext' : 'wPrev'
    door.position.set(0, 2.2, -7.94)
    door.applyMatrix4(pivot.matrix)
    scene.add(door)
    if (lobby) {
      arch(i < 2 || i === 5)
      suspend(base, door)
      portals.push({ door, start: base, end: count })
    }
    pivot.position.set(0, 0, 0)
  }

  let animate: ReturnType<typeof fountain> | undefined
  let collapse: ((progress: number) => void) | undefined
  if (lobby) {
    const pools: THREE.MeshBasicMaterial[] = []
    const water = texture(ctx => {
      ctx.fillStyle = '#15ced2'
      ctx.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = i % 3 ? '#69ffff' : '#d6ffff'
        ctx.fillRect(i * 83 % 127, i * i * 19 % 131, 7, 2)
      }
    })
    const face = -Math.PI / 8
    const tower = new THREE.Group()
    for (const [r, h, y, color] of [
      [1.4, .09, .045, shadow], [1.32, .15, .16, stone], [1.36, .04, .255, gold],
      [1.36, .06, .30, shadow], [1.25, .045, .34, 0xffffff], [.94, .24, .45, 0xffffff],
      [.88, .04, .59, gold], [.88, 2.98, 2.1, shadow], [.92, .07, 3.625, gold],
    ] as const) {
      const part = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6, 1, false, Math.PI / 6),
        color === 0xffffff ? new THREE.MeshBasicMaterial({ map: water }) : new THREE.MeshLambertMaterial({ color }))
      if (color === 0xffffff) pools.push(part.material as THREE.MeshBasicMaterial)
      part.position.y = y
      if (y >= .59) part.rotation.y = face
      if (y > 1) {
        part.position.y -= 2.1
        tower.add(part)
      } else scene.add(part)
    }
    const stream = fountain(scene, water, face, gold, tower, (time, amplitude) => {
      for (const move of floats) move(time, amplitude)
      upload(masonry.instanceMatrix, masonry.count)
    })
    animate = stream

    // Quit medallion, an upright basalt disc with a gold rim and a big gold Ø, one draw, facing the arrival.
    // The raycast reads userData.quit.
    const sign = texture(ctx => {
      ctx.fillStyle = '#101931'
      ctx.beginPath()
      ctx.arc(64, 64, 64, 0, 2 * Math.PI)
      ctx.fill()
      ctx.strokeStyle = '#ffcc69'
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.arc(64, 64, 58, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.lineWidth = 12
      ctx.beginPath()
      ctx.arc(64, 64, 34, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(32, 96)
      ctx.lineTo(96, 32)
      ctx.stroke()
    })
    const quit = new THREE.Mesh(new THREE.CircleGeometry(.3, 32), new THREE.MeshBasicMaterial({ map: sign }))
    quit.position.set(-.22, .65, 1.42)
    quit.rotation.y = -.44
    quit.userData.quit = true
    scene.add(quit)

    // Exit collapse, a pure function of progress (0..1): portals go dark then fall one after another
    // (0-.45), the water darkens and the jets stop (.45-.55), the monolith stone falls (.55-.75).
    const rest = new Float32Array(portals.reduce((n, p) => n + p.end - p.start + 1, 0))
    let taken = false
    const clamp = (x: number) => Math.min(1, Math.max(0, x))
    collapse = progress => {
      const data = masonry.instanceMatrix.array
      let n = 0
      // Resting heights include the last drift, captured once, so nothing jumps.
      if (!taken) {
        taken = true
        for (const { door, start, end } of portals) {
          rest[n++] = door.position.y
          for (let k = start; k < end; k++) rest[n++] = data[k * 16 + 13]
        }
        n = 0
      }
      for (let i = 0; i < portals.length; i++) {
        const { door, start, end } = portals[i]
        const t = progress - i * .05
        const drop = clamp((t - .07) / .13)
        const dy = -80 * drop * drop
        ;(door.material as THREE.MeshBasicMaterial).color.setScalar(1 - clamp(t / .07))
        door.position.y = rest[n++] + dy
        for (let k = start; k < end; k++) data[k * 16 + 13] = rest[n++] + dy
      }
      const dim = clamp((progress - .45) / .1)
      for (const pool of pools) pool.color.setScalar(1 - .85 * dim)
      stream.collapse(dim, clamp((progress - .55) / .2))
      upload(masonry.instanceMatrix, masonry.count)
    }
  }

  // Shift only the gallery batch during a lift ride. The slab stays under the camera.
  const slab = new THREE.InstancedMesh(masonry.geometry, masonry.material, 80)
  slab.visible = false
  if (!lobby) scene.add(slab)
  function shaft(geo: bigint, lift: boolean) {
    const digit = Number(level(geo))
    const bottom = -Math.min(3, digit)
    const top = Math.min(3, 15 - digit)
    for (let i = 0; i < 6; i++) {
      pivot.rotation.y = -i * turn
      pivot.updateMatrix()
      for (let row = bottom; row <= top; row++) {
        const y = row * 8
        box(0, y + 4, -8.55, 10, 8, .9, shadow)
        box(0, y - .25, -7.52, 9.5, .5, 1.6, stone)
        box(0, y - .12, -6.68, 8, .09, .12, gold)
        if (row === 0 && i === 3) {
          arch(true)
          continue
        }
        for (const x of [-3, 0, 3]) {
          box(x, y + 2.4, -8, 2.3, 4.8, .22, stone)
          box(x, y + 2, -7.82, 1.6, 4, .18, shadow)
          for (const side of [-1, 1]) box(x + side * .53, y + 3.2, -7.68, .29, 1.28, .15, 0xffe39c)
          box(x, y + 1.8, -6.99, .32, 4.8, .38, stone)
          for (const side of [-1, 1]) box(x + side * .74, y + 4.92, -7, 2, .28, .4, stone, side * .68)
        }
        box(0, y + 1.1, -6.8, 8.6, .12, .14, gold)
      }
    }
    pivot.rotation.y = 0
    pivot.updateMatrix()
    if (!lift) {
      for (let row = bottom; row <= top; row++) {
        const y = row * 8
        box(0, y - .21, 5.85, 7.6, .42, 4.3, stone)
        if (row === top) break
        box(0, y + 3.8, -4.7, 7.4, .4, 2.2, stone)
        for (let j = 0; j < 20; j++) {
          const z = 3.6 - j * .38
          for (const side of [-1, 1]) {
            const h = y + 4 + side * (3.9 - j * .2)
            box(side * 2.5, h, z, 2.28, .12, .34, j % 5 ? stone : gold)
          }
        }
      }
      return
    }
    const start = count
    box(0, -.26, 4.8, 7.6, .5, 6.4, shadow)
    box(0, -.06, 4.8, 7.62, .08, 6.42, gold)
    box(0, -.01, 4.8, 7.4, .04, 6.22, stone)
    for (const sign of [-1, 1]) {
      box(sign * 1.04, .025, 3.95, .055, .025, 4.4, gold)
      box(sign * 1.19, .025, 3.95, .055, .025, 4.4, shadow)
      box(sign * 2.15, .85, 2, 1.1, 1.7, .45, shadow)
      box(sign * 2.15, 1.73, 2, 1.18, .1, .52, gold)
      for (const [a, b, c, d] of strokes(sign < 0 ? 16 : digit)) {
        const dx = (c - a) * .31, dy = (d - b) * .29
        box(sign * 2.15 + (a + c) * .155, .86 + (b + d) * .145, 2.24,
          Math.hypot(dx, dy) + .05, .06, .04, gold, Math.atan2(dy, dx))
      }
    }
    box(0, .025, 3.79, 2.08, .025, .055, gold)
    box(0, .025, 1.75, 2.08, .025, .055, gold)
    // Rotate the inscription plane onto the deck.
    pivot.rotation.x = -Math.PI / 2
    pivot.updateMatrix()
    for (const [a, b, c, d] of strokes(digit)) {
      const dx = (c - a) * .42, dy = (d - b) * .38
      box((a + c) * .21, -2.72 + (b + d) * .19, .02,
        Math.hypot(dx, dy) + .08, .11, .03, gold, Math.atan2(dy, dx))
    }
    pivot.rotation.x = 0
    return start
  }

  // Multiple arrivals can precede one render. Only the last active prefix matters.
  function upload(attribute: THREE.InstancedBufferAttribute, count: number) {
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0, count * attribute.itemSize)
    attribute.needsUpdate = true
  }

  function publish(mesh: THREE.InstancedMesh, start: number, end: number) {
    mesh.count = end - start
    if (!mesh.instanceColor) mesh.setColorAt(0, tint)
    mesh.instanceMatrix.array.set(draft.instanceMatrix.array.subarray(start * 16, end * 16))
    mesh.instanceColor!.array.set(draft.instanceColor!.array.subarray(start * 3, end * 3))
    upload(mesh.instanceMatrix, mesh.count)
    upload(mesh.instanceColor!, mesh.count)
    mesh.computeBoundingSphere()
  }

  let shelves: number[] = [], nextShelves: number[] = []
  function configure(geo: bigint, zone?: string) {
    const { mood, motif, variant } = libraryStyle(geo)
    const palette = palettes[mood]
    stone = palette.stone
    shadow = palette.shadow
    gold = palette.trim
    count = 0
    pivot.rotation.set(0, 0, 0)
    nextShelves.length = 0
    const paths = exits(geo, zone)
    const atrium = zone === 'Atrium'
    const corridor = zone?.startsWith('Couloir')
    const vertical = zone === 'Escalier' || zone === 'Ascenseur'
    const slabStart = vertical ? shaft(geo, zone === 'Ascenseur') : undefined
    const height = atrium ? 14 : corridor ? 5 : 7 + (variant >>> 28) * .085
    if (corridor) {
      pivot.rotation.y = 0
      pivot.updateMatrix()
      for (const side of [-1, 1]) {
        box(side * 3.2, 2.5, 0, .4, 5, 16, shadow)
        for (let z = -6; z <= 6; z += 3) {
          box(side * 2.9, 2.5, z, .32, 5, .45, stone)
          box(side * 2.9, 3.4, z, .4, .18, .54, gold)
          box(side * 1.65, 4.65, z, 3.3, .32, .45, stone)
        }
        box(side * 1.4, .012, 0, .07, .02, 16, gold)
      }
      box(0, 5, 0, 6, .25, 16, shadow)
    }
    for (let i = 0; !vertical && i < 6; i++) {
      pivot.rotation.y = -i * turn
      pivot.updateMatrix()
      const passage = paths.has(i)
      box(0, height / 2, -8.25, 9.3, height, .5, stone)
      box(0, .16, -7.92, 9.2, .32, .16, shadow)
      box(0, height - .35, -7.88, 9.2, .5, .45, shadow)
      box(0, height - .56, -7.64, 9.2, .055, .05, gold)
      for (let y = height; y < height + 16; y += 4) {
        box(0, y + 2, -9, 10.5, 4, .2, shadow)
        box(0, y, -8, 9.3, .4, 2, stone)
        for (let j = -4; j <= 4; j++) {
          if (mood === 'ruin' && (j + i + variant + Math.floor(y)) % 3 === 0) continue
          box(j, y + .55, -7.65, .075, 1, .075, stone)
          if (j % 2 === 0) box(j, y + 2, -8, .47, 4, .6, stone)
        }
        box(0, y + 1, -7.65, 9, .1, .12, stone)
      }
      for (const side of [-1, 1]) {
        box(side * 4.2, height / 2, -7.93, .64, height, .43, shadow)
        box(side * 4.2, height / 2, -7.75, .4, height, .28, stone)
        for (let j = 0; j < 3; j++) {
          const y = 1 + j * 2 + ((variant >>> (i * 4)) % 5) * .16
          box(side * 4.2, y, -7.7, .56, .13, .5, gold)
        }
      }
      if (zone) {
        for (const side of [-1, 1]) {
          box(side * 3.3, height / 2, -7.62, .55, height, .5, stone)
          box(side * 3.3, 4.8, -7.62, .7, .24, .65, gold)
          if (atrium) {
            for (let y = 6; y < height; y += 3) {
              box(side * 1.4, y, -7.62, 2.8, .26, .68, stone)
              box(side * 1.4, y + 1.2, -7.9, 1.5, 2, .24, shadow)
            }
          }
        }
        if (!passage) {
          box(0, 2.6, -7.9, 4, 5, .3, shadow)
          for (let j = 0; j < 4; j++) box(j % 2 - .5, 2 + (j >> 1), -7.68, .47, .47, .16, gold)
        }
      }
      if (atrium) {
        box(0, .018, -2.35, 2.75, .02, .09, gold)
        box(0, .018, -2, 2.32, .02, .07, stone)
        for (const x of [-1.35, 1.35]) box(x, .018, -5.15, .06, .02, 5.6, gold)
      }
      if (passage) {
        arch(true)
        continue
      }
      if (zone) continue
      // ::1 has no partner on side 2: a plain sealed wall, no shelves (keeps 640 books).
      if (geo === 1n && i === 2) {
        box(0, height / 2, -7.93, 7.8, height - .4, .16, shadow)
        continue
      }
      const pitch = (height - 1.1) / 5
      box(0, height / 2, -7.93, 7.8, height - .4, .16, shadow)
      for (let row = 0; row <= 5; row++) {
        const base = .35 + row * pitch
        box(0, base, -7.7, 7.8, .14, .4, palette.wood)
        if (row === 5) break
        nextShelves.push(count)
        for (let col = 0; col < 32; col++) {
          const index = (col * 41 + row * 37 + i * 13 + (variant >>> (i * 3 + row))) % 104
          const h = pitch - .4 + index % 7 * .04
          const x = (col - 15.5) * .24
          const z = -7.7 - index % 4 * .015
          box(x, base + .07 + h / 2, z, .21, h, .3, palette.books[index % palette.books.length])
          box(x, base + h - .12, z + .16, .17, .08, .025, gold)
        }
      }
      // Edge ornaments stay outside the shelf span (|x| > 3.83) so no book is hidden.
      for (const side of [-1, 1]) {
        const x = side * 4.05
        if (motif === 'arcade') {
          for (let j = 0; j < 5; j++) {
            const a = j * Math.PI / 10
            box(side * (4.3 + .25 * Math.cos(a)), height - 2 + 1.2 * Math.sin(a), -7.62, .24, .42, .22, palette.wood, side * a)
          }
        } else if (motif === 'spire') {
          box(x, height / 2, -7.7, .24, height, .24, gold)
          box(side * 4.15, height - .7, -7.65, .4, .4, .3, gold, Math.PI / 4)
        } else {
          box(x, height / 2, -7.7, .3, height, .25, stone)
          box(side * 4.22, height - 1, -7.62, .7, .34, .23, gold)
        }
      }
    }
    if (slabStart !== undefined) publish(slab, slabStart, count)
    publish(masonry, 0, slabStart ?? count)
    const previous = shelves
    shelves = nextShelves
    nextShelves = previous
    slab.visible = slabStart !== undefined
    slab.layers.set(slab.visible ? 0 : 1)
    floor.visible = !vertical
    floor.layers.set(vertical ? 1 : 0)
    fog.near = vertical ? 7 : 12
    fog.far = vertical ? 24 : 31
    masonry.position.y = 0
    sun.color.setHex(palette.light)
    sky.color.setHex(palette.light)
    floor.material.color.setHex(palette.light)
    fog.color.setHex(palette.mist)
    scene.background = fog.color
  }

  masonry.count = count
  scene.add(masonry)
  function bookAt(hit: THREE.Intersection) {
    if (hit.object !== masonry || hit.instanceId === undefined) return
    const id = hit.instanceId
    const row = shelves.findIndex(start => id >= start && id < start + 64)
    // Each spine and its gold trim share one book number.
    if (row >= 0) return row * 32 + Math.floor((id - shelves[row]) / 2) + 1
  }
  return { scene, configure, animate, collapse, bookAt, masonry, slab }
}

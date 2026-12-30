import * as THREE from 'three'

// Pose parts. Each voxel follows one part; the two forearms stretch from a fixed elbow to their glove.
const BODY = 0, HEAD = 1, QUILL = 2, BOOK = 3, HOLD = 4, PEN_ARM = 5, HOLD_ARM = 6

export type Anchor = 'nib' | 'page' | 'book' | 'hold' | 'eyes'
export interface Keeper {
  mesh: THREE.InstancedMesh
  /** Steps the pose toward the visitor's state. True when the instances moved and need a draw. */
  update(now: number, near: boolean, talking: boolean, motion: string): boolean
  /** A pose landmark in the keeper's own voxel space. */
  anchor(name: Anchor, out: THREE.Vector3): THREE.Vector3
}

const smooth = (t: number) => t * t * (3 - 2 * t)
const toward = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step)

// One draw, posed per instance. The origin is the seat on the basin rim.
export function guardian(scene: THREE.Scene): Keeper {
  const ivory = 0xf6ecd4, fold = 0xdfd0ac, turq = 0x2bbfb3, teal = 0x13857d, shade = 0x0d5f5a, deep = 0x1b2456, trim = 0xffc04a, dot = 0xffdc4e, face = 0x050508
  const vest = 0x7c1f2f, cream = 0xf2e7cc, glove = 0x111118, boot = 0x16121a, cover = 0x0f4a4c, vein = 0xb9781c
  // Center, dimensions in voxels, color, then optional X and Z tilt. Positive Z faces the visitor.
  const blocks: number[][] = [], parts: number[] = []
  let part = BODY
  const add = (...b: number[]) => { blocks.push(b); parts.push(part) }
  const pair = (x: number, ...b: number[]) => { add(x, ...b); add(-x, ...b) }

  // Seated, navy legs hanging over the rim, short shins and boots so the feet swing clear of the floor.
  // The visitor's left foot is tucked back a little; the ivory stole over each knee follows its leg.
  const old = 0xd29a34, sash = 0x1fa89c
  for (const side of [1, -1]) {
    const x = 2.2 * side, z = side < 0 ? -.6 : 0
    add(x, 1.5, 3.5, 3.6, 3, 7, deep)
    add(x, -3.75, 6.6 + z, 3.4, 7.5, 3.4, deep)
    add(x, -8.3, 7.05 + z, 3.8, 1.6, 3.9, boot)
    add(x, -7.9, 9.05 + z, 1.6, .8, .3, trim)
    // Ivory stole with antique gold edges and cross. Tiny size nudges keep faces off shared planes.
    add(x, 3.24, 3.8, 3.8, .52, 7.6, ivory)
    add(x, -.95, 8.75 + z, 3.8, 8.9, .5, ivory)
    add(x, -5.7, 8.8 + z, 3.9, .9, .6, old)
    add(x - 1.75, -.95, 8.8 + z, .5, 8.94, .55, old)
    add(x + 1.75, -.95, 8.8 + z, .5, 8.94, .55, old)
    add(x, -2.9, 9.05 + z, .7, 2.4, .2, old)
    add(x, -2.9, 9.05 + z, 2.2, .7, .22, old)
  }
  // Turquoise sash over the right knee.
  add(4.8, 3.4, 5.6, 1.8, .5, 4.4, sash)
  add(4.8, -.35, 7.9, 1.84, 7.5, .5, sash)
  add(4.8, -4.4, 7.95, 1.9, .8, .6, old)

  // Burgundy waistcoat over cream shirt, gold buttons, pocket watch on a chain.
  add(0, 7, .5, 8, 9, 5, vest)
  add(0, 11.4, .5, 8.4, 1.2, 5.2, cream)
  add(0, 10.6, 3.1, 1.6, 2, .3, 0x4c0f1a)
  for (const y of [8.6, 6.6, 4.6]) add(0, y, 3.1, .9, .9, .3, trim)
  add(1.9, 6.9, 3.1, 2.6, .5, .3, trim)
  add(3.1, 5.4, 3.2, 1.9, 1.9, .5, trim)
  add(3.1, 5.4, 3.5, 1, 1, .2, cream)

  // Turquoise cape draped in steps, teal shadows: rounded shoulders, widening back, side folds
  // falling past the rim, gold edge stepping down each side and along the hem.
  add(0, 9.6, -2.6, 11, 5, 1.6, turq)
  add(0, 5.6, -2.8, 12.4, 3, 1.6, teal)
  add(0, 2.9, -3, 13.6, 2.4, 1.6, turq)
  add(0, .2, -3.1, 14.4, 3, 1.6, teal)
  add(0, -1.6, -3.1, 14.8, .6, 1.8, trim)
  pair(4.2, 11.2, .4, 3.2, 1.8, 6, turq)
  pair(5.2, 9.6, .2, 2.4, 1.6, 5.6, teal)
  pair(5.2, 8.7, .2, 2.6, .5, 5.8, trim)
  pair(2.8, 11.1, 3.45, .6, 2, .3, trim)
  pair(4.1, 9.7, 3.05, .6, 1.8, .3, trim)
  pair(6.3, 6.6, -1, 1.2, 4, 3.4, turq)
  pair(6.9, 3.4, -1.4, 1.2, 3, 3, teal)
  pair(7.3, .6, -1.6, 1.2, 3, 2.8, turq)
  pair(7.6, -1.4, -1.8, 1.2, 1.6, 2.6, shade)
  // Inner shadow behind each side fold, then the gold edge down the front of the drape.
  pair(5.9, 3, -2.2, .8, 8, 1.4, shade)
  pair(6.65, 6.6, .75, .5, 4, .2, trim)
  pair(7.25, 3.4, .15, .5, 3, .2, trim)
  pair(7.65, .6, -.15, .5, 3, .2, trim)
  pair(7.95, -1.4, -.45, .5, 1.6, .2, trim)
  pair(6.3, 4.4, -1, 1.3, .5, 3.5, trim)
  pair(6.9, 1.8, -1.4, 1.3, .5, 3.1, trim)
  pair(7.6, -2.3, -1.8, 1.3, .5, 2.7, trim)

  // Upper sleeves stay put; each forearm reaches from its elbow to its glove.
  add(5.4, 7.6, 1.6, 2.6, 5, 3.4, ivory)
  add(-5.6, 8.4, 1.4, 2.6, 4, 3.6, ivory)
  part = HOLD_ARM
  const holdArm = blocks.length
  add(4.8, 5.6, 4.6, 2.6, 2.4, 4.4, ivory)
  part = PEN_ARM
  const penArm = blocks.length
  add(-6, 9.6, 4.2, 2.6, 2.4, 4, ivory)

  // Viewer right: the black glove that holds the book, modelled at its origin.
  part = HOLD
  add(0, 0, 0, 2.6, 2.4, 2.2, glove)

  // Viewer left: black glove gripping a large stepped golden quill rising up and out.
  part = QUILL
  add(-6.4, 10.4, 6.6, 2.6, 2.6, 2.4, glove)
  add(-5.6, 8.6, 7.4, .5, 3, .5, vein)
  const vane = [1.4, 2.2, 2.8, 3.2, 3.4, 3.2, 2.8, 2.2, 1.4]
  vane.forEach((w, i) => {
    const x = -7 - i * .8, y = 12.4 + i * 1.3
    add(x, y, 6.6, w, 1.5, .8, i % 2 ? dot : trim)
    add(x + .2, y, 7.05, .5, 1.5, .2, vein)
  })

  // Open deep teal book around its own center: cover and :: at +Z, cream pages behind it.
  part = BOOK
  add(0, 0, 0, 9.4, 6, .6, cover)
  add(0, 0, .32, .7, 6, .2, old)
  for (const x of [-2.4, 2.4]) add(x, .5, -1, 4.2, 5.8, 1.4, cream)
  for (const [x, y] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) add(2.4 + x!, y!, .4, .9, .9, .2, trim)

  // Ivory hood with gold-rimmed pointed opening, pitch black face, four gold eyes.
  part = HEAD
  add(0, 17, .5, 10, 9, 6, ivory)
  // Opening narrows in steps to a peak. The gold rim follows it, chin corners left open to round it.
  add(0, 15.75, 3.55, 6.4, 5.7, .2, face)
  add(0, 19.2, 3.55, 4.8, 1.2, .2, face)
  add(0, 20.2, 3.55, 3, .8, .2, face)
  pair(3.6, 16.1, 3.6, .8, 5.6, .3, trim)
  pair(2.8, 19.4, 3.6, .8, 1.6, .3, trim)
  pair(1.9, 20.3, 3.6, .8, 1, .3, trim)
  add(0, 21, 3.6, 3, .8, .3, trim)
  add(0, 12.9, 3.6, 6.4, .8, .3, trim)
  pair(.95, 17, 3.7, 1.1, 1.1, .2, dot)
  pair(.95, 15.2, 3.7, 1.1, 1.1, .2, dot)

  // Stepped peak folding back and over to the visitor's right, alternating fold shades.
  add(0, 22.5, -.2, 8, 2, 5, ivory)
  add(.4, 24.3, -1, 6, 1.8, 3.8, fold)
  add(1, 25.9, -1.8, 4, 1.6, 2.8, ivory)
  add(2.4, 27.2, -2.4, 3, 1.4, 2.2, fold)
  add(4.2, 27, -2.8, 2, 1.4, 1.8, ivory)
  add(5.4, 26.2, -3, 1.4, 1.4, 1.4, fold)

  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), blocks.length)
  const base = blocks.map(() => new THREE.Matrix4())
  const turn = new THREE.Quaternion(), tilt = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3()
  const tint = new THREE.Color()
  blocks.forEach(([x, y, z, w, h, d, color, rx = 0, rz = 0], i) => {
    base[i]!.compose(at.set(x!, y!, z!), turn.setFromEuler(tilt.set(rx, 0, rz)), size.set(w!, h!, d!))
    mesh.setColorAt(i, tint.setHex(color!))
  })

  // Key poses, in voxels. Writing: the book lies open on the lap, pages tilted up toward the hood.
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
  const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1)
  const writeAt = v(.2, 5.4, 6.2), writeTurn = new THREE.Quaternion().setFromAxisAngle(X, 1.1)
  // Offering: forward and up, turned around so the open pages face the visitor, right side up.
  const offerAt = v(.6, 6.1, 11)
  const offerTurn = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(X, .39))
  const onWrite = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(writeTurn).add(writeAt)
  // The right page (from the hood's side) takes the ink; the other glove pins the left page.
  const page = onWrite(-2.4, .5, -1.7), normal = v(0, 0, -1).applyQuaternion(writeTurn), down = v(0, -1, 0).applyQuaternion(writeTurn)
  const holdWrite = onWrite(2.6, -1.2, -1.7).addScaledVector(normal, 1.1)
  const holdOffer = v(0, -1.4, 1.5).applyQuaternion(offerTurn).add(offerAt)
  // Looking up, the quill hand rises clear of the page and draws back a little.
  const nibRest = v(-5.6, 7.1, 7.4), paused = v(-.4, 1.6, -.6), eyesRest = v(0, 16.1, 3.7), neck = v(0, 12.4, -.5)
  const elbows = [v(5.1, 6.4, 2.6), v(-5.8, 9.4, 2.4)], gloves = [v(), v(-6.4, 10.4, 6.6)]
  const arms = [holdArm, penArm], reach = 1.1

  const frames = [BODY, HEAD, QUILL, BOOK, HOLD].map(() => new THREE.Matrix4())
  const pen = v(), hold = v(), bookAt = v(), bookTurn = new THREE.Quaternion(), headTurn = new THREE.Quaternion()
  const one = v(1, 1, 1), dir = v(), matrix = new THREE.Matrix4()

  let look = 0, offer = 0, clock = 0, stroke = 0, last = -1
  // The pose last written to the instances. Any change of motion setting redraws once.
  const shown = { look: 0, offer: 0, stroke: 0, motion: '' }

  function pose(amp: number, speed: number) {
    const l = smooth(look), o = smooth(offer), write = 1 - l
    // Handwriting: a slow drift along the line, letter loops, the nib lifting between words.
    const u = stroke * speed * 2 * Math.PI
    const across = amp * (1.2 * Math.sin(u / 5) + .35 * Math.sin(u))
    const along = amp * .3 * Math.cos(u)
    const lift = .15 + amp * .25 * Math.max(0, Math.sin(u / 2.5))
    pen.copy(page).addScaledVector(normal, lift).addScaledVector(X, across).addScaledVector(down, along)
      .sub(nibRest).multiplyScalar(write).addScaledVector(paused, l)
    frames[QUILL]!.makeTranslation(pen.x, pen.y, pen.z)

    bookAt.lerpVectors(writeAt, offerAt, o)
    bookTurn.slerpQuaternions(writeTurn, offerTurn, o)
    frames[BOOK]!.compose(bookAt, bookTurn, one)
    hold.lerpVectors(holdWrite, holdOffer, o)
    frames[HOLD]!.makeTranslation(hold.x, hold.y, hold.z)
    gloves[0]!.copy(hold)

    // Hood bowed over the page, raised to the visitor, lowered a little toward the offered book.
    // It keeps a slight tilt, a touch more while listening.
    headTurn.setFromEuler(tilt.set(.28 * write - .08 * l + .14 * o, amp * .08 * Math.sin(u / 5) * write, .08 + .05 * l * (1 - o)))
    frames[HEAD]!.compose(at.copy(neck).sub(dir.copy(neck).applyQuaternion(headTurn)), headTurn, one)

    for (let i = 0; i < base.length; i++) mesh.setMatrixAt(i, matrix.multiplyMatrices(frames[parts[i]! <= HOLD ? parts[i]! : BODY]!, base[i]!))
    for (let k = 0; k < 2; k++) {
      const i = arms[k]!, elbow = elbows[k]!, glove = k ? at.copy(gloves[1]!).add(pen) : gloves[0]!
      dir.subVectors(glove, elbow)
      const length = Math.max(.5, dir.length() - reach)
      dir.normalize()
      turn.setFromUnitVectors(Z, dir)
      at.copy(elbow).addScaledVector(dir, length / 2)
      mesh.setMatrixAt(i, matrix.compose(at, turn, size.set(blocks[i]![3]!, blocks[i]![4]!, length)))
    }
    mesh.instanceMatrix.needsUpdate = true
    // Picking and frustum culling read these bounds; keep them on the posed instances.
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  }

  function update(now: number, near: boolean, talking: boolean, motion: string) {
    const off = motion === 'off', soft = motion === 'soft'
    const dt = last < 0 ? 0 : Math.min(.1, Math.max(0, now - last) / 1000)
    last = now
    const lookTo = near ? 1 : 0, offerTo = near && talking ? 1 : 0
    if (off) {
      look = lookTo
      offer = offerTo
      clock = stroke = 0
    } else {
      const step = dt / (soft ? .9 : .6)
      look = toward(look, lookTo, step)
      offer = toward(offer, offerTo, step)
      // The quill moves in 10 Hz steps, the lobby's redraw cap, and stops once the hood is up.
      if (look < 1) {
        clock += dt
        stroke = Math.floor(clock * 10) / 10
      }
    }
    if (shown.look === look && shown.offer === offer && shown.stroke === stroke && shown.motion === motion) return false
    shown.look = look
    shown.offer = offer
    shown.stroke = stroke
    shown.motion = motion
    pose(off ? 0 : soft ? .55 : 1, soft ? .8 : 1.2)
    return true
  }

  function anchor(name: Anchor, out: THREE.Vector3) {
    if (name === 'nib') return out.copy(nibRest).applyMatrix4(frames[QUILL]!)
    if (name === 'page') return out.copy(page)
    if (name === 'hold') return out.copy(hold)
    if (name === 'eyes') return out.copy(eyesRest).applyMatrix4(frames[HEAD]!)
    return out.copy(bookAt)
  }

  pose(0, 1)
  mesh.position.set(-.95, .33, .66)
  mesh.rotation.y = -.5
  mesh.scale.setScalar(.028)
  scene.add(mesh)
  return { mesh, update, anchor }
}

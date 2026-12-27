import * as THREE from 'three'
import { exits, destination } from './circulation.ts'
import { hexAddress, type Pose } from './geo.ts'
import { t } from './i18n.ts'

// atlas.css is imported by main (node tests cannot import CSS).
export type Marker = { geo: bigint, zone?: string, color: string }

// Board footprint, for the integrator's collisions: two panels face to face at x = ±2, floor to 2.7 m.
export const boardSize = { width: 2.4, height: 2.7, depth: .3, y: 1.35, x: 2 }

export const groupPalette = ['blue', 'green', 'red', 'orange', 'violet', 'white'] as const
export const groupHex: Record<string, string> = {
  blue: '#4d8dff', green: '#4fd36b', red: '#e5484d', orange: '#ff9a3c', violet: '#a66bff', white: '#f2f2f2'
}

// Same group, same order; after six members the cycle repeats.
export function groupColors(group: string, count: number) {
  let h = 2166136261
  for (const c of group) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const random = () => {
    h = (h + 0x6d2b79f5) | 0
    let x = Math.imul(h ^ (h >>> 15), 1 | h)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
  const order = [...groupPalette]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]]
  }
  return Array.from({ length: count }, (_, i) => order[i % order.length])
}

const base = (geo: bigint) => (geo & ~15n) || 1n
const keyOf = ({ geo, zone }: Pose) => zone ?? (geo & 15n).toString(16)

// The graph is read from exits(), never duplicated here.
export function crawl(floorGeo: bigint) {
  const floor = base(floorGeo)
  const nodes = new Map<string, Pose>()
  const edges = new Set<string>()
  const queue: Pose[] = [{ geo: floor, zone: 'Atrium', x: 0, z: 0, yaw: 0, pitch: 0 }]
  nodes.set('Atrium', queue[0])
  for (const pose of queue) {
    for (const exit of exits(pose.geo, pose.zone).values()) {
      const next = destination(pose.geo, exit)
      const key = keyOf(next)
      const [a, b] = [keyOf(pose), key].sort()
      edges.add(a + '|' + b)
      if (!nodes.has(key)) { nodes.set(key, next); queue.push(next) }
    }
  }
  return { nodes, edges: [...edges].map(edge => edge.split('|') as [string, string]) }
}

export function roomLabel(geo: bigint) {
  return t('mRoom') + ' ' + (geo & 15n).toString(16).toUpperCase()
}

// Layout stays in 256 x 192 logical units; canvases are S times denser so type and strokes stay crisp.
export const W = 256, H = 192, S = 4
const CX = 128, CY = 106, U = 24
const fit = (ctx: CanvasRenderingContext2D) => ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0)

// CSS columns for the top-left, top-right, bottom-left and bottom-right screen points.
export function planMatrix(points: readonly { x: number, y: number }[], out = new Array<number>(16)) {
  const a = points[0], b = points[1], c = points[2], d = points[3]
  const bx = b.x - d.x, by = b.y - d.y, cx = c.x - d.x, cy = c.y - d.y
  const dx = a.x - b.x - cx, dy = a.y - b.y - cy
  const det = bx * cy - by * cx
  const g = (dx * cy - dy * cx) / det
  const h = (bx * dy - by * dx) / det
  out[0] = (b.x * (1 + g) - a.x) / W
  out[1] = (b.y * (1 + g) - a.y) / W
  out[3] = g / W
  out[4] = (c.x * (1 + h) - a.x) / H
  out[5] = (c.y * (1 + h) - a.y) / H
  out[7] = h / H
  out[12] = a.x
  out[13] = a.y
  out[2] = out[6] = out[8] = out[9] = out[11] = out[14] = 0
  out[10] = out[15] = 1
  return out
}

const wings = ['A', 'B', 'C', 'D']
const axes = [[0, -1], [1, 0], [0, 1], [-1, 0]]

// shortcut: unknown places are not drawn (still listed in the local view); add them here if circulation grows.
export function position(key: string): [number, number] | undefined {
  const P = (x: number, y: number): [number, number] => [Math.round(x), Math.round(y)] // integer pixels only
  if (key === 'Atrium') return P(CX, CY)
  if (key === 'Escalier') return P(CX + .7 * U, CY + .7 * U)
  if (key === 'Ascenseur') return P(CX - .7 * U, CY - .7 * U)
  const m = /^(Couloir|Carrefour) ([A-D])$/.exec(key)
  if (m) {
    const [dx, dz] = axes[wings.indexOf(m[2])]
    const d = m[1] === 'Couloir' ? 1 : 2
    return P(CX + dx * d * U, CY + dz * d * U)
  }
  if (/^[0-9a-f]$/.test(key)) {
    const n = parseInt(key, 16)
    const [dx, dz] = axes[n >> 2]
    const side = ((n & 3) - 1.5) * U
    return P(CX + dx * 3 * U + dz * side, CY + dz * 3 * U + dx * side)
  }
}

export const radius = (key: string) => key === 'Atrium' ? 13 : key.length === 1 ? 10 : key.startsWith('Couloir') ? 7 : key.startsWith('Carrefour') ? 8 : 6

// 7 hex = planet, 8 hex = continent down to floor; the room digit is left out.
const floorParts = (geo: bigint): [string, string] => {
  const a = hexAddress(base(geo)).toUpperCase()
  return [a.slice(0, 7), a.slice(7, 15)]
}

const icons: Record<string, string[]> = {
  Escalier: ['0000011', '0000111', '0001110', '0011100', '0111000', '1110000', '1100000'],
  Ascenseur: ['0010100', '0111110', '1000001', '1010101', '1000001', '1111111', '0000000']
}

function label(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, color: string, family = 'system-ui, sans-serif') {
  ctx.font = `700 ${px}px ${family}`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(s, x, y + px * .06) // capitals sit slightly high on the middle baseline
}

// Room digit, wing letter or pictogram, centred on the node.
function glyph(ctx: CanvasRenderingContext2D, key: string, p: [number, number], color: string) {
  if (key.length === 1) label(ctx, key.toUpperCase(), p[0], p[1], 12, color)
  else if (/^(Couloir|Carrefour) /.test(key)) label(ctx, key.slice(-1), p[0], p[1], key.startsWith('Couloir') ? 10 : 11, color)
  else if (icons[key]) icons[key].forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '1') { ctx.fillStyle = color; ctx.fillRect(p[0] - 3 + x, p[1] - 3 + y, 1, 1) }
  }))
}

function hex(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, lip: string, edge: string) {
  const path = (rr: number, dx = 0, dy = 0) => {
    ctx.beginPath()
    for (let i = 0; i < 6; i++) ctx[i ? 'lineTo' : 'moveTo'](Math.round(x + dx + rr * Math.cos(i * Math.PI / 3)), Math.round(y + dy + rr * Math.sin(i * Math.PI / 3)))
    ctx.closePath()
  }
  ctx.lineWidth = 2
  path(r, 1, 1); ctx.strokeStyle = lip; ctx.stroke()
  path(r); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.stroke()
}

export function draw(ctx: CanvasRenderingContext2D, pose: Pose, markers: Marker[]) {
  fit(ctx)
  ctx.fillStyle = '#1b1d21'
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) { // fixed speckle, no randomness between draws
    ctx.fillStyle = i % 2 ? '#212429' : '#17191c'
    ctx.fillRect((i * 97) % W, (i * 53) % H, 2, 1)
  }
  ctx.strokeStyle = '#2f333a'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4)
  if (pose.geo === 0n && !pose.zone) return
  const floor = base(pose.geo)
  const { nodes, edges } = crawl(floor)
  // Header: PLANET (7) · CONTINENT..FLOOR (8), room digit omitted.
  label(ctx, floorParts(floor).join(' · '), CX, 13, 13, '#ffd58a', 'ui-monospace, monospace')
  const at = (key: string) => position(key)
  for (const [a, b] of edges) {
    const p = at(a), q = at(b)
    if (!p || !q) continue
    // Even widths on integer coordinates stay crisp: dark groove, then a light stone floor.
    for (const [o, color, w] of [[1, '#08090b', 6], [0, '#9aa1ad', 4]] as const) {
      ctx.strokeStyle = color; ctx.lineWidth = w
      ctx.beginPath(); ctx.moveTo(p[0] + o, p[1] + o); ctx.lineTo(q[0] + o, q[1] + o); ctx.stroke()
    }
  }
  for (const key of nodes.keys()) {
    const p = at(key)
    if (!p) continue
    hex(ctx, p[0], p[1], radius(key), '#3b4048', '#08090b', '#b4bbc7')
    glyph(ctx, key, p, '#f4f6f8')
  }
  // Group markers: one 3-wide block of 4px swatches per place, so members sharing a place keep distinct hues.
  const blocks = new Map<string, Marker[]>()
  for (const m of markers) {
    if (m.geo >> 4n !== floor >> 4n) continue
    const key = keyOf({ ...pose, geo: m.geo, zone: m.zone })
    blocks.set(key, [...(blocks.get(key) ?? []), m])
  }
  for (const [key, list] of blocks) {
    const p = at(key)
    if (!p) continue
    const r = radius(key), step = 6, cols = Math.min(3, list.length), rows = Math.ceil(list.length / 3)
    const w = cols * step - 2, h = rows * step - 2
    const n = /^[0-9a-f]$/.test(key) ? parseInt(key, 16) >> 2 : -1 // wing: 0 N, 1 E, 2 S, 3 W
    let bx = p[0] - Math.floor(w / 2), by = p[1] + r + 3 // below by default
    if (n === 1) { bx = p[0] + r + 3; by = p[1] - Math.floor(h / 2) }
    else if (n === 3) { bx = p[0] - r - 3 - w; by = p[1] - Math.floor(h / 2) }
    else if (n === 2 || by + h > H - 4) by = p[1] - r - 3 - h // bottom rooms: above, never off the canvas
    bx = Math.max(4, Math.min(W - 4 - w, bx)); by = Math.max(4, Math.min(H - 4 - h, by))
    for (const [i, m] of list.entries()) {
      const sx = bx + (i % 3) * step, sy = by + Math.floor(i / 3) * step
      ctx.fillStyle = '#08090b'; ctx.fillRect(sx - 1, sy - 1, 6, 6)
      ctx.fillStyle = groupHex[m.color] ?? m.color; ctx.fillRect(sx, sy, 4, 4)
    }
  }
  // Player: a glowing amber ring round the place plus a bright point on its top edge; the room number stays readable.
  const here = at(keyOf(pose))
  if (here) {
    const r = radius(keyOf(pose)) + 3
    hex(ctx, here[0], here[1], r, '#00000000', '#ffbf5b55', '#ffbf5b')
    const dy = here[1] - Math.round(r * .87)
    ctx.fillStyle = '#ffbf5b55'; ctx.fillRect(here[0] - 4, dy - 4, 9, 9)
    ctx.fillStyle = '#ffbf5b'; ctx.fillRect(here[0] - 2, dy - 2, 5, 5)
    ctx.fillStyle = '#fff1cf'; ctx.fillRect(here[0] - 1, dy - 1, 3, 3)
  }
}

function dot(ctx: CanvasRenderingContext2D, p: [number, number], key: string) {
  p = [p[0], p[1] - Math.round(radius(key) * LOCAL_SCALE * .87)] // top edge of the scaled node, so no glyph is covered
  ctx.fillStyle = '#ffbf5b66'; ctx.fillRect(p[0] - 3, p[1] - 3, 7, 7)
  ctx.fillStyle = '#ffbf5b'; ctx.fillRect(p[0] - 2, p[1] - 2, 5, 5)
  ctx.fillStyle = '#fff1cf'; ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2)
}

// Same glyphs as the map; each exit sits at the angle of its side (0 = north, clockwise).
function drawLocal(ctx: CanvasRenderingContext2D, pose: Pose) {
  fit(ctx)
  ctx.fillStyle = '#1b1d21'; ctx.fillRect(0, 0, W, H)
  ctx.strokeStyle = '#2f333a'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4)
  const centre: [number, number] = [CX, H / 2]
  const places = [...exits(pose.geo, pose.zone)].map(([side, exit]) => ({
    key: keyOf(destination(pose.geo, exit)),
    p: [CX + Math.sin(side * Math.PI / 3) * 62, H / 2 - Math.cos(side * Math.PI / 3) * 62] as [number, number]
  }))
  for (const { p } of places) {
    for (const [o, color] of [[1, '#4a4f58'], [0, '#0b0c0e']] as const) {
      ctx.strokeStyle = color; ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(centre[0] + o, centre[1] + o); ctx.lineTo(p[0] + o, p[1] + o); ctx.stroke()
    }
  }
  node(ctx, keyOf(pose), centre)
  for (const { key, p } of places) node(ctx, key, p)
  dot(ctx, centre, keyOf(pose))
}

const LOCAL_SCALE = 2

function node(ctx: CanvasRenderingContext2D, key: string, p: [number, number]) {
  ctx.save() // scale around the node centre: positions stay, node and glyph double
  ctx.translate(p[0], p[1]); ctx.scale(LOCAL_SCALE, LOCAL_SCALE); ctx.translate(-p[0], -p[1])
  hex(ctx, p[0], p[1], radius(key), '#2a2d33', '#555b66', '#08090b')
  glyph(ctx, key, p, '#d5dae2')
  ctx.restore()
}

export function setupAtlas(current: () => Pose, onLocal: () => void, zoneName: (zone: string) => string) {
  let markers: Marker[] = []
  const canvas = document.createElement('canvas')
  const wall = innerWidth <= 768 ? 2 : S // 4x is 3 MiB per copy (canvas + texture); small viewports keep 2x
  canvas.width = W * wall; canvas.height = H * wall
  const ctx = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  const { width, height, depth } = boardSize
  const geometry = new THREE.BoxGeometry(depth, height, width) // faces +x / -x carry the plan
  const stone = new THREE.MeshLambertMaterial({ color: 0x2b2e33 })
  const face = new THREE.MeshBasicMaterial({ map: texture, fog: false })
  const boards = [1, -1].map(side => {
    // The plan faces the centre: the +x panel shows its -x face, the -x panel its +x face.
    const mesh = new THREE.Mesh(geometry, side > 0 ? [stone, face, stone, stone, stone, stone] : [face, stone, stone, stone, stone, stone])
    mesh.position.set(side * boardSize.x, boardSize.y, 0)
    mesh.visible = false
    mesh.layers.set(1) // off the raycast layer until visible
    return mesh
  })
  const plans = document.createElement('div')
  plans.className = 'plans'
  plans.hidden = true
  plans.append(canvas)
  document.querySelector('canvas.world')!.after(plans)
  const inner = boardSize.x - depth / 2
  const points = Array.from({ length: 4 }, () => new THREE.Vector3())
  const matrix = new Array<number>(16)
  let boxWidth = 0, boxHeight = 0

  function placeFace(camera: THREE.Camera, side: number) {
    for (let i = 0; i < 4; i++) {
      // BoxGeometry increases U towards +Z on the -X face and -Z on the +X face.
      const p = points[i].set(side * inner, boardSize.y + (i < 2 ? height : -height) / 2,
        side * (i % 2 ? width : -width) / 2).project(camera)
      if (!(Math.abs(p.z) <= 1)) return false
      p.x = (1 + p.x) * boxWidth / 2
      p.y = (1 - p.y) * boxHeight / 2
    }
    canvas.style.transform = `matrix3d(${planMatrix(points, matrix).join(',')})`
    return true
  }

  const mapButton = document.querySelector<HTMLButtonElement>('#map')
  // Keyboard entry, right before #talk so Shift+Tab order is unchanged; Atrium only.
  const keyButton = document.createElement('button')
  keyButton.id = 'atlasKey'; keyButton.type = 'button'; keyButton.hidden = true
  keyButton.onclick = () => api.openFull()
  document.querySelector('#talk')?.before(keyButton)

  const local = document.createElement('dialog')
  const full = document.createElement('dialog')
  local.className = 'atlas'; full.className = 'atlas full'
  const bigCanvas = document.createElement('canvas')
  bigCanvas.width = W * 3; bigCanvas.height = H * 3 // the full dialog is at most 768 CSS px wide
  bigCanvas.setAttribute('role', 'img')
  const bigCtx = bigCanvas.getContext('2d')!
  const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, parent: HTMLElement, onclick?: () => void) => {
    const el = document.createElement(tag)
    if (onclick) el.onclick = onclick
    parent.append(el)
    return el
  }
  const title = mk('h2', local); title.id = 'atlasTitle'
  local.setAttribute('aria-labelledby', 'atlasTitle')
  const here = mk('p', local), floor = mk('p', local)
  const miniCanvas = mk('canvas', local)
  miniCanvas.width = W * 2; miniCanvas.height = H * 2 // the local dialog is at most 346 CSS px wide
  miniCanvas.setAttribute('role', 'img')
  const miniCtx = miniCanvas.getContext('2d')!
  const links = mk('p', local), list = mk('ul', local)
  const open = mk('button', local, () => api.openFull())
  const close = mk('button', local, () => local.close())
  const fullTitle = mk('h2', full); fullTitle.id = 'atlasFullTitle'
  full.setAttribute('aria-labelledby', 'atlasFullTitle')
  full.append(bigCanvas)
  const fullClose = mk('button', full, () => full.close())
  for (const b of [open, close, fullClose]) b.type = 'button'

  const name = (pose: Pose) => pose.zone ? zoneName(pose.zone) : roomLabel(pose.geo)
  function labels() {
    const pose = current()
    const address = floorParts(pose.geo).join(' · ')
    title.textContent = t('mLocal')
    fullTitle.textContent = t('mMap')
    here.textContent = t('mHere') + ' : ' + name(pose)
    floor.textContent = t('mFloor') + ' : ' + address
    links.textContent = t('mLinks')
    keyButton.textContent = t('mMap')
    drawLocal(miniCtx, pose)
    miniCanvas.setAttribute('aria-label', t('mLocal') + ' · ' + name(pose))
    open.textContent = t('mOpen')
    close.textContent = fullClose.textContent = t('mClose')
    bigCanvas.setAttribute('aria-label', [t('mMap'), address, t('mHere') + ' ' + name(pose)].join(' · '))
    list.replaceChildren(...[...exits(pose.geo, pose.zone).values()].map(exit => {
      const item = document.createElement('li')
      item.textContent = name(destination(pose.geo, exit))
      return item
    }))
  }
  const aleph = () => current().geo === 0n && !current().zone
  function showLocal() {
    if (aleph()) return
    labels()
    if (!local.open) local.showModal()
    onLocal()
  }
  const api = {
    boards,
    resize(left: number, top: number, width: number, height: number) {
      boxWidth = width
      boxHeight = height
      plans.style.inset = `${top}px ${left}px`
    },
    place(camera?: THREE.Camera) {
      if (!camera || !boards[0].visible || Math.abs(camera.position.x) >= inner) {
        if (!plans.hidden) plans.hidden = true
        return
      }
      plans.hidden = false
      // Between the panels at board height, at most one face has all four corners in front of the camera.
      canvas.hidden = !placeFace(camera, 1) && !placeFace(camera, -1)
    },
    openFull() {
      if (aleph()) return
      local.close()
      labels()
      draw(bigCtx, current(), markers)
      if (!full.open) full.showModal()
    },
    sync() {
      const pose = current()
      const visible = pose.zone === 'Atrium'
      for (const board of boards) { board.visible = visible; board.layers.set(visible ? 0 : 1) }
      keyButton.hidden = !visible
      keyButton.textContent = t('mMap')
      if (visible) {
        draw(ctx, pose, markers)
        texture.needsUpdate = true
      } else plans.hidden = true
      if (mapButton) mapButton.disabled = aleph()
      if (local.open) labels()
      if (full.open) { labels(); draw(bigCtx, pose, markers) }
    },
    setMarkers(next: Marker[]) { markers = next; api.sync() },
    // Colours come from the group id, in member order; members are real positions, nothing is simulated here.
    setGroup(id: string, members: Omit<Marker, 'color'>[]) {
      const colors = groupColors(id, members.length)
      api.setMarkers(members.map((m, i) => ({ ...m, color: colors[i] })))
    },
    dispose() {
      mapButton?.removeEventListener('click', showLocal)
      local.remove(); full.remove(); keyButton.remove()
      plans.remove()
      geometry.dispose(); stone.dispose(); face.dispose(); texture.dispose()
    }
  }
  mapButton?.addEventListener('click', showLocal)
  document.body.append(local, full)
  return api
}

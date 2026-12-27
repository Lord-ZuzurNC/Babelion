import assert from 'node:assert/strict'
import test from 'node:test'
import { crawl, draw, groupColors, groupPalette, H, planMatrix, position, radius, S, W } from '../src/atlas.ts'
import { destination, exits } from '../src/circulation.ts'

test('group colours are deterministic, permuted by block of six, then repeat', () => {
  const a = groupColors('alpha', 13)
  assert.deepEqual(a, groupColors('alpha', 13))
  assert.deepEqual([...a.slice(0, 6)].sort(), [...groupPalette].sort())
  assert.deepEqual(a.slice(6, 12), a.slice(0, 6))
  assert.equal(a[12], a[0])
  const orders = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(g => groupColors(g, 6).join()))
  assert.ok(orders.size > 1)
})

test('the atlas graph is exactly what exits() provides and is fully reachable', () => {
  const key = (p: { zone?: string, geo: bigint }) => p.zone ?? (p.geo & 15n).toString(16)
  for (const floor of [0n, 0x30n]) {
    const { nodes, edges } = crawl(floor)
    const seen = new Set(edges.map(([a, b]) => a + '|' + b))
    for (const [k, pose] of nodes) {
      for (const exit of exits(pose.geo, pose.zone).values()) {
        const n = key(destination(pose.geo, exit))
        assert.ok(seen.has([k, n].sort().join('|')), k + ' -> ' + n)
        assert.ok(nodes.has(n))
      }
    }
    for (const [a, b] of edges) assert.ok(nodes.has(a) && nodes.has(b))
    assert.ok(nodes.has('Atrium'))
  }
  assert.equal(crawl(0n).nodes.has('0'), false)
  assert.equal(crawl(0x30n).nodes.has('0'), true)
})

test('plan projection maps pixel corners and the centre to the diagonal intersection', () => {
  const points = [{ x: 10, y: 20 }, { x: 110, y: 20 }, { x: 10, y: 100 }, { x: 90, y: 68 }]
  const m = planMatrix(points)
  assert.equal(m.length, 16)
  function check(x: number, y: number, target: { x: number, y: number }) {
    const w = m[3] * x + m[7] * y + m[15]
    assert.ok(Math.abs((m[0] * x + m[4] * y + m[12]) / w - target.x) < 1e-6)
    assert.ok(Math.abs((m[1] * x + m[5] * y + m[13]) / w - target.y) < 1e-6)
  }
  check(0, 0, points[0])
  check(256, 0, points[1])
  check(0, 192, points[2])
  check(256, 192, points[3])
  check(128, 96, { x: 10 + 400 / 7, y: 20 + 240 / 7 })
})

test('plan nodes keep clear gaps and stay inside the board below the address', () => {
  const keys = [...crawl(0x30n).nodes.keys()].filter(k => position(k))
  assert.ok(keys.length >= 16 + 8 + 3)
  for (const [i, a] of keys.entries()) {
    const [x, y] = position(a)!, r = radius(a)
    assert.ok(x - r >= 4 && x + r <= W - 4 && y - r >= 22 && y + r <= H - 3, a)
    for (const b of keys.slice(i + 1)) {
      const [u, v] = position(b)!
      assert.ok(Math.hypot(x - u, y - v) >= r + radius(b) + 3, a + ' / ' + b)
    }
  }
})

test('the wall plan is drawn at high density with real type for the address and every label', () => {
  const texts: { s: string, px: number }[] = []
  let scale = 0
  const target: any = {
    canvas: { width: W * S, height: H * S }, font: '',
    setTransform(a: number) { scale = a },
    fillText(s: string) { texts.push({ s, px: Number(/(\d+)px/.exec(target.font)![1]) * scale }) }
  }
  const ctx = new Proxy(target, { get: (o, k) => k in o ? o[k] : () => {} })
  draw(ctx, { geo: 0x30n, zone: 'Atrium', x: 0, z: 0, yaw: 0, pitch: 0 }, [])
  assert.equal(scale, S)
  assert.ok(texts.some(t => t.s.includes(' · ') && t.px >= 48), 'address')
  for (const c of '0123456789ABCDEF') assert.ok(texts.some(t => t.s === c && t.px >= 48), 'room ' + c)
  // Room A-D, its corridor and its crossing: the smallest corridor letter is still 40 device px.
  for (const c of 'ABCD') assert.equal(texts.filter(t => t.s === c && t.px >= 40).length, 3, 'wing ' + c)
})

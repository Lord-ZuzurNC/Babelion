import assert from 'node:assert/strict'
import test from 'node:test'
import { crawl, groupColors, groupPalette, planMatrix } from '../src/atlas.ts'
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

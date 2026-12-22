import assert from 'node:assert/strict'
import test from 'node:test'
import { crawl, groupColors, groupPalette } from '../src/atlas.ts'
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

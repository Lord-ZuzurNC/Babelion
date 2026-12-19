import assert from 'node:assert/strict'
import test from 'node:test'
import { libraryStyle } from '../src/style-seed.ts'

test('style/v1 preserves both ends of a 64-bit GEO', () => {
  assert.deepEqual(libraryStyle(1n), { mood: 'warm', motif: 'arcade', variant: 2291497153 })
  assert.deepEqual(libraryStyle(2n), { mood: 'warm', motif: 'arcade', variant: 2341830296 })
  assert.deepEqual(libraryStyle(0x3000000000000000n), { mood: 'noble', motif: 'spire', variant: 2141290959 })
  assert.deepEqual(libraryStyle(0x8000000000000000n), { mood: 'cold', motif: 'lintel', variant: 2968897232 })
  assert.deepEqual(libraryStyle(0x8000000000000001n), { mood: 'cold', motif: 'lintel', variant: 2952125287 })
  assert.deepEqual(libraryStyle(0xb000000000000000n), { mood: 'ruin', motif: 'arcade', variant: 2758926350 })
  assert.deepEqual(libraryStyle(0xffffffffffffffffn), { mood: 'noble', motif: 'arcade', variant: 5928055 })
})

test('the first seven GEO digits determine the architecture across a planet', () => {
  for (const geo of [1n, 0x100n, 0x123456789n, 0xfffffffffn]) {
    const { mood, motif, variant } = libraryStyle(geo)
    assert.equal(mood, 'warm')
    assert.equal(motif, 'arcade')
    assert.ok(Number.isInteger(variant) && variant >= 0 && variant < 2 ** 32)
  }
  assert.deepEqual(libraryStyle(0x1000000000n), { mood: 'noble', motif: 'spire', variant: 1251145214 })
})

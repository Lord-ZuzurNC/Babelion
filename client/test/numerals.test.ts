import assert from 'node:assert/strict'
import test from 'node:test'
import { groups, strokes } from '../src/numerals.ts'

test('sculptures read from top to bottom and retain empty groups', () => {
  assert.deepEqual(groups(0), [0])
  assert.deepEqual(groups(9999), [9999])
  assert.deepEqual(groups(10_000), [1, 0])
  assert.deepEqual(groups(123_0000_0006), [123, 0, 6])
  assert.deepEqual(groups(Number.MAX_SAFE_INTEGER), [9007, 1992, 5474, 991])
})

test('invalid counts and oversized groups cannot silently change the numeral', () => {
  for (const value of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => groups(value), { name: 'RangeError', message: /count/ })
    assert.throws(() => strokes(value), { name: 'RangeError', message: /group/ })
  }
  assert.throws(() => strokes(10_000), RangeError)
})

test('a bare stem is zero, 5 points up and 6 points down', () => {
  const stem = [0, -2, 0, 2]
  const top = [0, 2, 1, 2], bottom = [0, 1, 1, 1], side = [1, 2, 1, 1]
  const falling = [0, 2, 1, 1], rising = [0, 1, 1, 2]
  const digits = [
    [], [top], [bottom], [falling], [rising], [bottom, falling], [top, rising],
    [top, side], [bottom, side], [top, bottom, side],
  ]
  for (const [digit, lines] of digits.entries()) assert.deepEqual(strokes(digit), [stem, ...lines])
})

test('tens mirror left, hundreds down and thousands both ways', () => {
  assert.deepEqual(strokes(4321), [
    [0, -2, 0, 2], [0, 2, 1, 2], [0, 1, -1, 1], [0, -2, 1, -1], [0, -1, -1, -2],
  ])
})

test('all four-digit groups have distinct sets of strokes', () => {
  const shapes = new Set<string>()
  for (let group = 0; group < 10_000; group++) {
    shapes.add(strokes(group).sort().join('|'))
  }
  assert.equal(shapes.size, 10_000)
  assert.equal(strokes(9999).length, 13)
})

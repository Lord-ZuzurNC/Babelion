const top = 1, bottom = 2, falling = 4, rising = 8, side = 16
const masks = [
  0, top, bottom, falling, rising, bottom | falling, top | rising,
  top | side, bottom | side, top | bottom | side,
]
const quadrants = [[1, 1], [-1, 1], [1, -1], [-1, -1]]

export function groups(count: number): number[] {
  if (!Number.isSafeInteger(count) || count < 0) throw new RangeError('Invalid count')
  const result = []
  do {
    result.unshift(count % 10_000)
    count = Math.floor(count / 10_000)
  } while (count)
  return result
}

export function strokes(group: number): number[][] {
  if (!Number.isInteger(group) || group < 0 || group > 9999) throw new RangeError('Invalid group')
  const lines = [[0, -2, 0, 2]]
  for (const [x, y] of quadrants) {
    const mask = masks[group % 10]
    if (mask & top) lines.push([0, 2 * y, x, 2 * y])
    if (mask & bottom) lines.push([0, y, x, y])
    if (mask & falling) lines.push([0, 2 * y, x, y])
    if (mask & rising) lines.push([0, y, x, 2 * y])
    if (mask & side) lines.push([x, 2 * y, x, y])
    group = Math.floor(group / 10)
  }
  return lines
}

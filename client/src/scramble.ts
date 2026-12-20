// Sweep both edges in the same direction with an interval of complete noise.
export function sweep(ms: number, first: boolean) {
  const edge = first ? 1300 : 400
  const reveal = first ? 1700 : 600
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  return { right: clamp(ms / edge), left: clamp((ms - reveal) / edge) }
}

export function letters(count: number, tick: number) {
  let seed = tick + 1
  let text = ''
  for (let i = 0; i < count; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    text += String.fromCharCode(65 + (seed >>> 16) % 26)
  }
  return text
}

const moods = ['warm', 'cold', 'ruin', 'noble'] as const
const motifs = ['spire', 'lintel', 'arcade'] as const

// Fold the high bits of FNV-1a into the low bits before selecting small palettes.
function seed(scale: string, prefix: bigint): number {
  let hash = 0x811c9dc5
  for (const char of `style/v1/${scale}/${prefix.toString(16)}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193)
  }
  return (hash ^ (hash >>> 16)) >>> 0
}

export function libraryStyle(geo: bigint) {
  const planet = geo >> 36n
  return {
    mood: moods[seed('planet/library', planet) % moods.length],
    motif: motifs[seed('planet/theme', planet) % motifs.length],
    variant: seed('room', geo),
  }
}

// Fixed-distance ranks on a rotating ring. Each walker travels at 3 m/s.
export function pose(id, tick, users, movingTicks = 100) {
  const angle = (id - 1) * 2 * Math.PI / users + Math.min(tick, movingTicks) * 0.3 / 8
  const bytes = Buffer.alloc(18)
  bytes.writeUInt32BE(id)
  bytes.writeInt16BE(Math.round(800 * Math.cos(angle)), 4)
  bytes.writeInt16BE(160, 6)
  bytes.writeInt16BE(Math.round(800 * Math.sin(angle)), 8)
  bytes.writeInt16BE(Math.round(Math.atan2(-Math.sin(angle), Math.cos(angle)) * 18000 / Math.PI), 10)
  bytes.writeInt16BE(0, 12)
  bytes[14] = tick < movingTicks ? 1 : 0
  bytes[15] = 0
  bytes.writeUInt16BE(tick & 0xffff, 16)
  return bytes
}

// Fixture only. No sockets, compression or fragmentation.
export function frame(zone, poses, masked = false, distant = 0) {
  const size = 8 + poses.length * 18 + (distant ? 2 : 0)
  const start = (size < 126 ? 2 : 4) + (masked ? 4 : 0)
  const bytes = Buffer.alloc(start + size)
  bytes[0] = 0x82
  bytes[1] = (masked ? 128 : 0) | Math.min(126, size)
  if (size >= 126) bytes.writeUInt16BE(size, 2)
  bytes.writeUInt32BE(zone, start)
  bytes.writeUInt32BE(1, start + 4)
  for (const [i, packet] of poses.entries()) packet.copy(bytes, start + 8 + i * 18)
  if (distant) bytes.writeUInt16BE(distant, bytes.length - 2)
  if (masked) {
    // Deterministic test key. Real clients must choose a fresh unpredictable key.
    bytes.writeUInt32BE(0x12345678, start - 4)
    for (let i = start; i < bytes.length; i++) bytes[i] ^= bytes[start - 4 + (i - start) % 4]
  }
  return bytes
}

const seconds = 10
const totals = () => ({ packets: 0, frames: 0, poseBytes: 0, payloadBytes: 0, framedBytes: 0 })

function count(tally, zone, poses, masked, distant = 0) {
  const bytes = frame(zone, poses, masked, distant).length
  tally.packets += poses.length
  tally.frames++
  tally.poseBytes += poses.length * 18
  tally.payloadBytes += 8 + poses.length * 18 + (distant ? 2 : 0)
  tally.framedBytes += bytes
  return bytes
}

export function simulate(users, layout, mode, movingTicks = seconds * 10) {
  const zone = Array.from({ length: users }, (_, i) =>
    layout === 'Aleph' ? 0 : layout === 'spread' ? i % 4 + 1 : i + 1)
  const stagger = mode === 'stagger'
  const optimized = mode === 'optimized' || stagger
  const batched = mode === 'batch' || optimized
  let peakBatchBytes = 0
  const peers = zone.map((room, self) => {
    const distance = i => Math.min(Math.abs(self - i), users - Math.abs(self - i))
    return zone.map((_, i) => i)
      .filter(i => i !== self && (mode === 'broadcast' || room === zone[i]))
      .sort((a, b) => distance(a) - distance(b))
  })
  const ingress = totals()
  const egress = totals()
  const clients = zone.map(() => 0)
  const latest = []
  const changedAt = []
  for (let tick = 0; tick < seconds * 10; tick++) {
    for (const [i, room] of zone.entries()) {
      const packet = pose(i + 1, tick, users, movingTicks)
      // Ignore sequence changes, retain the final stop until every tier can send it.
      if (optimized && latest[i] && packet.subarray(4, 16).equals(latest[i].subarray(4, 16))) continue
      latest[i] = packet
      changedAt[i] = tick
      clients[i] += count(ingress, room, [packet], true)
    }
    for (const [i, room] of zone.entries()) {
      const batch = []
      for (const [rank, source] of peers[i].entries()) {
        if (optimized && rank >= 96) break
        const period = !optimized || rank < 16 ? 1 : rank < 32 ? 2 : 10
        if (tick % period !== (stagger ? rank % period : 0) || changedAt[source] <= tick - period) continue
        if (batched) batch.push(latest[source])
        else clients[i] += count(egress, zone[source], [latest[source]], false)
      }
      const distant = optimized && tick % 10 === 0 ? Math.max(0, peers[i].length - 96) : 0
      if (batch.length || distant) {
        const size = count(egress, room, batch, false, distant)
        clients[i] += size
        peakBatchBytes = Math.max(peakBatchBytes, size)
      }
    }
  }
  clients.sort((a, b) => a - b)
  const percentile = p => clients[Math.ceil(p * users / 100) - 1] / seconds
  return {
    users, layout, mode, seconds, movingTicks, ingress, egress, peakBatchBytes,
    ingressBps: ingress.framedBytes / seconds, egressBps: egress.framedBytes / seconds,
    clientBps: { p50: percentile(50), p95: percentile(95), p99: percentile(99), max: percentile(100) },
  }
}

if (import.meta.main) {
  for (const users of [1, 10, 32, 64, 100]) {
    for (const layout of ['Aleph', 'spread', 'isolated']) {
      for (const mode of ['broadcast', 'room', 'batch', 'optimized', 'stagger']) {
        console.log(JSON.stringify(simulate(users, layout, mode)))
      }
      console.log(JSON.stringify(simulate(users, layout, 'optimized', 50)))
    }
  }
}

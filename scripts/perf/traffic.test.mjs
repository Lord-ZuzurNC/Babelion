import assert from 'node:assert/strict'
import test from 'node:test'
import { frame, pose, simulate } from './traffic.mjs'

test('18-byte big-endian pose, rollover and WebSocket framing', () => {
  const packet = pose(1, 0, 10)
  assert.equal(packet.toString('hex'), '00000001032000a000000000000001000000')
  assert.equal(pose(1, 65536, 10).readUInt16BE(16), 0)
  const server = frame(3, [packet])
  assert.equal(server.subarray(0, 10).toString('hex'), '821a0000000300000001')
  const client = frame(3, [packet], true)
  assert.equal(client[1], 0x80 | 26)
  for (let i = 6; i < client.length; i++) client[i] ^= client[2 + (i - 6) % 4]
  assert.deepEqual(client.subarray(6), server.subarray(2))
  assert.equal(frame(3, Array(6).fill(packet)).length, 118)
  const extended = frame(3, Array(7).fill(packet))
  assert.equal(extended.subarray(0, 4).toString('hex'), '827e0086')
})

test('global baseline, four rooms of 3/3/2/2, isolated clients and batching', () => {
  assert.equal(simulate(10, 'spread', 'broadcast').egress.packets, 9000)
  const room = simulate(10, 'spread', 'room')
  assert.equal(room.egress.packets, 1600)
  assert.equal(room.egress.framedBytes, 1600 * 28)
  const batch = simulate(10, 'spread', 'batch')
  assert.equal(batch.egress.framedBytes, 1600 * 18 + 1000 * 10)
  assert.deepEqual(batch.clientBps, { p50: 780, p95: 780, p99: 780, max: 780 })
  assert.equal(simulate(10, 'isolated', 'optimized').egress.frames, 0)
  assert.equal(simulate(1, 'Aleph', 'broadcast').egress.frames, 0)
})

test('10/5/1 Hz per recipient with one count for three distant peers', () => {
  const { ingress, egress, clientBps } = simulate(100, 'Aleph', 'optimized')
  assert.equal(ingress.framedBytes, 10000 * 32)
  assert.equal(egress.packets, 100 * (16 * 100 + 16 * 50 + 64 * 10))
  assert.equal(egress.payloadBytes, egress.packets * 18 + 10000 * 8 + 1000 * 2)
  assert.equal(egress.framedBytes, egress.payloadBytes + 10000 * 4)
  assert.equal(clientBps.max, 5914)
})

test('a stop between cadence ticks reaches all tiers only once', () => {
  const { ingress, egress } = simulate(34, 'Aleph', 'optimized', 1)
  assert.equal(ingress.packets, 34 * 2)
  assert.equal(egress.packets, 34 * 33 * 2)
  assert.equal(egress.frames, 34 * 4)
})

test('staggering preserves moving pose counts and limits the largest batch', () => {
  const sync = simulate(100, 'Aleph', 'optimized')
  const spread = simulate(100, 'Aleph', 'stagger')
  assert.deepEqual(spread.egress, sync.egress)
  assert.equal(sync.peakBatchBytes, 1742)
  assert.equal(spread.peakBatchBytes, 570)
})

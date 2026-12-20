import assert from 'node:assert/strict'
import { once } from 'node:events'
import { connect, createServer } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { pose } from './traffic.mjs'

const ticks = 50
const interval = 100
const bytes = 18

// TCP can split a pose across reads or coalesce several poses.
function readPoses(socket, receive) {
  let tail
  socket.on('data', chunk => {
    const now = performance.now()
    const data = tail?.length ? Buffer.concat([tail, chunk]) : chunk
    let i = 0
    for (; i + bytes <= data.length; i += bytes) {
      receive(data.subarray(i, i + bytes), now)
    }
    tail = data.subarray(i)
  })
}

function percentiles(samples) {
  if (!samples.length) return null
  samples.sort()
  return [50, 95, 99].map(p => +samples[Math.ceil(samples.length * p / 100) - 1].toFixed(3))
}

async function run(users, layout, rooms) {
  const server = createServer({ noDelay: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const peers = []
  for (let id = 1; id <= users; id++) {
    const accepted = once(server, 'connection')
    const client = connect({ host: '127.0.0.1', port: server.address().port, noDelay: true })
    await once(client, 'connect')
    const [relay] = await accepted
    assert.equal(relay.remotePort, client.localPort)
    peers.push({ id, client, relay, sent: [], room: (id - 1) % rooms })
  }
  server.close()

  let pairs = 0
  for (const peer of peers) {
    peer.others = peers.filter(other => other !== peer && other.room === peer.room)
    pairs += peer.others.length
  }
  const uploads = new Float64Array(users * ticks)
  const deliveries = new Float64Array(ticks * pairs)
  let inbound = 0, outbound = 0, queued = 0
  function write(socket, data) {
    assert(socket.write(data), 'socket backpressure')
    queued = Math.max(queued, socket.writableLength)
  }
  for (const peer of peers) {
    let next = 0
    readPoses(peer.relay, (data, now) => {
      assert.equal(data.readUInt32BE(), peer.id)
      assert.equal(data.readUInt16BE(16), next)
      uploads[inbound++] = now - peer.sent[next++]
      for (const other of peer.others) write(other.relay, data)
    })
    const expected = new Uint16Array(users)
    readPoses(peer.client, (data, now) => {
      const sender = peers[data.readUInt32BE() - 1]
      assert.notEqual(sender, peer)
      assert.equal(sender.room, peer.room)
      const tick = data.readUInt16BE(16)
      assert.equal(tick, expected[sender.id - 1]++)
      assert(tick < ticks)
      deliveries[outbound++] = now - sender.sent[tick]
    })
  }

  let rss = 0
  const cpu = process.cpuUsage()
  const start = performance.now()
  for (let tick = 0; tick < ticks; tick++) {
    for (const peer of peers) {
      const data = pose(peer.id, tick, users)
      peer.sent.push(performance.now())
      write(peer.client, data)
    }
    await sleep(start + (tick + 1) * interval - performance.now())
    rss = Math.max(rss, process.memoryUsage.rss())
  }
  const elapsed = performance.now() - start
  const { user, system } = process.cpuUsage(cpu)
  assert.equal(inbound, uploads.length)
  assert.equal(outbound, deliveries.length)
  let up = 0, down = 0, maxDown = 0
  for (const { client, relay, others } of peers) {
    assert.equal(relay.bytesRead, ticks * bytes)
    assert.equal(client.bytesRead, ticks * bytes * others.length)
    up += relay.bytesRead
    down += client.bytesRead
    maxDown = Math.max(maxDown, client.bytesRead)
    client.destroy()
    relay.destroy()
  }
  console.log(JSON.stringify({
    users, layout, elapsedMs: +elapsed.toFixed(2), inbound, outbound, up, down,
    maxClientKBps: +((maxDown + ticks * bytes) / elapsed).toFixed(3),
    cpuMs: (user + system) / 1000, rss, queued,
    uploadMs: percentiles(uploads), deliveryMs: percentiles(deliveries)
  }))
}

for (const users of [1, 10, 32, 64, 100]) {
  await run(users, 'Aleph', 1)
  await run(users, 'spread', 4)
  await run(users, 'isolated', users)
}

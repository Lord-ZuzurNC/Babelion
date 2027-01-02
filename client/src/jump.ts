import { comfort } from './comfort.ts'
import { hexAddress } from './geo.ts'

export function setupJump(game: HTMLCanvasElement, phone: HTMLDialogElement, reduced: MediaQueryList) {
  const view = document.createElement('canvas')
  view.id = 'jump'
  view.hidden = true
  view.ariaHidden = 'true'
  document.body.append(view)
  const ctx = view.getContext('2d')!
  const source = document.createElement('canvas')
  const destination = document.createElement('canvas')
  let frame = 0

  function stop() {
    if (!frame && !phone.inert) return
    cancelAnimationFrame(frame)
    frame = 0
    view.hidden = true
    phone.classList.remove('depart')
    phone.inert = false
  }

  // Copy only the low-resolution game buffer, immediately after its WebGL draw.
  function capture(buffer = source) {
    if (buffer.width !== game.width) buffer.width = game.width
    if (buffer.height !== game.height) buffer.height = game.height
    buffer.getContext('2d')!.drawImage(game, 0, 0)
  }

  function play(chance?: bigint) {
    const soft = comfort.motion === 'soft'
    // A soft ordinary jump only fades the source.
    if (!soft || chance !== undefined) capture(destination)
    const w = view.width = game.width, h = view.height = game.height
    ctx.imageSmoothingEnabled = false
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 12px monospace'
    const digits = chance === undefined ? '' : hexAddress(chance).toUpperCase()
    const start = performance.now()
    view.hidden = false
    let previous = -1
    function draw(now: number) {
      const t = (now - start) / 1000
      if (t >= 1 || reduced.matches) return stop()
      frame = requestAnimationFrame(draw)
      const tick = Math.floor(t * 30)
      if (tick === previous) return
      previous = tick
      ctx.fillStyle = '#0c1019'
      ctx.fillRect(0, 0, w, h)
      if (soft && !digits) {
        ctx.drawImage(source, 0, 0)
        view.style.opacity = String(1 - t)
      } else if (digits) {
        const width = w / 4, height = h / 4
        for (let i = 0; i < 16; i++) {
          const x = (i % 4) * width, y = Math.floor(i / 4) * height
          const locked = t >= .06 + i * .043
          const noise = (i * 13 + tick * 7) % 17
          ctx.drawImage(locked ? destination : source, x, y, width, height, x, y, width, height)
          if (!locked && !soft) {
            for (let j = 0; j < 5; j++) {
              const line = y + (noise + j * 7) % 20
              ctx.drawImage(source, x + noise - 8, line, width, 2, x, line, width, 2)
            }
          }
          ctx.fillStyle = locked ? '#0c1019db' : '#0c10199c'
          ctx.fillRect(x, y, width - .5, height - .5)
          ctx.fillStyle = locked ? '#ffca68' : '#ab9e87'
          ctx.fillText(locked ? digits[i] : digits[noise % 16], x + width / 2, y + height / 2)
        }
        view.style.opacity = String(Math.min(1, (1 - t) * 5))
      } else {
        const r = Math.min(1, Math.max(0, (Math.abs(t - .46) - .055) / .405))
        const k = r * r * (3 - 2 * r)
        for (const a of [-1, 1]) for (const b of [-1, 1]) {
          const x = a < 0 ? 0 : w / 2, y = b < 0 ? 0 : h / 2
          const dx = w / 2 + a * 4 - 2, dy = h / 2 + b * 4 - 2
          const rectX = dx + (x - dx) * k, rectY = dy + (y - dy) * k
          const width = 4 + (w / 2 - 4) * k, height = 4 + (h / 2 - 4) * k
          ctx.drawImage(t < .46 ? source : destination, x, y, w / 2, h / 2, rectX, rectY, width, height)
          if (k < .12) {
            ctx.fillStyle = '#ffca68'
            ctx.fillRect(dx, dy, 4, 4)
          }
        }
        view.style.opacity = String(Math.min(1, (1 - t) * 9))
      }
    }
    draw(start)
  }
  return { capture, play, stop }
}

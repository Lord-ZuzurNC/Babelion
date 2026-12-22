// The departure, as a pure function of progress p (0..1 over 2150 ms): the phone leaves its hand and floats
// up, both arms rise, then erode from hand to sleeve into pixel letters. Ø, the dark and the ending live in exit.ts.
const part = (from: number, to: number, p: number) => Math.min(1, Math.max(0, (p - from) / (to - from)))
const ease = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
// Deterministic noise: the same p always draws the same frame.
const rnd = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
// The arm of style.css (.phone::before, #exit i): 235x645, pivot 117.5,122.5, rotate(-37deg), ::before at right:-102px, top:100%-169px.
const PX = 117.5, PY = 122.5, LONG = 645, COS = Math.cos(37 * Math.PI / 180), SIN = Math.sin(37 * Math.PI / 180)

export function departure(
  phone: HTMLDialogElement, left: HTMLElement, right: HTMLElement, canvas: HTMLCanvasElement,
  lobby: boolean, soft: boolean, fromFountain: boolean,
) {
  phone.style.transform = ''
  const r = phone.getBoundingClientRect(), W = innerWidth, H = innerHeight
  // Final size of the arms, drawn for a 740x720 viewport: they follow the height and the width.
  const f = Math.min(H / 720, W / 740)
  // Pivot of the right arm: first exactly where ::before drew it, then raised, the hand around 62% of the height.
  const x0 = r.right + 102 - 235 + PX, y0 = r.bottom - 169 + PY
  const x1 = W / 2 + 230 * f, y1 = .62 * H + 66 * f
  // Sleeve length, in arm pixels, for its whole lower edge to end 24px under the screen once raised: the
  // element grows to it (never below the 645px of style.css) and the erosion runs over exactly that length.
  const long = PY + ((H + 24 - y1) / f + PX * SIN) / COS
  left.style.height = right.style.height = `${Math.max(LONG, long)}px`
  // The phone aims at 47% of the height, capped by the width and by the hands (their top is 66f above 62%).
  const scale = Math.min(.47 * H / r.height, (.62 * H - 90 * f) / r.height, .9 * W / r.width)
  const dx = W / 2 - (r.left + r.width / 2), dy = 12 * f + scale * r.height / 2 - (r.top + r.height / 2)
  // One canvas pixel is 4f screen pixels: the 9px letters stay in proportion with the arms.
  const k = 1 / (4 * f), count = soft ? 36 : 120, life = .45
  canvas.height = Math.round(H * k)
  canvas.width = Math.round(W * k)
  canvas.style.zIndex = '1'
  const ctx = canvas.getContext('2d')!
  ctx.font = 'bold 9px monospace'
  ctx.fillStyle = lobby ? '#45e0d2' : '#ffbf5b'

  return (p: number) => {
    // From the fountain medallion nothing was in hand: phone and arm come up together from below.
    const rise = fromFountain ? (1 - ease(part(0, .08, p))) * (H - r.top + 40) : 0
    const fly = ease(part(.08, .32, p)), lift = ease(part(.1, .37, p))
    phone.style.transform = `translate(${dx * fly}px,${rise + dy * fly}px) scale(${mix(1, scale, fly)})`
    const rx = mix(x0, x1, lift), ry = mix(y0, y1, lift) + rise
    const lx = W - x1, ly = mix(H + 150, y1, lift)
    // The scale goes after the rotation, around the same origin: the pivot stays exactly at rx,ry.
    const s = mix(1, f, lift)
    right.style.transform = `translate(${rx - PX}px,${ry - PY}px) rotate(-37deg) scale(${s})`
    left.style.transform = `translate(${lx - PX}px,${ly - PY}px) scaleX(-1) rotate(-37deg) scale(${s})`
    const eroded = (p - .39) / .37
    const cut = `${long * Math.min(1, Math.max(0, eroded))}px`
    left.style.setProperty('--cut', cut)
    right.style.setProperty('--cut', cut)

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let i = 0; i < count; i++) {
      // Each letter is born on the erosion front when it passes its own height along the arm.
      const born = rnd(i + 1), age = eroded - born
      if (age < 0 || age > life) continue
      const u = 235 * rnd(i + .5) - PX, v = long * born - PY
      const across = f * (u * COS + v * SIN), along = f * (v * COS - u * SIN)
      const x = i % 2 ? lx - across : rx + across
      const y = (i % 2 ? ly : ry) + along + (lobby ? 1 : -1) * age * H * (.5 + rnd(i + .25))
      ctx.globalAlpha = 1 - age / life
      ctx.fillText(String.fromCharCode(65 + Math.floor(rnd(i + .75) * 26)), Math.round(x * k), Math.round(y * k))
    }
  }
}

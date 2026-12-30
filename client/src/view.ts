const radians = Math.PI / 180

export function verticalFov(aspect: number, fov: number) {
  if (fov) return Math.max(45, Math.min(90, fov))
  // At ultrawide ratios, keep the horizontal field within 101 degrees.
  return Math.min(68, 2 * Math.atan(Math.tan(50.5 * radians) / aspect) / radians)
}

// Manual resolutions offered in the comfort panel; any other value means Auto.
export const manualHeights = [90, 135, 180, 240, 270, 360, 540]

export function renderHeight(_width: number, height: number, pixels: number) {
  if (manualHeights.includes(pixels)) return pixels
  return height >= 540 ? 180 : height >= 405 ? 135 : 90
}

// Buffer size for a box of CSS `width`×`height`. Auto resolution (pixels 0) divides the physical
// pixels by a whole factor, so each render pixel covers factor² device pixels: `scale` is that factor
// in CSS px (centre the buffer and leave the remainder as margin). An explicit choice keeps its exact
// height and the browser's own scaling, so `scale` is 0.
export function renderSize(width: number, height: number, ratio: number, pixels: number) {
  const target = renderHeight(width, height, pixels)
  if (pixels) return { width: Math.round(target * width / height), height: target, scale: 0 }
  const device = { width: Math.floor(width * ratio), height: Math.floor(height * ratio) }
  const factor = Math.max(1, Math.round(device.height / target))
  return { width: Math.max(1, Math.floor(device.width / factor)), height: Math.max(1, Math.floor(device.height / factor)), scale: factor / ratio }
}

// A single scale preserves diagonal direction and shares one angular budget.
export function turnScale(yaw: number, pitch: number, limit: number, dt: number) {
  if (!limit) return 1
  const angle = Math.hypot(yaw, pitch)
  const budget = limit * radians * dt
  return angle > budget ? budget / angle : 1
}

const radians = Math.PI / 180

export function verticalFov(aspect: number, fov: number) {
  if (fov) return Math.max(45, Math.min(90, fov))
  // At ultrawide ratios, keep the horizontal field within 101 degrees.
  return Math.min(68, 2 * Math.atan(Math.tan(50.5 * radians) / aspect) / radians)
}

export function renderHeight(_width: number, height: number, pixels: number) {
  if (pixels === 90 || pixels === 135 || pixels === 180) return pixels
  return height >= 540 ? 180 : height >= 405 ? 135 : 90
}

// A single scale preserves diagonal direction and shares one angular budget.
export function turnScale(yaw: number, pitch: number, limit: number, dt: number) {
  if (!limit) return 1
  const angle = Math.hypot(yaw, pitch)
  const budget = limit * radians * dt
  return angle > budget ? budget / angle : 1
}

import { PointLight, type Scene } from 'three'
import './lamp.css'

export function setupLamp(room: Scene, invalidate: () => void) {
  const button = document.querySelector<HTMLButtonElement>('#lamp')!
  const light = new PointLight(0xffbb60, 8, 8, 1)
  light.visible = false
  room.add(light)
  button.ariaPressed = 'false'
  button.onclick = () => {
    light.visible = !light.visible
    button.ariaPressed = String(light.visible)
    invalidate()
  }
  return (x: number, z: number) => {
    if (light.visible) light.position.set(x, 1.3, z)
  }
}

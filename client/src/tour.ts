import type { Pose } from './geo.ts'

export const steps = ['origin', 'book', 'put', 'home', 'random', 'map', 'hall', 'atrium', 'wing',
  'dial', 'save', 'return', 'reopen', 'end'] as const
export type Step = typeof steps[number]
export type Action = 'arrive' | 'random' | 'map' | 'take' | 'put' | 'dial' | 'save' | 'remove' | 'favorite'
const ruins = 0xb000000000000000n

export function advance(step: Step, action: Action, { geo, zone }: Pick<Pose, 'geo' | 'zone'>, entry?: string, previous?: string): Step {
  const room = !zone
  if (action === 'remove' && (step === 'return' || step === 'reopen')) return 'save'
  switch (step) {
    case 'origin': return room && geo === 1n ? 'book' : step
    case 'book': return room && geo === 1n && action === 'take' ? 'put' : step
    case 'put': return action === 'put' ? 'home' : step
    case 'home': return geo === 0n ? 'random' : step
    case 'random': return action === 'random' ? 'map' : step
    case 'map': return action === 'map' && geo ? (zone?.startsWith('Couloir ') ? 'atrium' : 'hall') : step
    case 'hall': return zone?.startsWith('Couloir ') ? 'atrium' : step
    case 'atrium': return zone === 'Atrium' ? 'wing' : step
    case 'wing': return previous === 'Atrium' && zone?.startsWith('Couloir ') && zone !== entry ? 'dial' : step
    case 'dial': return action === 'dial' && room && geo === ruins ? 'save' : step
    case 'save': return action === 'save' && room && geo === ruins ? 'return' : step
    case 'return': return geo === 0n ? 'reopen' : step
    case 'reopen': return action === 'favorite' && room && geo === ruins ? 'end' : step
    case 'end': return step
  }
}

export function instruction(step: Step, { geo, zone }: Pick<Pose, 'geo' | 'zone'>) {
  if (step === 'book' && (zone || geo !== 1n)) return 'gToOrigin'
  if (step === 'save' && (zone || geo !== ruins)) return 'gToRuin'
  if (step === 'reopen' && geo === ruins && !zone) return 'gHome'
  if (step === 'random' && geo) return 'gHome'
  if (step === 'map' && !geo) return 'gFromHome'
  if (step === 'hall' || step === 'atrium' || step === 'wing') {
    if (!geo) return 'gFromHome'
    if (zone === 'Escalier' || zone === 'Ascenseur') return 'gLost'
    if (!zone || zone.startsWith('Carrefour')) return 'gHall'
    if (zone !== 'Atrium') return 'gAtrium'
  }
  return 'g' + step[0].toUpperCase() + step.slice(1)
}

// Every room side 3 leads to its junction, the guided way out.
export function guidedExit(step: Step | undefined, zone: string | undefined, side: number,
  next?: string | bigint, entry?: string) {
  if (next === undefined) return (step === 'origin' || step === 'book') && side === 0 || step === 'random' && side === 1
  if (step !== 'hall' && step !== 'atrium' && step !== 'wing') return false
  if (!zone) return typeof next === 'string'
  if (zone === 'Atrium') return typeof next === 'string' && next.startsWith('Couloir') && next !== entry
  return next === 'Atrium' || typeof next === 'string' && next.startsWith('Couloir')
}

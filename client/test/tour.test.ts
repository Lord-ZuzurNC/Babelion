import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, guidedExit, instruction, steps } from '../src/tour.ts'
import { catalogs } from '../src/i18n.ts'
import { parseGeo } from '../src/geo.ts'

const home = { geo: 0n }, origin = { geo: 1n }, ruins = { geo: 0xb000000000000000n }
const hall = { ...origin, zone: 'Couloir A' }, hub = { ...origin, zone: 'Atrium' }

test('only the requested action advances a visit', () => {
  const cases = [
    ['arrive', origin], ['take', origin], ['put', origin], ['arrive', home],
    ['random', origin], ['map', origin], ['arrive', hall], ['arrive', hub], ['arrive', hall],
    ['dial', ruins], ['save', ruins], ['arrive', home], ['favorite', ruins]
  ] as const
  cases.forEach(([action, pose], i) => {
    const step = steps[i]
    assert.equal(advance(step, action, pose, 'Couloir B', 'Atrium'), steps[i + 1])
    assert.equal(advance(step, 'arrive', ruins), step)
  })
  for (const step of steps) {
    assert.ok(instruction(step, origin) in catalogs.en)
    assert.equal(advance(step, 'save', home), step === 'home' ? 'random' : step === 'return' ? 'reopen' : step)
  }
  assert.equal(advance('origin', 'arrive', hall), 'origin')
  assert.equal(advance('book', 'take', ruins), 'book')
  assert.equal(advance('book', 'arrive', origin), 'book')
  assert.equal(advance('wing', 'arrive', hall, hall.zone, hub.zone), 'wing')
  assert.equal(advance('wing', 'arrive', hall), 'wing')
  assert.equal(advance('wing', 'arrive', { ...origin, zone: 'Escalier' }, hall.zone, hub.zone), 'wing')
  assert.equal(advance('dial', 'remove', origin), 'dial')
  assert.equal(advance('wing', 'arrive', origin, hall.zone, hub.zone), 'wing')
  assert.equal(advance('map', 'map', home), 'map')
  assert.equal(advance('map', 'map', hall), 'atrium')
  assert.equal(advance('hall', 'arrive', hub), 'hall')
  assert.equal(advance('atrium', 'arrive', hall), 'atrium')
  assert.equal(advance('end', 'arrive', home), 'end')
})

test('ruins must be dialed, saved and revisited using the favorite', () => {
  assert.deepEqual(parseGeo('B.0::'), {kind: 'geo', ...ruins})
  for (const step of ['return', 'reopen'] as const) assert.equal(advance(step, 'remove', home), 'save')
  for (const [step, action] of [['dial','dial'], ['save','save'], ['reopen','favorite']] as const) {
    for (const pose of [origin, {...ruins, zone:'Atrium'}]) assert.equal(advance(step, action, pose), step)
  }
})

test('every return to Aleph names the phone Aleph button, never Back', () => {
  for (const catalog of Object.values(catalogs)) {
    for (const key of ['gHome', 'gReturn', 'gLost'] as const) {
      assert.match(catalog[key], new RegExp(`${catalog.phone}|${catalog.home}`, 'i'), key)
      assert.match(catalog[key], /Aleph/, key)
      assert.ok(!catalog[key].includes(catalog.pBack), key)
    }
    // Aleph is the action; Home is only the way out of Favorites, where saving leaves the phone.
    for (const label of [catalog.home, catalog.pStars]) assert.ok(catalog.gReturn.includes(label), label)
  }
})

test('recover from detours without repeating tasks', () => {
  assert.equal(instruction('random', origin), 'gHome')
  assert.equal(instruction('random', home), 'gRandom')
  assert.equal(instruction('map', home), 'gFromHome')
  assert.equal(instruction('map', origin), 'gMap')
  assert.equal(instruction('book', ruins), 'gToOrigin')
  assert.equal(instruction('book', hall), 'gToOrigin')
  assert.equal(instruction('book', origin), 'gBook')
  assert.equal(instruction('save', origin), 'gToRuin')
  assert.equal(instruction('save', ruins), 'gSave')
  assert.equal(instruction('save', {...ruins, zone:'Atrium'}), 'gToRuin')
  assert.equal(instruction('reopen', ruins), 'gHome')
  assert.equal(instruction('reopen', {...ruins, zone:'Atrium'}), 'gReopen')
  assert.equal(instruction('reopen', home), 'gReopen')
  for (const step of ['hall','atrium','wing'] as const) {
    assert.equal(instruction(step, home), 'gFromHome')
    assert.equal(instruction(step, hall), 'gAtrium')
    for (const zone of [undefined,'Carrefour B','Ascenseur','Escalier'])
      assert.equal(instruction(step, {...origin, zone}), zone === 'Ascenseur' || zone === 'Escalier' ? 'gLost' : 'gHall')
  }
  assert.equal(instruction('wing', hub), 'gWing')
})

test('route highlights the fork and excludes the entrance wing', () => {
  for (const side of [0,1,2,3]) {
    for (const step of ['origin','book','random','home'] as const)
      assert.equal(guidedExit(step, undefined, side), step === 'home' ? false : side === (step === 'random' ? 1 : 0))
    assert.equal(guidedExit('hall', undefined, side, 1n), false)
    assert.equal(guidedExit('hall', undefined, side, 'Carrefour A'), true)
  }
  assert.equal(guidedExit('dial', hall.zone, 1, 'Atrium'), false)
  assert.equal(guidedExit('atrium', hall.zone, 1, 'Atrium'), true)
  assert.equal(guidedExit('atrium', 'Carrefour A', 1, hall.zone), true)
  for (const next of [1n, 'Escalier', hall.zone, 'Couloir B']) {
    assert.equal(guidedExit('wing', hub.zone, 1, next, hall.zone), next === 'Couloir B')
    assert.equal(guidedExit('atrium', hall.zone, 1, next), typeof next === 'string' && next.startsWith('Couloir'))
  }
})

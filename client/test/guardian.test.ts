import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { guardian, type Anchor } from '../src/guardian.ts'

const make = () => {
  const scene = new Scene()
  const keeper = guardian(scene)
  scene.updateMatrixWorld(true)
  return keeper
}
const at = (keeper: ReturnType<typeof make>, name: Anchor) => keeper.anchor(name, new Vector3())
// Steps the keeper for a duration at 60 Hz; returns how many steps moved it.
function run(keeper: ReturnType<typeof make>, clock: { now: number }, ms: number, near: boolean, talking: boolean, motion = 'normal') {
  let moved = 0
  for (let end = clock.now + ms; clock.now < end; clock.now += 1000 / 60) {
    if (keeper.update(clock.now, near, talking, motion)) moved++
  }
  return moved
}
const instances = (keeper: ReturnType<typeof make>) => Array.from(keeper.mesh.instanceMatrix.array)

test('far away, the keeper writes: nib on the page, hood bowed, quill moving', () => {
  const keeper = make(), clock = { now: 0 }
  run(keeper, clock, 100, false, false)
  const eyesWriting = at(keeper, 'eyes')
  const tips: Vector3[] = []
  for (let i = 0; i < 20; i++) {
    run(keeper, clock, 150, false, false)
    const nib = at(keeper, 'nib')
    assert.ok(nib.distanceTo(at(keeper, 'page')) < 2, `nib ${nib.toArray()} near the page`)
    tips.push(nib)
  }
  const spread = new Box3().setFromPoints(tips).getSize(new Vector3())
  assert.ok(spread.x > .8, 'the nib travels along the line')
  run(keeper, clock, 1000, true, false)
  const eyesUp = at(keeper, 'eyes')
  assert.ok(eyesWriting.y < eyesUp.y - .3 && eyesWriting.z > eyesUp.z, 'the hood bows forward over the book')
})

test('near, the keeper stops writing, looks up and then holds still', () => {
  const keeper = make(), clock = { now: 0 }
  run(keeper, clock, 500, false, false)
  const nibWriting = at(keeper, 'nib')
  const moved = run(keeper, clock, 200, true, false)
  assert.ok(moved > 5, 'the transition is drawn frame by frame')
  run(keeper, clock, 1000, true, false)
  assert.ok(at(keeper, 'nib').distanceTo(at(keeper, 'page')) > 4, 'the quill is lifted off the page')
  assert.ok(at(keeper, 'nib').distanceTo(nibWriting) > 3)
  const still = instances(keeper)
  assert.equal(run(keeper, clock, 2000, true, false), 0, 'no idle redraw once settled')
  assert.deepEqual(instances(keeper), still)
})

test('talking offers the book forward on the supporting hand, closing withdraws it', () => {
  const keeper = make(), clock = { now: 0 }
  run(keeper, clock, 300, false, false)
  const lap = at(keeper, 'book')
  run(keeper, clock, 1500, true, true)
  const offered = at(keeper, 'book'), hand = at(keeper, 'hold')
  assert.ok(offered.z > lap.z + 4 && offered.y > lap.y + .5, 'the book comes forward and up')
  assert.ok(hand.y < offered.y && hand.z < offered.z && Math.abs(hand.x - offered.x) < 2, 'the glove supports it from below')
  // Talking from afar (the hint button) does not stretch the book toward nobody.
  const far = make(), farClock = { now: 0 }
  run(far, farClock, 1500, false, true)
  assert.ok(at(far, 'book').distanceTo(lap) < 1e-6)
  run(keeper, clock, 1500, true, false)
  assert.ok(at(keeper, 'book').distanceTo(lap) < 1e-6, 'closing the phone takes it back to the lap')
})

test('transitions ease in steps no larger than a frame allows', () => {
  for (const motion of ['normal', 'soft']) {
    const keeper = make(), clock = { now: 0 }
    run(keeper, clock, 100, true, false, motion)
    let previous = at(keeper, 'book'), largest = 0
    for (let i = 0; i < 90; i++) {
      run(keeper, clock, 1000 / 60, true, true, motion)
      const book = at(keeper, 'book')
      largest = Math.max(largest, book.distanceTo(previous))
      previous = book
    }
    assert.ok(largest > 0 && largest < .6, `${motion}: largest book step ${largest}`)
  }
})

test('soft motion writes smaller and settles slower than normal', () => {
  const spread = (motion: string) => {
    const keeper = make(), clock = { now: 0 }, tips: Vector3[] = []
    for (let i = 0; i < 40; i++) {
      run(keeper, clock, 100, false, false, motion)
      tips.push(at(keeper, 'nib'))
    }
    return new Box3().setFromPoints(tips).getSize(new Vector3()).length()
  }
  assert.ok(spread('soft') < spread('normal') * .8)
  const progress = (motion: string) => {
    const keeper = make(), clock = { now: 0 }
    run(keeper, clock, 100, true, false, motion)
    const lap = at(keeper, 'book')
    run(keeper, clock, 300, true, true, motion)
    return at(keeper, 'book').distanceTo(lap)
  }
  assert.ok(progress('soft') < progress('normal'))
})

test('motion off: static poses, switched at once, never redrawn idle', () => {
  const keeper = make(), clock = { now: 0 }
  assert.equal(keeper.update(0, false, false, 'off'), true, 'the first frame shows the pose')
  const writing = instances(keeper)
  assert.ok(at(keeper, 'nib').distanceTo(at(keeper, 'page')) < 1, 'the static pose still writes')
  assert.equal(run(keeper, clock, 3000, false, false, 'off'), 0, 'far away: nothing moves')
  assert.deepEqual(instances(keeper), writing)
  assert.equal(keeper.update(clock.now += 16, true, true, 'off'), true)
  const offered = at(keeper, 'book')
  assert.equal(run(keeper, clock, 3000, true, true, 'off'), 0)
  assert.ok(offered.distanceTo(at(keeper, 'book')) < 1e-6, 'the offer is reached in one step')
})

test('bounds and picking follow the pose', () => {
  const keeper = make(), clock = { now: 0 }, { mesh } = keeper
  const covers = () => {
    const box = mesh.boundingBox!, sphere = mesh.boundingSphere!, m = new Matrix4(), p = new Vector3()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      p.setFromMatrixPosition(m)
      assert.ok(box.containsPoint(p) && sphere.containsPoint(p), `instance ${i} inside the bounds`)
    }
  }
  run(keeper, clock, 200, false, false)
  covers()
  run(keeper, clock, 1500, true, true)
  covers()
  // A ray straight at the offered book, from the visitor's side, hits the keeper.
  const book = mesh.localToWorld(at(keeper, 'book'))
  const front = mesh.localToWorld(at(keeper, 'book').add(new Vector3(0, 0, 30)))
  const ray = new Raycaster(front, book.clone().sub(front).normalize())
  const hit = ray.intersectObject(mesh)[0]
  assert.ok(hit, 'the offered book is pickable')
  assert.ok(hit.point.distanceTo(book) < .2)
})

test('the stole, shins and boots are shorter and the hood stays tilted', () => {
  const keeper = make(), m = new Matrix4(), p = new Vector3(), s = new Vector3(), q = new Box3()
  q.makeEmpty()
  for (let i = 0; i < keeper.mesh.count; i++) {
    keeper.mesh.getMatrixAt(i, m)
    p.setFromMatrixPosition(m)
    s.setFromMatrixScale(m)
    q.expandByPoint(p.clone().addScaledVector(s, -.5))
  }
  // The old boots reached -11.6 voxels; 22 % shorter legs stop near -9.
  assert.ok(q.min.y > -9.2 && q.min.y < -8.8, `lowest voxel ${q.min.y}`)
  const eyes = at(keeper, 'eyes')
  assert.ok(Math.abs(eyes.x) > .1, 'the hood leans to one side')
})

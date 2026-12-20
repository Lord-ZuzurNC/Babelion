import test from 'node:test'
import assert from 'node:assert/strict'
import { bookHand } from '../src/hands.ts'

test('the phone occupies the right hand and the lamp the left', () => {
  assert.equal(bookHand(false, false), 'right')
  assert.equal(bookHand(false, true), 'right')
  assert.equal(bookHand(true, false), 'left')
  assert.equal(bookHand(true, true), null)
})

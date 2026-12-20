import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogs, names, t } from '../src/i18n.ts'
import { letters, sweep } from '../src/scramble.ts'

test('each translation preserves the English keys and named placeholders', () => {
  const fields = (text: string) => text.match(/\{\w+\}/g)?.sort()
  assert.deepEqual(Object.keys(catalogs), Object.keys(names))
  for (const [locale, catalog] of Object.entries(catalogs)) {
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(catalogs.en).sort(), locale)
    for (const [key, text] of Object.entries(catalog)) {
      assert(text.trim(), locale + key)
      assert.deepEqual(fields(text), fields(catalogs.en[key as keyof typeof catalog]), locale + key)
    }
  }
  assert.equal(catalogs.en.motto, 'Every word. Every world.')
  assert.equal(catalogs.fr.motto, 'Chaque mot. Chaque monde.')
  assert(t('pSuccess', { version: '1.2.3', ms: 14 }).includes('1.2.3 · 14 ms'))
})

test('noise advances left to right with a full-width hold on both schedules', () => {
  for (const [first, edge, hold] of [[true, 1300, 400], [false, 400, 200]] as const) {
    assert.deepEqual(sweep(0, first), { left: 0, right: 0 })
    assert.deepEqual(sweep(edge / 2, first), { left: 0, right: .5 })
    for (const ms of [edge, edge + hold]) assert.deepEqual(sweep(ms, first), { left: 0, right: 1 })
    assert.deepEqual(sweep(edge * 1.5 + hold, first), { left: .5, right: 1 })
    assert.deepEqual(sweep(edge * 2 + hold, first), { left: 1, right: 1 })
  }
  assert.match(letters(100, 4), /^[A-Z]{100}$/)
  assert.equal(letters(10, 4), 'XHSYUIOOLN')
  assert.notEqual(letters(100, 4), letters(100, 5))
})

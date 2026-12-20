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

test('noise advances left to right with a full-width hold for two seconds', () => {
  assert.deepEqual(sweep(-1), { left: 0, right: 0 })
  assert.deepEqual(sweep(250), { left: 0, right: .5 })
  for (const ms of [500, 1500]) assert.deepEqual(sweep(ms), { left: 0, right: 1 })
  assert.deepEqual(sweep(1750), { left: .5, right: 1 })
  assert.deepEqual(sweep(2000), { left: 1, right: 1 })
  assert.match(letters(100, 4), /^[A-Z]{100}$/)
  assert.equal(letters(10, 4), 'XHSYUIOOLN')
  assert.notEqual(letters(100, 4), letters(100, 5))
})

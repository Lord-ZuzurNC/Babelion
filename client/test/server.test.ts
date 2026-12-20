import test from 'node:test'
import assert from 'node:assert/strict'
import { healthURL, probe } from '../src/server.ts'

test('probe accepts only HTTP origins without credentials or URL data', () => {
  assert.equal(healthURL('https://host:9443').href, 'https://host:9443/health')
  assert.equal(healthURL('http://[::1]:8080/').href, 'http://[::1]:8080/health')
  for (const address of ['file:///', 'ftp://host', 'https://me:pass@host', 'http://host/?x', 'https://host/path', 'https://host/#x']) {
    assert.throws(() => healthURL(address))
  }
})

test('probe rejects errors and invalid versions without following redirects', async t => {
  const url = healthURL('https://example.org')
  const fetch = t.mock.method(globalThis, 'fetch', (_url: URL, init: RequestInit) => {
    assert.equal(init.redirect, 'error')
    assert.equal(init.credentials, 'omit')
    return Response.json({ version: '0.1.0-beta.1' })
  })
  assert.equal(await probe(url), '0.1.0-beta.1')
  for (const response of [new Response('', { status: 503 }), Response.json({ version: 'wrong' }), Response.json({})]) {
    fetch.mock.mockImplementation(() => response)
    await assert.rejects(probe(url))
  }
})

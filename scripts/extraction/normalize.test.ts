import assert from 'node:assert/strict'
import test from 'node:test'
import { clean, legacyPath, money } from './normalize'

test('currency preserves contact, missing and zero as different source states', () => {
  assert.equal(money('Liên hệ'), null)
  assert.equal(money(''), null)
  assert.equal(money('0 đ'), 0)
  assert.equal(money('17.000.000đ'), 17000000)
  assert.equal(money('1,2 triệu'), null)
})

test('Wget aliases and original query URLs normalize consistently', () => {
  assert.equal(legacyPath('/index.html'), '/')
  assert.equal(legacyPath('/aqua@p=2.html'), '/aqua?p=2')
  assert.equal(legacyPath('/aqua', '?p=2'), '/aqua?p=2')
  assert.equal(clean('Liên  hệ'), 'Liên hệ')
})

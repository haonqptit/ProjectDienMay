import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { getPayload } from 'payload'
import config from '../../src/payload.config'
import type { Product, User } from '../../src/payload-types'

test('published catalog, editor restrictions and isolated contact records', async () => {
  const cms = await getPayload({ config })
  const key = 'qa-' + randomUUID()
  let editor: User | undefined
  let product: Product | undefined
  let contact: number | undefined
  try {
    editor = await cms.create({ collection: 'users',
      data: { email: key + '@example.test', password: randomUUID(), role: 'editor' }, overrideAccess: true })
    const editorUser = { ...editor, collection: 'users' as const }
    const products = { collection: 'products' as const, overrideAccess: false }
    product = await cms.create({ ...products, user: editorUser, draft: true, data: { name: 'Kiểm thử', slug: key, originalPrice: 0 } })
    const where = { slug: { equals: key } }
    assert.equal((await cms.find({ ...products, where, draft: true })).totalDocs, 0)
    assert.equal((await cms.find({ ...products, where, draft: true, user: editorUser })).totalDocs, 1)
    await cms.update({ ...products, id: product.id, user: editorUser, data: { _status: 'published' } })
    const visible = (await cms.find({ ...products, where })).docs[0]
    assert.equal(visible?.originalPrice, 0)
    assert.equal(visible?.effectivePrice, 0)
    await assert.rejects(cms.create({ collection: 'categories', user: editorUser, overrideAccess: false,
      data: { slug: key, name: 'Kiểm thử trùng URL' } }))
    await assert.rejects(cms.updateGlobal({ slug: 'theme-settings', user: editorUser, overrideAccess: false, data: {} }))
    await assert.rejects(cms.create({ collection: 'users', user: editorUser, overrideAccess: false,
      data: { email: 'no-' + key + '@example.test', password: randomUUID(), role: 'super-admin' } }))
    contact = (await cms.create({ collection: 'contacts', data: { name: key, phone: '000000000000' } })).id
    const contacts = { collection: 'contacts' as const, overrideAccess: false }
    await assert.rejects(cms.findByID({ ...contacts, id: contact }))
    await assert.rejects(cms.findByID({ ...contacts, id: contact, user: editorUser }))
    await assert.rejects(cms.create({ ...contacts, data: { name: key, phone: '000000000000' } }))
  } finally {
    if (contact) await cms.delete({ collection: 'contacts', id: contact })
    if (product) await cms.delete({ collection: 'products', id: product.id })
    if (editor) await cms.delete({ collection: 'users', id: editor.id })
    await cms.destroy()
    await cms.db.pool?.end()
  }
})

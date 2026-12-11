import 'dotenv/config'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { load } from 'cheerio'
import z from 'zod'

const { values } = parseArgs({ options: { base: { type: 'string' } } })
const origin = new URL(values.base ?? process.env.SITE_URL ?? 'http://localhost:3000')
const route = z.string().regex(/^\/(?![\\\/])[^\\\u0000-\u001F]*$/)
const inventory = z.array(z.object({ sourcePath: route, legacyPath: route }))
  .parse(JSON.parse(await readFile('data/processed/url-map.json', 'utf8')))

function fetchPath(path: string) {
  return fetch(new URL(path, origin), { redirect: 'manual', signal: AbortSignal.timeout(45_000) })
}

const errors: string[] = []
for (let i = 0; i < inventory.length; i += 4) {
  await Promise.all(inventory.slice(i, i + 4).map(async row => {
    try {
      const [page, alias] = await Promise.all([fetchPath(row.legacyPath), fetchPath(row.sourcePath)])
      const location = alias.headers.get('location')
      await Promise.all([page.body?.cancel(), alias.body?.cancel()])
      assert.equal(page.status, 200)
      assert.equal(alias.status, 301)
      assert.ok(location)
      assert.equal(new URL(location, origin).href, new URL(row.legacyPath, origin).href)
    } catch (error) {
      errors.push(row.legacyPath + ' ' + String(error))
    }
  }))
}
assert.deepEqual(errors, [])
for (const path of ['/admin', '/api/health', '/robots.txt', '/sitemap.xml', '/tim-kiem?keyword=aqua', '/san-pham?price=contact']) {
  const response = await fetchPath(path)
  assert.equal(response.status, 200, path)
  await response.body?.cancel()
}
const notFound = await fetchPath('/__smoke_missing__')
assert.equal(notFound.status, 404)
await notFound.body?.cancel()
const contacts = await fetchPath('/api/contacts')
assert.ok([401, 403].includes(contacts.status))
await contacts.body?.cancel()
const contactPage = await fetchPath('/lien-he')
const map = load(await contactPage.text())('.store-map')
assert.equal(map.find('a').attr('href'), 'https://maps.app.goo.gl/987bqKrznWbepuCW6')
assert.equal(map.find('iframe').attr('loading'), 'lazy')
assert.equal(new URL(map.find('iframe').attr('src') ?? '').searchParams.get('q'), '20.9163282,106.681591')
const homepage = await fetchPath('/')
const images = load(await homepage.text())('main img[src]').slice(0, 3).toArray()
assert.ok(images.length, 'Homepage includes public images')
for (const image of images) {
  const src = route.parse(image.attribs.src)
  const response = await fetchPath(src)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^image\//)
  await response.body?.cancel()
}
console.log(inventory.length + ' public URLs and ' + inventory.length + ' Wget aliases verified')

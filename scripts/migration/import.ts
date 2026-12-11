import 'dotenv/config'
import { createHash } from 'node:crypto'
import { readFile, realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { load } from 'cheerio'
import { JSDOM } from 'jsdom'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { getPayload, type CollectionSlug, type GlobalSlug } from 'payload'
import z from 'zod'
import config from '../../src/payload.config'

const { values } = parseArgs({ options: {
  mirror: { type: 'string' }, data: { type: 'string', default: 'data/processed' },
  'dry-run': { type: 'boolean' },
} })
if (!values.mirror) throw new Error('Pass --mirror with the local Wget directory')
const root = await realpath(values.mirror)
const dry = values['dry-run'] ?? false

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const route = z.string().regex(/^\/(?![\/\\])[^\\\u0000-\u001F]*$/)
const pathName = z.string().min(1)
const nullableText = z.string().nullable()
const link = z.object({ name: z.string().min(1), path: route })
const seo = z.object({ title: z.string(), description: z.string() })
const identity = z.object({
  name: z.string().min(1), slug, legacyUrl: z.url(), sourceHtml: pathName, seo,
})
const product = identity.extend({
  sku: nullableText, category: link.nullable(), brand: link.nullable(),
  originalPrice: z.number().int().nonnegative().nullable(), salePrice: z.number().int().nonnegative().nullable(),
  contactPrice: z.boolean(), shortDescription: nullableText, descriptionHtml: nullableText,
  mainImage: nullableText, gallery: z.array(pathName), specifications: z.array(z.object({ label: z.string(), value: z.string() })),
  related: z.array(route), warranty: nullableText,
})
const category = identity.extend({ parent: route.nullable(), order: z.number().int(), image: nullableText })
const article = identity.extend({
  kind: z.enum(['page', 'policy', 'post', 'contact', 'service']), descriptionHtml: nullableText,
  sourceDate: nullableText, image: nullableText,
})
const banner = z.object({ slug, image: pathName, alt: z.string(), target: route.nullable() })
const promotion = identity.extend({ products: z.array(route) })
const media = z.object({
  id: z.string().regex(/^[a-f0-9]{64}$/), files: z.array(pathName).min(1), alt: z.string(),
  format: z.enum(['jpeg', 'png', 'webp', 'avif', 'gif']),
  width: z.number().int().positive(), height: z.number().int().positive(),
})
const settings = z.object({
  name: z.string().min(1), seo, logo: nullableText, favicon: nullableText,
  hotline: nullableText, email: nullableText, address: nullableText, facebook: nullableText, zalo: nullableText,
  primaryMenu: z.array(link), footerMenu: z.array(link),
})
type Identity = z.infer<typeof identity>
type Article = z.infer<typeof article>
type Id = number
const errors: { record: string; error: string }[] = []
const counts: Record<string, { created: number; existing: number }> = {}
function error(record: string, issue: unknown) {
  const details = issue instanceof Error && 'data' in issue ? JSON.stringify(issue.data) : ''
  errors.push({ record, error: (issue instanceof Error ? issue.message : String(issue)) + (details ? ' ' + details : '') })
}
async function read(file: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(values.data, file + '.json'), 'utf8'))
}
async function records<T extends z.ZodType>(file: string, schema: T): Promise<z.infer<T>[]> {
  const data = z.array(z.unknown()).parse(await read(file))
  return data.flatMap((row, i) => {
    const record = schema.safeParse(row)
    if (record.success) return [record.data]
    error(file + '[' + i + ']', record.error)
    return []
  })
}
const [products, categories, brands, posts, pages, services, banners, promotions, manifest, site] = await Promise.all([
  records('products', product), records('categories', category), records('brands', identity),
  records('posts', article), records('pages', article), records('services', article),
  records('banners', banner), records('promotions', promotion), records('media-manifest', media),
  read('site-settings').then(data => settings.parse(data)),
])

const selected = new Set<string>()
function keep(...files: (string | null | undefined)[]) { for (const file of files) if (file) selected.add(file) }
for (const item of products) keep(item.mainImage, ...item.gallery)
for (const item of categories) keep(item.image)
for (const item of [...posts, ...pages, ...services]) keep(item.image)
for (const item of banners) keep(item.image)
keep(site.logo, site.favicon)
for (const item of [...products, ...posts, ...pages, ...services]) {
  if (item.descriptionHtml) load(item.descriptionHtml, undefined, false)('img[src]').each((_, node) => {
    keep(node.attribs.src.replace(/^\//, ''))
  })
}
const mediaIds = new Map<string, Id>()
const wanted = manifest.filter(item => item.files.some(file => selected.has(file)))
const unmatched = [...selected].filter(file => !manifest.some(item => item.files.includes(file)))
for (const file of unmatched) error(file, 'Missing an entry in media-manifest.json')

const db = dry ? null : await getPayload({ config })
const lexical = db ? await editorConfigFactory.default({ config: db.config }) : null

function tally(key: string, existing: boolean) {
  const entry = counts[key] ??= { created: 0, existing: 0 }
  entry[existing ? 'existing' : 'created']++
}

async function verifiedFile(file: string, expected: string) {
  const requested = path.resolve(root, file)
  const resolved = await realpath(requested)
  const relative = path.relative(root, resolved)
  if (path.isAbsolute(relative) || relative === '..' || relative.startsWith('..' + path.sep)) throw new Error('Media path escapes mirror')
  const info = await stat(resolved)
  if (!info.isFile() || info.size > 12 * 1024 * 1024) throw new Error('Unsupported file size')
  const data = await readFile(resolved)
  if (createHash('sha256').update(data).digest('hex') !== expected) throw new Error('SHA-256 differs from the manifest')
  return data
}

async function upsert(collection: CollectionSlug, key: string, data: Record<string, unknown>) {
  if (!db) { tally(collection, false); return 0 }
  const existing = await db.find({ collection, where: { slug: { equals: key } }, limit: 1, depth: 0, draft: true })
  if (existing.docs[0]) { tally(collection, true); return existing.docs[0].id as Id }
  const item = await db.create({ collection, data: { ...data, slug: key, _status: 'published' } as never,
    depth: 0, overrideAccess: true })
  tally(collection, false)
  return item.id as Id
}
const ids = new Map<string, Id>()
const newlyCreated = new Set<string>()
async function importRecord(collection: CollectionSlug, item: Identity, extra: () => Promise<Record<string, unknown>>) {
  try {
    const before = counts[collection]?.created ?? 0
    const { name, slug, legacyUrl, sourceHtml, seo } = item
    const id = await upsert(collection, slug, { name, legacyUrl, sourceHtml, seo, ...(await extra()) })
    ids.set('/' + item.slug, id)
    if ((counts[collection]?.created ?? 0) > before) newlyCreated.add(collection + '/' + item.slug)
  } catch (issue) { error(collection + '/' + item.slug, issue) }
}

function date(value: string | null) {
  const match = value?.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})\s*(AM|PM))?/i)
  if (!match) return undefined
  const [, day, month, year, hour, minute, period] = match
  const h = hour ? (Number(hour) % 12) + (period.toUpperCase() === 'PM' ? 12 : 0) : 0
  const converted = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), h - 7, Number(minute ?? 0)))
  return Number.isFinite(converted.valueOf()) ? converted.toISOString() : undefined
}

async function rich(html: string | null) {
  if (!html || !lexical) return undefined
  const $ = load(html, undefined, false)
  $('img[src]').each((_, img) => {
    const id = mediaIds.get(img.attribs.src.replace(/^\//, ''))
    if (id) $(img).attr('data-lexical-upload-id', String(id)).attr('data-lexical-upload-relation-to', 'media')
    else $(img).remove()
  })
  const state = convertHTMLToLexical({ editorConfig: lexical, html: $.html(), JSDOM })
  function normalizeUpload(node: unknown) {
    if (!node || typeof node !== 'object') return
    if ('type' in node && node.type === 'upload' && 'value' in node &&
      typeof node.value === 'string' && /^\d+$/.test(node.value)) node.value = Number(node.value)
    if ('children' in node && Array.isArray(node.children)) node.children.forEach(normalizeUpload)
  }
  normalizeUpload(state.root)
  return state
}
function image(file: string | null | undefined) { return file ? mediaIds.get(file) : undefined }

try {
  for (const item of wanted) {
    const file = item.files.find(name => selected.has(name))!
    try {
      const bytes = await verifiedFile(file, item.id)
      const old = db ? (await db.find({
        collection: 'media', where: { sourceHash: { equals: item.id } }, limit: 1, depth: 0,
      })).docs[0] : undefined
      const doc = old ?? (db ? await db.create({ collection: 'media', data: {
        alt: item.alt || path.basename(file, path.extname(file)).replaceAll('-', ' '), originalSource: file, sourceHash: item.id,
      }, file: { data: bytes, size: bytes.length, mimetype: 'image/' + item.format, name: item.id + '.' + item.format } }) : null)
      if (doc) for (const label of item.files) mediaIds.set(label, doc.id as Id)
      tally('media', !!old)
    } catch (issue) { error(file, issue) }
  }

  for (const item of categories) await importRecord('categories', item, async () => ({
    order: item.order, image: image(item.image), parent: item.parent ? ids.get(item.parent) : undefined,
  }))
  for (const item of brands) await importRecord('brands', item, async () => ({}))
  for (const item of products) await importRecord('products', item, async () => ({
    sku: item.sku, category: item.category ? ids.get(item.category.path) : undefined,
    brand: item.brand ? ids.get(item.brand.path) : undefined,
    originalPrice: item.originalPrice, salePrice: item.salePrice, contactPrice: item.contactPrice,
    shortDescription: item.shortDescription, description: await rich(item.descriptionHtml), mainImage: image(item.mainImage),
    gallery: item.gallery.flatMap(file => image(file) ? [{ image: image(file) }] : []),
    specifications: item.specifications, warranty: item.warranty,
  }))
  for (const item of products) {
    if (!db || !newlyCreated.has('products/' + item.slug) || !item.related.length) continue
    try {
      const id = ids.get('/' + item.slug)!
      const related = item.related.flatMap(key => ids.has(key) ? [ids.get(key)!] : []).slice(0, 20)
      if (related.length) await db.update({ collection: 'products', id, data: { related }, overrideAccess: true, depth: 0 })
    } catch (issue) { error('related/' + item.slug, issue) }
  }
  async function importArticle(collection: 'posts' | 'pages' | 'services', item: Article) {
    await importRecord(collection, item, async () => ({
      kind: collection === 'pages' ? item.kind : undefined,
      description: await rich(item.descriptionHtml), image: image(item.image), publishedAt: date(item.sourceDate),
    }))
  }
  for (const item of posts) await importArticle('posts', item)
  for (const item of pages) await importArticle('pages', item)
  for (const item of services) await importArticle('services', item)
  for (const [index, item] of banners.entries()) {
    try {
      const id = await upsert('banners', item.slug, { name: item.alt || 'Banner trang chủ', image: image(item.image),
        target: item.target, order: index,
      })
      ids.set('banner:' + item.slug, id)
    } catch (issue) { error('banners/' + item.slug, issue) }
  }
  for (const item of promotions) await importRecord('promotions', item, async () => {
    if (db && item.products.some(key => !ids.has(key))) throw new Error('Missing one or more product relationships')
    return { products: item.products.flatMap(key => ids.has(key) ? [ids.get(key)!] : []) }
  })

  const globalData: [GlobalSlug, Record<string, unknown>][] = [
    ['site-settings', { name: site.name, logo: image(site.logo), favicon: image(site.favicon) }],
    ['seo-settings', { seo: site.seo }],
    ['header', { menu: site.primaryMenu }],
    ['footer', { menu: site.footerMenu }],
    ['contact-settings', { hotline: site.hotline, email: site.email, address: site.address, facebook: site.facebook, zalo: site.zalo }],
    ['homepage', { banners: banners.flatMap(item => ids.has('banner:' + item.slug) ? [ids.get('banner:' + item.slug)!] : []) }],
  ]
  for (const [key, data] of globalData) {
    try {
      const previous = db ? await db.findGlobal({ slug: key, depth: 0 }) : undefined
      if (previous?.updatedAt) { tally('globals', true); continue }
      await db?.updateGlobal({ slug: key, data: data as never, depth: 0, overrideAccess: true })
      tally('globals', false)
    } catch (issue) { error('globals/' + key, issue) }
  }
} finally {
  await db?.destroy()
  await db?.db.pool?.end()
}
console.log(JSON.stringify({ dryRun: dry, counts, errors }, null, 2))
if (errors.length) process.exitCode = 1

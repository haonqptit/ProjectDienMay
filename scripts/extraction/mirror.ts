import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { load, type CheerioAPI } from 'cheerio'
import sharp from 'sharp'
import { clean, legacyPath, money } from './normalize'

const options = parseArgs({ options: {
  mirror: { type: 'string' }, out: { type: 'string', default: 'data/processed' },
  audit: { type: 'boolean' }, 'dry-run': { type: 'boolean' },
} }).values
if (!options.mirror) throw new Error('Pass --mirror with the local Wget directory')
const root = realpathSync(options.mirror)
const out = path.resolve(options.out)
function within(parent: string, child: string) {
  const relative = path.relative(parent, child)
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))
}
let existing = out
while (!existsSync(existing)) existing = path.dirname(existing)
if (within(root, out) || within(root, path.resolve(realpathSync(existing), path.relative(existing, out)))) {
  throw new Error('Output must be outside the mirror')
}
function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).filter(x => x.name !== '.git' && !x.isSymbolicLink())
    .flatMap(x => x.isDirectory() ? files(path.join(dir, x.name)) :
      x.isFile() ? [path.relative(root, path.join(dir, x.name)).split(path.sep).join('/')] : [])
}
const inventory = files(root).sort()
const inventorySet = new Set(inventory)
const errors: { file: string; error: string }[] = []
const origin = 'https://dienmayhuyhoang.vn'
function urlFor(value: string | undefined, file = 'index.html') {
  if (!value || value.startsWith('#')) return undefined
  try { return new URL(value, new URL(file, origin)) } catch { return undefined }
}
function localFile(value: string | undefined, file: string) {
  const url = urlFor(value, file)
  if (!url || !['http:', 'https:'].includes(url.protocol) || !['dienmayhuyhoang.vn', 'www.dienmayhuyhoang.vn'].includes(url.hostname)) return
  try { return decodeURIComponent(url.pathname.slice(1)) || 'index.html' } catch { return undefined }
}
function getPath(value: string | undefined, file?: string) {
  const url = urlFor(value, file)
  if (!url || !localFile(value, file ?? 'index.html')) return
  return legacyPath(url.pathname, url.search)
}
function unique<T>(values: T[]) { return [...new Set(values)] }
function links($: CheerioAPI, selector: string, file: string) {
  return $(selector).toArray().flatMap(node => {
    const item = $(node)
    const url = getPath(item.attr('href'), file)
    const name = clean(item.text() || item.attr('title'))
    return url && name ? [{ name, path: url }] : []
  })
}
function metadata($: CheerioAPI) {
  const openGraph = Object.fromEntries($('meta[property^="og:"]').toArray().map(node => [
    $(node).attr('property')!.slice(3), $(node).attr('content') ?? '',
  ]))
  const structuredData = $('script[type="application/ld+json"]').toArray().flatMap(node => {
    try { return [JSON.parse($(node).text()) as unknown] } catch { return [] }
  })
  return { title: clean($('title').text()), description: clean($('meta[name=description]').attr('content')),
    canonical: $('link[rel=canonical]').attr('href') ?? null, openGraph, structuredData }
}
const documents = inventory.filter(f => /\.html?$/i.test(f) && !f.startsWith('extensions/')).flatMap(file => {
  try {
    const $ = load(readFileSync(path.join(root, file), 'utf8'))
    const seo = metadata($)
    const observed = getPath(seo.openGraph.url, file)
    const sourcePath = '/' + file
    const url = observed ?? legacyPath(sourcePath)
    const name = clean($('.title-pro-detail, .content-main .title-main h2').first().text()) ||
      clean($('h1').first().text()) || clean(seo.openGraph.title) || seo.title ||
      (url === '/tin-tuc' ? 'Tin tức' : '')
    if (!name || !url) throw new Error('Missing title or URL')
    return [{ file, $, url, sourcePath, observed: !!observed, name, seo }]
  } catch (error) {
    errors.push({ file, error: String(error) })
    return []
  }
})
const home = documents.find(d => d.url === '/')
if (!home) throw new Error('Homepage missing')
const categoryLinks = links(home.$, '.second-menu a', home.file)
const categoryPaths = new Set(categoryLinks.map(x => x.path))
const postPaths = new Set(documents.filter(d => d.$('.row-news').length)
  .flatMap(d => links(d.$, '.row-news .service-item a', d.file).map(x => x.path)))
const brandPaths = new Set(documents.flatMap(d => links(d.$, '.top-info-pro-detail a', d.file).map(x => x.path)))
const policyPaths = new Set(links(home.$, '.footerTern a', home.file).map(x => x.path))
const classify = (d: typeof home) => {
  const base = d.url.split('?')[0]
  if (d.url.includes('?')) return 'pagination'
  if (d.url === '/') return 'home'
  if (d.$('.grid-pro-detail').length) return 'product'
  if (categoryPaths.has(base)) return 'category'
  if (brandPaths.has(base) || (d.$('.product-item').length && !['/san-pham', '/flash-sale'].includes(base))) return 'brand'
  if (policyPaths.has(base) || base === '/chinh-sach') return 'policy'
  if (postPaths.has(base) && d.$('.content-main .title-main').length) return 'post'
  if (d.$('.row-news').length && base === '/tin-tuc') return 'news'
  if (d.$('.contact-form').length) return 'contact'
  if (base === '/sua-chua') return 'service'
  if (base === '/san-pham') return 'catalog'
  if (base === '/flash-sale') return 'promotion'
  if (d.$('.content-main').length) return 'page'
  return 'unknown'
}
const urlMap = documents.map(d => ({ sourcePath: d.sourcePath, legacyPath: d.url, proposedPath: d.url,
  evidence: d.observed ? 'og:url' : 'filename', template: classify(d), title: d.name,
  listingSize: d.$('.product-item__text h3 a').length }))
const observedPaths = new Set(urlMap.map(x => x.legacyPath))
const missingPages = new Map<string, Set<string>>()
const missingImages = new Map<string, Set<string>>()
const externalHosts = new Map<string, number>()
const mediaRefs = new Map<string, string>()
function mark(map: Map<string, Set<string>>, value: string, file: string) {
  const refs = map.get(value) ?? new Set<string>()
  refs.add(file)
  map.set(value, refs)
}
function image(value: string | undefined, file: string, alt?: string) {
  const local = localFile(value, file)
  if (!local) return null
  if (!inventorySet.has(local)) { mark(missingImages, local, file); return null }
  if (/\.(?:png|jpe?g|webp|avif|gif)$/i.test(local)) {
    if (!mediaRefs.has(local) || (!mediaRefs.get(local) && alt)) mediaRefs.set(local, clean(alt))
    return local
  }
  return null
}
const forms = new Map<string, number>()
const endpoints = new Set<string>()
const libraryHeaders = new Set<string>()
for (const file of inventory.filter(f => /\.(?:js|css)(?:@.*)?$/i.test(f))) {
  const content = readFileSync(path.join(root, file), 'utf8')
  for (const m of content.matchAll(/ajax\/[\w.-]+\.php/gi)) endpoints.add(m[0])
  for (const m of content.matchAll(/(?:jQuery v\d[\d.]+|Bootstrap v\d[\d.]+|Font Awesome [\w ]{0,10}\d[\d.]+|Owl Carousel|Magic Zoom(?: Plus)?|slick-carousel|fancybox|animate\.css)/gi))
    libraryHeaders.add(m[0].toLowerCase())
}
for (const { $, file } of documents) {
  for (const match of $.html().matchAll(/ajax\/[\w.-]+\.php/gi)) endpoints.add(match[0])
  $('a[href], img[src], script[src], link[href], iframe[src], source[src]').each((_, node) => {
    const element = $(node)
    const value = element.attr('href') ?? element.attr('src')
    const url = urlFor(value, file)
    if (!url || !['https:', 'http:'].includes(url.protocol)) return
    const local = localFile(value, file)
    if (!local) { externalHosts.set(url.hostname, (externalHosts.get(url.hostname) ?? 0) + 1); return }
    if (node.tagName === 'img' || node.tagName === 'source') { image(value, file, element.attr('alt')); return }
    if (node.tagName !== 'a' || (!/\.html?$/i.test(local) && /\.[a-z0-9]+$/i.test(local))) return
    const key = getPath(value, file)
    if (key && !observedPaths.has(key)) mark(missingPages, key, file)
  })
  $('form').each((_, node) => {
    const form = $(node)
    const signature = JSON.stringify({ class: form.attr('class'), method: form.attr('method') ?? 'get',
      action: form.attr('action') ?? null, fields: form.find('input:not([type=hidden]), textarea, select').toArray()
        .map(field => $(field).attr('name') ?? $(field).attr('class')) })
    forms.set(signature, (forms.get(signature) ?? 0) + 1)
  })
}
const filesByExt: Record<string, { count: number; bytes: number }> = {}
const folders: Record<string, { count: number; bytes: number }> = {}
const total = { count: inventory.length, bytes: 0 }
for (const file of inventory) {
  const size = statSync(path.join(root, file)).size
  const ext = path.extname(file.replace(/\.woff2\.html$/i, '.woff2')).toLowerCase().replace(/@.*$/, '') || '(none)'
  const folder = file.includes('/') ? file.split('/')[0] : '(root)'
  for (const [group, key] of [[filesByExt, ext], [folders, folder]] as const) {
    const entry = group[key] ??= { count: 0, bytes: 0 }
    entry.count++
    entry.bytes += size
  }
  total.bytes += size
}
const sortedRefs = (map: Map<string, Set<string>>) => [...map].sort(([a], [b]) => a.localeCompare(b))
  .map(([target, sources]) => ({ target, sources: [...sources].sort() }))
const templateCounts = Object.fromEntries(unique(urlMap.map(x => x.template)).sort().map(k => [k, urlMap.filter(x => x.template === k).length]))
const collisions = unique(urlMap.map(x => x.legacyPath)).filter(url => urlMap.filter(x => x.legacyPath === url).length > 1)
const audit = { total, filesByExt, folders, templateCounts, collisions, missingPages: sortedRefs(missingPages),
  missingImages: sortedRefs(missingImages), externalHosts: Object.fromEntries([...externalHosts].sort()),
  libraryHeaders: [...libraryHeaders].sort(), endpoints: [...endpoints].sort(),
  forms: [...forms].map(([key, count]) => ({ ...JSON.parse(key), count })), errors }
const output: Record<string, unknown> = { 'audit-inventory': audit, 'url-map': urlMap }

if (!options.audit) {
  const base = (d: typeof home) => ({ name: d.name, slug: d.url.slice(1), legacyUrl: origin + d.url,
    sourceHtml: d.file, seo: d.seo })
  function content($: CheerioAPI, selector: string, file: string) {
    const fragment = $(selector).first().clone()
    fragment.find('script, style, iframe, form, object, embed, svg').remove()
    fragment.find('a[href], img[src]').each((_, node) => {
      const el = $(node)
      if (node.tagName === 'a') {
        const href = el.attr('href')
        const local = getPath(href, file)
        const external = urlFor(href, file)
        if (local) el.attr('href', local)
        else if (!external || !['http:', 'https:', 'mailto:', 'tel:'].includes(external.protocol)) el.removeAttr('href')
      } else {
        const local = image(el.attr('src'), file, el.attr('alt'))
        if (local) el.attr('src', '/' + local)
        else el.remove()
      }
    })
    fragment.find('*').each((_, node) => {
      const el = $(node)
      for (const key of Object.keys(node.attribs)) if (!['href', 'src', 'alt', 'title', 'colspan', 'rowspan'].includes(key)) el.removeAttr(key)
    })
    return fragment.html()?.trim() || null
  }
  const products = documents.filter(d => classify(d) === 'product').flatMap(d => {
    try {
      const { $, file } = d
      const text = (selector: string) => clean($(selector).first().text())
      const currentPrice = text('.price-new-pro-detail')
      const beforePrice = text('.price-old-pro-detail')
      const active = money(currentPrice)
      const before = money(beforePrice)
      const productBody = '#info-pro-detail article'
      const main = $('.left-pro-detail #Zoom-1 img').first()
      const mainImage = image(main.attr('src'), file, main.attr('alt')) ?? image(d.seo.openGraph.image, file, d.name)
      const gallery = unique($('.left-pro-detail a[href]').toArray().flatMap(node => {
        const local = image($(node).attr('href'), file, d.name)
        return local && local !== mainImage ? [local] : []
      }))
      const info = $('.top-info-pro-detail li').toArray()
      const spec = $(productBody + ' table tr').toArray().flatMap(node => {
        const cells = $(node).find('td, th').toArray().map(n => clean($(n).text()))
        return cells.length === 2 && cells.every(Boolean) ? [{ label: cells[0], value: cells[1] }] : []
      })
      const related = links($, '.product-item__text h3 a', file).filter(x => x.path !== d.url)
      const crumbs = links($, '.breadcrumb a', file)
      const brand = links($, '.top-info-pro-detail a', file)[0] ?? null
      const skuNode = info.find(n => /^mã sản phẩm\s*:/i.test(clean($(n).text())))
      const warranty = info.find(n => /^bảo hành\s*:/i.test(clean($(n).text())))
      return [{ ...base(d), sku: skuNode ? clean($(skuNode).find('span').text()) || null : null,
        category: crumbs.filter(x => categoryPaths.has(x.path)).at(-1) ?? null, brand,
        originalPrice: before ?? active, salePrice: before !== null ? active : null,
        contactPrice: /^liên hệ$/i.test(currentPrice), sourcePriceText: currentPrice || null, sourceOriginalPriceText: beforePrice || null,
        shortDescription: text('.desc-pro-detail') || null, descriptionHtml: content($, productBody, file),
        specifications: spec, mainImage, gallery, related: unique(related.map(x => x.path)),
        promotions: links($, '.attr-pro-detail a', file).filter(x => x.path === '/flash-sale'),
        warranty: warranty ? clean($(warranty).text()).replace(/^bảo hành\s*:\s*/i, '') || null : null,
      }]
    } catch (error) { errors.push({ file: d.file, error: String(error) }); return [] }
  })
  const categories = documents.filter(d => classify(d) === 'category').map(d => ({
    ...base(d), parent: links(d.$, '.breadcrumb a', d.file).filter(x => categoryPaths.has(x.path) && x.path !== d.url).at(-1)?.path ?? null,
    order: Math.max(0, categoryLinks.findIndex(x => x.path === d.url)),
    image: image(d.seo.openGraph.image, d.file, d.name),
  })).sort((a, b) => a.order - b.order)
  const brands = documents.filter(d => classify(d) === 'brand').map(d => ({ ...base(d) }))
  const articles = documents.filter(d => ['post', 'page', 'policy', 'contact', 'service'].includes(classify(d))).map(d => ({
    ...base(d), kind: classify(d), descriptionHtml: content(d.$, '.content-main article', d.file),
    sourceDate: clean(d.$('.time-main span').first().text()) || null,
    legacyNotice: clean(d.$('.content-main .alert').first().text()) || null,
    image: classify(d) === 'post' ? image(d.seo.openGraph.image, d.file, d.name) : null,
  }))
  const banners = home.$('.slideshow .slideshow-image').toArray().flatMap((node, index) => {
    const link = home.$(node)
    const img = link.find('img')
    const file = image(img.attr('src'), home.file, img.attr('alt'))
    return file ? [{ slug: 'home-' + (index + 1), image: file, alt: clean(img.attr('alt')), target: getPath(link.attr('href')) ?? null }] : []
  })
  const promotion = documents.find(d => classify(d) === 'promotion')
  const promotions = promotion ? [{ ...base(promotion), products: unique(links(promotion.$, '.product-item__text h3 a', promotion.file).map(x => x.path)) }] : []
  const $ = home.$
  const footerContact = $('.footerInfo2 article p').toArray().map(n => clean($(n).text())).filter(Boolean)
  const contactField = (label: RegExp) => footerContact.find(line => label.test(line))?.replace(label, '').trim() || null
  const siteSettings = { name: clean($('.footerInfo1 .title').first().text()) || home.name, seo: home.seo,
    logo: image($('.logo-box img').first().attr('src'), home.file),
    favicon: image($('link[rel*=icon]').first().attr('href'), home.file),
    hotline: contactField(/^hotline\s*:\s*/i), email: contactField(/^email\s*:\s*/i),
    address: contactField(/^địa chỉ\s*:\s*/i), facebook: $('.fb-page').first().attr('data-href') ?? null,
    zalo: $('a[href*="zalo.me/"]').first().attr('href') ?? null,
    primaryMenu: links($, '.primary-menu > li > a', home.file), categoryMenu: categoryLinks,
    footerMenu: links($, '.footerTern a', home.file), contactLines: footerContact,
  }
  const byHash = new Map<string, { id: string; files: string[]; alt: string; width: number; height: number; format: string }>()
  for (const [file, alt] of [...mediaRefs].sort(([a], [b]) => a.localeCompare(b))) {
    try {
      const bytes = readFileSync(path.join(root, file))
      const id = createHash('sha256').update(bytes).digest('hex')
      const existing = byHash.get(id)
      if (existing) { existing.files.push(file); if (!existing.alt) existing.alt = alt; continue }
      const { width, height, format } = await sharp(bytes).metadata()
      if (!width || !height || !format) throw new Error('Missing image metadata')
      byHash.set(id, { id, files: [file], alt, width, height, format })
    } catch (error) { errors.push({ file, error: String(error) }) }
  }
  const list = (kind: string) => articles.filter(a => a.kind === kind)
  Object.assign(output, { products, categories, brands, posts: list('post'), 'post-categories': [],
    pages: articles.filter(a => !['post', 'service'].includes(a.kind)), services: list('service'), banners, promotions,
    'site-settings': siteSettings, 'media-manifest': [...byHash.values()],
    'internal-links': documents.map(d => ({ source: d.url, targets: unique(d.$('a[href]').toArray().flatMap(n => {
      const target = getPath(d.$(n).attr('href'), d.file)
      return target ? [target] : []
    })) })),
  })
  output['extraction-report'] = {
    counts: Object.fromEntries(Object.entries(output).filter(([, value]) => Array.isArray(value)).map(([key, value]) => [key, (value as unknown[]).length])),
    missing: Object.fromEntries(['sku', 'category', 'brand', 'descriptionHtml', 'mainImage', 'warranty'].map(key =>
      [key, products.filter(p => p[key as keyof typeof p] === null).map(p => p.slug)])),
    contactPrice: products.filter(p => p.contactPrice).length,
    numericPrice: products.filter(p => p.originalPrice !== null).length,
    unknownPrice: products.filter(p => !p.contactPrice && p.originalPrice === null).map(p => p.slug),
    withoutStructuredSpecs: products.filter(p => p.specifications.length === 0).length,
    duplicateMediaPaths: [...byHash.values()].reduce((n, item) => n + item.files.length - 1, 0),
    unresolvedRelated: unique(products.flatMap(p => p.related)).filter(url => !observedPaths.has(url)),
    duplicateSku: unique(products.flatMap(p => p.sku ? [p.sku] : [])).filter(sku => products.filter(p => p.sku === sku).length > 1),
    errors,
  }
}
if (!options['dry-run']) {
  mkdirSync(out, { recursive: true })
  for (const [key, value] of Object.entries(output)) {
    const destination = path.join(out, key + '.json')
    if (existsSync(destination) && within(root, realpathSync(destination))) throw new Error('Output resolves into the mirror')
    writeFileSync(destination, JSON.stringify(value, null, 2) + '\n')
  }
}
console.log(JSON.stringify({ total, templateCounts, errors: errors.length, dryRun: Boolean(options['dry-run']),
  extraction: output['extraction-report'] ? Object.fromEntries(Object.entries(output['extraction-report']).filter(([key]) => key === 'counts')) : undefined }, null, 2))
if (errors.length || collisions.length) process.exitCode = 1

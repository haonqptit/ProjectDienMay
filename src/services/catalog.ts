import config from '@payload-config'
import { cache } from 'react'
import { getPayload, type CollectionSlug, type Where } from 'payload'
import type { Media } from '@/payload-types'

export const cms = cache(() => getPayload({ config }))
export const publicOptions = { overrideAccess: false, depth: 1, draft: false } as const

export const getCategories = cache(async () => {
  const db = await cms()
  return (await db.find({ ...publicOptions, collection: 'categories', sort: 'order', limit: 100 })).docs
})

export const getSite = cache(async () => {
  const db = await cms()
  const [site, header, footer, contact, theme, seo, homepage] = await Promise.all([
    db.findGlobal({ ...publicOptions, slug: 'site-settings' }),
    db.findGlobal({ ...publicOptions, slug: 'header' }),
    db.findGlobal({ ...publicOptions, slug: 'footer' }),
    db.findGlobal({ ...publicOptions, slug: 'contact-settings' }),
    db.findGlobal({ ...publicOptions, slug: 'theme-settings' }),
    db.findGlobal({ ...publicOptions, slug: 'seo-settings' }),
    db.findGlobal({ ...publicOptions, slug: 'homepage', depth: 2 }),
  ])
  return { site, header, footer, contact, theme, seo, homepage }
})

export const findBySlug = cache(async <C extends CollectionSlug>(collection: C, slug: string) => {
  const db = await cms()
  return (await db.find({ ...publicOptions, collection, where: { slug: { equals: slug } }, limit: 1 })).docs[0]
})

export function mediaFile(value?: number | Media | null) {
  return value && typeof value === 'object' && value.url ? value : null
}

export function linkFor(slug: string) { return '/' + slug }

export function safeHref(value?: string | null) {
  return value && /^\/(?![\\\/])[^\\\u0000-\u001F]*$/.test(value) ? value : undefined
}

export function hotlineNumbers(value?: string | null) {
  return value?.split(/\s+-\s+|[,;]/).map(x => ({ label: x.trim(), number: x.replace(/[^\d+]/g, '') }))
    .filter(x => /^\+?\d{8,15}$/.test(x.number)) ?? []
}

export function external(value?: string | null) {
  try { return value && new URL(value).protocol === 'https:' ? value : undefined } catch { return undefined }
}

export function priceLabel(value: number) { return new Intl.NumberFormat('vi-VN').format(value) + ' ₫' }
export const siteUrl = () => new URL(process.env.SITE_URL ?? 'http://localhost:3000')

export type Search = Record<string, string | string[] | undefined>
export const one = (value: string | string[] | undefined) => typeof value === 'string' ? value : ''

export async function searchProducts(query: Search, scope: Where[] = []) {
  const keyword = one(query.keyword).trim().slice(0, 100)
  const page = Math.max(1, Math.min(1000, Number.parseInt(one(query.p), 10) || 1))
  const brandSlug = one(query.brand)
  const price = one(query.price)
  const sort = one(query.sort)
  const db = await cms()
  const [brands, brand] = await Promise.all([
    db.find({ ...publicOptions, collection: 'brands', limit: 100, sort: 'name', depth: 0 }),
    brandSlug ? findBySlug('brands', brandSlug) : null,
  ])
  const and: Where[] = [...scope]
  if (keyword) and.push({ or: [{ name: { like: keyword } }, { sku: { like: keyword } }] })
  if (brandSlug) and.push({ brand: { equals: brand?.id ?? -1 } })
  if (price === 'contact') and.push({ contactPrice: { equals: true } })
  if (price === 'under-5' || price === '5-to-10' || price === 'over-10') {
    const range: Record<string, number> = price === 'under-5' ? { less_than: 5_000_000 } :
      price === '5-to-10' ? { greater_than_equal: 5_000_000, less_than: 10_000_000 } : { greater_than_equal: 10_000_000 }
    and.push({ contactPrice: { not_equals: true } }, { or: [
      { salePrice: range },
      { and: [{ salePrice: { exists: false } }, { originalPrice: range }] },
    ] })
  }
  const result = await db.find({ ...publicOptions, collection: 'products', limit: 15, page,
    where: and.length ? { and } : undefined,
    sort: sort === 'price-asc' ? ['contactPrice', 'effectivePrice', 'id'] :
      sort === 'price-desc' ? ['contactPrice', '-effectivePrice', 'id'] : 'id',
  })
  return { result, brands: brands.docs, keyword, brandSlug, price, sort }
}

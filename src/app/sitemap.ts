import type { MetadataRoute } from 'next'
import { cms, publicOptions, siteUrl } from '@/services/catalog'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await cms()
  const collections = ['products', 'categories', 'brands', 'posts', 'pages', 'services', 'promotions'] as const
  const urls = new Map<string, string | undefined>([['/', undefined], ['/san-pham', undefined], ['/tin-tuc', undefined]])
  await Promise.all(collections.map(async collection => {
    let page = 1
    while (true) {
      const docs = await db.find({ ...publicOptions, collection, page, limit: 200, depth: 0, select: { slug: true, updatedAt: true } })
      for (const item of docs.docs) urls.set('/' + item.slug, item.updatedAt)
      if (!docs.hasNextPage) break
      page++
    }
  }))
  return [...urls].sort(([a], [b]) => a.localeCompare(b)).map(([path, lastModified]) => ({
    url: new URL(path, siteUrl()).href, lastModified,
  }))
}

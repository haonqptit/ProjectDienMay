import { NextResponse, type NextRequest } from 'next/server'
import inventory from '../data/processed/url-map.json'
import payloadConfig from '@payload-config'
import { getPayload } from 'payload'

const aliases = new Map(inventory.map(row => [row.sourcePath, row.legacyPath]))
const reserved = new Set(['/', '/san-pham', '/tim-kiem', '/tin-tuc'])
const safeTarget = /^\/(?![\\\/])[^\\\u0000-\u001F]*$/

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  let source: string
  try { source = decodeURIComponent(pathname) } catch { return NextResponse.next() }
  const alias = aliases.get(source)
  if (alias) {
    const result = new URL(alias, request.url)
    request.nextUrl.searchParams.forEach((value, key) => { if (!result.searchParams.has(key)) result.searchParams.set(key, value) })
    return NextResponse.redirect(result, 301)
  }
  if (!reserved.has(source) && /^\/[a-z0-9-]+$/.test(source) && request.method === 'GET') {
    const db = await getPayload({ config: payloadConfig })
    const match = await db.find({ collection: 'redirects', overrideAccess: false, depth: 0, where: { from: { equals: source } }, limit: 1 })
    const to = match.docs[0]?.to
    if (to && safeTarget.test(to) && to.split(/[?#]/)[0] !== source) {
      const result = new URL(to, request.url)
      if (safeTarget.test(result.pathname)) return NextResponse.redirect(result, 301)
    }
  }
  return NextResponse.next()
}

export const config = { matcher: ['/((?!api|admin|_next|robots.txt|sitemap.xml|favicon.ico).*)'] }

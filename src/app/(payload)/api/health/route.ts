import { cms } from '@/services/catalog'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const db = await cms()
    await db.count({ collection: 'products', overrideAccess: false })
    return Response.json({ status: 'ok' })
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503 })
  }
}

'use server'

import { createHmac } from 'node:crypto'
import { headers } from 'next/headers'
import { z } from 'zod'
import { cms } from './catalog'

const fields = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(24).regex(/^\+?[\d .()-]+$/).refine(s => /^\d{8,15}$/.test(s.replace(/\D/g, ''))),
  email: z.union([z.literal(''), z.email().max(150)]),
  message: z.string().trim().min(5).max(1800),
})
const localAttempts = new Map<string, number[]>()
const windowMs = 15 * 60_000

export async function submitContact(_state: { ok: boolean; message: string }, form: FormData) {
  const fail = (message: string) => ({ ok: false, message })
  const success = { ok: true, message: 'Cửa hàng đã nhận yêu cầu của bạn.' }
  if (form.get('website')) return success
  const parsed = fields.safeParse({
    name: form.get('name'), phone: form.get('phone'), email: form.get('email'), message: form.get('message'),
  })
  if (!parsed.success) return fail('Vui lòng kiểm tra lại thông tin và thử lại.')
  const { phone, email, ...data } = parsed.data
  const normalizedPhone = phone.replace(/\D/g, '')
  const request = await headers()
  const ip = process.env.TRUST_PROXY === 'true' ? request.get('x-real-ip') : null
  const key = createHmac('sha256', process.env.PAYLOAD_SECRET || 'local').update(ip || normalizedPhone).digest('hex')
  const since = Date.now() - windowMs
  if (localAttempts.size >= 1000) {
    for (const [client, history] of localAttempts) if ((history.at(-1) ?? 0) < since) localAttempts.delete(client)
    if (localAttempts.size >= 2000 && !localAttempts.has(key)) return fail('Vui lòng thử lại sau vài phút.')
  }
  const attempts = (localAttempts.get(key) ?? []).filter(time => time > since)
  if (attempts.length >= 4) return fail('Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau.')
  localAttempts.set(key, [...attempts, Date.now()])
  try {
    const db = await cms()
    // This operation uses a server-only privilege after validating and rate-limiting an explicit subset of fields.
    const recent = await db.count({ collection: 'contacts', overrideAccess: true,
      where: { clientKey: { equals: key }, createdAt: { greater_than: new Date(since).toISOString() } } })
    if (recent.totalDocs >= 4) return fail('Bạn đã gửi nhiều yêu cầu. Vui lòng thử lại sau.')
    await db.create({ collection: 'contacts', overrideAccess: true, data: { ...data, phone: normalizedPhone, email: email || undefined, clientKey: key } })
    return success
  } catch {
    return fail('Gửi yêu cầu chưa thành công. Vui lòng thử lại hoặc gọi cửa hàng.')
  }
}

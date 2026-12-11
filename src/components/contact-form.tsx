'use client'

import { useActionState } from 'react'
import { submitContact } from '@/services/contact'
import { Button } from '@/components/ui/button'

export default function ContactForm() {
  const [state, submit, pending] = useActionState(submitContact, { ok: false, message: '' })
  return <form className="contact-form" action={submit}>
    <h2>Gửi yêu cầu tư vấn</h2>
    <label>Họ và tên<input name="name" autoComplete="name" maxLength={100} required /></label>
    <label>Số điện thoại<input name="phone" type="tel" autoComplete="tel" maxLength={24} required /></label>
    <label>Email<input name="email" type="email" autoComplete="email" maxLength={150} /></label>
    <label>Nội dung<textarea name="message" rows={5} maxLength={1800} required /></label>
    <div className="trap" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <Button type="submit" disabled={pending}>{pending ? 'Đang gửi…' : 'Gửi yêu cầu'}</Button>
    {state.message && <p role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
  </form>
}

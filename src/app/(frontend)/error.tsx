'use client'

import { CircleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="container page"><div className="state-panel page-state" role="alert">
    <div className="state-icon"><CircleAlert size={27} /></div><h1>Chưa tải được nội dung</h1>
    <p>Vui lòng thử lại sau ít phút.</p><Button onClick={reset}>Thử lại</Button>
  </div></div>
}

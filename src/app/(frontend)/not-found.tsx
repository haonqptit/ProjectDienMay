import { FileQuestion } from 'lucide-react'
import { ActionLink } from '@/components/site'

export default function NotFound() {
  return <div className="container page"><div className="state-panel page-state">
    <div className="state-icon"><FileQuestion size={27} /></div><h1>Không tìm thấy trang</h1>
    <p>Trang này có thể đã được di chuyển hoặc không còn tồn tại.</p>
    <ActionLink href="/san-pham">Xem danh mục sản phẩm</ActionLink>
  </div></div>
}

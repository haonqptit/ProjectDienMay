import Link from 'next/link'
import { ArrowRight, CookingPot, Refrigerator, Snowflake, WashingMachine, type LucideIcon } from 'lucide-react'
import { Photo } from '@/components/site'
import type { Media } from '@/payload-types'
import { mediaFile } from '@/services/catalog'

const icons = { fridge: Refrigerator, washer: WashingMachine, air: Snowflake, home: CookingPot } satisfies Record<string, LucideIcon>

export type FeaturedCategory = {
  title: string
  href: string
  image?: Media | number | null
  icon: keyof typeof icons
  detail?: string
  zoomImage?: boolean
}

function CategoryCard({ title, href, image, icon, detail, zoomImage }: FeaturedCategory) {
  const Icon = icons[icon]
  return <li className="homepage-category-card">
    <Link href={href} className="homepage-category-link flex h-full flex-col items-start">
      <div className="homepage-category-title">
        <h3>{title}</h3>
        {detail && <p className="homepage-category-detail">{detail}</p>}
      </div>
      <div className="homepage-category-image" data-zoom={zoomImage || undefined} aria-hidden="true">
        {mediaFile(image) ? <Photo value={image} alt="" sizes="(max-width: 520px) 43vw, (max-width: 1023px) 45vw, 300px" />
          : <Icon size={78} strokeWidth={1.2} />}
      </div>
      <span className="homepage-category-cta">Xem sản phẩm <ArrowRight size={16} aria-hidden="true" /></span>
    </Link>
  </li>
}

export function FeaturedCategories({ items, otherCategories }: {
  items: FeaturedCategory[]
  otherCategories: { name: string; href: string }[]
}) {
  return <section className="homepage-categories" id="danh-muc" aria-labelledby="homepage-categories-title">
    <div className="homepage-categories-heading">
      <div>
        <h2 id="homepage-categories-title">Danh mục nổi bật</h2>
        <p>Lựa chọn nhanh các ngành hàng được quan tâm nhiều nhất tại Điện máy Huy Hoàng.</p>
      </div>
      <Link className="text-link" href="/san-pham">Tất cả sản phẩm</Link>
    </div>
    <ul className="homepage-category-grid grid grid-cols-2 lg:grid-cols-4" data-reveal>
      {items.map(item => <CategoryCard key={item.title} {...item} />)}
    </ul>
    {otherCategories.length > 0 && <details className="more-categories">
      <summary>Thêm danh mục</summary>
      <div className="chips">
        {otherCategories.map(category => <Link key={category.href} href={category.href}>{category.name}</Link>)}
      </div>
    </details>}
  </section>
}

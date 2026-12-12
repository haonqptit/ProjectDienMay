import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ImageOff, Phone, MessageCircle, Search } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { Media, Post, Product } from '@/payload-types'
import { external, hotlineNumbers, linkFor, mediaFile, priceLabel, safeHref } from '@/services/catalog'
import { buttonVariants } from '@/components/ui/button'

export function ActionLink({ href, children, outline = false }: { href: string; children: ReactNode; outline?: boolean }) {
  return <Link className={buttonVariants({ variant: outline ? 'outline' : 'default' })} href={href}>{children}</Link>
}
export function Photo({ value, alt, className, sizes, priority = false }: {
  value?: Media | number | null; alt?: string; className?: string; sizes?: string; priority?: boolean;
}) {
  const image = mediaFile(value)
  if (!image) return null
  return <Image src={image.url!} alt={alt ?? image.alt} width={image.width || 500} height={image.height || 500}
    sizes={sizes} preload={priority} className={className} />
}

export function Price({ product }: { product: Product }) {
  if (product.contactPrice) return <span className="price price-contact">Liên hệ</span>
  const price = product.salePrice ?? product.originalPrice
  return typeof price === 'number' ? <span className="price-line">
    <span className="price">{priceLabel(price)}</span>
    {typeof product.salePrice === 'number' && typeof product.originalPrice === 'number' &&
      product.originalPrice > product.salePrice && <del>{priceLabel(product.originalPrice)}</del>}
  </span> : <span className="price-unavailable">Chưa niêm yết giá</span>
}

export function discount(product: Product) {
  const { originalPrice, salePrice } = product
  return !product.contactPrice && typeof originalPrice === 'number' && typeof salePrice === 'number' &&
    originalPrice > salePrice ? Math.floor((originalPrice - salePrice) / originalPrice * 100) : 0
}

export function Grid({ products }: { products: Product[] }) {
  return <div className="product-grid">
    {products.map(product => {
      const saving = discount(product)
      const brand = typeof product.brand === 'object' ? product.brand?.name : null
      const displayedPrice = product.salePrice ?? product.originalPrice
      const priceText = product.contactPrice ? 'Liên hệ' : typeof displayedPrice === 'number' ? priceLabel(displayedPrice) : 'Chưa niêm yết giá'
      return <article className="product-card" key={product.id}>
      <Link href={linkFor(product.slug)} className="product-card-link" aria-label={'Xem chi tiết ' + [product.name, priceText].join(', ')}>
        <div className="product-photo">
          {saving > 0 && <span className="discount">Giảm {saving}%</span>}
          <Photo value={product.mainImage} alt="" sizes="(max-width: 680px) 45vw, (max-width: 960px) 30vw, 290px" />
          {!mediaFile(product.mainImage) && <span className="image-missing"><ImageOff size={24} />Chưa có ảnh</span>}
        </div>
        <div className="product-text">
          <div className="product-brand">{brand}</div><h3>{product.name}</h3>
          <div className="product-price"><Price product={product} /></div><span className="card-cta">Xem chi tiết <ArrowRight size={15} aria-hidden="true" /></span>
        </div>
      </Link>
    </article>
    })}
  </div>
}

export function SectionHeading({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return <div className="section-title"><h2>{title}</h2>{href && linkLabel && <Link className="text-link" href={href}>{linkLabel} <ArrowRight size={15} aria-hidden="true" /></Link>}</div>
}

export function StatePanel({ title, children, action, icon }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return <div className="state-panel"><div className="state-icon">{icon ?? <Search size={27} />}</div>
    <h2>{title}</h2>{children && <div>{children}</div>}{action}</div>
}

export function ListingSkeleton() {
  return <div className="listing-shell" role="status"><p className="sr-only">Đang tải sản phẩm…</p>
    <div className="skeleton skeleton-filter" aria-hidden="true" /><div className="product-grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => <div className="skeleton skeleton-card" key={index} />)}
    </div>
  </div>
}

export function articleDate(value?: string | null) {
  return value && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value)) : null
}

export function ArticleGrid({ posts, heading: Heading = 'h3' }: { posts: Post[]; heading?: 'h2' | 'h3' }) {
  return <div className="news-grid">{posts.map(post => <article key={post.id}>
    <Link href={linkFor(post.slug)}>
      <div className="news-photo"><Photo value={post.image} alt="" sizes="(max-width: 600px) 95vw, (max-width: 960px) 45vw, 420px" />
        {!mediaFile(post.image) && <ImageOff size={26} aria-hidden="true" />}</div>
      <div className="news-copy">
        {articleDate(post.publishedAt) && <time dateTime={post.publishedAt!}>{articleDate(post.publishedAt)}</time>}
        <Heading>{post.name}</Heading><span className="text-link">Đọc bài viết <ArrowRight size={15} aria-hidden="true" /></span>
      </div>
    </Link>
  </article>)}</div>
}

export function Breadcrumb({ items }: { items: { name: string; path: string }[] }) {
  return <nav className="breadcrumb" aria-label="Đường dẫn">
    <ol>{[{ name: 'Trang chủ', path: '/' }, ...items].map((item, i) => <li key={item.path}>
      {i === items.length ? <span aria-current="page">{item.name}</span> : <Link href={item.path}>{item.name}</Link>}
    </li>)}</ol>
  </nav>
}

const articleConverters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({
    internalDocToHref: ({ linkNode }) => {
      const document = linkNode.fields.doc?.value
      if (document && typeof document === 'object' && 'slug' in document && typeof document.slug === 'string') {
        return safeHref(linkFor(document.slug)) ?? '#'
      }
      return '#'
    },
  }),
})
export function Body({ value }: { value?: ComponentProps<typeof RichText>['data'] | null }) {
  return value ? <RichText data={value} converters={articleConverters} className="article-content" /> : null
}

export function Menu({ items }: { items?: { name: string; path: string; id?: string | null }[] | null }) {
  return <>{items?.flatMap((item, index) => {
    const href = safeHref(item.path)
    return href ? [<Link key={item.id ?? index} href={href}>{item.name}</Link>] : []
  })}</>
}

export function ContactLinks({ phone, zalo }: { phone?: string | null; zalo?: string | null }) {
  const main = hotlineNumbers(phone)[0]
  return <div className="actions">
    {main && <ActionLink href={'tel:' + main.number}><Phone size={18} />Gọi {main.label}</ActionLink>}
    {external(zalo) && <ActionLink href={external(zalo)!} outline><MessageCircle size={18} />Tư vấn Zalo</ActionLink>}
  </div>
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

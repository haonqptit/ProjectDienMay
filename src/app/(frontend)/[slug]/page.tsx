import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronDown, Mail, MapPin, Phone, ShieldCheck, Wrench } from 'lucide-react'
import { notFound } from 'next/navigation'
import { ArticleGrid, Body, Breadcrumb, ContactLinks, Grid, JsonLd, ListingSkeleton, Photo, Price, SectionHeading, StatePanel, articleDate, discount } from '@/components/site'
import { Gallery } from '@/components/gallery'
import { StoreDirections, StoreMap } from '@/components/store-map'
import { Listing } from '@/components/listing'
import { cms, findBySlug, getSite, hotlineNumbers, linkFor, mediaFile, one, publicOptions, safeHref, siteUrl, type Search } from '@/services/catalog'
import ContactForm from '@/components/contact-form'
import { ScrollReveals } from '@/components/scroll-reveals'
import { cache, Suspense } from 'react'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Search> }
const fixed = { 'san-pham': 'Sản phẩm', 'tim-kiem': 'Tìm kiếm', 'tin-tuc': 'Tin tức' }
const resolve = cache(async (slug: string) => {
  const [product, category, brand, post, page, service, promotion] = await Promise.all([
    findBySlug('products', slug), findBySlug('categories', slug), findBySlug('brands', slug),
    findBySlug('posts', slug), findBySlug('pages', slug), findBySlug('services', slug), findBySlug('promotions', slug),
  ])
  if (product) return { kind: 'product', doc: product } as const
  if (category) return { kind: 'category', doc: category } as const
  if (brand) return { kind: 'brand', doc: brand } as const
  if (post) return { kind: 'post', doc: post } as const
  if (page) return { kind: 'page', doc: page } as const
  if (service) return { kind: 'service', doc: service } as const
  if (promotion) return { kind: 'promotion', doc: promotion } as const
})
const absolute = (path: string) => new URL(path, siteUrl()).href

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const query = await searchParams
  const fixedTitle = Object.hasOwn(fixed, slug) ? fixed[slug as keyof typeof fixed] : undefined
  const entry = fixedTitle ? undefined : await resolve(slug)
  const title = entry?.doc.seo?.title || entry?.doc.name || fixedTitle
  if (!title) return {}
  const description = entry?.doc.seo?.description || undefined
  const image = mediaFile(entry?.doc.seo?.image ?? (entry?.kind === 'product' ? entry.doc.mainImage : undefined))
  const pageNumber = Number.parseInt(one(query.p), 10)
  const canonical = linkFor(slug) + ((slug === 'san-pham' || entry?.kind === 'brand' || entry?.kind === 'category')
    && pageNumber > 1 ? '?p=' + pageNumber : '')
  return { title, description, alternates: { canonical },
    robots: slug === 'tim-kiem' || Boolean(query.keyword || query.price || query.brand || query.sort) ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: canonical, images: image?.url ? [image.url] : undefined, locale: 'vi_VN' },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images: image?.url ? [image.url] : undefined },
  }
}

export default async function LegacyPage({ params, searchParams }: Props) {
  const { slug } = await params
  const query = await searchParams
  const path = linkFor(slug)
  if (slug === 'san-pham' || slug === 'tim-kiem') {
    const title = fixed[slug]
    return <div className="container page"><Breadcrumb items={[{ name: title, path }]} />
      <div className="page-intro"><h1>{title}</h1>{slug === 'tim-kiem' && one(query.keyword).trim() &&
        <p>Kết quả cho “{one(query.keyword).trim().slice(0, 100)}”</p>}</div>
      <Suspense fallback={<ListingSkeleton />}><Listing path={path} query={query} /></Suspense></div>
  }
  if (slug === 'tin-tuc') {
    const db = await cms()
    const posts = await db.find({ ...publicOptions, collection: 'posts', limit: 24, sort: '-publishedAt' })
    return <div className="container page"><Breadcrumb items={[{ name: fixed[slug], path }]} />
      <div className="page-intro"><h1>{fixed[slug]}</h1></div>
      {posts.docs.length ? <ArticleGrid posts={posts.docs} heading="h2" /> : <StatePanel title="Chưa có bài viết" />}</div>
  }
  const entry = await resolve(slug)
  if (!entry) notFound()
  const item = entry.doc
  const crumbs = [{ name: item.name, path }]
  if (entry.kind === 'product' && typeof entry.doc.category === 'object' && entry.doc.category) {
    crumbs.unshift({ name: entry.doc.category.name, path: linkFor(entry.doc.category.slug) })
  }
  if (entry.kind === 'post') crumbs.unshift({ name: 'Tin tức', path: '/tin-tuc' })
  const crumbData = [{ name: 'Trang chủ', path: '/' }, ...crumbs]
  return <div className="container page">
    <Breadcrumb items={crumbs} />
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement:
      crumbData.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: absolute(item.path) })) }} />
    {entry.kind === 'product' ? <ProductDetail product={entry.doc} /> :
      entry.kind === 'category' || entry.kind === 'brand' ? <>
        <div className="page-intro catalog-intro"><h1>{item.name}</h1>{entry.kind === 'brand' &&
          <Photo value={entry.doc.logo} alt="" sizes="100px" />}<Body value={entry.doc.description} /></div>
        <Suspense fallback={<ListingSkeleton />}>
          <Listing path={path} query={query} scope={[{ [entry.kind]: { equals: item.id } }]} showBrand={entry.kind !== 'brand'} />
        </Suspense>
      </> : entry.kind === 'promotion' ? <>
        <div className="page-intro promo-intro"><h1>{item.name}</h1><Body value={entry.doc.description} /></div>
        <Suspense fallback={<ListingSkeleton />}>
          <Listing path={path} query={query} scope={[{ id: { in: entry.doc.products?.map(x => typeof x === 'number' ? x : x.id) ?? [] } }]} />
        </Suspense>
      </> : <article className={entry.kind === 'post' ? 'editorial-page' : 'content-page'}>
        <header className="page-intro"><h1>{item.name}</h1>
          {entry.kind === 'post' && articleDate(entry.doc.publishedAt) && <time dateTime={entry.doc.publishedAt!}>{articleDate(entry.doc.publishedAt)}</time>}
        </header>
        <Photo value={entry.doc.image} alt="" className="article-cover" sizes="(max-width: 900px) 90vw, 880px" />
        <Body value={entry.doc.description} />
        {!entry.doc.description && entry.kind === 'page' && entry.doc.kind !== 'contact' && slug !== 'chinh-sach' &&
          <StatePanel title="Thông tin đang cập nhật" action={<Link className="text-link" href="/lien-he">Liên hệ cửa hàng</Link>} />}
        {slug === 'chinh-sach' && <PolicyLinks />}
        {(entry.kind === 'service' || (entry.kind === 'page' && entry.doc.kind === 'contact')) &&
          <ContactSection service={entry.kind === 'service'} />}
        {entry.kind === 'page' && entry.doc.kind === 'contact' && <StoreMap />}
      </article>}
  </div>
}

async function PolicyLinks() {
  const { footer } = await getSite()
  return <ul className="policy-links">{footer.menu?.flatMap(link => {
    const href = safeHref(link.path)
    return href ? [<li key={link.id ?? href}><Link href={href}><ShieldCheck size={20} />{link.name}</Link></li>] : []
  })}</ul>
}

async function ContactSection({ service }: { service: boolean }) {
  const { contact } = await getSite()
  const phone = hotlineNumbers(contact.hotline)[0]
  return <div className="detail-grid contact-grid" data-reveal><div className="contact-info">
    <span className="state-icon">{service ? <Wrench size={26} /> : <Phone size={25} />}</span>
    <h2>{service ? 'Hỗ trợ thiết bị tại Hải Phòng' : 'Thông tin cửa hàng'}</h2>
    {service && <p>Liên hệ cửa hàng để xác nhận thiết bị, tình trạng và lịch sửa chữa.</p>}
    <ul>{contact.address && <li><MapPin size={18} /><StoreDirections>{contact.address}</StoreDirections></li>}
      {phone && <li><Phone size={18} /><a href={'tel:' + phone.number}>{phone.label}</a></li>}
      {contact.email && <li><Mail size={18} /><a href={'mailto:' + contact.email}>{contact.email}</a></li>}</ul>
    <ContactLinks phone={contact.hotline} zalo={contact.zalo} />
  </div><ContactForm /><ScrollReveals /></div>
}

async function ProductDetail({ product }: { product: import('@/payload-types').Product }) {
  const relatedIds = [...new Set((product.related ?? []).map(item => typeof item === 'number' ? item : item.id))]
    .filter(id => id !== product.id).slice(0, 8)
  const [{ contact }, related] = await Promise.all([
    getSite(),
    relatedIds.length ? cms().then(async db => (await db.find({
      ...publicOptions, collection: 'products', where: { id: { in: relatedIds } }, limit: relatedIds.length,
    })).docs) : [],
  ])
  const photos = [product.mainImage, ...(product.gallery?.map(x => x.image) ?? [])]
    .flatMap(x => { const value = mediaFile(x); return value ? [value] : [] })
  const main = photos[0]
  const brand = typeof product.brand === 'object' ? product.brand : null
  const price = product.salePrice ?? product.originalPrice
  const linked = relatedIds.flatMap(id => related.find(item => item.id === id) ?? [])
  const gallery = [...new Map(photos.map(photo => [photo.id, photo])).values()].map(photo => ({
    id: photo.id, src: photo.url!, alt: photo.id === main?.id ? product.name : photo.alt || product.name,
    width: photo.width || 500, height: photo.height || 500,
  }))
  const saving = discount(product)
  const sections = [
    { id: 'thong-tin-san-pham', label: 'Thông tin sản phẩm', visible: product.description },
    { id: 'thong-so-ky-thuat', label: 'Thông số kỹ thuật', visible: product.specifications?.length },
    { id: 'bao-hanh', label: 'Bảo hành', visible: product.warranty },
  ].filter(section => section.visible)
  return <>
    <div className="detail-grid">
      <Gallery key={product.id} images={gallery} />
      <div className="detail-copy">{brand && <Link href={linkFor(brand.slug)} className="detail-brand">{brand.name}</Link>}<h1>{product.name}</h1>
        <dl>{product.sku && <div><dt>Mã sản phẩm</dt><dd>{product.sku}</dd></div>}
          {brand && <div><dt>Thương hiệu</dt><dd><Link href={linkFor(brand.slug)}>{brand.name}</Link></dd></div>}</dl>
        <div className="detail-price"><Price product={product} />{saving > 0 && <span className="discount">Giảm {saving}%</span>}</div>
        {product.shortDescription && <p>{product.shortDescription}</p>}
        <ContactLinks phone={contact.hotline} zalo={contact.zalo} />
        <Link href="/chinh-sach-bao-hanh" className="detail-policy text-link"><ShieldCheck size={17} /> Chính sách bảo hành</Link>
      </div>
    </div>
    {sections.length > 1 && <nav className="detail-jump-links" aria-label="Thông tin chi tiết sản phẩm">
      {sections.map(section => <a key={section.id} href={'#' + section.id}>{section.label}</a>)}
    </nav>}
    {product.description && <section id="thong-tin-san-pham" className="section detail-panel"><h2>Thông tin sản phẩm</h2><Body value={product.description} /></section>}
    {!!product.specifications?.length && <section id="thong-so-ky-thuat" className="section detail-panel">
      <details className="detail-specifications" open>
        <summary><h2>Thông số kỹ thuật</h2><ChevronDown size={20} className="disclosure-chevron" aria-hidden="true" /></summary>
        <dl className="specs">{product.specifications.map(row => <div key={row.id ?? row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
      </details>
    </section>}
    {product.warranty && <section id="bao-hanh" className="section detail-panel"><h2>Bảo hành</h2><p>{product.warranty}</p></section>}
    {!!linked.length && <section className="section" data-reveal><SectionHeading title="Sản phẩm liên quan" /><Grid products={linked} /></section>}
    <ScrollReveals key={product.id} />
    {main?.url && !product.contactPrice && typeof price === 'number' && <JsonLd data={{
      '@context': 'https://schema.org', '@type': 'Product', name: product.name, image: absolute(main.url),
      sku: product.sku ?? undefined, brand: brand ? { '@type': 'Brand', name: brand.name } : undefined,
      offers: { '@type': 'Offer', url: absolute(linkFor(product.slug)), priceCurrency: 'VND', price, availability:
        product.stockStatus === 'in-stock' ? 'https://schema.org/InStock' :
          product.stockStatus === 'out-of-stock' ? 'https://schema.org/OutOfStock' :
            product.stockStatus === 'preorder' ? 'https://schema.org/PreOrder' : undefined },
    }} />}
  </>
}

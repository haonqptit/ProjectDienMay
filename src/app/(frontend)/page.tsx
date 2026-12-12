import Link from 'next/link'
import type { Metadata } from 'next'
import { Headset, ShieldCheck, Wrench } from 'lucide-react'
import { ActionLink, ArticleGrid, Grid, Photo, SectionHeading } from '@/components/site'
import { FeaturedCategories, type FeaturedCategory } from '@/components/home/featured-categories'
import { HeroBanner } from '@/components/home/hero-banner'
import { BrandShowcase } from '@/components/home/brand-showcase'
import { ScrollReveals } from '@/components/scroll-reveals'
import { cms, getCategories, getSite, linkFor, mediaFile, publicOptions, safeHref } from '@/services/catalog'
import './homepage.css'
import './brands.css'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const featuredCategories = [
  { slug: 'tu-lanh', title: 'Tủ lạnh', icon: 'fridge', product: 'tu-lanh-aqua-inverter-456-lit-multi-door-aqr-igw525em-gb' },
  { slug: 'may-giat', title: 'Máy giặt', icon: 'washer', product: 'may-giat-aqua-inverter-85-kg-aqd-a852j-bk' },
  { slug: 'dieu-hoa', title: 'Điều hòa', icon: 'air', product: 'may-lanh-panasonic-inverter-20hp-cucs-u18zkh-8' },
  { slug: 'noi-com-dien', title: 'Gia dụng nổi bật', icon: 'home', product: 'noi-com-dien-long-nieu-sato-18q015n-18l' },
] as const

export default async function Home() {
  const db = await cms()
  const [{ homepage }, categories, products, posts, brands, offer, categoryProducts] = await Promise.all([
    getSite(), getCategories(),
    db.find({ ...publicOptions, collection: 'products', sort: ['-featured', 'id'], limit: 8 }),
    db.find({ ...publicOptions, collection: 'posts', sort: '-publishedAt', limit: 3 }),
    db.find({ ...publicOptions, collection: 'brands', sort: 'name', limit: 30 }),
    db.find({ ...publicOptions, collection: 'promotions', depth: 0, limit: 1 }),
    db.find({
      ...publicOptions, collection: 'products', limit: featuredCategories.length,
      select: { slug: true, mainImage: true },
      where: { slug: { in: featuredCategories.map(category => category.product) } },
    }),
  ])
  const featured = homepage.featured?.flatMap(x => typeof x === 'object' ? [x] : []) ?? []
  const selectedCategories = homepage.categories?.flatMap(x => typeof x === 'object' ? [x] : []) ?? []
  const sections = selectedCategories.length ? selectedCategories : categories
  const promotion = offer.docs[0]
  const promotionIds = promotion?.products?.map(item => typeof item === 'number' ? item : item.id) ?? []
  const [groups, saleItems] = await Promise.all([
    Promise.all(sections.slice(0, 3).map(async category => ({
      category,
      result: await db.find({ ...publicOptions, collection: 'products', limit: 4, sort: '-id',
        where: { category: { equals: category.id } } }),
    }))),
    promotionIds.length ? db.find({ ...publicOptions, collection: 'products', limit: 4,
      where: { and: [{ id: { in: promotionIds } }, { salePrice: { exists: true } }, { contactPrice: { not_equals: true } }] },
    }).then(result => result.docs) : [],
  ])
  const banners = homepage.banners?.flatMap(banner => typeof banner === 'object' && mediaFile(banner.image) ? [banner] : []) ?? []
  const curated = selectedCategories.map(category => {
    const preset = featuredCategories.find(slot => slot.slug === category.slug)
    return {
      slug: category.slug, title: category.name, icon: preset?.icon ?? 'home' as const, product: preset?.product,
      household: false,
    }
  })
  const defaults = featuredCategories.map(slot => ({ ...slot, household: slot.icon === 'home' }))
  const visibleSlugs = new Set(curated.map(category => category.slug))
  const slots = [...curated, ...defaults.filter(slot => !visibleSlugs.has(slot.slug))].slice(0, 4)
  const categoryCards = await Promise.all(slots.map(async (slot): Promise<FeaturedCategory> => {
    const category = sections.find(item => item.slug === slot.slug) ?? categories.find(item => item.slug === slot.slug)
    const preferred = categoryProducts.docs.find(product => product.slug === slot.product)
    const sample = groups.find(group => group.category.id === category?.id)?.result.docs.find(product => mediaFile(product.mainImage))
    const cover = mediaFile(category?.image)
    const preferredImage = mediaFile(preferred?.mainImage)
    let image = cover ?? preferredImage ?? mediaFile(sample?.mainImage)
    if (!image && category) {
      const fallback = await db.find({
        ...publicOptions, collection: 'products', limit: 1, select: { mainImage: true },
        where: { and: [{ category: { equals: category.id } }, { mainImage: { exists: true } }] },
      })
      image = mediaFile(fallback.docs[0]?.mainImage)
    }
    return {
      title: slot.household ? slot.title : category?.name ?? slot.title,
      detail: slot.household ? category?.name : undefined,
      icon: slot.icon,
      href: category ? linkFor(category.slug) : '/san-pham',
      image: category ? image : null,
      zoomImage: slot.icon === 'air' && !cover && Boolean(preferredImage),
    }
  }))
  const otherCategories = [...new Map([...sections, ...categories].map(category => [category.id, category])).values()]
    .filter(category => !slots.some(slot => slot.slug === category.slug))
    .map(category => ({ name: category.name, href: linkFor(category.slug) }))
  const picks = [...new Map([
    ...products.docs.filter(product => product.featured),
    ...groups.flatMap(group => group.result.docs.slice(0, 2)),
    ...products.docs,
  ].map(product => [product.id, product])).values()].slice(0, 8)
  return <>
    <HeroBanner />
    <div className="container pb-8">
      <FeaturedCategories items={categoryCards} otherCategories={otherCategories} />

      <ul className="commitments" aria-label="Dịch vụ và hỗ trợ" data-reveal>
        {homepage.commitments?.length ? homepage.commitments.map(row => <li key={row.id ?? row.name}><ShieldCheck size={23} />{row.name}</li>) : <>
          <li><Headset size={23} /><Link href="/lien-he">Tư vấn chọn thiết bị</Link></li>
          <li><ShieldCheck size={23} /><Link href="/chinh-sach-bao-hanh">Chính sách bảo hành</Link></li>
          <li><Wrench size={23} /><Link href="/sua-chua">Sửa chữa và bảo trì</Link></li>
        </>}
      </ul>
      <section className="section" data-reveal>
        <SectionHeading title="Sản phẩm nổi bật" href="/san-pham" linkLabel="Xem tất cả" />
        {picks.length > 0 && <Grid products={featured.length ? featured : picks} />}
      </section>

      {!!saleItems.length && <section className="section sale-section" data-reveal>
        <SectionHeading title={promotion.name} href={linkFor(promotion.slug)} linkLabel="Xem khuyến mãi" />
        <Grid products={saleItems} />
      </section>}
      {banners.map(banner => <div className="section cms-banner" key={banner.id} data-reveal>
        <Link href={safeHref(banner.target) && banner.target !== '/' ? banner.target! : '/san-pham'}>
          <Photo value={banner.image} alt={banner.name} sizes="(max-width: 1400px) 96vw, 1320px" />
        </Link>
      </div>)}
      {groups.filter(x => x.result.docs.length > 0).map(({ category, result }) => <section key={category.id} className="section" data-reveal>
        <SectionHeading title={category.name} href={linkFor(category.slug)} linkLabel="Xem thêm" />
        <Grid products={result.docs} />
      </section>)}
      <BrandShowcase brands={brands.docs} />
      <section className="section service-band" data-reveal>
        <div className="service-band-icon"><Wrench size={30} /></div>
        <div><h2>Tư vấn, sửa chữa và bảo trì</h2><p>Liên hệ cửa hàng để trao đổi về thiết bị cần hỗ trợ.</p></div>
        <ActionLink href="/sua-chua" outline>Dịch vụ sửa chữa</ActionLink>
      </section>
      {!!posts.docs.length && <section className="section" data-reveal>
        <SectionHeading title="Tin tức & tư vấn" href="/tin-tuc" linkLabel="Xem tất cả" />
        <ArticleGrid posts={posts.docs} />
      </section>}
    </div>
    <ScrollReveals />
  </>
}

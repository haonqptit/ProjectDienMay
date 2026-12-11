import Link from 'next/link'
import type { Metadata } from 'next'
import { BadgePercent, Bolt, CookingPot, Droplets, Fan, Flame, Headset, LayoutGrid, Microwave, Refrigerator, ShieldCheck, Snowflake, Speaker, WashingMachine, Wrench } from 'lucide-react'
import { ActionLink, ArticleGrid, Grid, Photo, SectionHeading } from '@/components/site'
import { cms, getCategories, getSite, linkFor, mediaFile, publicOptions, safeHref } from '@/services/catalog'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const categoryIcons = new Map([
  ['tu-lanh', Refrigerator], ['may-giat', WashingMachine], ['dieu-hoa', Snowflake], ['may-loc-nuoc', Droplets],
  ['quat', Fan], ['bep-gas', Flame], ['bep-tu', CookingPot], ['loa-keo', Speaker], ['lo-vi-song', Microwave],
  ['noi-com-dien', CookingPot], ['binh-nuoc-nong', Droplets], ['on-ap', Bolt],
])

export default async function Home() {
  const db = await cms()
  const [{ homepage }, categories, products, posts, brands, offer] = await Promise.all([
    getSite(), getCategories(),
    db.find({ ...publicOptions, collection: 'products', sort: ['-featured', 'id'], limit: 8 }),
    db.find({ ...publicOptions, collection: 'posts', sort: '-publishedAt', limit: 3 }),
    db.find({ ...publicOptions, collection: 'brands', sort: 'name', limit: 30 }),
    db.find({ ...publicOptions, collection: 'promotions', depth: 0, limit: 1 }),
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
  const heroProducts = groups.slice(0, 2).flatMap(({ result }) => result.docs.find(product => mediaFile(product.mainImage)) ?? [])
  const offerProduct = saleItems.find(product => mediaFile(product.mainImage))
  const picks = [...new Map([
    ...products.docs.filter(product => product.featured),
    ...groups.flatMap(group => group.result.docs.slice(0, 2)),
    ...products.docs,
  ].map(product => [product.id, product])).values()].slice(0, 8)
  return <div className="container home">
    <div className="hero-grid">
      <section className="hero">
        <div className="hero-copy">
          <h1>Điện máy cho<br className="hero-break" /> mọi gia đình</h1>
          <p>Tìm tủ lạnh, máy giặt, điều hòa và thiết bị gia dụng phù hợp cho ngôi nhà của bạn.</p>
          <ActionLink href="/san-pham">Khám phá sản phẩm</ActionLink>
        </div>
        {heroProducts.length > 0 && <div className="hero-products">
          {heroProducts.map((product, index) => <Link key={product.id} href={linkFor(product.slug)} title={product.name}>
            <Photo value={product.mainImage} alt={product.name} sizes="(max-width: 650px) 42vw, 310px" priority={index === 0} />
          </Link>)}
        </div>}
      </section>
      <aside className="hero-aside" aria-label="Khuyến mãi và hỗ trợ">
        {!!saleItems.length && <Link className="hero-tile offer-tile" href={linkFor(promotion.slug)}>
          <div><span className="tile-icon"><BadgePercent size={19} /></span><h2>Ưu đãi điện máy</h2><span>Xem khuyến mãi</span></div>
          {offerProduct && <Photo value={offerProduct.mainImage} alt="" sizes="140px" />}
        </Link>}
        <Link className="hero-tile service-tile" href="/sua-chua">
          <div><span className="tile-icon"><Wrench size={19} /></span><h2>Sửa chữa điện máy</h2><span>Tìm hiểu dịch vụ</span></div>
          <Wrench className="tile-art" aria-hidden="true" />
        </Link>
      </aside>
    </div>

    <section className="section category-section" id="danh-muc">
      <SectionHeading title="Danh mục điện máy" href="/san-pham" linkLabel="Tất cả sản phẩm" />
      <div className="category-grid">{sections.slice(0, 8).map(category => {
        const Icon = categoryIcons.get(category.slug) ?? LayoutGrid
        const sample = groups.find(group => group.category.id === category.id)?.result.docs.find(product => mediaFile(product.mainImage))
        const picture = mediaFile(category.image) ?? sample?.mainImage
        return <Link key={category.id} href={linkFor(category.slug)}>
          <span className="category-icon">{picture ? <Photo value={picture} alt="" sizes="74px" /> : <Icon size={30} strokeWidth={1.5} />}</span>
          <span>{category.name}</span>
        </Link>
      })}</div>
      {sections.length > 8 && <details className="more-categories"><summary>Thêm danh mục</summary><div className="chips">
        {sections.slice(8).map(category => <Link key={category.id} href={linkFor(category.slug)}>{category.name}</Link>)}
      </div></details>}
    </section>

    <ul className="commitments" aria-label="Dịch vụ và hỗ trợ">
      {homepage.commitments?.length ? homepage.commitments.map(row => <li key={row.id ?? row.name}><ShieldCheck size={23} />{row.name}</li>) : <>
        <li><Headset size={23} /><Link href="/lien-he">Tư vấn chọn thiết bị</Link></li>
        <li><ShieldCheck size={23} /><Link href="/chinh-sach-bao-hanh">Chính sách bảo hành</Link></li>
        <li><Wrench size={23} /><Link href="/sua-chua">Sửa chữa và bảo trì</Link></li>
      </>}
    </ul>
    <section className="section">
      <SectionHeading title="Sản phẩm nổi bật" href="/san-pham" linkLabel="Xem tất cả" />
      {picks.length > 0 && <Grid products={featured.length ? featured : picks} />}
    </section>

    {!!saleItems.length && <section className="section sale-section">
      <SectionHeading title={promotion.name} href={linkFor(promotion.slug)} linkLabel="Xem khuyến mãi" />
      <Grid products={saleItems} />
    </section>}
    {banners.map(banner => <div className="section cms-banner" key={banner.id}>
      <Link href={safeHref(banner.target) && banner.target !== '/' ? banner.target! : '/san-pham'}>
        <Photo value={banner.image} alt={banner.name} sizes="(max-width: 1400px) 96vw, 1320px" />
      </Link>
    </div>)}
    {groups.filter(x => x.result.docs.length > 0).map(({ category, result }) => <section key={category.id} className="section">
      <SectionHeading title={category.name} href={linkFor(category.slug)} linkLabel="Xem thêm" />
      <Grid products={result.docs} />
    </section>)}
    {!!brands.docs.length && <section className="section">
      <SectionHeading title="Thương hiệu" />
      <div className="brand-grid">{brands.docs.map(brand => <Link key={brand.id} href={linkFor(brand.slug)}>
        <Photo value={brand.logo} alt="" sizes="90px" />{brand.name}</Link>)}</div>
    </section>}
    <section className="section service-band">
      <div className="service-band-icon"><Wrench size={30} /></div>
      <div><h2>Tư vấn, sửa chữa và bảo trì</h2><p>Liên hệ cửa hàng để trao đổi về thiết bị cần hỗ trợ.</p></div>
      <ActionLink href="/sua-chua" outline>Dịch vụ sửa chữa</ActionLink>
    </section>
    {!!posts.docs.length && <section className="section">
      <SectionHeading title="Tin tức & tư vấn" href="/tin-tuc" linkLabel="Xem tất cả" />
      <ArticleGrid posts={posts.docs} />
    </section>}
  </div>
}

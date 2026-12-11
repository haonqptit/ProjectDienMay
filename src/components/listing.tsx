import Link from 'next/link'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { Where } from 'payload'
import { ActionLink, Grid, StatePanel } from '@/components/site'
import { Button } from '@/components/ui/button'
import { searchProducts, type Search } from '@/services/catalog'

export async function Listing({ path, query, scope = [], showBrand = true }: {
  path: string; query: Search; scope?: Where[]; showBrand?: boolean;
}) {
  const { result, brands, keyword, brandSlug, price, sort } = await searchProducts(query, scope)
  const pageLink = (page: number) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries({ keyword, brand: brandSlug, price, sort })) if (value) params.set(key, value)
    if (page > 1) params.set('p', String(page))
    return path + (params.size ? '?' + params : '')
  }
  const reset = path === '/tim-kiem' ? '/san-pham' : path
  const active = Boolean(keyword || brandSlug || price || sort)
  const page = result.page ?? 1
  const pages = [...new Set([1, page - 1, page, page + 1, result.totalPages])]
    .filter(number => number >= 1 && number <= result.totalPages).sort((a, b) => a - b)
  return <div className="listing-shell">
    <form className="filters" action={path} aria-label="Bộ lọc sản phẩm">
      <h2><SlidersHorizontal size={18} /> Bộ lọc</h2>
      <label>Tìm sản phẩm<input type="search" name="keyword" defaultValue={keyword} placeholder="Tên hoặc mã sản phẩm" maxLength={100} /></label>
      {showBrand && <label>Thương hiệu<span className="select-wrap"><select name="brand" defaultValue={brandSlug}>
        <option value="">Tất cả</option>
        {brands.map(brand => <option key={brand.id} value={brand.slug}>{brand.name}</option>)}
      </select><ChevronDown size={16} aria-hidden="true" /></span></label>}
      <label>Mức giá<span className="select-wrap"><select name="price" defaultValue={price}>
        <option value="">Tất cả</option><option value="under-5">Dưới 5 triệu</option>
        <option value="5-to-10">Từ 5 đến dưới 10 triệu</option><option value="over-10">Từ 10 triệu</option>
        <option value="contact">Giá liên hệ</option>
      </select><ChevronDown size={16} aria-hidden="true" /></span></label>
      <label>Sắp xếp<span className="select-wrap"><select name="sort" defaultValue={sort}>
        <option value="">Mặc định</option><option value="price-asc">Giá tăng dần</option><option value="price-desc">Giá giảm dần</option>
      </select><ChevronDown size={16} aria-hidden="true" /></span></label>
      <div className="filter-actions"><Button type="submit">Áp dụng</Button>
        {active && <Link href={reset} className="text-link">Xóa bộ lọc</Link>}</div>
    </form>
    <section className="listing-results" aria-label="Danh sách sản phẩm">
      <p className="result-count"><strong>{result.totalDocs}</strong> sản phẩm</p>
      {result.docs.length ? <Grid products={result.docs} /> :
        <StatePanel title="Chưa có sản phẩm phù hợp" action={<ActionLink href={active ? reset : '/san-pham'} outline>{active ? 'Xóa bộ lọc' : 'Xem danh mục'}</ActionLink>}>
          {keyword ? 'Thử từ khóa khác hoặc điều chỉnh bộ lọc.' : 'Khám phá thêm các sản phẩm trong danh mục.'}
        </StatePanel>}
      {result.totalPages > 1 && <nav aria-label="Phân trang" className="pagination">
        {result.prevPage && <Link href={pageLink(result.prevPage)}>Trang trước</Link>}
        {pages.map((number, index) => <span key={number}>
          {!!index && number - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
          <Link href={pageLink(number)} aria-label={'Trang ' + number} aria-current={number === page ? 'page' : undefined}>{number}</Link>
        </span>)}
        {result.nextPage && <Link href={pageLink(result.nextPage)}>Trang sau</Link>}
      </nav>}
    </section>
  </div>
}

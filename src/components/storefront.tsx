import Link from 'next/link'
import { ArrowUp, BookOpen, CircleHelp, Headset, House, LayoutGrid, MapPin, MessageCircle, Phone, Search, ShieldCheck, Wrench, ChevronDown, Share2 } from 'lucide-react'
import { Menu, Photo } from '@/components/site'
import { external, hotlineNumbers, linkFor, safeHref } from '@/services/catalog'
import type { Category, ContactSetting, Footer, Header, SiteSetting } from '@/payload-types'
import { Disclosure } from './disclosure'
import { StoreDirections } from './store-map'
import { StickyHeaderSentinel } from './sticky-header-sentinel'

function shortName(name?: string | null) {
  const label = name?.split('|')[0].trim() || 'Điện máy'
  return label === label.toLocaleUpperCase('vi') ? label.toLocaleLowerCase('vi').replace(
    /(^|\s)\p{L}/gu, letter => letter.toLocaleUpperCase('vi'),
  ) : label
}

const quickLinks = [
  { name: 'Sản phẩm', path: '/san-pham' },
  { name: 'Khuyến mãi', path: '/flash-sale' },
  { name: 'Sửa chữa', path: '/sua-chua' },
  { name: 'Tin tức', path: '/tin-tuc' },
  { name: 'Liên hệ', path: '/lien-he' },
]

export function StoreHeader({ site, header, contact, categories }: {
  site: SiteSetting; header: Header; contact: ContactSetting; categories: Category[];
}) {
  const phone = hotlineNumbers(contact.hotline)[0]
  const zalo = external(contact.zalo)
  const configured = header.menu?.filter(row => safeHref(row.path)) ?? []
  const defaults = quickLinks.filter(link => !configured.some(row => row.path === link.path))
  const links = [...defaults.slice(0, 1), ...configured, ...defaults.slice(1)]
  return <>
    <div id="top" className="topbar"><div className="container topbar-content">
      {contact.address && <span><MapPin size={14} />{contact.address}</span>}
      <div className="utility-links"><Link href="/chinh-sach"><ShieldCheck size={14} /> Chính sách hỗ trợ</Link>
        {phone && <a href={'tel:' + phone.number}><Phone size={14} />{phone.label}</a>}</div>
    </div></div>
    <StickyHeaderSentinel />
    <header className="header">
      <div className="container header-main">
        <Link href="/" className="brand">
          <Photo value={site.logo} alt="" sizes="48px" />
          <span>{shortName(site.name)}</span>
        </Link>
        <form action="/tim-kiem" className="search" role="search">
          <Search size={20} aria-hidden="true" />
          <input name="keyword" type="search" maxLength={100} placeholder="Tìm sản phẩm hoặc mã máy…" aria-label="Tìm kiếm sản phẩm" required />
          <button type="submit"><span>Tìm kiếm</span><Search size={19} aria-hidden="true" /></button>
        </form>
        <Link href="/lien-he" className="header-contact"><span className="header-icon"><Headset size={21} /></span>
          <span>Tư vấn mua hàng{phone && <strong>{phone.label}</strong>}</span></Link>
      </div>
      <nav className="nav" aria-label="Menu chính"><div className="container nav-links">
        <Disclosure className="mega" label={<><LayoutGrid size={17} /> Danh mục sản phẩm <ChevronDown size={16} className="disclosure-chevron" /></>}>
          <div className="mega-panel">
            <div className="mega-categories">
              {categories.map(category => <Link key={category.id} href={linkFor(category.slug)}>{category.name}</Link>)}
              <Link className="text-link" href="/san-pham">Tất cả sản phẩm</Link>
            </div>
            <div className="mega-shortcuts"><Menu items={links} /></div>
          </div>
        </Disclosure>
        <div className="desktop-menu">
          {links.flatMap((link, i) => {
            const href = safeHref(link.path)
            return href ? [<Link key={i} href={href} className={href === '/flash-sale' ? 'nav-offer' : undefined}>{link.name}</Link>] : []
          })}
        </div>
        {(phone || zalo) && <div className="nav-contact" aria-label="Liên hệ nhanh">
          {phone && <a href={'tel:' + phone.number} aria-label="Gọi ngay"><Phone size={17} /></a>}
          {zalo && <a href={zalo} aria-label="Tư vấn Zalo"><MessageCircle size={18} /></a>}
        </div>}
      </div></nav>
    </header>
  </>
}

export function StoreFooter({ site, footer, contact, categories }: {
  site: SiteSetting; footer: Footer; contact: ContactSetting; categories: Category[];
}) {
  const phones = hotlineNumbers(contact.hotline)
  const zalo = external(contact.zalo)
  const facebook = external(contact.facebook)
  return <>
    <footer className="footer">
      <div className="container footer-layout">
        <div><Link href="/" className="brand footer-brand"><Photo value={site.logo} alt="" sizes="48px" /><span>{shortName(site.name)}</span></Link>
          <ul className="footer-contact">
            {contact.address && <li><MapPin size={17} /><StoreDirections>{contact.address}</StoreDirections></li>}
            {phones.map(phone => <li key={phone.number}><Phone size={17} /><a href={'tel:' + phone.number}>{phone.label}</a></li>)}
            {contact.email && <li><a href={'mailto:' + contact.email}>{contact.email}</a></li>}
          </ul>
        </div>
        <div><h2>Danh mục</h2><div className="footer-links">
          {categories.slice(0, 5).map(category => <Link key={category.id} href={linkFor(category.slug)}>{category.name}</Link>)}
        </div></div>
        <div><h2>Chính sách</h2><div className="footer-links"><Menu items={footer.menu} /></div></div>
        <div><h2>Hỗ trợ & kết nối</h2><div className="footer-links"><Link href="/sua-chua">Dịch vụ sửa chữa</Link>
          <Link href="/lien-he">Liên hệ</Link>{zalo && <a href={zalo}>Zalo</a>}{facebook && <a href={facebook}>Facebook</a>}
        </div></div>
      </div>
      <div className="container footer-bottom"><span>© {shortName(site.name)}</span>
        <Link href="/tin-tuc">Tin tức & tư vấn</Link><a href="#top" className="footer-back-top"><ArrowUp size={16} /> Lên đầu trang</a>
      </div>
    </footer>
    <aside className="floating" aria-label="Tiện ích nhanh">
      {phones[0] && <a href={'tel:' + phones[0].number} aria-label="Gọi ngay" title="Gọi ngay"><Phone size={19} /></a>}
      {zalo && <a href={zalo} aria-label="Tư vấn Zalo" title="Tư vấn Zalo"><MessageCircle size={20} /></a>}
      {facebook && <a href={facebook} aria-label="Facebook" title="Facebook"><Share2 size={19} /></a>}
      <a href="#top" aria-label="Lên đầu trang" title="Lên đầu trang"><ArrowUp size={19} /></a>
    </aside>
    <nav className="mobile-nav" aria-label="Điều hướng nhanh">
      <Link href="/"><House size={20} />Trang chủ</Link><Link href="/san-pham"><LayoutGrid size={20} />Sản phẩm</Link>
      <Link href="/sua-chua"><Wrench size={20} />Sửa chữa</Link><Link href="/tin-tuc"><BookOpen size={20} />Tin tức</Link>
      <Link href="/lien-he"><CircleHelp size={20} />Liên hệ</Link>
    </nav>
  </>
}

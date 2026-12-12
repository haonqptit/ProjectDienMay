import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { Brand } from '@/payload-types'
import { linkFor, mediaFile } from '@/services/catalog'
import { BrandMarqueeControls } from './brand-marquee-controls'

// Original logo thumbnails explicitly linked from the legacy homepage.
const mirrorLogos = new Set([
  'aqua', 'ariston', 'bmb', 'daikin', 'hatari', 'lioa', 'makano',
  'panasonic', 'panoma', 'rinnai', 'rossi', 'sato', 'smartcook', 'standa',
])

export function brandLogo(brand: Brand) {
  const logo = mediaFile(brand.logo)
  if (logo) return { src: logo.url!, width: logo.width || 171, height: logo.height || 67 }
  if (mirrorLogos.has(brand.slug)) return { src: '/images/brands/' + brand.slug + '.webp', width: 171, height: 67 }
}

function BrandLogoCard({ brand, copy }: { brand: Brand; copy: boolean }) {
  const logo = brandLogo(brand)
  return <li>
    <Link href={linkFor(brand.slug)} prefetch={false} tabIndex={copy ? -1 : undefined} aria-label={brand.name}>
      {logo ? <Image {...logo} alt="" sizes="132px" fetchPriority="low" unoptimized={logo.src.startsWith('/images/brands/')} />
        : <span>{brand.name}</span>}
    </Link>
  </li>
}

function BrandMarquee({ brands, reverse = false }: { brands: Brand[]; reverse?: boolean }) {
  return <div className="brand-marquee" data-reverse={reverse || undefined}
    style={{ '--brand-count': brands.length } as CSSProperties}>
    <div className="brand-track">
      <ul className="brand-group">{brands.map(brand => <BrandLogoCard brand={brand} copy={false} key={brand.id} />)}</ul>
      <ul className="brand-group brand-copy" aria-hidden="true">
        {brands.map(brand => <BrandLogoCard brand={brand} copy key={brand.id} />)}
      </ul>
    </div>
  </div>
}

export function BrandShowcase({ brands }: { brands: Brand[] }) {
  if (!brands.length) return null
  const midpoint = Math.ceil(brands.length / 2)
  return <BrandMarqueeControls animated={brands.length >= 4}>
    <BrandMarquee brands={brands.slice(0, midpoint)} />
    {brands.length > midpoint && <BrandMarquee brands={brands.slice(midpoint)} reverse />}
  </BrandMarqueeControls>
}

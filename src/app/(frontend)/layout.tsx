import type { CSSProperties, ReactNode } from 'react'
import type { Metadata } from 'next'
import { JsonLd } from '@/components/site'
import { StoreFooter, StoreHeader } from '@/components/storefront'
import { external, getCategories, getSite, hotlineNumbers, mediaFile, siteUrl } from '@/services/catalog'
import '@fontsource-variable/inter/wght.css'
import './site.css'
import './motion.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { site, seo } = await getSite()
  return {
    metadataBase: siteUrl(),
    title: { default: seo.seo?.title || site.name || 'Điện máy', template: '%s | ' + (site.name || 'Điện máy') },
    description: seo.seo?.description,
    icons: mediaFile(site.favicon)?.url ?? undefined,
  }
}

function color(value?: string | null) { return /^#[a-f0-9]{6}$/i.test(value ?? '') ? value : undefined }

export default async function Layout({ children }: { children: ReactNode }) {
  const [{ site, header, footer, contact, theme }, categories] = await Promise.all([getSite(), getCategories()])
  const phones = hotlineNumbers(contact.hotline)
  const css = { '--primary': color(theme.primary), '--accent': color(theme.accent) } as CSSProperties
  return <html lang="vi">
    <body style={css}>
      <a href="#content" className="skip-link">Đến nội dung</a>
      <StoreHeader site={site} header={header} contact={contact} categories={categories} />
      <main id="content">{children}</main>
      <StoreFooter site={site} footer={footer} contact={contact} categories={categories} />
      {site.name && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: site.name,
        url: siteUrl().href, telephone: phones[0]?.number, email: contact.email ?? undefined,
        address: contact.address ? { '@type': 'PostalAddress', streetAddress: contact.address, addressCountry: 'VN' } : undefined,
        sameAs: [external(contact.facebook), external(contact.zalo)].filter(Boolean) }} />}
    </body>
  </html>
}

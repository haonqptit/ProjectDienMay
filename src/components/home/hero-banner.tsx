import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { ActionLink } from '@/components/site'

export function HeroBanner() {
  return <section className="homepage-hero" aria-labelledby="homepage-hero-title">
    <div className="homepage-hero-inner container">
      <div className="homepage-hero-copy">
        <p className="homepage-hero-brand">Điện máy Huy Hoàng</p>
        <h1 id="homepage-hero-title">
          <span>Nâng cao</span>{' '}<span>chất lượng</span>{' '}<span>cuộc sống của bạn</span>
        </h1>
        <p className="homepage-hero-description">Khám phá các giải pháp điện máy, điện lạnh và gia dụng hiện đại cho ngôi nhà tiện nghi hơn.</p>
        <div className="homepage-hero-actions flex flex-wrap gap-3">
          <ActionLink href="/san-pham">Khám phá sản phẩm <ArrowRight size={16} aria-hidden="true" /></ActionLink>
          <ActionLink href="/lien-he" outline>Liên hệ tư vấn</ActionLink>
        </div>
      </div>
    </div>
    <div className="homepage-hero-media">
      <Image src="/images/home/appliance-lifestyle.webp" alt="" fill preload
        sizes="(max-width: 900px) 100vw, 64vw" className="object-cover" />
    </div>
  </section>
}

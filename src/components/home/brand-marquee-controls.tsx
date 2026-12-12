'use client'

import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

export function BrandMarqueeControls({ animated, children }: { animated: boolean; children: ReactNode }) {
  const section = useRef<HTMLElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const element = section.current
    if (!animated || !element || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-on-screen', entry.isIntersecting)
    })
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      // Prepare the full track before offscreen items slide into view.
      element.querySelectorAll('img').forEach(image => { image.loading = 'eager' })
      preload.disconnect()
    }, { rootMargin: '400px 0px' })
    observer.observe(element)
    preload.observe(element)
    element.setAttribute('data-marquee-ready', '')
    return () => {
      observer.disconnect()
      preload.disconnect()
    }
  }, [animated])

  return <section ref={section} className="section brand-showcase" aria-labelledby="brand-showcase-title"
    data-reveal data-paused={paused || undefined}>
    <div className="brand-showcase-heading">
      <div>
        <h2 id="brand-showcase-title">Thương hiệu nổi bật</h2>
        <p>Khám phá các thương hiệu điện máy uy tín tại Điện máy Huy Hoàng.</p>
      </div>
      {animated && <button type="button" className="button button-outline brand-motion-toggle"
        aria-controls="brand-rows" onClick={() => setPaused(value => !value)}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        <span>{paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}</span>
      </button>}
    </div>
    <div className="brand-rows" id="brand-rows" onFocusCapture={event => {
      const target = event.target
      if (target.matches('a:focus-visible')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }}>{children}</div>
  </section>
}

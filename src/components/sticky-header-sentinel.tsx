'use client'

import { useEffect, useRef } from 'react'

export function StickyHeaderSentinel() {
  const sentinel = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const element = sentinel.current
    const header = element?.nextElementSibling
    if (!element || !header || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => {
      header.toggleAttribute('data-stuck', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return <span ref={sentinel} className="sticky-header-sentinel" aria-hidden="true" />
}

'use client'

import { useEffect, useRef } from 'react'

export function ScrollReveals() {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const main = marker.current?.closest('main')
    if (!main || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-revealed', '')
        observer.unobserve(entry.target)
      }
    }, { rootMargin: '0px 0px -24px' })
    main.querySelectorAll<HTMLElement>('[data-reveal]:not([data-revealed])').forEach(element => {
      if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element)
    })
    return () => observer.disconnect()
  }, [])

  return <span hidden ref={marker} />
}

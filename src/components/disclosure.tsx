'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export function Disclosure({ className, label, children }: { className: string; label: ReactNode; children: ReactNode }) {
  const disclosure = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const menu = disclosure.current
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])
  return <details ref={disclosure} className={className} onKeyDown={event => {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.currentTarget.open = false
      event.currentTarget.querySelector('summary')?.focus()
    }
  }} onClick={event => {
    if (event.target instanceof Element && event.target.closest('a[href]')) event.currentTarget.open = false
  }}>
    <summary>{label}</summary>
    {children}
  </details>
}

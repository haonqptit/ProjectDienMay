import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'

export function ListingFilters({ active, children }: { active: boolean; children: ReactNode }) {
  return <div className="listing-filters">
    <input type="checkbox" className="sr-only filter-toggle-input" id="mobile-filter-toggle"
      aria-controls="listing-filters" defaultChecked={active} />
    <label className="button button-outline filter-toggle" htmlFor="mobile-filter-toggle">
      <SlidersHorizontal size={18} aria-hidden="true" /> <span className="sr-only">Hiện </span>Bộ lọc
      <ChevronDown size={16} aria-hidden="true" className="disclosure-chevron" />
    </label>
    {children}
  </div>
}

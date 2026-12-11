import { MapPin } from 'lucide-react'

const directionsUrl = 'https://maps.app.goo.gl/987bqKrznWbepuCW6'
const embedUrl = 'https://www.google.com/maps?q=20.9163282,106.681591&z=16&output=embed'

export function StoreDirections({ children = 'Chỉ đường trên Google Maps' }: { children?: string }) {
  return <a className="store-directions" href={directionsUrl} target="_blank" rel="noopener noreferrer">{children}</a>
}

export function StoreMap() {
  return <section className="store-map" aria-labelledby="store-map-heading">
    <div className="store-map-heading">
      <h2 id="store-map-heading"><MapPin size={21} aria-hidden="true" /> Vị trí cửa hàng</h2>
      <StoreDirections />
    </div>
    <iframe src={embedUrl} title="Bản đồ vị trí cửa hàng Điện Máy Huy Hoàng" loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
  </section>
}

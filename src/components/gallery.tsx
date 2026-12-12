'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { ExternalLink, ImageOff, X, ZoomIn, ZoomOut } from 'lucide-react'

type GalleryImage = { id: number; src: string; alt: string; width: number; height: number }

export function Gallery({ images }: { images: GalleryImage[] }) {
  const [selected, setSelected] = useState<number>()
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [zoom, setZoom] = useState(false)
  const lightbox = useRef<HTMLDialogElement>(null)
  const current = images[selected ?? 0] ?? images[0]
  return <div className="gallery">
    {current ? <a className="gallery-stage" href={current.src} aria-label={'Phóng to ảnh ' + current.alt}
      onClick={event => {
        if (!lightbox.current?.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        lightbox.current.showModal()
        setLightboxOpen(true)
      }}>
      <Image key={current.id} src={current.src} alt={current.alt} width={current.width} height={current.height}
        loading="eager" fetchPriority={selected === undefined ? 'high' : undefined}
        sizes="(max-width: 760px) 95vw, 620px" data-gallery-change={selected !== undefined || undefined} />
      <span className="gallery-zoom-icon"><ZoomIn size={19} aria-hidden="true" /></span>
    </a> : <div className="gallery-stage"><ImageOff aria-hidden="true" /><span>Chưa có ảnh sản phẩm</span></div>}
    {images.length > 1 && <div className="gallery-links" aria-label="Ảnh sản phẩm">
      {images.map((photo, index) => <button key={photo.id} type="button" aria-label={'Xem ảnh ' + (index + 1)}
        aria-pressed={current?.id === photo.id} onClick={() => setSelected(index)}>
        <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="70px" />
      </button>)}
    </div>}
    {current && <dialog ref={lightbox} className="gallery-dialog" aria-label="Ảnh sản phẩm"
      onClose={() => { setLightboxOpen(false); setZoom(false) }}>
      {lightboxOpen && <div className="gallery-dialog-inner">
        <div className="gallery-dialog-toolbar">
          <a href={current.src} target="_blank" rel="noreferrer" className="button button-outline">
            Ảnh gốc <ExternalLink size={16} aria-hidden="true" />
          </a>
          <button type="button" className="button button-outline" aria-pressed={zoom} onClick={() => setZoom(value => !value)}>
            {zoom ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />} Phóng to
          </button>
        </div>
        <div className="gallery-dialog-photo" data-zoom={zoom || undefined} tabIndex={zoom ? 0 : undefined}
          role="region" aria-label="Ảnh xem trước">
          <Image src={current.src} alt={current.alt} width={current.width} height={current.height}
            sizes="(max-width: 800px) 96vw, 840px" />
        </div>
      </div>}
      <form method="dialog" className="gallery-dialog-close">
        <button type="submit" className="button button-outline" aria-label="Đóng ảnh" autoFocus>
          <X size={20} aria-hidden="true" />
        </button>
      </form>
    </dialog>}
  </div>
}

'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ImageOff } from 'lucide-react'

type GalleryImage = { id: number; src: string; alt: string; width: number; height: number }

export function Gallery({ images }: { images: GalleryImage[] }) {
  const [selected, setSelected] = useState(0)
  const current = images[selected] ?? images[0]
  return <div className="gallery">
    {current ? <a className="gallery-stage" href={current.src} aria-label={'Mở ảnh gốc: ' + current.alt}>
      <Image src={current.src} alt={current.alt} width={current.width} height={current.height}
        loading="eager" fetchPriority={selected === 0 ? 'high' : undefined} sizes="(max-width: 760px) 95vw, 620px" />
    </a> : <div className="gallery-stage"><ImageOff aria-hidden="true" /><span>Chưa có ảnh sản phẩm</span></div>}
    {images.length > 1 && <div className="gallery-links" aria-label="Ảnh sản phẩm">
      {images.map((photo, index) => <button key={photo.id} type="button" aria-label={'Xem ảnh ' + (index + 1)}
        aria-pressed={current?.id === photo.id} onClick={() => setSelected(index)}>
        <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="70px" />
      </button>)}
    </div>}
  </div>
}

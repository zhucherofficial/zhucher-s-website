import { Expand } from 'lucide-react'
import { useState } from 'react'
import { AssetImage } from './AssetImage'
import { ImageViewer } from './ImageViewer'
import './ZoomableImage.css'

export function ZoomableImage({ src, alt, title, caption, source, fill = false, ...imageProps }) {
  const [isOpen, setIsOpen] = useState(false)
  const imageTitle = title || alt || 'Project image'

  return (
    <>
      <button
        className={`zoomable-image target-cursor-hit${fill ? ' zoomable-image--fill' : ''}`}
        type="button"
        aria-label={`Enlarge ${imageTitle}`}
        aria-haspopup="dialog"
        title="View full image"
        onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); setIsOpen(true) }}
      >
        <AssetImage {...imageProps} src={src} alt={alt} />
        <span className="zoomable-image__expand" aria-hidden="true"><Expand /></span>
      </button>
      {isOpen ? <ImageViewer items={[{ src, alt, title: imageTitle, caption, source }]} onClose={() => setIsOpen(false)} /> : null}
    </>
  )
}

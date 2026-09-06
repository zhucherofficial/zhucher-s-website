import { ArrowLeft, ArrowRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { gsap } from 'gsap'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AssetImage } from './AssetImage'
import { TargetCursor } from './TargetCursor'
import { getImageDimensions } from '../data/imageDimensions'
import './ImageViewer.css'

const motionDuration = (duration) => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration

export function ImageViewer({ items, initialIndex = 0, onClose }) {
  const [activeIndex, setActiveIndex] = useState(initialIndex)
  const [zoomed, setZoomed] = useState(false)
  const dialogRef = useRef(null)
  const contentRef = useRef(null)
  const closeButtonRef = useRef(null)
  const viewportRef = useRef(null)
  const imageButtonRef = useRef(null)
  const imageRef = useRef(null)
  const transitionRef = useRef(null)
  const closingRef = useRef(false)
  const titleId = useId()
  const captionId = useId()
  const selected = items[activeIndex]

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const opener = document.activeElement
    const previousOverflow = document.body.style.overflow
    dialog.showModal()
    closingRef.current = false
    closeButtonRef.current?.focus({ preventScroll: true })
    document.body.style.overflow = 'hidden'
    transitionRef.current = gsap.timeline()
      .fromTo(dialog, { '--viewer-backdrop-opacity': 0 }, { '--viewer-backdrop-opacity': 1, duration: motionDuration(0.28) }, 0)
      .fromTo(contentRef.current, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: motionDuration(0.32), ease: 'power3.out' }, 0)
    return () => {
      transitionRef.current?.kill()
      dialog.close()
      document.body.style.overflow = previousOverflow
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    const button = imageButtonRef.current
    const image = imageRef.current
    let animation
    let targetWidth
    let targetHeight

    const resize = (animate = false) => {
      const dimensions = getImageDimensions(selected.src)
      const width = image.naturalWidth || dimensions?.width
      const height = image.naturalHeight || dimensions?.height
      const style = getComputedStyle(viewport)
      // Layout dimensions stay stable while the viewer's entrance transform runs.
      const availableWidth = viewport.offsetWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const availableHeight = viewport.offsetHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      if (!width || !height || availableWidth <= 0 || availableHeight <= 0) return

      const fit = Math.min(1, availableWidth / width, availableHeight / height)
      const scale = zoomed ? Math.max(fit * 2, 1) : fit
      const nextWidth = width * scale
      const nextHeight = height * scale
      if (targetWidth === nextWidth && targetHeight === nextHeight) return
      targetWidth = nextWidth
      targetHeight = nextHeight
      animation?.kill()
      const duration = button.style.width && animate ? motionDuration(0.36) : 0
      animation = gsap.timeline({ defaults: { duration, ease: 'power3.inOut' } })
        .to(button, { width: nextWidth, height: nextHeight }, 0)
        .to(viewport, {
          scrollLeft: zoomed ? Math.max(0, (nextWidth - availableWidth) / 2) : 0,
          scrollTop: zoomed ? Math.max(0, (nextHeight - availableHeight) / 2) : 0,
        }, 0)
    }

    resize(true)
    const observer = new ResizeObserver(() => resize())
    observer.observe(viewport)
    const onLoad = () => resize()
    image.addEventListener('load', onLoad)
    return () => {
      observer.disconnect()
      image.removeEventListener('load', onLoad)
      animation?.kill()
    }
  }, [selected.src, zoomed])

  const close = () => {
    if (closingRef.current) return
    closingRef.current = true
    transitionRef.current?.kill()
    transitionRef.current = gsap.timeline({ onComplete: onClose })
      .to(contentRef.current, { autoAlpha: 0, scale: 0.94, duration: motionDuration(0.22), ease: 'power2.in' }, 0)
      .to(dialogRef.current, { '--viewer-backdrop-opacity': 0, duration: motionDuration(0.22) }, 0)
  }

  const toggleZoom = () => {
    if (!closingRef.current) setZoomed((value) => !value)
  }

  const move = (direction) => {
    if (closingRef.current) return
    if (document.activeElement === imageButtonRef.current) viewportRef.current?.focus({ preventScroll: true })
    setActiveIndex((index) => (index + direction + items.length) % items.length)
    setZoomed(false)
    viewportRef.current?.scrollTo(0, 0)
  }

  // The portal keeps figure-specific cropping, typography, and transforms out of the viewer.
  return createPortal(
    <dialog
      className="evidence-viewer"
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={selected.caption ? captionId : undefined}
      onCancel={(event) => { event.preventDefault(); close() }}
      onClick={(event) => { if (event.target === event.currentTarget) close() }}
      onKeyDown={(event) => {
        if (event.key === 'Tab') {
          const controls = [...event.currentTarget.querySelectorAll('button:not(:disabled), [tabindex="0"]')]
          const first = controls[0]
          const last = controls.at(-1)
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
          return
        }
        if (zoomed || items.length < 2) return
        if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
        if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
      }}
    >
      <TargetCursor hideDefaultCursor={false} targetSelector=".evidence-viewer__actions button" blendMode="difference" color="#ffffff" activeColor="#ffffff" />
      <div className="evidence-viewer__content" ref={contentRef}>
        <header className="evidence-viewer__toolbar">
          <div aria-live="polite">
            <span>{activeIndex + 1} / {items.length}</span>
            <h3 id={titleId}>{selected.title || selected.alt || 'Project image'}</h3>
          </div>
          <div className="evidence-viewer__actions">
            {items.length > 1 ? <>
              <button type="button" onClick={() => move(-1)} aria-label="Previous image" title="Previous image"><ArrowLeft aria-hidden="true" /></button>
              <button type="button" onClick={() => move(1)} aria-label="Next image" title="Next image"><ArrowRight aria-hidden="true" /></button>
            </> : null}
            <button
              type="button"
              onClick={toggleZoom}
              aria-label={zoomed ? 'Fit image to screen' : 'Zoom into image'}
              title={zoomed ? 'Fit image to screen' : 'Zoom into image'}
              aria-pressed={zoomed}
            >{zoomed ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}</button>
            <button type="button" onClick={close} aria-label="Close image viewer" title="Close image viewer" ref={closeButtonRef}><X aria-hidden="true" /></button>
          </div>
        </header>
        <div
          className={`evidence-viewer__viewport ${zoomed ? 'evidence-viewer__viewport--zoomed' : ''}`}
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-label={zoomed ? 'Enlarged image' : 'Full image'}
        >
          <button
            key={selected.src}
            className="evidence-viewer__image"
            ref={imageButtonRef}
            type="button"
            onClick={toggleZoom}
            aria-label={`${zoomed ? 'Zoom out' : 'Zoom in'}: ${selected.alt || selected.title || 'Project image'}`}
            aria-pressed={zoomed}
            title={zoomed ? 'Fit image to screen' : 'Zoom into image'}
          >
            <AssetImage ref={imageRef} priority src={selected.src} alt={selected.alt || selected.title} draggable={false} />
          </button>
        </div>
        {selected.caption || selected.source ? (
          <footer className="evidence-viewer__caption">
            {selected.caption ? <p id={captionId}>{selected.caption}</p> : null}
            {selected.source ? <small>{selected.source}</small> : null}
          </footer>
        ) : null}
      </div>
    </dialog>,
    document.body,
  )
}

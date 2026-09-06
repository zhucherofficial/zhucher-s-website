import { Expand, Play } from 'lucide-react'
import { useState } from 'react'
import { AssetImage } from './AssetImage'
import { ImageViewer } from './ImageViewer'
import './EvidenceGallery.css'

// Keep photographs and source figures intact. An explicit layout hint, rather
// than a card's position in the array, determines which evidence needs more room.
export function EvidenceGallery({ items, groups }) {
  const [activeIndex, setActiveIndex] = useState(null)
  const sections = groups?.length
    ? groups.map((group) => ({ ...group, items: items.filter((item) => item.group === group.id) }))
    : [{ id: 'all', items }]
  const ungrouped = groups?.length
    ? items.filter((item) => !groups.some((group) => group.id === item.group))
    : []
  if (ungrouped.length) sections.push({ id: 'other', title: 'Additional records', items: ungrouped })
  // Viewer navigation follows the displayed groups, not the source-array order.
  const images = sections.flatMap((group) => group.items).filter((item) => item.type !== 'video')

  return (
    <div className="evidence-gallery">
      {sections.filter((group) => group.items.length).map((group, groupIndex) => (
        <section className={`evidence-gallery__group ${group.kind === 'photos' ? 'evidence-gallery__group--photos' : ''}`} key={group.id} aria-label={group.title || 'Project media'}>
          {group.title ? (
            <header className="evidence-gallery__group-heading">
              <span>{String(groupIndex + 1).padStart(2, '0')}</span>
              <div>
                <h3>{group.title}</h3>
                {group.description ? <p>{group.description}</p> : null}
              </div>
              <small>{group.items.length} {group.items.length === 1 ? 'record' : 'records'}</small>
            </header>
          ) : null}

          <div className="evidence-gallery__grid">
            {group.items.map((item) => (
              <figure className={`evidence-gallery__item ${item.layout === 'wide' ? 'evidence-gallery__item--wide' : ''} ${item.kind === 'figure' ? 'evidence-gallery__item--figure' : ''}`} key={item.title}>
                {item.type === 'video' ? (
                  <div className="evidence-gallery__video">
                    <video src={item.src} controls poster={item.poster} preload="metadata" playsInline aria-label={item.title} />
                  </div>
                ) : (
                  <button className="evidence-gallery__image target-cursor-hit" type="button" onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); setActiveIndex(images.indexOf(item)) }} aria-label={`Enlarge ${item.title}`} aria-haspopup="dialog" title="View full image">
                    <AssetImage src={item.src} alt={item.alt || item.title} />
                    <span className="evidence-gallery__expand" aria-hidden="true"><Expand /></span>
                  </button>
                )}
                <figcaption>
                  <div className="evidence-gallery__caption-heading">
                    {item.type === 'video' ? <Play aria-hidden="true" /> : null}
                    <h4>{item.title}</h4>
                  </div>
                  <p>{item.caption}</p>
                  {item.source ? <small>{item.source}</small> : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}

      {activeIndex !== null ? <ImageViewer items={images} initialIndex={activeIndex} onClose={() => setActiveIndex(null)} /> : null}
    </div>
  )
}

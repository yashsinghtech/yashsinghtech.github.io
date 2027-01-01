import { useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { productImages, type Product } from './data'

export function ProductGallery({ product }: { product: Product }) {
  const images = productImages(product)
  const [selected, setSelected] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const current = images[selected]
  return <div className="gallery">
    <div className="detail-photo">
      {current && !failed.includes(current)
        ? <img src={current} alt={product.name} onError={() => setFailed(values => [...values, current])}/>
        : <div className="photo-placeholder"><ImageIcon size={28}/> Image unavailable</div>}
    </div>
    {images.length > 1 && <div className="gallery-thumbs" aria-label="Product images">
      {images.map((src, index) => <button key={src} className={index === selected ? 'selected' : ''}
        aria-label={`View image ${index + 1} of ${images.length}`} aria-pressed={index === selected}
        onClick={() => setSelected(index)}>
        {failed.includes(src) ? <ImageIcon size={20}/> : <img src={src} alt="" onError={() => setFailed(values => [...values, src])}/>}
      </button>)}
    </div>}
  </div>
}

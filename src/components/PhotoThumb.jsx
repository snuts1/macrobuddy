import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import db from '../db.js'

// Renders a stored photo blob as an <img>, managing the object URL lifecycle.
export default function PhotoThumb({ photoId, className, alt = '' }) {
  const photo = useLiveQuery(
    () => (photoId ? db.photos.get(photoId) : undefined),
    [photoId],
  )
  const [url, setUrl] = useState(null)

  useEffect(() => {
    if (!photo?.blob) {
      setUrl(null)
      return
    }
    const u = URL.createObjectURL(photo.blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [photo])

  if (!photoId) return null
  if (!url) return <div className={className} aria-hidden="true" />
  return <img src={url} className={className} alt={alt} />
}

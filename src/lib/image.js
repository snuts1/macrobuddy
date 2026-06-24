// Downscale a captured photo to a small JPEG blob for on-device storage
// (spec §4.2): draw to a canvas at max 1024px edge, export at quality ~0.7.
// The full-res original stays in the device gallery; we keep only this copy.

const MAX_EDGE = 1024
const QUALITY = 0.7

export async function downscaleToJpeg(file) {
  const { source, width, height, close } = await loadImage(file)
  const dims = fit(width, height, MAX_EDGE)

  const canvas = document.createElement('canvas')
  canvas.width = dims.width
  canvas.height = dims.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(source, 0, 0, dims.width, dims.height)
  close()

  return await new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('toBlob returned null'))),
      'image/jpeg',
      QUALITY,
    ),
  )
}

function fit(w, h, max) {
  if (w <= max && h <= max) return { width: w, height: h }
  const scale = max / Math.max(w, h)
  return { width: Math.round(w * scale), height: Math.round(h * scale) }
}

// Returns a uniform { source, width, height, close } regardless of decode path.
// `source` is always a valid CanvasImageSource for ctx.drawImage.
async function loadImage(file) {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file)
      return {
        source: bmp,
        width: bmp.width,
        height: bmp.height,
        close: () => bmp.close?.(),
      }
    } catch {
      // fall through to the <img> path (e.g. formats createImageBitmap rejects)
    }
  }

  const url = URL.createObjectURL(file)
  const img = await new Promise((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('image decode failed'))
    el.src = url
  })
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    close: () => URL.revokeObjectURL(url),
  }
}

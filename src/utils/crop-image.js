function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.crossOrigin = 'anonymous'
    image.src = src
  })
}

/**
 * Crop an image to the given pixel area and return a Blob.
 * Output is a square JPEG suitable for avatars.
 */
export async function getCroppedImageBlob(
  imageSrc,
  pixelCrop,
  { mimeType = 'image/jpeg', quality = 0.92, outputSize = 512 } = {},
) {
  if (!imageSrc || !pixelCrop?.width || !pixelCrop?.height) {
    throw new Error('Invalid crop area')
  }

  const image = await loadImage(imageSrc)
  const canvas = document.createElement('canvas')
  const size = Math.max(64, Math.min(Number(outputSize) || 512, 1024))

  canvas.width = size
  canvas.height = size

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    size,
    size,
  )

  const safeMime = String(mimeType || '').startsWith('image/')
    ? mimeType
    : 'image/jpeg'

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result) {
          reject(new Error('Failed to create cropped image'))
          return
        }
        resolve(result)
      },
      safeMime === 'image/png' ? 'image/png' : 'image/jpeg',
      quality,
    )
  })

  return blob
}

export function blobToAvatarFile(blob, originalName = 'avatar.jpg') {
  const base = String(originalName || 'avatar')
    .replace(/\.[^.]+$/, '')
    .replace(/[^\w.-]+/g, '-')
    .slice(0, 40)

  const ext = blob.type === 'image/png' ? 'png' : 'jpg'
  return new File([blob], `${base || 'avatar'}-cropped.${ext}`, {
    type: blob.type || 'image/jpeg',
    lastModified: Date.now(),
  })
}

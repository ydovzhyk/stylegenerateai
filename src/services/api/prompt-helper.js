import { instance } from './instance'

export async function axiosPromptHelperChat({
  message,
  history = [],
  productKey,
  modeId,
  durationSeconds,
  restoreStyle = '',
  pictureStyle = '',
  tattooStyle = '',
  paintingTechnique = '',
  photos = [],
  photoLabels = [],
  contextImageUrl = '',
  contextImageLabel = '',
}) {
  const formData = new FormData()
  formData.append('message', String(message || ''))
  formData.append('productKey', String(productKey || ''))
  formData.append('modeId', String(modeId || ''))
  formData.append('history', JSON.stringify(Array.isArray(history) ? history : []))
  formData.append(
    'photoLabels',
    JSON.stringify(Array.isArray(photoLabels) ? photoLabels : []),
  )
  if (
    durationSeconds != null &&
    Number.isFinite(Number(durationSeconds)) &&
    Number(durationSeconds) > 0
  ) {
    formData.append('durationSeconds', String(Math.round(Number(durationSeconds))))
  }
  const safeRestoreStyle = String(restoreStyle || '').trim()
  if (safeRestoreStyle) {
    formData.append('restoreStyle', safeRestoreStyle)
  }
  const safePictureStyle = String(pictureStyle || '').trim()
  if (safePictureStyle) {
    formData.append('pictureStyle', safePictureStyle)
  }
  const safeTattooStyle = String(tattooStyle || '').trim()
  if (safeTattooStyle) {
    formData.append('tattooStyle', safeTattooStyle)
  }
  const safePaintingTechnique = String(paintingTechnique || '').trim()
  if (safePaintingTechnique) {
    formData.append('paintingTechnique', safePaintingTechnique)
  }
  const safeContextUrl = String(contextImageUrl || '').trim()
  if (safeContextUrl) {
    formData.append('contextImageUrl', safeContextUrl)
    formData.append(
      'contextImageLabel',
      String(contextImageLabel || '').trim() || 'Template look',
    )
  }
  ;(Array.isArray(photos) ? photos : []).forEach((file) => {
    if (file) formData.append('photos', file)
  })

  const { data } = await instance.post('/prompt-helper/chat', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 90 * 1000,
  })

  return data
}

import { instance } from './instance'

export async function axiosPromptHelperChat({
  message,
  history = [],
  productKey,
  modeId,
  durationSeconds,
  photos = [],
}) {
  const formData = new FormData()
  formData.append('message', String(message || ''))
  formData.append('productKey', String(productKey || ''))
  formData.append('modeId', String(modeId || ''))
  formData.append('history', JSON.stringify(Array.isArray(history) ? history : []))
  if (
    durationSeconds != null &&
    Number.isFinite(Number(durationSeconds)) &&
    Number(durationSeconds) > 0
  ) {
    formData.append('durationSeconds', String(Math.round(Number(durationSeconds))))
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

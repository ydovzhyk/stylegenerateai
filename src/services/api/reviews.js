import { instance } from './instance'

export async function axiosGetPublishedReviews(params = {}) {
  const { data } = await instance.get('/reviews', { params })
  return data
}

export async function axiosSubmitReview({
  displayName,
  text,
  photos = [],
  video = null,
  avatar = null,
} = {}) {
  const formData = new FormData()
  formData.append('displayName', String(displayName || '').trim())
  formData.append('text', String(text || '').trim())

  ;(Array.isArray(photos) ? photos : []).forEach((file) => {
    if (file) formData.append('photos', file)
  })

  if (video) formData.append('video', video)
  if (avatar) formData.append('avatar', avatar)

  const { data } = await instance.post('/reviews', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 90 * 1000,
  })
  return data
}

export async function axiosGetPendingReviews() {
  const { data } = await instance.get('/reviews/admin/pending')
  return data
}

export async function axiosPublishReview(id) {
  const { data } = await instance.post(`/reviews/admin/${id}/publish`)
  return data
}

export async function axiosRejectReview(id) {
  const { data } = await instance.post(`/reviews/admin/${id}/reject`)
  return data
}

export async function axiosDeleteReview(id) {
  const { data } = await instance.delete(`/reviews/admin/${id}`)
  return data
}

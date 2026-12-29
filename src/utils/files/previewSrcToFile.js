import { dataUrlToFile } from '@/utils/files/dataUrlToFile'
import { axiosDownloadGenerationJob } from '@/services/api/generation-job'

/**
 * Build a File from a generation preview.
 * Signed Firebase/storage URLs cannot be fetched from the browser (CORS),
 * so prefer downloading through our API when jobId is present.
 */
export async function previewSrcToFile(
  src,
  {
    filename = 'generated-preview.png',
    jobId = '',
    visitorId = '',
  } = {},
) {
  const value = String(src || '').trim()
  if (!value && !jobId) {
    throw new Error('Preview image is missing')
  }

  if (value.startsWith('data:')) {
    return dataUrlToFile(value, filename)
  }

  if (value.startsWith('blob:')) {
    const response = await fetch(value)
    if (!response.ok) {
      throw new Error('Failed to load preview image')
    }
    const blob = await response.blob()
    return new File([blob], filename, {
      type: blob.type || 'image/png',
    })
  }

  const normalizedJobId = String(jobId || '').trim()
  if (normalizedJobId) {
    const { blob, contentType } = await axiosDownloadGenerationJob(
      normalizedJobId,
      { visitorId },
    )
    return new File([blob], filename, {
      type: contentType || blob.type || 'image/png',
    })
  }

  // Same-origin / public assets (e.g. /prototypes/...). Remote signed URLs
  // without jobId will still fail CORS - callers should pass jobId.
  const response = await fetch(value)
  if (!response.ok) {
    throw new Error('Failed to load preview image')
  }
  const blob = await response.blob()
  return new File([blob], filename, {
    type: blob.type || 'image/png',
  })
}

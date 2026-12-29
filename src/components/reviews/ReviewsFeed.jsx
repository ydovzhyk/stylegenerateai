'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import Photo from '@/components/shared/photo/Photo'
import Text from '@/components/shared/text/Text'
import Button from '@/components/shared/button/Button'
import ConfirmModal from '@/components/shared/confirm-modal/ConfirmModal'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import PromptReadMore from '@/components/shared/prompt-read-more/PromptReadMore'
import { notifyError, notifySuccess } from '@/providers/ToastListener'
import { getUser } from '@/store/auth/auth-selectors'
import {
  axiosDeleteReview,
  axiosGetPublishedReviews,
} from '@/services/api/reviews'

const REVIEWS_PER_PAGE = 2
const AUTO_SLIDE_MS = 15000

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString()
}

export default function ReviewsFeed({ refreshKey = 0 }) {
  const user = useSelector(getUser)
  const isAdmin = user?.role === 'admin'
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reviewToDelete, setReviewToDelete] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [previewModal, setPreviewModal] = useState({
    open: false,
    src: '',
    alt: '',
    title: '',
  })
  const [startIndex, setStartIndex] = useState(0)
  const [textModalCount, setTextModalCount] = useState(0)

  const loadReviews = useCallback(async () => {
    try {
      setIsLoading(true)
      setLoadFailed(false)
      const data = await axiosGetPublishedReviews({ limit: 24 })
      setItems(Array.isArray(data?.items) ? data.items : [])
    } catch (err) {
      setItems([])
      setLoadFailed(true)
      notifyError(err?.response?.data?.message || 'Could not load reviews.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadReviews()
  }, [loadReviews, refreshKey])

  const maxStartIndex = Math.max(0, items.length - REVIEWS_PER_PAGE)
  const canSlide = items.length > REVIEWS_PER_PAGE
  const visibleItems = items.slice(startIndex, startIndex + REVIEWS_PER_PAGE)
  const autoSlidePaused =
    previewModal.open || textModalCount > 0 || Boolean(reviewToDelete)

  useEffect(() => {
    setStartIndex(0)
  }, [refreshKey])

  useEffect(() => {
    setStartIndex((current) => Math.min(current, maxStartIndex))
  }, [maxStartIndex])

  const handleTextModalOpenChange = useCallback((open) => {
    setTextModalCount((count) => Math.max(0, count + (open ? 1 : -1)))
  }, [])

  const showPreviousReviews = useCallback(() => {
    setStartIndex((current) => (current <= 0 ? maxStartIndex : current - 1))
  }, [maxStartIndex])

  const showNextReviews = useCallback(() => {
    setStartIndex((current) => (current >= maxStartIndex ? 0 : current + 1))
  }, [maxStartIndex])

  useEffect(() => {
    if (!canSlide || autoSlidePaused) return undefined

    const timer = window.setTimeout(() => {
      showNextReviews()
    }, AUTO_SLIDE_MS)

    return () => window.clearTimeout(timer)
  }, [autoSlidePaused, canSlide, showNextReviews, startIndex])

  const handleConfirmDelete = useCallback(async () => {
    const reviewId = String(reviewToDelete?.id || '').trim()
    if (!reviewId || isDeleting) return

    setIsDeleting(true)
    try {
      await axiosDeleteReview(reviewId)
      setItems((prev) => prev.filter((item) => item.id !== reviewId))
      setReviewToDelete(null)
      notifySuccess('Review deleted.')
    } catch (err) {
      notifyError(err?.response?.data?.message || 'Could not delete review.')
    } finally {
      setIsDeleting(false)
    }
  }, [isDeleting, reviewToDelete])

  const closePreview = useCallback(() => {
    setPreviewModal({
      open: false,
      src: '',
      alt: '',
      title: '',
    })
  }, [])

  const openPreview = useCallback(({ src, alt, title }) => {
    if (!src) return
    setPreviewModal({
      open: true,
      src,
      alt,
      title,
    })
  }, [])

  if (isLoading) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 text-sm text-foreground-muted">
        Loading reviews...
      </div>
    )
  }

  if (loadFailed) {
    return null
  }

  if (!items.length) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5">
        <Text as="p" variant="body" color="muted" caseMode="sentence">
          No published reviews yet. Be the first to share yours.
        </Text>
      </div>
    )
  }

  return (
    <div>
      {canSlide ? (
        <div className="mb-4 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={showPreviousReviews}
            className="rounded-full border-white/10 bg-white/[0.04] px-4 hover:bg-white/[0.08]"
            aria-label="Previous reviews"
          >
            <ChevronLeft size={18} />
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={showNextReviews}
            className="rounded-full border-white/10 bg-white/[0.04] px-4 hover:bg-white/[0.08]"
            aria-label="Next reviews"
          >
            <ChevronRight size={18} />
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {visibleItems.map((review) => (
          <article
            key={review.id}
            className="gradient-border-card relative flex flex-col gap-4 p-5"
          >
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setReviewToDelete(review)}
                className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-400/30 bg-red-500/15 text-red-100 backdrop-blur-md transition hover:border-red-300/60 hover:bg-red-500/25 sm:right-5 sm:top-5"
                aria-label="Delete review"
              >
                <Trash2 size={16} />
              </button>
            ) : null}

            <div className={`flex items-center gap-3 ${isAdmin ? 'pr-12' : ''}`}>
              <div className="relative h-11 w-11 overflow-hidden rounded-full border border-white/12 bg-white/[0.04]">
                {review.avatarUrl ? (
                  <Photo
                    src={review.avatarUrl}
                    alt=""
                    fill
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-sm text-white/60">
                    {String(review.displayName || '?').slice(0, 1)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <Text as="p" variant="body" color="white" caseMode="sentence">
                  {review.displayName}
                </Text>
                <Text as="p" variant="caption" color="muted">
                  {formatDate(review.publishedAt || review.createdAt)}
                </Text>
              </div>
            </div>

            <PromptReadMore
              prompt={review.text}
              label=""
              modalTitle={`${review.displayName || 'Review'} review`}
              clampLines={4}
              textClassName="text-sm leading-6 text-foreground-faint md:text-sm md:leading-6"
              onOpenChange={handleTextModalOpenChange}
            />

            {review.photos?.length ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {review.photos.map((photo, index) => (
                  <button
                    key={`${review.id}-photo-${index}`}
                    type="button"
                    className="relative h-40 w-full overflow-hidden rounded-xl border border-white/10"
                    onClick={() =>
                      openPreview({
                        src: photo.url,
                        alt: `${review.displayName || 'Review'} photo ${index + 1}`,
                        title: `${review.displayName || 'Review'} photo ${index + 1}`,
                      })
                    }
                    aria-label={`Open review photo ${index + 1}`}
                  >
                    <Photo
                      src={photo.url}
                      alt={`Review photo ${index + 1}`}
                      fill
                      className="object-cover object-[50%_8%]"
                    />
                  </button>
                ))}
              </div>
            ) : null}

            {review.video?.url ? (
              <video
                src={review.video.url}
                controls
                className="max-h-56 w-full rounded-2xl bg-black"
              />
            ) : null}
          </article>
        ))}
      </div>

      <ConfirmModal
        open={Boolean(reviewToDelete)}
        title="Delete review?"
        description="This action cannot be undone."
        detail={reviewToDelete?.displayName || 'Selected review'}
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
        onConfirm={handleConfirmDelete}
        onCancel={() => setReviewToDelete(null)}
        confirmLoading={isDeleting}
        closeAriaLabel="Close delete confirmation"
      />

      <ImagePreviewModal
        open={previewModal.open}
        onClose={closePreview}
        src={previewModal.src}
        alt={previewModal.alt}
        title={previewModal.title}
      />
    </div>
  )
}

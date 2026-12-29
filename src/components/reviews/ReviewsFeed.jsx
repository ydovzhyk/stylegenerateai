'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import Photo from '@/components/shared/photo/Photo'
import Text from '@/components/shared/text/Text'
import Button from '@/components/shared/button/Button'
import ConfirmModal from '@/components/shared/confirm-modal/ConfirmModal'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import PromptReadMore from '@/components/shared/prompt-read-more/PromptReadMore'
import ReviewCardMedia from './ReviewCardMedia'
import { notifyError, notifySuccess } from '@/providers/ToastListener'
import { getUser } from '@/store/auth/auth-selectors'
import {
  axiosDeleteReview,
  axiosGetPublishedReviews,
} from '@/services/api/reviews'

const REVIEWS_FETCH_LIMIT = 6
const AUTO_SLIDE_MS = 15000
const LAPTOP_MIN_WIDTH = 1024

function reviewsPerPageForWidth(width) {
  return width >= LAPTOP_MIN_WIDTH ? 2 : 1
}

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
    mediaKind: 'image',
  })
  const [startIndex, setStartIndex] = useState(0)
  const [textModalCount, setTextModalCount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [nextOffset, setNextOffset] = useState(0)
  const [reviewsPerPage, setReviewsPerPage] = useState(2)
  const [cardMinHeight, setCardMinHeight] = useState(0)
  const itemsRef = useRef([])
  const hasMoreRef = useRef(false)
  const nextOffsetRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const startIndexRef = useRef(0)
  const reviewsPerPageRef = useRef(2)
  const measureRef = useRef(null)

  itemsRef.current = items
  hasMoreRef.current = hasMore
  nextOffsetRef.current = nextOffset
  startIndexRef.current = startIndex
  reviewsPerPageRef.current = reviewsPerPage

  useLayoutEffect(() => {
    const update = () => {
      setReviewsPerPage(reviewsPerPageForWidth(window.innerWidth))
      setCardMinHeight(0)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  const applyPage = useCallback((data, { append }) => {
    const incoming = Array.isArray(data?.items) ? data.items : []
    setItems((current) => {
      const base = append ? current : []
      const seen = new Set(base.map((item) => item.id))
      const merged = [
        ...base,
        ...incoming.filter((item) => item?.id && !seen.has(item.id)),
      ]
      itemsRef.current = merged
      return merged
    })
    const resolvedOffset = Number.isFinite(Number(data?.nextOffset))
      ? Number(data.nextOffset)
      : (append ? nextOffsetRef.current : 0) + incoming.length
    nextOffsetRef.current = resolvedOffset
    hasMoreRef.current = Boolean(data?.hasMore)
    setNextOffset(resolvedOffset)
    setHasMore(Boolean(data?.hasMore))
    return incoming.length
  }, [])

  const loadReviews = useCallback(async () => {
    try {
      if (!itemsRef.current.length) setIsLoading(true)
      setLoadFailed(false)
      const data = await axiosGetPublishedReviews({
        limit: REVIEWS_FETCH_LIMIT,
        offset: 0,
      })
      applyPage(data, { append: false })
      setStartIndex(0)
    } catch (err) {
      setItems([])
      itemsRef.current = []
      setHasMore(false)
      hasMoreRef.current = false
      setNextOffset(0)
      nextOffsetRef.current = 0
      setLoadFailed(true)
      notifyError(err?.response?.data?.message || 'Could not load reviews.')
    } finally {
      setIsLoading(false)
    }
  }, [applyPage])

  const loadMoreReviews = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreRef.current) return 0
    loadingMoreRef.current = true
    try {
      const data = await axiosGetPublishedReviews({
        limit: REVIEWS_FETCH_LIMIT,
        offset: nextOffsetRef.current,
      })
      return applyPage(data, { append: true })
    } catch (err) {
      notifyError(err?.response?.data?.message || 'Could not load more reviews.')
      return 0
    } finally {
      loadingMoreRef.current = false
    }
  }, [applyPage])

  useEffect(() => {
    loadReviews()
  }, [loadReviews, refreshKey])

  const maxStartIndex = Math.max(0, items.length - reviewsPerPage)
  const canSlide = items.length > reviewsPerPage || hasMore
  const visibleItems = items.slice(startIndex, startIndex + reviewsPerPage)
  const autoSlidePaused =
    previewModal.open || textModalCount > 0 || Boolean(reviewToDelete)

  useEffect(() => {
    setStartIndex((current) => Math.min(current, maxStartIndex))
  }, [maxStartIndex])

  useEffect(() => {
    if (!hasMore || isLoading) return
    if (startIndex >= Math.max(0, items.length - reviewsPerPage - 2)) {
      loadMoreReviews()
    }
  }, [hasMore, isLoading, items.length, loadMoreReviews, reviewsPerPage, startIndex])

  const handleTextModalOpenChange = useCallback((open) => {
    setTextModalCount((count) => Math.max(0, count + (open ? 1 : -1)))
  }, [])

  const showPreviousReviews = useCallback(() => {
    setStartIndex((current) => {
      if (current > 0) return current - 1
      if (hasMoreRef.current) return 0
      return Math.max(0, itemsRef.current.length - reviewsPerPageRef.current)
    })
  }, [])

  const showNextReviews = useCallback(async () => {
    const current = startIndexRef.current
    const maxStart = Math.max(0, itemsRef.current.length - reviewsPerPageRef.current)
    if (current < maxStart) {
      setStartIndex(current + 1)
      return
    }
    if (hasMoreRef.current) {
      const before = itemsRef.current.length
      const added = await loadMoreReviews()
      if (added > 0 || itemsRef.current.length > before) {
        setStartIndex((value) =>
          Math.min(
            value + 1,
            Math.max(0, itemsRef.current.length - reviewsPerPageRef.current),
          ),
        )
      }
      return
    }
    setStartIndex(0)
  }, [loadMoreReviews])

  useLayoutEffect(() => {
    const grid = measureRef.current
    if (!grid) return undefined

    const update = () => {
      const articles = [...grid.querySelectorAll(':scope > article')]
      if (!articles.length) return
      const tallest = Math.max(...articles.map((article) => article.offsetHeight))
      if (tallest > 0) {
        setCardMinHeight((current) => (tallest === current ? current : tallest))
      }
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(grid)
    grid.querySelectorAll(':scope > article').forEach((article) => observer.observe(article))
    return () => observer.disconnect()
  }, [items, reviewsPerPage])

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
      mediaKind: 'image',
    })
  }, [])

  const openPreview = useCallback(({ src, alt, title, mediaKind = 'image' }) => {
    if (!src) return
    setPreviewModal({
      open: true,
      src,
      alt,
      title,
      mediaKind,
    })
  }, [])

  const renderReviewCard = (review, { measure = false } = {}) => (
    <article
      key={measure ? `measure-${review.id}` : review.id}
      className="gradient-border-card relative flex flex-col gap-4 p-5"
      style={!measure && cardMinHeight ? { minHeight: cardMinHeight } : undefined}
      inert={measure || undefined}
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
        onOpenChange={measure ? undefined : handleTextModalOpenChange}
      />

      <ReviewCardMedia review={review} onOpenPreview={openPreview} />
    </article>
  )

  if (isLoading && !items.length) {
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

      <div className="relative">
        <div
          ref={measureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute inset-x-0 top-0 grid gap-4 lg:grid-cols-2"
        >
          {items.map((review) => renderReviewCard(review, { measure: true }))}
        </div>
        <div className="relative grid gap-4 lg:grid-cols-2">
          {visibleItems.map((review) => renderReviewCard(review))}
        </div>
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
        mediaKind={previewModal.mediaKind}
      />
    </div>
  )
}

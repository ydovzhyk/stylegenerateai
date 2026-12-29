'use client'

import { useCallback, useEffect, useState } from 'react'
import Button from '@/components/shared/button/Button'
import Photo from '@/components/shared/photo/Photo'
import Text from '@/components/shared/text/Text'
import { notifyError, notifySuccess } from '@/providers/ToastListener'
import {
  axiosGetPendingReviews,
  axiosPublishReview,
  axiosRejectReview,
} from '@/services/api/reviews'

function formatDateTime(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString()
}

export default function ReviewModerationPanel() {
  const [items, setItems] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busyId, setBusyId] = useState('')

  const loadPending = useCallback(async () => {
    try {
      setIsLoading(true)
      setLoadFailed(false)
      const data = await axiosGetPendingReviews()
      setItems(Array.isArray(data?.items) ? data.items : [])
    } catch (error) {
      setItems([])
      setLoadFailed(true)
      notifyError(error?.response?.data?.message || 'Could not load reviews.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPending()
  }, [loadPending])

  const handleAction = async (id, action) => {
    try {
      setBusyId(id)
      if (action === 'publish') {
        await axiosPublishReview(id)
        notifySuccess('Review published.')
      } else {
        await axiosRejectReview(id)
        notifySuccess('Review rejected.')
      }
      setItems((prev) => prev.filter((item) => item.id !== id))
    } catch (error) {
      notifyError(error?.response?.data?.message || 'Could not update review.')
    } finally {
      setBusyId('')
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 text-sm text-foreground-muted">
        Loading reviews that need a check...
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
          No reviews are waiting. Positive AI reviews publish automatically.
        </Text>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {items.map((review) => (
        <article
          key={review.id}
          className="gradient-border-card flex flex-col gap-4 p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Text as="p" variant="body" color="white" caseMode="sentence">
                {review.displayName}
              </Text>
              <Text as="p" variant="caption" color="muted">
                {formatDateTime(review.createdAt)} · AI {review.aiVerdict}
              </Text>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                loading={busyId === review.id}
                onClick={() => handleAction(review.id, 'publish')}
              >
                Publish
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={busyId === review.id}
                onClick={() => handleAction(review.id, 'reject')}
              >
                Reject
              </Button>
            </div>
          </div>

          {review.aiReason ? (
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="text-sm"
            >
              {review.aiReason}
            </Text>
          ) : null}

          <Text
            as="p"
            variant="body"
            color="muted"
            caseMode="sentence"
            className="text-sm leading-6"
          >
            {review.text}
          </Text>

          {review.photos?.length ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {review.photos.map((photo, index) => (
                <div
                  key={`${review.id}-photo-${index}`}
                  className="relative aspect-square overflow-hidden rounded-xl border border-white/10"
                >
                  <Photo
                    src={photo.url}
                    alt={`Pending review photo ${index + 1}`}
                    fill
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : null}

          {review.video?.url ? (
            <video
              src={review.video.url}
              controls
              className="max-h-64 w-full rounded-2xl bg-black"
            />
          ) : null}
        </article>
      ))}
    </div>
  )
}

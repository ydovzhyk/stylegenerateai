'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import clsx from 'clsx'
import Photo from '@/components/shared/photo/Photo'

const GAP_PX = 8

function photoColumnCount() {
  if (typeof window === 'undefined') return 5
  return window.innerWidth >= 640 ? 5 : 3
}

function lastItemRight(items) {
  const last = items[items.length - 1]
  return last.offsetLeft + last.offsetWidth
}

function buildStops(items, viewportWidth) {
  if (!items.length || viewportWidth <= 0) return [0]

  const last = items[items.length - 1]
  const maxOffset = Math.max(0, lastItemRight(items) - viewportWidth)
  const stops = [0]

  for (let index = 1; index < items.length; index += 1) {
    const left = items[index].offsetLeft
    if (left >= maxOffset - 1) break

    const lastFullyVisible =
      lastItemRight(items) - left <= viewportWidth + 1
    if (lastFullyVisible) break

    const lastPartiallyVisible = last.offsetLeft - left < viewportWidth
    if (!lastPartiallyVisible) stops.push(left)
  }

  if (maxOffset > 0 && stops[stops.length - 1] < maxOffset - 1) {
    stops.push(maxOffset)
  }

  return stops
}

export default function ReviewCardMedia({ review, onOpenPreview }) {
  const viewportRef = useRef(null)
  const trackRef = useRef(null)
  const [stopIndex, setStopIndex] = useState(0)
  const [stops, setStops] = useState([0])
  const [photoWidth, setPhotoWidth] = useState(0)

  const photos = Array.isArray(review.photos) ? review.photos : []
  const videoUrl = review.video?.url || ''
  const itemCount = photos.length + (videoUrl ? 1 : 0)
  const canSlide = stops.length > 1
  const canGoLeft = canSlide && stopIndex > 0
  const canGoRight = canSlide && stopIndex < stops.length - 1
  const offset = stops[Math.min(stopIndex, stops.length - 1)] || 0

  const measure = useCallback(() => {
    const viewport = viewportRef.current
    const track = trackRef.current
    if (!viewport || !track) return

    const items = [...track.children]
    const viewportWidth = viewport.clientWidth
    const cols = photoColumnCount()
    const nextPhotoWidth = Math.max(
      0,
      (viewportWidth - GAP_PX * (cols - 1)) / cols,
    )
    setPhotoWidth(nextPhotoWidth)

    const nextStops = buildStops(items, viewportWidth)
    setStops(nextStops)
    setStopIndex((current) => Math.min(current, nextStops.length - 1))
  }, [])

  useEffect(() => {
    setStopIndex(0)
    setStops([0])
  }, [review.id])

  useLayoutEffect(() => {
    measure()
    const viewport = viewportRef.current
    if (!viewport) return undefined

    const observer = new ResizeObserver(() => measure())
    observer.observe(viewport)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure, itemCount, review.id, photoWidth])

  if (!itemCount) return null

  return (
    <div className="relative mt-auto">
      <div ref={viewportRef} className="overflow-hidden">
        <div
          ref={trackRef}
          className="flex w-max items-start gap-2 transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${offset}px)` }}
        >
          {photos.map((photo, index) => (
            <button
              key={`${review.id}-photo-${index}`}
              type="button"
              className="relative h-40 shrink-0 overflow-hidden rounded-xl border border-white/10 lg:h-32"
              style={{ width: photoWidth || undefined }}
              onClick={() =>
                onOpenPreview({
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

          {videoUrl ? (
            <button
              type="button"
              className="relative h-40 w-fit max-w-full shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black lg:h-32"
              onClick={() =>
                onOpenPreview({
                  src: videoUrl,
                  alt: `${review.displayName || 'Review'} video`,
                  title: `${review.displayName || 'Review'} video`,
                  mediaKind: 'video',
                })
              }
              aria-label="Open review video"
            >
              <video
                src={videoUrl}
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={measure}
                className="block h-full w-auto max-w-full bg-black object-contain"
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white">
                  <Play size={16} fill="currentColor" />
                </span>
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {canSlide ? (
        <>
          <button
            type="button"
            aria-disabled={!canGoLeft}
            onClick={() => {
              if (!canGoLeft) return
              setStopIndex((current) => Math.max(0, current - 1))
            }}
            aria-label="Previous review media"
            className={clsx(
              'absolute left-1 top-1/2 z-[2] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white shadow-[0_6px_16px_rgba(0,0,0,0.35)] backdrop-blur-sm transition',
              canGoLeft
                ? 'hover:border-white/25 hover:bg-black/70'
                : 'cursor-default opacity-35',
            )}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            aria-disabled={!canGoRight}
            onClick={() => {
              if (!canGoRight) return
              setStopIndex((current) => Math.min(stops.length - 1, current + 1))
            }}
            aria-label="Next review media"
            className={clsx(
              'absolute right-1 top-1/2 z-[2] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white shadow-[0_6px_16px_rgba(0,0,0,0.35)] backdrop-blur-sm transition',
              canGoRight
                ? 'hover:border-white/25 hover:bg-black/70'
                : 'cursor-default opacity-35',
            )}
          >
            <ChevronRight size={18} />
          </button>
        </>
      ) : null}
    </div>
  )
}

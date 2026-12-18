'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  ImagePlus,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import clsx from 'clsx'
import { toast } from 'react-toastify'
import Text from '@/components/shared/text/Text'
import Button from '@/components/shared/button/Button'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import { PhotoStackNavButtons } from '@/components/shared/photo-stack-carousel/PhotoStackCarouselControls'
import useGenerationPlanAccess from '@/hooks/useGenerationPlanAccess'
import { axiosGenerateOnTheWall } from '@/services/api/on-the-wall'
import { getLogin } from '@/store/auth/auth-selectors'
import { getVisitorId } from '@/store/visitor/visitor-selectors'
import { getGenerationUsage } from '@/store/generation-usage/generation-usage-operations'
/** Match build-room panoramic frame (~2.5:1, +20% canvas). */
const ROOM_FRAME_ASPECT = 2.5

const MAX_WALLS = 3
const WALL_ROLES = ['left', 'center', 'right']
const WALL_LABELS = ['Left wall', 'Center wall', 'Right wall']
/** Interactive preview always bills/generates at Standard under the hood. */
const BUILD_ROOM_PHOTO_QUALITY = 'standard'

/** Stage zoom: 0% = full image fits; 20% = default overflow (matches +20% canvas). */
const STAGE_ZOOM_MIN = 0
const STAGE_ZOOM_MAX = 100
const STAGE_ZOOM_DEFAULT = 20
const STAGE_ZOOM_STEP = 5

function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function stageZoomToScale(zoomPct) {
  return 1 + clampNumber(Number(zoomPct) || 0, STAGE_ZOOM_MIN, STAGE_ZOOM_MAX) / 100
}

function revokeUrl(url) {
  if (url && String(url).startsWith('blob:')) {
    URL.revokeObjectURL(url)
  }
}

function readImageFile(file) {
  if (!file || !String(file.type || '').startsWith('image/')) return null
  return {
    file,
    previewUrl: URL.createObjectURL(file),
  }
}

function SourceDot({ uploaded }) {
  return (
    <span
      aria-hidden
      className={clsx(
        'h-4 w-4 shrink-0 rounded-full border',
        uploaded
          ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_#12141c]'
          : 'border-white/40 bg-transparent',
      )}
    />
  )
}

/** Same visual height band as Photo Lab upload cards (~1/3-col × 4/5), not half-page tall. */
const PREVIEW_MEDIA_CLASS =
  'relative h-[260px] w-full overflow-hidden bg-black/25 sm:h-[300px]'

function PreviewFrame({
  emptyLabel,
  emptyHint,
  src,
  alt,
  eyebrow,
  onEmptyClick,
  onChangeClick,
  onPreview,
  overlay,
  footer,
  className,
}) {
  return (
    <div
      className={clsx(
        'group overflow-hidden rounded-[20px] border border-white/10',
        className,
      )}
    >
      <div className={PREVIEW_MEDIA_CLASS}>
        {src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[2] bg-gradient-to-b from-black/55 via-black/15 to-transparent px-4 pb-10 pt-3">
              <Text
                as="p"
                variant="caption"
                color="soft"
                caseMode="sentence"
                className="uppercase tracking-[0.16em]"
              >
                {eyebrow}
              </Text>
            </div>
            {overlay}
            {onPreview ? (
              <button
                type="button"
                onClick={onPreview}
                className="absolute right-3 top-3 z-[4] hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 opacity-0 backdrop-blur-md transition hover:bg-black/40 hover:text-white group-hover:opacity-100 lg:inline-flex"
                aria-label="Open image preview"
              >
                <Maximize2 size={15} />
              </button>
            ) : null}
            {onChangeClick ? (
              <div className="absolute bottom-3 left-3 z-[4]">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onChangeClick}
                  className="h-[38px] rounded-full border-white/10 bg-black/55 px-4 backdrop-blur-sm hover:bg-black/70"
                >
                  Change photo
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <button
            type="button"
            onClick={onEmptyClick}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-5 text-center transition hover:bg-white/[0.03]"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-primary-soft">
              <ImagePlus size={24} />
            </span>
            <Text as="span" variant="body" color="white" caseMode="sentence">
              {emptyLabel}
            </Text>
            {emptyHint ? (
              <Text
                as="span"
                variant="caption"
                color="muted"
                caseMode="sentence"
                className="max-w-[240px]"
              >
                {emptyHint}
              </Text>
            ) : null}
          </button>
        )}
      </div>
      {footer}
    </div>
  )
}

const ROOM_STAGE_CLASS =
  'relative flex h-[380px] w-full items-center justify-center overflow-hidden rounded-[28px] border border-white/10 bg-black/30 sm:h-[480px]'

/** Docked on the right; height ≈ 1/3 of the panorama stage. Top-left anchored. */
const DEFAULT_ART_PLACEMENT = { x: 72, y: 33.5, height: 33.333 }
const ART_HEIGHT_MIN = 8
const ART_HEIGHT_MAX = 72

function contentBoxInStage(stageW, stageH, imageAspect = ROOM_FRAME_ASPECT) {
  if (!(stageW > 0) || !(stageH > 0) || !(imageAspect > 0)) {
    return { offsetX: 0, offsetY: 0, width: stageW, height: stageH }
  }
  const stageAspect = stageW / stageH
  if (stageAspect > imageAspect) {
    const height = stageH
    const width = stageH * imageAspect
    return { offsetX: (stageW - width) / 2, offsetY: 0, width, height }
  }
  const width = stageW
  const height = stageW / imageAspect
  return { offsetX: 0, offsetY: (stageH - height) / 2, width, height }
}

function PlacementStage({
  art,
  placement,
  onPlacementChange,
  roomPreviewUrl,
  isGenerating,
  onPreview,
}) {
  const stageRef = useRef(null)
  const contentRef = useRef(null)
  const artBoxRef = useRef(null)
  const dragRef = useRef(null)
  const panDragRef = useRef(null)
  const artAspectRef = useRef(1)
  const [contentLayout, setContentLayout] = useState(null)
  const [zoomPct, setZoomPct] = useState(STAGE_ZOOM_DEFAULT)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)

  const zoomScale = stageZoomToScale(zoomPct)

  useEffect(() => {
    setZoomPct(STAGE_ZOOM_DEFAULT)
    setPan({ x: 0, y: 0 })
  }, [roomPreviewUrl])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    const measure = () => {
      const rect = stage.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      if (!roomPreviewUrl) {
        setContentLayout({
          offsetX: 0,
          offsetY: 0,
          width: rect.width,
          height: rect.height,
        })
        return
      }
      setContentLayout(contentBoxInStage(rect.width, rect.height))
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [roomPreviewUrl, isGenerating])

  const clampPan = (nextPan, nextZoom = zoomPct, layout = contentLayout) => {
    if (!layout || nextZoom <= STAGE_ZOOM_MIN) return { x: 0, y: 0 }
    const scale = stageZoomToScale(nextZoom)
    const overflowX = Math.max(0, (layout.width * scale - layout.width) / 2)
    const overflowY = Math.max(0, (layout.height * scale - layout.height) / 2)
    // Extra room from stage letterboxing around the content box
    const stage = stageRef.current?.getBoundingClientRect()
    const stageExtraX = stage
      ? Math.max(0, (layout.width * scale - stage.width) / 2)
      : overflowX
    const stageExtraY = stage
      ? Math.max(0, (layout.height * scale - stage.height) / 2)
      : overflowY
    const maxX = Math.max(overflowX, stageExtraX)
    const maxY = Math.max(overflowY, stageExtraY)
    return {
      x: clampNumber(nextPan.x, -maxX, maxX),
      y: clampNumber(nextPan.y, -maxY, maxY),
    }
  }

  const updateZoom = (value) => {
    const next = clampNumber(value, STAGE_ZOOM_MIN, STAGE_ZOOM_MAX)
    setZoomPct(next)
    setPan((current) => clampPan(current, next))
  }

  useEffect(() => {
    const onMove = (event) => {
      const panDrag = panDragRef.current
      if (panDrag?.active) {
        setPan(
          clampPan({
            x: panDrag.panX + (event.clientX - panDrag.startX),
            y: panDrag.panY + (event.clientY - panDrag.startY),
          }),
        )
        return
      }

      const drag = dragRef.current
      const content = contentRef.current
      if (!drag || !content) return

      const rect = content.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      if (drag.mode === 'move') {
        const nextX =
          ((event.clientX - rect.left) / rect.width) * 100 - drag.offsetX
        const nextY =
          ((event.clientY - rect.top) / rect.height) * 100 - drag.offsetY
        onPlacementChange({
          x: Math.min(92, Math.max(2, nextX)),
          y: Math.min(88, Math.max(2, nextY)),
        })
        return
      }

      if (drag.mode === 'resize') {
        const artBox = artBoxRef.current
        if (!artBox) return
        const artRect = artBox.getBoundingClientRect()
        const aspect =
          artAspectRef.current > 0
            ? artAspectRef.current
            : artRect.width / Math.max(1, artRect.height)
        const newWidthPx = Math.max(32, event.clientX - artRect.left)
        const nextHeight = (newWidthPx / aspect / rect.height) * 100
        onPlacementChange({
          height: Math.min(ART_HEIGHT_MAX, Math.max(ART_HEIGHT_MIN, nextHeight)),
        })
      }
    }

    const onUp = () => {
      dragRef.current = null
      if (panDragRef.current) {
        panDragRef.current.active = false
        setIsPanning(false)
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [onPlacementChange, zoomPct, contentLayout])

  const artOverlay =
    art && !isGenerating ? (
      <div
        ref={artBoxRef}
        className="absolute z-[5] touch-none"
        style={{
          left: `${placement.x}%`,
          top: `${placement.y}%`,
          height: `${placement.height}%`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art.previewUrl}
          alt="Artwork"
          className="pointer-events-none h-full w-auto max-w-none select-none rounded-sm shadow-[0_12px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/40"
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget
            if (naturalWidth > 0 && naturalHeight > 0) {
              artAspectRef.current = naturalWidth / naturalHeight
            }
          }}
        />
        <button
          type="button"
          aria-label="Move artwork"
          className="absolute inset-0 cursor-move bg-transparent"
          onPointerDown={(event) => {
            event.preventDefault()
            event.stopPropagation()
            const content = contentRef.current
            if (!content) return
            const rect = content.getBoundingClientRect()
            dragRef.current = {
              mode: 'move',
              offsetX:
                ((event.clientX - rect.left) / rect.width) * 100 - placement.x,
              offsetY:
                ((event.clientY - rect.top) / rect.height) * 100 - placement.y,
            }
          }}
        />
        <button
          type="button"
          aria-label="Resize artwork"
          className="absolute inset-y-0 -right-1 z-[1] flex w-4 cursor-ew-resize items-center justify-center"
          onPointerDown={(event) => {
            event.preventDefault()
            event.stopPropagation()
            dragRef.current = { mode: 'resize' }
          }}
        >
          <span className="h-10 w-1 rounded-full bg-white/80 shadow-[0_0_0_1px_rgba(0,0,0,0.35)]" />
        </button>
      </div>
    ) : null

  const contentLayerStyle = contentLayout
    ? {
        left: contentLayout.offsetX,
        top: contentLayout.offsetY,
        width: contentLayout.width,
        height: contentLayout.height,
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
        transformOrigin: 'center center',
      }
    : {
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomScale})`,
        transformOrigin: 'center center',
      }

  const zoomControls =
    roomPreviewUrl && !isGenerating ? (
      <div className="absolute inset-x-0 bottom-0 z-[6] flex items-center justify-center gap-2 bg-gradient-to-t from-black/70 via-black/35 to-transparent px-4 pb-3 pt-8">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          iconOnly
          onClick={() => updateZoom(zoomPct - STAGE_ZOOM_STEP)}
          disabled={zoomPct <= STAGE_ZOOM_MIN}
          aria-label="Zoom out"
          className="border-white/10 bg-black/40 text-white/80 hover:bg-black/55"
          leftIcon={<Minus size={16} />}
        />
        <input
          type="range"
          min={STAGE_ZOOM_MIN}
          max={STAGE_ZOOM_MAX}
          step={STAGE_ZOOM_STEP}
          value={zoomPct}
          onChange={(e) => updateZoom(Number(e.target.value))}
          aria-label="Zoom level"
          className="h-1.5 w-full min-w-[120px] max-w-[220px] cursor-pointer appearance-none rounded-full bg-white/10 accent-[#7c5cff]"
        />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          iconOnly
          onClick={() => updateZoom(zoomPct + STAGE_ZOOM_STEP)}
          disabled={zoomPct >= STAGE_ZOOM_MAX}
          aria-label="Zoom in"
          className="border-white/10 bg-black/40 text-white/80 hover:bg-black/55"
          leftIcon={<Plus size={16} />}
        />
        <span className="min-w-[44px] text-center text-xs font-medium text-white/70">
          {Math.round(zoomPct)}%
        </span>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          iconOnly
          onClick={() => {
            setZoomPct(STAGE_ZOOM_DEFAULT)
            setPan({ x: 0, y: 0 })
          }}
          disabled={
            zoomPct === STAGE_ZOOM_DEFAULT && pan.x === 0 && pan.y === 0
          }
          aria-label="Reset zoom"
          className="border-white/10 bg-black/40 text-white/80 hover:bg-black/55"
          leftIcon={<RotateCcw size={15} />}
        />
      </div>
    ) : null

  if (isGenerating) {
    return (
      <div className={`${ROOM_STAGE_CLASS} flex-col gap-3 border-solid px-6 text-center`}>
        <Loader2 className="h-8 w-8 animate-spin text-primary-soft" />
        <Text as="p" variant="body-sm" color="soft" caseMode="sentence">
          Building your room visualization…
        </Text>
      </div>
    )
  }

  if (!roomPreviewUrl) {
    return (
      <div
        ref={stageRef}
        className={`${ROOM_STAGE_CLASS} border-dashed border-white/12 bg-white/[0.03]`}
      >
        <div ref={contentRef} className="absolute" style={contentLayerStyle}>
          {!art ? (
            <div className="flex h-full items-center justify-center px-6 text-center">
              <Text as="p" variant="body-sm" color="faint" caseMode="sentence">
                After Build room, the room panorama appears here - not your wall
                uploads.
              </Text>
            </div>
          ) : null}
          {artOverlay}
        </div>
      </div>
    )
  }

  const canPan = zoomPct > STAGE_ZOOM_MIN

  return (
    <div
      ref={stageRef}
      className={clsx(
        'group',
        ROOM_STAGE_CLASS,
        canPan ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : null,
      )}
      onPointerDown={(event) => {
        if (!canPan || event.button !== 0) return
        if (event.target.closest('button, input, [data-art-controls]')) return
        event.preventDefault()
        panDragRef.current = {
          active: true,
          startX: event.clientX,
          startY: event.clientY,
          panX: pan.x,
          panY: pan.y,
        }
        setIsPanning(true)
      }}
    >
      <div ref={contentRef} className="absolute" style={contentLayerStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={roomPreviewUrl}
          alt="Room visualization"
          className="absolute inset-0 h-full w-full select-none object-fill object-center"
          draggable={false}
        />
        <div data-art-controls>{artOverlay}</div>
      </div>

      {onPreview ? (
        <button
          type="button"
          onClick={onPreview}
          className="absolute right-3 top-3 z-[7] hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 opacity-0 backdrop-blur-md transition hover:bg-black/40 hover:text-white group-hover:opacity-100 lg:inline-flex"
          aria-label="Open image preview"
        >
          <Maximize2 size={15} />
        </button>
      ) : null}

      {zoomControls}
    </div>
  )
}

export default function OnTheWallWorkspace() {
  const dispatch = useDispatch()
  const isLogin = useSelector(getLogin)
  const visitorId = useSelector(getVisitorId)

  const { creditCost, planHint } = useGenerationPlanAccess({
    productKey: 'on_the_wall',
  })

  const [walls, setWalls] = useState(() => Array(MAX_WALLS).fill(null))
  const [selectedWallIndex, setSelectedWallIndex] = useState(0)
  const [art, setArt] = useState(null)
  const [placement, setPlacement] = useState(DEFAULT_ART_PLACEMENT)
  const [pendingWallIndex, setPendingWallIndex] = useState(0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [roomPreviewUrl, setRoomPreviewUrl] = useState('')
  const [generationJobId, setGenerationJobId] = useState('')
  const [previewModal, setPreviewModal] = useState({
    open: false,
    src: '',
    alt: '',
    title: '',
  })
  const wallInputRef = useRef(null)
  const artInputRef = useRef(null)

  const openImagePreview = ({ src, alt, title }) => {
    if (!src) return
    const canOpenModal =
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches
    if (!canOpenModal) return
    setPreviewModal({ open: true, src, alt, title })
  }

  const closeImagePreview = () => {
    setPreviewModal({ open: false, src: '', alt: '', title: '' })
  }

  useEffect(() => {
    return () => {
      walls.forEach((wall) => revokeUrl(wall?.previewUrl))
      revokeUrl(art?.previewUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filledIndexes = useMemo(
    () =>
      walls
        .map((wall, index) => (wall ? index : -1))
        .filter((index) => index >= 0),
    [walls],
  )

  const activeWall = walls[selectedWallIndex] || null
  const carouselPos = filledIndexes.indexOf(selectedWallIndex)
  const canGoLeft = carouselPos > 0
  const canGoRight =
    carouselPos >= 0 && carouselPos < filledIndexes.length - 1
  const canBuildRoom = filledIndexes.length > 0 && !isGenerating

  const openWallPicker = (index) => {
    setPendingWallIndex(index)
    setSelectedWallIndex(index)
    wallInputRef.current?.click()
  }

  const handleWallSourceClick = (index) => {
    if (walls[index]) {
      setSelectedWallIndex(index)
      return
    }
    openWallPicker(index)
  }

  const handleWallUpload = (file) => {
    const next = readImageFile(file)
    if (!next) return
    const index = pendingWallIndex
    setWalls((prev) => {
      const copy = [...prev]
      revokeUrl(copy[index]?.previewUrl)
      copy[index] = next
      return copy
    })
    setSelectedWallIndex(index)
    setRoomPreviewUrl('')
    setGenerationJobId('')
  }

  const handleWallClear = (index) => {
    setWalls((prev) => {
      const copy = [...prev]
      revokeUrl(copy[index]?.previewUrl)
      copy[index] = null
      return copy
    })
    const remaining = filledIndexes.filter((item) => item !== index)
    setSelectedWallIndex(remaining[0] ?? 0)
    setRoomPreviewUrl('')
    setGenerationJobId('')
  }

  const handleArtUpload = (file) => {
    const next = readImageFile(file)
    if (!next) return
    setArt((prev) => {
      revokeUrl(prev?.previewUrl)
      return { ...next, source: 'upload' }
    })
    setPlacement(DEFAULT_ART_PLACEMENT)
  }

  const handlePlacementChange = (patch) => {
    setPlacement((prev) => ({ ...prev, ...patch }))
  }

  const goWallLeft = () => {
    if (!canGoLeft) return
    setSelectedWallIndex(filledIndexes[carouselPos - 1])
  }

  const goWallRight = () => {
    if (!canGoRight) return
    setSelectedWallIndex(filledIndexes[carouselPos + 1])
  }

  const handleBuildRoom = async () => {
    if (!canBuildRoom) return

    const ordered = filledIndexes.map((index) => ({
      index,
      role: WALL_ROLES[index],
      wall: walls[index],
    }))

    const formData = new FormData()
    formData.append('photoQuality', BUILD_ROOM_PHOTO_QUALITY)
    formData.append(
      'wallRoles',
      JSON.stringify(ordered.map((item) => item.role)),
    )
    ordered.forEach((item) => {
      formData.append(
        'walls',
        item.wall.file,
        item.wall.file.name || `${item.role}.jpg`,
      )
    })

    if (!isLogin && visitorId) {
      formData.append('visitorId', visitorId)
    }

    setIsGenerating(true)
    setRoomPreviewUrl('')
    setGenerationJobId('')

    try {
      const data = await axiosGenerateOnTheWall(formData)
      const nextPreview = data?.previewUrl || ''
      if (!nextPreview) {
        throw new Error('Room preview is missing')
      }
      setRoomPreviewUrl(nextPreview)
      setGenerationJobId(String(data?.jobId || '').trim())
      if (art) setPlacement(DEFAULT_ART_PLACEMENT)
      if (isLogin || visitorId) dispatch(getGenerationUsage())
      toast.success('Room visualization ready')
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to build room. Please try again.'
      toast.error(message)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-6">
        <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm sm:p-6">
          <Text as="h2" variant="h3" color="white" caseMode="sentence">
            1. Room walls
          </Text>
          <Text
            as="p"
            variant="body-sm"
            color="muted"
            caseMode="sentence"
            className="mt-2"
          >
            Upload any combination of Left, Center, and Right walls. Confirm
            when ready to build the room view.
          </Text>

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {WALL_LABELS.map((label, index) => {
              const uploaded = Boolean(walls[index])
              const selected = selectedWallIndex === index && uploaded

              return (
                <Button
                  key={label}
                  type="button"
                  variant="secondary"
                  shape="soft"
                  active={selected || uploaded}
                  fullWidth
                  onClick={() => handleWallSourceClick(index)}
                  className="h-auto min-h-10 justify-start gap-2 px-3 py-2 text-left text-xs font-medium leading-snug sm:px-4 sm:text-sm"
                  leftIcon={<SourceDot uploaded={uploaded} />}
                >
                  {label}
                </Button>
              )
            })}
          </div>

          <input
            ref={wallInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              handleWallUpload(event.target.files?.[0])
              event.target.value = ''
            }}
          />

          <div className="mt-4">
            <PreviewFrame
              src={activeWall?.previewUrl}
              alt={WALL_LABELS[selectedWallIndex]}
              eyebrow={WALL_LABELS[selectedWallIndex]}
              emptyLabel="Upload a wall photo"
              emptyHint="Any wall slot works. Missing sides will be drawn schematically."
              onEmptyClick={() => openWallPicker(selectedWallIndex || 0)}
              onChangeClick={
                activeWall
                  ? () => openWallPicker(selectedWallIndex)
                  : undefined
              }
              onPreview={
                activeWall
                  ? () =>
                      openImagePreview({
                        src: activeWall.previewUrl,
                        alt: WALL_LABELS[selectedWallIndex],
                        title: WALL_LABELS[selectedWallIndex],
                      })
                  : undefined
              }
              overlay={
                filledIndexes.length > 1 ? (
                  <PhotoStackNavButtons
                    canGoLeft={canGoLeft}
                    canGoRight={canGoRight}
                    onLeft={goWallLeft}
                    onRight={goWallRight}
                  />
                ) : null
              }
              footer={
                activeWall ? (
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-black/40 px-3 py-2.5">
                    <Text
                      as="p"
                      variant="caption"
                      color="soft"
                      caseMode="sentence"
                    >
                      {WALL_LABELS[selectedWallIndex]}
                      {filledIndexes.length > 1
                        ? ` · ${carouselPos + 1}/${filledIndexes.length}`
                        : ''}
                    </Text>
                    <button
                      type="button"
                      onClick={() => handleWallClear(selectedWallIndex)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-white/65 transition hover:border-rose-300/30 hover:text-rose-200"
                    >
                      <Trash2 size={12} />
                      Clear
                    </button>
                  </div>
                ) : null
              }
            />
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                {planHint ? (
                  <Text
                    as="p"
                    variant="caption"
                    color="faint"
                    caseMode="sentence"
                  >
                    {planHint}
                  </Text>
                ) : null}
                {!filledIndexes.length ? (
                  <Text
                    as="p"
                    variant="caption"
                    color="faint"
                    caseMode="sentence"
                    className={planHint ? 'mt-1' : undefined}
                  >
                    Add one panorama photo (fit) or up to three wall photos
                    (AI assemble).
                  </Text>
                ) : null}
              </div>

              <Button
                type="button"
                variant="primary"
                disabled={!canBuildRoom}
                onClick={handleBuildRoom}
                className="min-h-11 shrink-0 px-5"
                leftIcon={
                  isGenerating ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : null
                }
              >
                {isGenerating
                  ? 'Building…'
                  : creditCost != null
                    ? `Build room · ${creditCost} cr`
                    : 'Build room'}
              </Button>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm sm:p-6">
          <Text as="h2" variant="h3" color="white" caseMode="sentence">
            2. Artwork
          </Text>
          <Text
            as="p"
            variant="body-sm"
            color="muted"
            caseMode="sentence"
            className="mt-2"
          >
            Upload a picture - it stays here and also appears on the right of
            the panorama so you can drag it onto the wall. Gallery pick and AI
            blend come next.
          </Text>

          <div className="mt-5 flex flex-wrap items-stretch gap-2">
            <Button
              type="button"
              variant="secondary"
              shape="soft"
              onClick={() => artInputRef.current?.click()}
              className="h-10 min-h-10 justify-start gap-3 px-4 font-medium"
              leftIcon={<Upload size={16} />}
            >
              Upload artwork
            </Button>
            <Button
              type="button"
              variant="secondary"
              shape="soft"
              disabled
              className="h-10 min-h-10 justify-start gap-3 px-4 font-medium"
              leftIcon={<ImagePlus size={16} />}
            >
              From gallery (soon)
            </Button>
            {art ? (
              <Button
                type="button"
                variant="ghost"
                shape="soft"
                onClick={() => {
                  setArt((prev) => {
                    revokeUrl(prev?.previewUrl)
                    return null
                  })
                  setPlacement(DEFAULT_ART_PLACEMENT)
                }}
                className="h-10 min-h-10 justify-start gap-3 px-4 font-medium text-white/70 hover:text-rose-200"
                leftIcon={<Trash2 size={16} />}
              >
                Remove
              </Button>
            ) : null}
          </div>

          <input
            ref={artInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              handleArtUpload(event.target.files?.[0])
              event.target.value = ''
            }}
          />

          <div className="mt-4">
            <PreviewFrame
              src={art?.previewUrl}
              alt="Artwork"
              eyebrow={art ? `Artwork · ${art.source}` : 'Artwork'}
              emptyLabel="Upload artwork"
              emptyHint="Optional for now - after upload it also docks on the right of the panorama below."
              onEmptyClick={() => artInputRef.current?.click()}
              onChangeClick={
                art ? () => artInputRef.current?.click() : undefined
              }
              onPreview={
                art
                  ? () =>
                      openImagePreview({
                        src: art.previewUrl,
                        alt: 'Artwork',
                        title: 'Artwork',
                      })
                  : undefined
              }
            />
          </div>
        </section>
      </div>

      <section className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Text as="h2" variant="h3" color="white" caseMode="sentence">
              3. Place on the wall
            </Text>
            <Text
              as="p"
              variant="body-sm"
              color="muted"
              caseMode="sentence"
              className="mt-2 max-w-2xl"
            >
              After Build room, place artwork on the panorama. Use the zoom
              control under the image; drag when zoomed. Pull the artwork edge
              to resize.
            </Text>
          </div>
          <button
            type="button"
            disabled
            className="inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-white/40"
          >
            Place in room (soon)
          </button>
        </div>

        <div className="mt-5">
          <PlacementStage
            art={art}
            placement={placement}
            onPlacementChange={handlePlacementChange}
            roomPreviewUrl={roomPreviewUrl}
            isGenerating={isGenerating}
            onPreview={
              roomPreviewUrl
                ? () =>
                    openImagePreview({
                      src: roomPreviewUrl,
                      alt: 'Room visualization',
                      title: 'Room visualization',
                    })
                : undefined
            }
          />
        </div>

        {roomPreviewUrl && generationJobId ? (
          <Text
            as="p"
            variant="caption"
            color="faint"
            caseMode="sentence"
            className="mt-3"
          >
            Room built from {filledIndexes.length} wall
            {filledIndexes.length === 1 ? '' : 's'}.
          </Text>
        ) : null}
      </section>

      <ImagePreviewModal
        open={previewModal.open}
        onClose={closeImagePreview}
        src={previewModal.src}
        alt={previewModal.alt}
        title={previewModal.title}
      />
    </div>
  )
}

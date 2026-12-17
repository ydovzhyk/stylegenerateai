'use client'

import { useCallback, useState } from 'react'
import Cropper from 'react-easy-crop'
import { X } from 'lucide-react'

import Button from '@/components/shared/button/Button'
import Text from '@/components/shared/text/Text'
import { MODAL_OVERLAY_ELEVATED_CLASS } from '@/constants/modal-overlay'
import {
  blobToAvatarFile,
  getCroppedImageBlob,
} from '@/utils/crop-image'
import { useTranslate } from '@/utils/translate/translate'

export default function AvatarCropModal({
  open = false,
  imageSrc = '',
  originalFileName = 'avatar.jpg',
  originalMimeType = 'image/jpeg',
  onCancel,
  onConfirm,
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState('')

  const tClose = useTranslate('Close crop dialog', { caseMode: 'sentence' })
  const tZoom = useTranslate('Zoom', { caseMode: 'sentence' })

  const onCropComplete = useCallback((_croppedArea, pixels) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const handleCancel = () => {
    if (isProcessing) return
    setError('')
    onCancel?.()
  }

  const handleConfirm = async () => {
    if (!imageSrc || !croppedAreaPixels || isProcessing) return

    try {
      setIsProcessing(true)
      setError('')

      const blob = await getCroppedImageBlob(imageSrc, croppedAreaPixels, {
        mimeType: originalMimeType,
        outputSize: 512,
      })
      const file = blobToAvatarFile(blob, originalFileName)
      await onConfirm?.(file)
    } catch (e) {
      console.error(e)
      setError('Could not crop this image. Try another photo.')
    } finally {
      setIsProcessing(false)
    }
  }

  if (!open || !imageSrc) return null

  return (
    <div className={MODAL_OVERLAY_ELEVATED_CLASS}>
      <div className="w-full max-w-[520px] rounded-[24px] border border-white/10 bg-[#10121a] p-5 shadow-[0_24px_90px_rgba(0,0,0,0.45)]">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <Text as="h3" variant="h3" color="white" caseMode="sentence">
              Crop avatar
            </Text>
            <Text
              as="p"
              variant="body-sm"
              color="muted"
              caseMode="sentence"
              className="mt-2"
            >
              Drag to reposition and use zoom to frame your face.
            </Text>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            disabled={isProcessing}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={tClose}
          >
            <X size={16} />
          </button>
        </div>

        <div className="relative h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-black/40 sm:h-[340px]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="mt-4">
          <label className="flex items-center gap-3">
            <Text
              as="span"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="w-12 shrink-0"
            >
              {tZoom}
            </Text>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              disabled={isProcessing}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[var(--primary,#7c5cff)] disabled:cursor-not-allowed"
            />
          </label>
        </div>

        <div className="mt-2 min-h-5 text-xs leading-5 text-danger">
          {error || '\u00A0'}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancel}
            disabled={isProcessing}
            className="w-full rounded-full px-5"
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={handleConfirm}
            loading={isProcessing}
            disabled={isProcessing || !croppedAreaPixels}
            className="w-full rounded-full px-5"
          >
            Apply crop
          </Button>
        </div>
      </div>
    </div>
  )
}

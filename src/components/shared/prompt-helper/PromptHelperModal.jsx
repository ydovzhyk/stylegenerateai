'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Sparkles, X } from 'lucide-react'
import { toast } from 'react-toastify'
import clsx from 'clsx'
import Button from '@/components/shared/button/Button'
import Text from '@/components/shared/text/Text'
import Input from '@/components/shared/input/Input'
import {
  MODAL_OVERLAY_ELEVATED_CLASS,
} from '@/constants/modal-overlay'
import { axiosPromptHelperChat } from '@/services/api/prompt-helper'
import {
  PHOTO_CHECK_FAILED_MESSAGE,
  PHOTO_CHECK_PENDING_MESSAGE,
  PHOTO_FLAGGED_MESSAGE,
  imageCheckKey,
  moderateUploadedImage,
} from '@/utils/moderation/moderate-image'

function revokeUrls(urls = []) {
  urls.forEach((url) => {
    if (url) URL.revokeObjectURL(url)
  })
}

function PhotoChip({ src, alt, onRemove }) {
  return (
    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/30">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt || 'Attached photo'} className="h-full w-full object-cover" />
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white/80 hover:bg-black/75 hover:text-white"
          aria-label="Remove photo"
        >
          <X size={11} />
        </button>
      ) : null}
    </div>
  )
}

export default function PromptHelperModal({
  open = false,
  onClose,
  onUsePrompt,
  productKey = '',
  modeId = '',
  modeTitle = 'Prompt helper',
  maxPhotos = 1,
  durationSeconds = null,
  seedMessage = '',
}) {
  const fileInputRef = useRef(null)
  const listRef = useRef(null)
  const [draft, setDraft] = useState('')
  const [pendingFiles, setPendingFiles] = useState([])
  const [pendingPreviews, setPendingPreviews] = useState([])
  const [imageChecks, setImageChecks] = useState({})
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const resolvedMaxPhotos = Math.max(0, Number(maxPhotos) || 0)

  useEffect(() => {
    if (!open) return undefined
    setDraft(String(seedMessage || '').trim())
    setMessages([])
    setPendingFiles([])
    setPendingPreviews((prev) => {
      revokeUrls(prev)
      return []
    })
    setImageChecks({})
    setLoading(false)
    return undefined
  }, [open, productKey, modeId, seedMessage])

  useEffect(() => {
    return () => {
      revokeUrls(pendingPreviews)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!open || !listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, loading, open])

  const pendingStatuses = useMemo(
    () => pendingFiles.map((file) => imageChecks[imageCheckKey(file)] || 'pending'),
    [imageChecks, pendingFiles],
  )
  const photosPending = pendingStatuses.some((status) => status === 'pending')
  const photosFlagged = pendingStatuses.some((status) => status === 'flagged')
  const photosError = pendingStatuses.some((status) => status === 'error')

  const runPhotoCheck = async (file) => {
    if (!file) return
    const key = imageCheckKey(file)
    setImageChecks((prev) => ({ ...prev, [key]: 'pending' }))
    try {
      const result = await moderateUploadedImage(file)
      setImageChecks((prev) => ({
        ...prev,
        [key]: result.flagged ? 'flagged' : 'clear',
      }))
    } catch {
      setImageChecks((prev) => ({ ...prev, [key]: 'error' }))
    }
  }

  const handleFilesChange = async (event) => {
    const picked = Array.from(event.target.files || [])
    event.target.value = ''
    if (!picked.length || resolvedMaxPhotos <= 0) return

    const room = Math.max(0, resolvedMaxPhotos - pendingFiles.length)
    const accepted = picked.slice(0, room)
    if (!accepted.length) {
      toast.info(`You can attach up to ${resolvedMaxPhotos} photo${resolvedMaxPhotos === 1 ? '' : 's'}`)
      return
    }

    setPendingFiles((prev) => [...prev, ...accepted])
    setPendingPreviews((prev) => [
      ...prev,
      ...accepted.map((file) => URL.createObjectURL(file)),
    ])
    await Promise.all(accepted.map((file) => runPhotoCheck(file)))
  }

  const removePendingAt = (index) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index))
    setPendingPreviews((prev) => {
      const next = [...prev]
      const [removed] = next.splice(index, 1)
      if (removed) URL.revokeObjectURL(removed)
      return next
    })
  }

  const handleSend = async () => {
    const text = draft.trim()
    if (!text || loading) return

    if (photosPending) {
      toast.info(PHOTO_CHECK_PENDING_MESSAGE)
      return
    }
    if (photosFlagged) {
      toast.error(PHOTO_FLAGGED_MESSAGE)
      return
    }
    if (photosError) {
      toast.error(PHOTO_CHECK_FAILED_MESSAGE)
      return
    }

    const history = messages.map((item) => ({
      role: item.role,
      text: item.text,
    }))
    const photosForRequest = [...pendingFiles]
    const previewUrls = [...pendingPreviews]

    const userMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      photoUrls: previewUrls,
    }

    setMessages((prev) => [...prev, userMessage])
    setDraft('')
    setPendingFiles([])
    setPendingPreviews([])
    if (fileInputRef.current) fileInputRef.current.value = ''
    setLoading(true)

    try {
      const data = await axiosPromptHelperChat({
        message: text,
        history,
        productKey,
        modeId,
        durationSeconds,
        photos: photosForRequest,
      })
      const reply = String(data?.reply || '').trim()
      if (!reply) throw new Error('Empty reply')
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply,
          photoUrls: [],
        },
      ])
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Could not write a prompt',
      )
      setMessages((prev) => prev.filter((item) => item.id !== userMessage.id))
      setDraft(text)
      setPendingFiles(photosForRequest)
      setPendingPreviews(previewUrls)
    } finally {
      setLoading(false)
    }
  }

  const latestAssistantPrompt = [...messages]
    .reverse()
    .find((item) => item.role === 'assistant' && String(item.text || '').trim())

  const clearHistory = () => {
    messages.forEach((item) => revokeUrls(item.photoUrls || []))
    setMessages([])
    setDraft('')
    setPendingFiles([])
    setPendingPreviews((prev) => {
      revokeUrls(prev)
      return []
    })
    setImageChecks({})
    setLoading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  if (!open) return null

  return (
    <div className={MODAL_OVERLAY_ELEVATED_CLASS} role="dialog" aria-modal="true">
      <div className="flex h-[min(88dvh,760px)] w-full max-w-[720px] flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#10121a] shadow-[0_24px_90px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4">
          <div>
            <Text as="h3" variant="h3" color="white" caseMode="sentence">
              Help with prompt
            </Text>
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-1"
            >
              {modeTitle}. Describe what you want - I will draft a ready prompt
              {resolvedMaxPhotos > 0 ? ', with optional photo refs' : ''}.
            </Text>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {messages.length > 0 || draft.trim() || pendingFiles.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={loading}
                onClick={clearHistory}
              >
                Clear history
              </Button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08] hover:text-white"
              aria-label="Close prompt helper"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4">
              <Text as="p" variant="body-sm" color="muted" caseMode="sentence">
                Example: invent a refined 7-second motion for this photo - soft hair
                movement, subtle smile, gentle camera push-in, keep identity and outfit.
              </Text>
            </div>
          ) : null}

          {messages.map((item) => (
            <div
              key={item.id}
              className={clsx(
                'flex',
                item.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              <div
                className={clsx(
                  'max-w-[92%] rounded-2xl border px-3.5 py-3',
                  item.role === 'user'
                    ? 'border-primary/30 bg-primary/15'
                    : 'border-white/10 bg-white/[0.04]',
                )}
              >
                {item.photoUrls?.length ? (
                  <div className="mb-2 flex flex-wrap gap-2">
                    {item.photoUrls.map((src) => (
                      <PhotoChip key={src} src={src} />
                    ))}
                  </div>
                ) : null}
                <Text
                  as="p"
                  variant="body-sm"
                  color="white"
                  caseMode="sentence"
                  className="whitespace-pre-wrap"
                  translate={false}
                >
                  {item.text}
                </Text>
                {item.role === 'assistant' ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        onUsePrompt?.(item.text)
                        toast.success('Prompt inserted')
                      }}
                    >
                      Use prompt
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(item.text)
                          toast.success('Copied')
                        } catch {
                          toast.error('Could not copy')
                        }
                      }}
                    >
                      Copy
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ))}

          {loading ? (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
                <Text as="p" variant="body-sm" color="muted" caseMode="sentence">
                  Writing prompt…
                </Text>
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-white/8 px-5 py-4">
          {pendingPreviews.length ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {pendingPreviews.map((src, index) => (
                <PhotoChip
                  key={`${src}-${index}`}
                  src={src}
                  onRemove={() => removePendingAt(index)}
                />
              ))}
            </div>
          ) : null}

          <div className="flex w-full items-center gap-2">
            {resolvedMaxPhotos > 0 ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={loading || pendingFiles.length >= resolvedMaxPhotos}
                onClick={() => fileInputRef.current?.click()}
                className="h-11 w-11 shrink-0 !rounded-full !px-0"
                aria-label="Attach photos"
              >
                <ImagePlus size={16} />
              </Button>
            ) : null}

            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Describe the result you want…"
              disabled={loading}
              className="min-w-0 flex-1"
              inputClassName="!h-11 !min-h-11 !rounded-full !py-0"
              helpClassName="hidden"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  void handleSend()
                }
              }}
            />

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={loading || !draft.trim()}
              onClick={() => void handleSend()}
              className="h-11 shrink-0 gap-2 !rounded-full"
              leftIcon={<Sparkles size={15} />}
            >
              Send
            </Button>
          </div>

          {latestAssistantPrompt ? (
            <div className="mt-3 flex justify-end">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  onUsePrompt?.(latestAssistantPrompt.text)
                  onClose?.()
                }}
              >
                Use latest prompt & close
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={resolvedMaxPhotos > 1}
        className="hidden"
        onChange={(event) => void handleFilesChange(event)}
      />
    </div>
  )
}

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
  PROMPT_HELPER_MAX_OFFTOPIC_REPLIES,
  PROMPT_HELPER_MAX_EXTRA_PHOTOS,
  PROMPT_HELPER_EXTRA_PHOTO_LABEL,
  PROMPT_HELPER_SPAM_BLOCK_MESSAGE,
  countPromptHelperOfftopicReplies,
  getPromptHelperEmptyState,
  parsePromptHelperReply,
  toPromptHelperHistoryText,
} from '@/constants/prompt-helper'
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

function PhotoChip({ src, alt, label = '', onRemove }) {
  return (
    <div className="relative shrink-0">
      <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-white/10 bg-black/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt || label || 'Attached photo'} className="h-full w-full object-cover" />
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
      {label ? (
        <Text
          as="p"
          variant="caption"
          color="muted"
          caseMode="sentence"
          className="mt-1 max-w-16 truncate text-center text-[10px] leading-tight"
        >
          {label}
        </Text>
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
  restoreStyle = '',
  pictureStyle = '',
  tattooStyle = '',
  paintingTechnique = '',
  seedMessage = '',
  contextImageUrl = '',
  contextImageLabel = 'Template look',
  seedFiles = [],
  seedFileLabels = [],
}) {
  const emptyState = useMemo(
    () =>
      getPromptHelperEmptyState({
        productKey,
        modeId,
        durationSeconds,
        pictureStyle,
        tattooStyle,
        paintingTechnique,
      }),
    [
      productKey,
      modeId,
      durationSeconds,
      pictureStyle,
      tattooStyle,
      paintingTechnique,
    ],
  )
  const fileInputRef = useRef(null)
  const composerInputRef = useRef(null)
  const listRef = useRef(null)
  const sessionKeyRef = useRef('')
  const messagesRef = useRef([])
  const pendingFilesRef = useRef([])
  const pendingPreviewsRef = useRef([])
  const reviewPreviewsRef = useRef([])
  const wasLoadingRef = useRef(false)
  const [draft, setDraft] = useState('')
  const [pendingFiles, setPendingFiles] = useState([])
  const [pendingPreviews, setPendingPreviews] = useState([])
  // Keys shown above the composer. Session files stay in pendingFiles for API
  // re-send, but after the first send we hide them so the user does not see
  // the same photo "re-attached" on every turn.
  const [composerVisibleKeys, setComposerVisibleKeys] = useState(() => new Set())
  // One-shot disk attachments (result, outfit example, etc.) - not primary
  // Source photos. Cleared from memory after the Helper replies.
  const [reviewFiles, setReviewFiles] = useState([])
  const [reviewPreviews, setReviewPreviews] = useState([])
  const [reviewBubbleKeys, setReviewBubbleKeys] = useState(() => new Set())
  const [imageChecks, setImageChecks] = useState({})
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  const resolvedMaxPhotos = Math.max(0, Number(maxPhotos) || 0)
  const resolvedContextUrl = String(contextImageUrl || '').trim()
  const resolvedContextLabel =
    String(contextImageLabel || '').trim() || 'Template look'
  const generationSessionKey = [
    productKey,
    modeId,
    restoreStyle ? `restore:${restoreStyle}` : '',
    pictureStyle ? `picture:${pictureStyle}` : '',
    tattooStyle ? `tattoo:${tattooStyle}` : '',
    paintingTechnique ? `paint:${paintingTechnique}` : '',
  ]
    .filter(Boolean)
    .join('::')

  const usesImageNumberLabels =
    (productKey === 'photo_lab' &&
      (modeId === 'smart_edit' || modeId === 'free_prompt')) ||
    (productKey === 'ready_template' && modeId === 'scene_from_ref') ||
    (productKey === 'animate' && modeId === 'prompt_refs')

  const labelForPendingIndex = (index) => {
    const fromSeed = Array.isArray(seedFileLabels)
      ? String(seedFileLabels[index] || '').trim()
      : ''
    if (fromSeed) return fromSeed
    if (usesImageNumberLabels) return `Image ${index + 1}`
    return 'Source photo'
  }

  const seedFilesSignature = (files = []) =>
    (Array.isArray(files) ? files : [])
      .filter(Boolean)
      .map((file) => imageCheckKey(file))
      .join('|')

  const workspaceSeedFiles = useMemo(
    () =>
      (Array.isArray(seedFiles) ? seedFiles : [])
        .filter(Boolean)
        .slice(0, resolvedMaxPhotos),
    // Recompute when the workspace file identity changes, not on every new array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resolvedMaxPhotos, seedFilesSignature(seedFiles)],
  )
  const workspaceSeedSignature = seedFilesSignature(workspaceSeedFiles)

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

  const applySessionPhotos = (files, { showInComposer }) => {
    const nextFiles = (Array.isArray(files) ? files : [])
      .filter(Boolean)
      .slice(0, resolvedMaxPhotos)
    const nextPreviews = nextFiles.map((file) => URL.createObjectURL(file))

    // Keep historical chat thumbnails so the timeline shows which photo
    // belonged to which turn. Only revoke composer previews that are not
    // referenced by any message bubble.
    const keepUrls = new Set(nextPreviews)
    messagesRef.current.forEach((item) => {
      ;(item.photoUrls || []).forEach((url) => {
        if (url) keepUrls.add(url)
      })
    })

    pendingPreviewsRef.current.forEach((url) => {
      if (url && !keepUrls.has(url)) URL.revokeObjectURL(url)
    })

    pendingPreviewsRef.current = nextPreviews
    pendingFilesRef.current = nextFiles
    setPendingPreviews(nextPreviews)
    setPendingFiles(nextFiles)
    setComposerVisibleKeys(
      showInComposer
        ? new Set(nextFiles.map((file) => imageCheckKey(file)))
        : new Set(),
    )
    setImageChecks({})
    if (nextFiles.length) {
      void Promise.all(nextFiles.map((file) => runPhotoCheck(file)))
    }
  }

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    pendingFilesRef.current = pendingFiles
  }, [pendingFiles])

  useEffect(() => {
    pendingPreviewsRef.current = pendingPreviews
  }, [pendingPreviews])

  // Open / mode change: keep one helper thread per generation session.
  useEffect(() => {
    if (!open) return undefined

    const sessionChanged = sessionKeyRef.current !== generationSessionKey
    const hasChat = messagesRef.current.some(
      (item) => item.role === 'user' || item.role === 'assistant',
    )

    if (sessionChanged) {
      sessionKeyRef.current = generationSessionKey
      setDraft(String(seedMessage || '').trim())
      setMessages([])
      setLoading(false)
      setReviewFiles([])
      setReviewPreviews((prev) => {
        revokeUrls(prev)
        return []
      })
      reviewPreviewsRef.current = []
      setReviewBubbleKeys(new Set())
      applySessionPhotos(workspaceSeedFiles, { showInComposer: true })
      return undefined
    }

    setLoading(false)
    // Reopen with no chat yet: show seed chips again so the user sees the ref.
    if (!hasChat && pendingFilesRef.current.length) {
      setComposerVisibleKeys(
        new Set(pendingFilesRef.current.map((file) => imageCheckKey(file))),
      )
    } else if (
      !hasChat &&
      !pendingFilesRef.current.length &&
      workspaceSeedFiles.length
    ) {
      applySessionPhotos(workspaceSeedFiles, { showInComposer: true })
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, generationSessionKey, resolvedMaxPhotos, resolvedContextUrl])

  // Workspace photo replaced mid-session: keep old bubble thumbnails, show the
  // new photo in the composer (like first open), and attach it to the next
  // user message so the chat timeline marks when the swap happened.
  useEffect(() => {
    if (!sessionKeyRef.current) return undefined
    if (sessionKeyRef.current !== generationSessionKey) return undefined

    const currentSig = seedFilesSignature(pendingFilesRef.current)
    if (currentSig === workspaceSeedSignature) return undefined

    applySessionPhotos(workspaceSeedFiles, {
      showInComposer: workspaceSeedFiles.length > 0,
    })
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceSeedSignature, generationSessionKey, open])

  useEffect(() => {
    reviewPreviewsRef.current = reviewPreviews
  }, [reviewPreviews])

  useEffect(() => {
    return () => {
      revokeUrls(pendingPreviewsRef.current)
      revokeUrls(reviewPreviewsRef.current)
    }
  }, [])

  useEffect(() => {
    if (!open || !listRef.current) return
    listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages, loading, open])

  const focusComposer = () => {
    window.requestAnimationFrame(() => {
      const node = composerInputRef.current
      if (!node || typeof node.focus !== 'function') return
      node.focus({ preventScroll: true })
    })
  }

  // Lock page scroll under the helper. Without this, lost input focus lets
  // Space / arrows scroll the workspace behind the modal.
  useEffect(() => {
    if (!open) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    focusComposer()

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  // disabled={loading} used to blur the composer; restore focus when the reply lands.
  useEffect(() => {
    if (!open) {
      wasLoadingRef.current = false
      return
    }
    if (loading) {
      wasLoadingRef.current = true
      return
    }
    if (!wasLoadingRef.current) return
    wasLoadingRef.current = false
    focusComposer()
  }, [open, loading])

  const pendingStatuses = useMemo(
    () =>
      [...pendingFiles, ...reviewFiles].map(
        (file) => imageChecks[imageCheckKey(file)] || 'pending',
      ),
    [imageChecks, pendingFiles, reviewFiles],
  )
  const photosPending = pendingStatuses.some((status) => status === 'pending')
  const photosFlagged = pendingStatuses.some((status) => status === 'flagged')
  const photosError = pendingStatuses.some((status) => status === 'error')

  const composerPhotoEntries = useMemo(
    () =>
      pendingFiles
        .map((file, index) => ({
          file,
          index,
          key: imageCheckKey(file),
          src: pendingPreviews[index],
          label: labelForPendingIndex(index),
        }))
        .filter((entry) => entry.src && composerVisibleKeys.has(entry.key)),
    [pendingFiles, pendingPreviews, composerVisibleKeys],
  )
  const reviewPhotoEntries = useMemo(
    () =>
      reviewFiles
        .map((file, index) => ({
          file,
          index,
          key: imageCheckKey(file),
          src: reviewPreviews[index],
          label: PROMPT_HELPER_EXTRA_PHOTO_LABEL,
        }))
        .filter(
          (entry) => entry.src && reviewBubbleKeys.has(entry.key),
        ),
    [reviewFiles, reviewPreviews, reviewBubbleKeys],
  )
  const showComposerContextChip =
    Boolean(resolvedContextUrl) &&
    !messages.some((item) => item.role === 'user')

  const clearExtraPhotos = (keepPreviewUrls = []) => {
    const keep = new Set(
      (Array.isArray(keepPreviewUrls) ? keepPreviewUrls : []).filter(Boolean),
    )
    setReviewFiles([])
    setReviewPreviews((prev) => {
      prev.forEach((url) => {
        if (url && !keep.has(url)) URL.revokeObjectURL(url)
      })
      return []
    })
    reviewPreviewsRef.current = []
    setReviewBubbleKeys(new Set())
  }

  const handleFilesChange = async (event) => {
    const picked = Array.from(event.target.files || [])
    event.target.value = ''
    if (!picked.length) return

    // + button: user picks any file from disk (result, outfit example, …).
    // Not primary Source slots (those come from the workspace seed).
    const room = Math.max(0, PROMPT_HELPER_MAX_EXTRA_PHOTOS - reviewFiles.length)
    const accepted = picked.slice(0, room)
    if (!accepted.length) {
      toast.info(
        `You can attach up to ${PROMPT_HELPER_MAX_EXTRA_PHOTOS} extra photo${
          PROMPT_HELPER_MAX_EXTRA_PHOTOS === 1 ? '' : 's'
        }`,
      )
      return
    }

    const nextPreviews = accepted.map((file) => URL.createObjectURL(file))
    setReviewFiles((prev) => [...prev, ...accepted])
    setReviewPreviews((prev) => [...prev, ...nextPreviews])
    setReviewBubbleKeys((prev) => {
      const next = new Set(prev)
      accepted.forEach((file) => next.add(imageCheckKey(file)))
      return next
    })
    await Promise.all(accepted.map((file) => runPhotoCheck(file)))
  }

  const removePendingAt = (index) => {
    const removedFile = pendingFiles[index]
    const removedKey = removedFile ? imageCheckKey(removedFile) : ''
    setPendingFiles((prev) => prev.filter((_, i) => i !== index))
    setPendingPreviews((prev) => {
      const next = [...prev]
      const [removed] = next.splice(index, 1)
      if (removed) URL.revokeObjectURL(removed)
      return next
    })
    if (removedKey) {
      setComposerVisibleKeys((prev) => {
        const next = new Set(prev)
        next.delete(removedKey)
        return next
      })
    }
  }

  const removeReviewAt = (index) => {
    const removedFile = reviewFiles[index]
    const removedKey = removedFile ? imageCheckKey(removedFile) : ''
    setReviewFiles((prev) => prev.filter((_, i) => i !== index))
    setReviewPreviews((prev) => {
      const next = [...prev]
      const [removed] = next.splice(index, 1)
      if (removed) URL.revokeObjectURL(removed)
      return next
    })
    if (removedKey) {
      setReviewBubbleKeys((prev) => {
        const next = new Set(prev)
        next.delete(removedKey)
        return next
      })
    }
  }

  const allowsPhotoOnlySend =
    productKey === 'ready_template' && modeId === 'scene_from_ref'
  const hasAttachedPhotos = pendingFiles.length > 0 || reviewFiles.length > 0
  // Photo-only Send needs a non-empty API message. Real rules live in the BE
  // scene_from_ref brief and apply on every turn - including when the admin
  // types their own note. Do not put long instructions here or they vanish
  // as soon as the draft is not empty.
  const sceneFromRefDefaultMessage =
    'Write the generation prompt from the attached scene photo.'
  const canSend =
    !loading &&
    (Boolean(draft.trim()) || (allowsPhotoOnlySend && hasAttachedPhotos))

  const handleSend = async () => {
    const text =
      draft.trim() ||
      (allowsPhotoOnlySend && hasAttachedPhotos
        ? sceneFromRefDefaultMessage
        : '')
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
      text: toPromptHelperHistoryText(item),
    }))
    // Session (primary) every turn + one-shot extra photos for this ask only.
    const extrasForRequest = [...reviewFiles]
    const extraPreviewsForRequest = [...reviewPreviews]
    const photosForRequest = [...pendingFiles, ...extrasForRequest]
    const photoLabelsForRequest = [
      ...pendingFiles.map((_, index) => labelForPendingIndex(index)),
      ...extrasForRequest.map(() => PROMPT_HELPER_EXTRA_PHOTO_LABEL),
    ]
    const visibleComposerEntries = pendingFiles
      .map((file, index) => ({
        file,
        index,
        key: imageCheckKey(file),
        src: pendingPreviews[index],
        label: labelForPendingIndex(index),
      }))
      .filter((entry) => entry.src && composerVisibleKeys.has(entry.key))
    const visibleReviewEntries = extrasForRequest
      .map((file, index) => ({
        file,
        index,
        key: imageCheckKey(file),
        src: extraPreviewsForRequest[index],
        label: PROMPT_HELPER_EXTRA_PHOTO_LABEL,
      }))
      .filter((entry) => entry.src && reviewBubbleKeys.has(entry.key))
    const isFirstUserTurn = !messages.some((item) => item.role === 'user')
    // Show photos in the chat bubble only when newly attached this turn.
    const bubblePhotoUrls = [
      ...(isFirstUserTurn && resolvedContextUrl ? [resolvedContextUrl] : []),
      ...visibleComposerEntries.map((entry) => entry.src),
      ...visibleReviewEntries.map((entry) => entry.src),
    ]
    const bubblePhotoLabels = [
      ...(isFirstUserTurn && resolvedContextUrl ? [resolvedContextLabel] : []),
      ...visibleComposerEntries.map((entry) => entry.label),
      ...visibleReviewEntries.map((entry) => entry.label),
    ]

    const userMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      photoUrls: bubblePhotoUrls,
      photoLabels: bubblePhotoLabels,
    }

    setMessages((prev) => [...prev, userMessage])
    setDraft('')
    setComposerVisibleKeys(new Set())
    // Keep typing focus after Send (button click would otherwise leave focus on Send).
    focusComposer()
    // Hide Extra photo chips immediately (already shown in the sent bubble).
    // Keep reviewFiles in memory until the reply succeeds so a failed ask can retry.
    setReviewBubbleKeys(new Set())
    if (fileInputRef.current) fileInputRef.current.value = ''

    // Local spam gate: after N steered off-topic replies, do not call the API.
    if (
      countPromptHelperOfftopicReplies(messages) >=
      PROMPT_HELPER_MAX_OFFTOPIC_REPLIES
    ) {
      // Still drop one-shot extras - no follow-up turn will need them.
      clearExtraPhotos(userMessage.photoUrls)
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          kind: 'chat',
          offtopic: false,
          systemBlock: true,
          text: PROMPT_HELPER_SPAM_BLOCK_MESSAGE,
          photoUrls: [],
        },
      ])
      return
    }

    setLoading(true)

    try {
      const data = await axiosPromptHelperChat({
        message: text,
        history,
        productKey,
        modeId,
        durationSeconds,
        restoreStyle,
        pictureStyle,
        tattooStyle,
        paintingTechnique,
        photos: photosForRequest,
        photoLabels: photoLabelsForRequest,
        contextImageUrl: resolvedContextUrl,
        contextImageLabel: resolvedContextLabel,
      })
      const parsed = parsePromptHelperReply(data?.reply)
      if (!parsed.text) {
        throw new Error('Prompt helper returned an empty reply')
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          kind: parsed.kind,
          offtopic: Boolean(parsed.offtopic),
          text: parsed.text,
          photoUrls: [],
        },
      ])
      // One-shot: do not keep extra disk photos after the Helper answers.
      clearExtraPhotos(userMessage.photoUrls)
    } catch (error) {
      const apiMessage = String(error?.response?.data?.message || '').trim()
      toast.error(
        apiMessage === 'Prompt helper returned an empty reply'
          ? 'Helper had nothing useful to say - try asking what you want to change, or how this mode works.'
          : apiMessage ||
              error?.message ||
              'Could not write a prompt',
      )
      setMessages((prev) => prev.filter((item) => item.id !== userMessage.id))
      setDraft(text)
      // Keep extras in composer so the user can retry the same ask.
      setReviewBubbleKeys(
        new Set(extrasForRequest.map((file) => imageCheckKey(file))),
      )
    } finally {
      setLoading(false)
    }
  }

  const latestAssistantPrompt = [...messages]
    .reverse()
    .find(
      (item) =>
        item.role === 'assistant' &&
        item.kind !== 'chat' &&
        String(item.text || '').trim(),
    )

  const clearHistory = () => {
    messages.forEach((item) => revokeUrls(item.photoUrls || []))
    setMessages([])
    setDraft('')
    setLoading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
    clearExtraPhotos()
    // Re-seed workspace photos so the face/refs stay available after clear.
    const initialFiles = (Array.isArray(seedFiles) ? seedFiles : [])
      .filter(Boolean)
      .slice(0, resolvedMaxPhotos)
    applySessionPhotos(initialFiles, { showInComposer: true })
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
              {allowsPhotoOnlySend
                ? `${modeTitle}. Upload the scene photo and press Send - text is optional.`
                : `${modeTitle}. Describe what you want - I will draft a ready prompt${
                    resolvedContextUrl
                      ? '. Template look is attached automatically; add your source photo for hair/personal overrides.'
                      : resolvedMaxPhotos > 0
                        ? ', with optional photo refs.'
                        : '.'
                  }`}
            </Text>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {messages.length > 0 ||
            draft.trim() ||
            pendingFiles.length > 0 ||
            reviewFiles.length > 0 ? (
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
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-4 space-y-2">
              <Text as="p" variant="body-sm" color="muted" caseMode="sentence">
                {emptyState.intro}
              </Text>
              <Text as="p" variant="body-sm" color="muted" caseMode="sentence">
                {emptyState.example}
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
                    {item.photoUrls.map((src, index) => (
                      <PhotoChip
                        key={`${src}-${index}`}
                        src={src}
                        label={item.photoLabels?.[index] || ''}
                      />
                    ))}
                  </div>
                ) : null}
                <Text
                  as="p"
                  variant="body-sm"
                  color="white"
                  caseMode="sentence"
                  className="whitespace-pre-wrap"
                  translate={
                    // Fixed English system copy (spam block) - site translation.
                    // Live Helper chat already matches the user language.
                    item.role === 'assistant' &&
                    item.kind === 'chat' &&
                    Boolean(item.systemBlock)
                  }
                >
                  {item.text}
                </Text>
                {item.role === 'assistant' && item.kind !== 'chat' ? (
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
          {showComposerContextChip ||
          composerPhotoEntries.length ||
          reviewPhotoEntries.length ? (
            <div className="mb-3 flex flex-wrap gap-2">
              {showComposerContextChip ? (
                <PhotoChip
                  src={resolvedContextUrl}
                  label={resolvedContextLabel}
                  alt={resolvedContextLabel}
                />
              ) : null}
              {composerPhotoEntries.map((entry) => (
                <PhotoChip
                  key={`session-${entry.key}-${entry.index}`}
                  src={entry.src}
                  label={entry.label}
                  onRemove={() => removePendingAt(entry.index)}
                />
              ))}
              {reviewPhotoEntries.map((entry) => (
                <PhotoChip
                  key={`review-${entry.key}-${entry.index}`}
                  src={entry.src}
                  label={entry.label}
                  onRemove={() => removeReviewAt(entry.index)}
                />
              ))}
            </div>
          ) : null}

          <div className="flex w-full items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={
                loading || reviewFiles.length >= PROMPT_HELPER_MAX_EXTRA_PHOTOS
              }
              onClick={() => fileInputRef.current?.click()}
              className="h-11 w-11 shrink-0 !rounded-full !px-0"
              aria-label="Attach an extra photo from disk"
              title="Attach an extra photo from disk"
            >
              <ImagePlus size={16} />
            </Button>

            <Input
              ref={composerInputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                allowsPhotoOnlySend
                  ? 'Optional note… or just Send with the photo'
                  : 'Describe the result you want…'
              }
              className="min-w-0 flex-1"
              inputClassName="!h-11 !min-h-11 !rounded-full !py-0"
              helpClassName="hidden"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (canSend) void handleSend()
                }
              }}
            />

            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={!canSend}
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
        multiple={PROMPT_HELPER_MAX_EXTRA_PHOTOS > 1}
        className="hidden"
        onChange={(event) => void handleFilesChange(event)}
      />
    </div>
  )
}

'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { ImagePlus, Video, X } from 'lucide-react'
import { notifyError, notifySuccess } from '@/providers/ToastListener'
import Input from '@/components/shared/input/Input'
import Button from '@/components/shared/button/Button'
import Photo from '@/components/shared/photo/Photo'
import Text from '@/components/shared/text/Text'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import {
  getIsAuthChecked,
  getLogin,
  getUser,
} from '@/store/auth/auth-selectors'
import { queueAssistantNotice } from '@/store/assistant/assistant-slice'
import { axiosSubmitReview } from '@/services/api/reviews'

const MAX_PHOTOS = 5
const MAX_FILE_BYTES = 10 * 1024 * 1024
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

const GUEST_DISPLAY_NAME = 'Visitor'

const initialForm = {
  displayName: GUEST_DISPLAY_NAME,
  text: '',
}

function fileError(file, allowed, label) {
  if (!file) return ''
  if (!allowed.includes(file.type)) {
    return `${label} type is not supported.`
  }
  if (file.size > MAX_FILE_BYTES) {
    return `${label} must be 10MB or smaller.`
  }
  return ''
}

export default function ReviewForm({ onSubmitted }) {
  const dispatch = useDispatch()
  const user = useSelector(getUser)
  const isLogin = useSelector(getLogin)
  const isAuthChecked = useSelector(getIsAuthChecked)
  const photoInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const avatarInputRef = useRef(null)
  const accountNameRef = useRef('')

  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [photos, setPhotos] = useState([])
  const [video, setVideo] = useState(null)
  const [avatarFile, setAvatarFile] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [previewModal, setPreviewModal] = useState({
    open: false,
    src: '',
    alt: '',
    title: '',
    mediaKind: 'image',
  })

  const defaultDisplayName =
    isLogin && user?.name ? String(user.name).trim() : GUEST_DISPLAY_NAME

  useEffect(() => {
    if (!isAuthChecked) return

    const accountName =
      isLogin && user?.name ? String(user.name).trim() : ''
    if (accountName) accountNameRef.current = accountName

    setForm((prev) => {
      const current = String(prev.displayName || '').trim()

      if (accountName) {
        if (!current || current === GUEST_DISPLAY_NAME) {
          return current === accountName
            ? prev
            : { ...prev, displayName: accountName }
        }
        return prev
      }

      if (
        !current ||
        current === GUEST_DISPLAY_NAME ||
        current === accountNameRef.current
      ) {
        return current === GUEST_DISPLAY_NAME
          ? prev
          : { ...prev, displayName: GUEST_DISPLAY_NAME }
      }

      return prev
    })
  }, [defaultDisplayName, isAuthChecked, isLogin, user?.name])

  const photoPreviews = useMemo(
    () => photos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [photos],
  )
  const videoPreview = useMemo(
    () => (video ? URL.createObjectURL(video) : ''),
    [video],
  )
  const avatarPreview = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile)
    return String(user?.userAvatar || '').trim()
  }, [avatarFile, user?.userAvatar])

  useEffect(() => {
    return () => {
      photoPreviews.forEach((item) => URL.revokeObjectURL(item.url))
      if (videoPreview) URL.revokeObjectURL(videoPreview)
      if (avatarFile && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview)
      }
    }
  }, [avatarFile, avatarPreview, photoPreviews, videoPreview])

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev))
  }

  const addPhotos = (fileList) => {
    const incoming = Array.from(fileList || [])
    if (!incoming.length) return

    const next = [...photos]
    for (const file of incoming) {
      const message = fileError(file, IMAGE_TYPES, 'Photo')
      if (message) {
        setErrors((prev) => ({ ...prev, photos: message }))
        return
      }
      if (next.length >= MAX_PHOTOS) {
        setErrors((prev) => ({
          ...prev,
          photos: 'You can attach up to 5 photos.',
        }))
        return
      }
      next.push(file)
    }

    setPhotos(next)
    setErrors((prev) => ({ ...prev, photos: '' }))
  }

  const addVideo = (file) => {
    const message = fileError(file, VIDEO_TYPES, 'Video')
    if (message) {
      setErrors((prev) => ({ ...prev, video: message }))
      return
    }
    setVideo(file)
    setErrors((prev) => ({ ...prev, video: '' }))
  }

  const addAvatar = (file) => {
    const message = fileError(file, IMAGE_TYPES, 'Avatar')
    if (message) {
      setErrors((prev) => ({ ...prev, avatar: message }))
      return
    }
    setAvatarFile(file)
    setErrors((prev) => ({ ...prev, avatar: '' }))
  }

  const validateForm = () => {
    const nextErrors = {}
    if (form.displayName.trim().length < 2) {
      nextErrors.displayName = 'Please enter your name.'
    }
    if (form.text.trim().length < 8) {
      nextErrors.text = 'Please write a short review.'
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const closePreview = () => {
    setPreviewModal({
      open: false,
      src: '',
      alt: '',
      title: '',
      mediaKind: 'image',
    })
  }

  const openPreview = ({ src, alt, title, mediaKind = 'image' }) => {
    if (!src) return
    setPreviewModal({
      open: true,
      src,
      alt,
      title,
      mediaKind,
    })
  }

  const resetMedia = () => {
    setPhotos([])
    setVideo(null)
    setAvatarFile(null)
    closePreview()
    if (photoInputRef.current) photoInputRef.current.value = ''
    if (videoInputRef.current) videoInputRef.current.value = ''
    if (avatarInputRef.current) avatarInputRef.current.value = ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    try {
      setIsLoading(true)
      const data = await axiosSubmitReview({
        displayName: form.displayName.trim(),
        text: form.text.trim(),
        photos,
        video,
        avatar: avatarFile,
      })

      notifySuccess('Thank you! Your review was sent.')

      setForm({
        displayName: defaultDisplayName,
        text: '',
      })
      setErrors({})
      resetMedia()
      onSubmitted?.(data)
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Could not send your review.'
      notifyError(message)
      dispatch(queueAssistantNotice({ message }))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="gradient-border-card flex flex-col gap-5 p-5 sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
        <div className="flex min-w-0 flex-col lg:h-full lg:min-h-0">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-white/12 bg-white/[0.04]"
              aria-label="Add avatar"
            >
              {avatarPreview ? (
                <Photo
                  src={avatarPreview}
                  alt="Review avatar"
                  fill
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xs text-white/45">
                  Photo
                </span>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <Input
                id="review-name"
                label="Your name"
                placeholder="Enter your name"
                inputClassName="h-[40px]"
                value={form.displayName}
                maxLength={80}
                required
                error={errors.displayName}
                onChange={(e) => updateField('displayName', e.target.value)}
              />
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                addAvatar(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>
          {errors.avatar ? (
            <Text as="p" variant="caption" className="text-sm text-rose-300">
              {errors.avatar}
            </Text>
          ) : null}

          <Input
            id="review-text"
            label="Your review"
            placeholder="Tell others what you liked, what worked, or how the result felt."
            as="textarea"
            rows={6}
            className="mt-4 flex min-h-0 flex-1 flex-col"
            frameClassName="flex min-h-0 flex-1 flex-col"
            inputClassName="min-h-[160px] lg:min-h-0 lg:flex-1 lg:resize-none"
            value={form.text}
            maxLength={1200}
            required
            error={errors.text}
            onChange={(e) => updateField('text', e.target.value)}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3 lg:h-full">
          <div className="flex flex-1 flex-col rounded-3xl border border-white/10 bg-white/[0.035] p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-primary-soft">
                <ImagePlus size={18} />
                <Text as="p" variant="caption" caseMode="title">
                  Photos
                </Text>
              </div>
              <Text as="p" variant="caption" color="muted">
                {photos.length}/{MAX_PHOTOS}
              </Text>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => photoInputRef.current?.click()}
              disabled={photos.length >= MAX_PHOTOS}
            >
              Add photos
            </Button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                addPhotos(e.target.files)
                e.target.value = ''
              }}
            />
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-2 text-xs"
            >
              JPG, PNG, or WEBP. Up to 5 photos, 10MB each.
            </Text>
            {photoPreviews.length ? (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {photoPreviews.map((item, index) => (
                  <div
                    key={`${item.file.name}-${index}`}
                    className="relative h-40 w-full overflow-hidden rounded-xl border border-white/10 lg:h-32"
                  >
                    <button
                      type="button"
                      className="absolute inset-0"
                      onClick={() =>
                        openPreview({
                          src: item.url,
                          alt: `Review photo ${index + 1}`,
                          title: item.file.name || `Review photo ${index + 1}`,
                        })
                      }
                      aria-label={`Open review photo ${index + 1}`}
                    >
                      <Photo
                        src={item.url}
                        alt={`Review photo ${index + 1}`}
                        fill
                        className="object-cover object-[50%_8%]"
                      />
                    </button>
                    <button
                      type="button"
                      className="absolute right-1 top-1 z-10 rounded-full bg-black/70 p-0.5 text-white"
                      onClick={() => {
                        if (previewModal.src === item.url) closePreview()
                        setPhotos((prev) => prev.filter((_, i) => i !== index))
                      }}
                      aria-label="Remove photo"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {errors.photos ? (
              <Text as="p" variant="caption" className="mt-2 text-sm text-rose-300">
                {errors.photos}
              </Text>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col rounded-3xl border border-white/10 bg-white/[0.035] p-4">
            <div className="mb-3 flex items-center gap-2 text-cyan-300">
              <Video size={18} />
              <Text as="p" variant="caption" caseMode="title">
                Video
              </Text>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => videoInputRef.current?.click()}
            >
              {video ? 'Replace video' : 'Add video'}
            </Button>
            <input
              ref={videoInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => {
                addVideo(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-2 text-xs"
            >
              Original file, up to 10MB. MP4, WEBM, or MOV.
            </Text>
            {videoPreview ? (
              <div className="relative mt-3 h-40 w-fit max-w-full self-start overflow-hidden rounded-2xl border border-white/10 bg-black lg:h-32">
                <button
                  type="button"
                  className="block h-full w-fit max-w-full"
                  onClick={() =>
                    openPreview({
                      src: videoPreview,
                      alt: 'Review video',
                      title: video?.name || 'Review video',
                      mediaKind: 'video',
                    })
                  }
                  aria-label="Open review video"
                >
                  <video
                    src={videoPreview}
                    muted
                    playsInline
                    className="block h-full w-auto max-w-full bg-black object-contain"
                  />
                </button>
                <button
                  type="button"
                  className="absolute right-2 top-2 z-10 rounded-full bg-black/70 p-1 text-white"
                  onClick={() => {
                    if (previewModal.src === videoPreview) closePreview()
                    setVideo(null)
                  }}
                  aria-label="Remove video"
                >
                  <X size={14} />
                </button>
              </div>
            ) : null}
            {errors.video ? (
              <Text as="p" variant="caption" className="mt-2 text-sm text-rose-300">
                {errors.video}
              </Text>
            ) : null}
          </div>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        loading={isLoading}
        loadingText="Sending review..."
        className="self-center"
      >
        Send review
      </Button>

      <ImagePreviewModal
        open={previewModal.open}
        onClose={closePreview}
        src={previewModal.src}
        alt={previewModal.alt}
        title={previewModal.title}
        mediaKind={previewModal.mediaKind}
      />
    </form>
  )
}

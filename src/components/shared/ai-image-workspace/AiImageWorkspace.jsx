'use client'

import BeforeAfterComparisonSlider, {
  ComparisonPreviewBadge,
  resolveComparisonPreviewTarget,
} from '@/components/shared/before-after-comparison/BeforeAfterComparisonSlider'
import ExportSizeChangeConfirmModal from '@/components/shared/ai-image-workspace/ExportSizeChangeConfirmModal'
import ExportSizeSelect from '@/components/shared/ai-image-workspace/ExportSizeSelect'
import GenerationActionCard from '@/components/shared/ai-image-workspace/GenerationActionCard'
import GenerationSaveCard from '@/components/shared/ai-image-workspace/GenerationSaveCard'
import OutputFormatSelect from '@/components/shared/ai-image-workspace/OutputFormatSelect'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import PromptHelperModal from '@/components/shared/prompt-helper/PromptHelperModal'
import PromptHelperTriggerButton from '@/components/shared/prompt-helper/PromptHelperTriggerButton'
import PhotoLabMaskEditor, {
  PHOTO_LAB_MASK_BRUSH_SIZES,
} from '@/components/admin/photo-lab-admin/PhotoLabMaskEditor'
import PhotoLabMaskToolbar, {
  DEFAULT_MASK_ZOOM_STATE,
} from '@/components/photo-lab/PhotoLabMaskToolbar'
import RestoreStyleToolbar from '@/components/photo-lab/RestoreStyleToolbar'
import PictureStyleToolbar from '@/components/photo-lab/PictureStyleToolbar'
import Button from '@/components/shared/button/Button'
import InfoHint from '@/components/shared/info-hint/InfoHint'
import Input from '@/components/shared/input/Input'
import Photo from '@/components/shared/photo/Photo'
import { PHOTO_OVERLAY_TEXT_OUTLINE } from '@/components/shared/preview-badge/PreviewBadge'
import Text from '@/components/shared/text/Text'
import { DEFAULT_RESTORE_STYLE, RESTORE_COLORIZE_MODE } from '@/constants/restore-styles'
import {
  DEFAULT_PICTURE_STYLE,
  PHOTO_STYLES_MODE,
  getPictureStyleMeta,
} from '@/constants/picture-styles'
import {
  ID_STYLE_DISCLAIMER,
  ID_STYLE_PHOTO_MODE,
  ID_STYLE_PROMPT_INSTRUCTION,
} from '@/constants/id-style-documents'
import { resolveGallerySourceType } from '@/constants/gallery-sections'
import {
  USER_PROMPT_EDITOR_CLASSNAME,
  USER_PROMPT_INPUT_GROUP_CLASSNAME,
  USER_PROMPT_TEXTAREA_INPUT_CLASSNAME,
  USER_PROMPT_TEXTAREA_ROWS,
  WORKSPACE_PREP_BODY_CLASSNAME,
  WORKSPACE_PREP_FRAME_CLASSNAME,
  WORKSPACE_PREP_OPTIONS_ATTR,
  WORKSPACE_PREP_OPTIONS_CLASSNAME,
  WORKSPACE_PREP_PROMPT_ATTR,
  WORKSPACE_PREP_SETTINGS_CLASSNAME,
} from '@/constants/user-prompt'
import { getModePreviewLabels } from '@/constants/mode-preview-labels'
import { getPromptHelperUserPromptHint } from '@/constants/prompt-helper'
import { resolveUserPromptMaxLength } from '@/constants/prompt-limits'
import { PROTOTYPE_MAP } from '@/constants/prototype-source-map'
import useGenerationPlanAccess from '@/hooks/useGenerationPlanAccess'
import { useLanguage } from '@/providers/languageContext'
import {
  axiosDiscardGenerationJob,
  axiosExportGenerationJob,
} from '@/services/api/generation-job'
import {
  axiosDiscardPrintExportJob,
  axiosDownloadPrintExportFile,
  axiosGetPrintExportJob,
} from '@/services/api/print-export'
import { createGeneratedImage } from '@/store/generated-image/generated-image-operations'
import { getGenerationUsage } from '@/store/generation-usage/generation-usage-operations'
import { generateYourLookClientImage } from '@/store/ready-template/ready-template-operations'
import { setReadyTemplateError, setReadyTemplateMessage } from '@/store/ready-template/ready-template-slice'
import { generatePhotoLabClientImage } from '@/store/photo-lab/photo-lab-operations'
import { setPhotoLabError, setPhotoLabMessage } from '@/store/photo-lab/photo-lab-slice'
import { getVisitorId } from '@/store/visitor/visitor-selectors'
import { dataUrlToFile } from '@/utils/files/dataUrlToFile'
import { previewSrcToFile } from '@/utils/files/previewSrcToFile'
import {
  PHOTO_CHECK_FAILED_MESSAGE,
  PHOTO_CHECK_PENDING_MESSAGE,
  PHOTO_FLAGGED_MESSAGE,
  imageCheckKey,
  moderateUploadedImage,
} from '@/utils/moderation/moderate-image'
import languagesAndCodes from '@/utils/translate/languagesAndCodes'
import { translateTextTo } from '@/utils/translate/translate'
import {
  PhotoStackDetailCards,
  PhotoStackNavButtons,
  usePhotoStackCarousel,
} from '@/components/shared/photo-stack-carousel/PhotoStackCarouselControls'
import { ImagePlus, Maximize2, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'

const DEFAULT_ACTION_CARD_LABELS = {}
const REMOVE_OBJECTS_MODE = 'remove_objects'
const ENHANCE_QUALITY_MODE = 'enhance_quality'
const CREATIVE_RETOUCH_MODE = 'creative_retouch'
const SMART_EDIT_MODE = 'smart_edit'
const FREE_PROMPT_MODE = 'free_prompt'
const IDENTITY_TRANSFER_MODE = 'identity_transfer'
const SMART_EDIT_MAX_REFERENCE_IMAGES = 5
const FREE_PROMPT_MAX_REFERENCE_IMAGES = 5
const PRINT_EXPORT_POLL_MS = 3_000
const WORKSPACE_PREVIEW_FRAME_CLASS =
  'group relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-[26px] border bg-background-soft/70 shadow-[0_18px_60px_rgba(0,0,0,0.22)] sm:aspect-[5/6] lg:aspect-[4/5]'

/** Left-panel source upload pills - compact type, allow 2-line labels with padding. */
const SOURCE_UPLOAD_BUTTON_CLASS =
  'h-auto min-h-10 justify-start gap-2 px-2.5 py-2 text-left text-[11px] font-medium leading-snug'

function revokePreviewUrls(urls = []) {
  urls.forEach((url) => {
    if (url) URL.revokeObjectURL(url)
  })
}

export default function AiImageWorkspace({
  template,
  productKey = 'create_your_look',
  modeKey,
  restoreStyle = null,
  onRestoreStyleChange = null,
  pictureStyle = null,
  onPictureStyleChange = null,
  emptyStateTitle = 'Generate your image',
  emptyStateDescription = 'Choose a template above to start generating your personalized look.',
  workspaceTitle = 'Generate your image',
  workspaceDescription = 'Upload your own photo and apply the selected AI template.',
  selectionEyebrow = 'Selected template',
  promptLabel = 'User prompt',
  promptPlaceholder =
    'Example: Keep my exact hair color and hairstyle from the source photo.',
  promptHint = '',
  showOutputFormat = true,
  actionCardLabels = DEFAULT_ACTION_CARD_LABELS,
}) {
  const isPhotoLab = productKey === 'photo_lab'
  const inputRef = useRef(null)
  const referenceInputRef = useRef(null)
  const faceInputRef = useRef(null)
  const resultRef = useRef(null)
  const maskEditorRef = useRef(null)
  const previousTemplateIdRef = useRef(null)
  const lastPrintExportErrorRef = useRef('')
  const lastPrintExportReadyRef = useRef('')

  const dispatch = useDispatch()
  const visitorId = useSelector(getVisitorId)

  const [clientFile, setClientFile] = useState(null)
  const [clientPreview, setClientPreview] = useState('')
  const [imageChecks, setImageChecks] = useState({})
  const moderationSerialRef = useRef(new Map())
  const [faceFile, setFaceFile] = useState(null)
  const [facePreview, setFacePreview] = useState('')
  const [referenceFiles, setReferenceFiles] = useState([])
  const [referencePreviews, setReferencePreviews] = useState([])
  const [extraPrompt, setExtraPrompt] = useState('')
  const [generatedPreview, setGeneratedPreview] = useState('')
  const [generatedFile, setGeneratedFile] = useState(null)
  const [generationJobId, setGenerationJobId] = useState('')
  const [printExport, setPrintExport] = useState(null)
  const [loading, setLoading] = useState(false)

  const [saveToGallery, setSaveToGallery] = useState(false)
  const [imageTitle, setImageTitle] = useState('')
  const [saveLoading, setSaveLoading] = useState(false)
  const [maskTool, setMaskTool] = useState('brush')
  const [maskPaintActive, setMaskPaintActive] = useState(true)
  const [maskBrushSize, setMaskBrushSize] = useState(
    PHOTO_LAB_MASK_BRUSH_SIZES.small,
  )
  const [hasRemovalMask, setHasRemovalMask] = useState(false)
  const [maskZoomState, setMaskZoomState] = useState(DEFAULT_MASK_ZOOM_STATE)
  const [comparisonSliderPosition, setComparisonSliderPosition] = useState(100)

  const [previewModal, setPreviewModal] = useState({
    open: false,
    src: '',
    alt: '',
    title: '',
  })
  const [pendingExportSize, setPendingExportSize] = useState(null)
  const [promptHelperOpen, setPromptHelperOpen] = useState(false)

  const { languageIndex } = useLanguage()

  const activeModeId = modeKey || template?.id || ''
  const isRemoveObjectsMode =
    isPhotoLab && activeModeId === REMOVE_OBJECTS_MODE
  const isEnhanceQualityMode =
    isPhotoLab && activeModeId === ENHANCE_QUALITY_MODE
  const isCreativeRetouchMode =
    isPhotoLab && activeModeId === CREATIVE_RETOUCH_MODE
  const isRestoreColorizeMode =
    isPhotoLab && activeModeId === RESTORE_COLORIZE_MODE
  const isSmartEditMode = isPhotoLab && activeModeId === SMART_EDIT_MODE
  const isFreePromptMode = isPhotoLab && activeModeId === FREE_PROMPT_MODE
  const isIdentityTransferMode =
    isPhotoLab && activeModeId === IDENTITY_TRANSFER_MODE
  const isPhotoStylesMode = isPhotoLab && activeModeId === PHOTO_STYLES_MODE
  const isIdStylePhotoMode = isPhotoLab && activeModeId === ID_STYLE_PHOTO_MODE
  const isMultiReferenceMode = isSmartEditMode || isFreePromptMode
  const maxReferenceImages = isFreePromptMode
    ? FREE_PROMPT_MAX_REFERENCE_IMAGES
    : SMART_EDIT_MAX_REFERENCE_IMAGES
  const resolvedPictureStyle = pictureStyle || DEFAULT_PICTURE_STYLE

  const photoStackExtras = useMemo(() => {
    if (isMultiReferenceMode) {
      return referencePreviews
        .filter(Boolean)
        .slice(0, maxReferenceImages)
    }
    if (isIdentityTransferMode && facePreview) {
      return [facePreview]
    }
    return []
  }, [
    facePreview,
    isIdentityTransferMode,
    isMultiReferenceMode,
    maxReferenceImages,
    referencePreviews,
  ])

  const photoStackCarousel = usePhotoStackCarousel({
    mainSrc: clientPreview,
    extraSrcs: photoStackExtras,
    resetKey: `${activeModeId}|${clientPreview}`,
  })

  const uploadsForModeration = () => {
    const files = []
    if (clientFile) files.push(clientFile)
    if (isIdentityTransferMode && faceFile) files.push(faceFile)
    if (isMultiReferenceMode) files.push(...referenceFiles)
    return files
  }

  const moderationBlocksGenerate = () =>
    uploadsForModeration().some(
      (file) => imageChecks[imageCheckKey(file)] !== 'clear',
    )

  const reportModerationIssue = (message) => {
    dispatch(
      isPhotoLab ? setPhotoLabError(message) : setReadyTemplateError(message),
    )
  }

  const queueImageModeration = (file) => {
    if (!file) return

    const key = imageCheckKey(file)
    const serial = (moderationSerialRef.current.get(key) || 0) + 1
    moderationSerialRef.current.set(key, serial)
    setImageChecks((prev) => ({ ...prev, [key]: 'pending' }))

    moderateUploadedImage(file)
      .then((result) => {
        if (moderationSerialRef.current.get(key) !== serial) return

        setImageChecks((prev) => ({
          ...prev,
          [key]: result.flagged ? 'flagged' : 'clear',
        }))

        if (result.flagged) {
          reportModerationIssue(PHOTO_FLAGGED_MESSAGE)
        }
      })
      .catch(() => {
        if (moderationSerialRef.current.get(key) !== serial) return

        setImageChecks((prev) => ({ ...prev, [key]: 'error' }))
        reportModerationIssue(PHOTO_CHECK_FAILED_MESSAGE)
      })
  }

  const resetMaskState = () => {
    setMaskTool('brush')
    setMaskPaintActive(true)
    setMaskBrushSize(PHOTO_LAB_MASK_BRUSH_SIZES.small)
    setHasRemovalMask(false)
    setMaskZoomState(DEFAULT_MASK_ZOOM_STATE)
    maskEditorRef.current?.clearMask()
  }

  const pricingContext = useMemo(() => {
    if (!template?.id) return undefined

    return {
      productKey: isPhotoLab ? 'photo_lab' : 'ready_template',
      modeKey: isPhotoLab ? modeKey || template.id : null,
      resetKey: template.id,
    }
  }, [template?.id, isPhotoLab, modeKey])

  const {
    isLogin,
    outputFormat,
    setOutputFormat,
    photoQuality,
    setPhotoQuality,
    outputFormats,
    photoQualities,
    lockedText,
    planHint,
    isFormatAllowed,
    isQualityAllowed,
    creditCost,
    planKey,
    getOptionLockedReason,
    generatedImageFormat,
    setGeneratedImageFormat,
    generatedImageFormats,
    isGeneratedImageFormatAllowed,
  } = useGenerationPlanAccess(pricingContext)

  useEffect(() => {
    if (!printExport?.jobId || printExport.status !== 'processing') {
      return undefined
    }

    let cancelled = false

    const pollPrintExportStatus = async () => {
      try {
        const status = await axiosGetPrintExportJob(
          printExport.jobId,
          isLogin ? '' : visitorId,
        )

        if (cancelled) return

        setPrintExport((current) => ({
          ...(current || {}),
          ...status,
        }))
      } catch {
        // Ignore transient polling errors; next tick will retry.
      }
    }

    pollPrintExportStatus()

    const intervalId = window.setInterval(
      pollPrintExportStatus,
      PRINT_EXPORT_POLL_MS,
    )

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
    }
  }, [printExport?.jobId, printExport?.status, isLogin, visitorId])

  useEffect(() => {
    if (printExport?.status !== 'failed') return

    const errorMessage =
      String(printExport?.errorMessage || '').trim() ||
      'Print export failed. Please try again.'

    const errorKey = `${printExport?.jobId || 'print-export'}:${errorMessage}`

    if (lastPrintExportErrorRef.current === errorKey) return
    lastPrintExportErrorRef.current = errorKey

    if (isPhotoLab) {
      dispatch(setPhotoLabError(errorMessage))
      return
    }

    dispatch(setReadyTemplateError(errorMessage))
  }, [
    dispatch,
    isPhotoLab,
    printExport?.errorMessage,
    printExport?.jobId,
    printExport?.status,
  ])

  useEffect(() => {
    if (printExport?.status !== 'ready') return
    if (!printExport?.jobId) return

    if (lastPrintExportReadyRef.current === printExport.jobId) return
    lastPrintExportReadyRef.current = printExport.jobId

    const message = 'Your file is ready for download.'

    if (isPhotoLab) {
      dispatch(setPhotoLabMessage(message))
      return
    }

    dispatch(setReadyTemplateMessage(message))
  }, [dispatch, isPhotoLab, printExport?.jobId, printExport?.status])

  const clearGeneratedResult = useCallback(() => {
    if (generationJobId) {
      void axiosDiscardGenerationJob(
        generationJobId,
        isLogin ? '' : visitorId,
      ).catch(() => null)
    }

    setGeneratedPreview('')
    setGeneratedFile(null)
    setGenerationJobId('')
    setPrintExport(null)
    lastPrintExportErrorRef.current = ''
    lastPrintExportReadyRef.current = ''
    setSaveToGallery(false)
    setImageTitle('')
    setComparisonSliderPosition(100)
  }, [generationJobId, isLogin, visitorId])

  const handleExportSizeChange = useCallback(
    (nextId) => {
      if (!nextId || nextId === photoQuality) return

      if (generatedPreview || generationJobId) {
        setPendingExportSize(nextId)
        return
      }

      setPhotoQuality(nextId)
    },
    [generatedPreview, generationJobId, photoQuality, setPhotoQuality],
  )

  const handleCancelExportSizeChange = useCallback(() => {
    setPendingExportSize(null)
  }, [])

  const handleConfirmExportSizeChange = useCallback(() => {
    if (!pendingExportSize) return
    clearGeneratedResult()
    setPhotoQuality(pendingExportSize)
    setPendingExportSize(null)
  }, [clearGeneratedResult, pendingExportSize, setPhotoQuality])

  const applyGenerationResult = (result) => {
    const previewUrl =
      result?.previewUrl ||
      result?.result?.previewUrl ||
      result?.value?.previewUrl ||
      ''

    if (!previewUrl) return

    if (generationJobId && generationJobId !== result?.jobId) {
      void axiosDiscardGenerationJob(
        generationJobId,
        isLogin ? '' : visitorId,
      ).catch(() => null)
    }

    const nextJobId = String(result?.jobId || '').trim()
    const previewFileName = isPhotoLab
      ? 'photo-lab-result.webp'
      : 'your-look-result.webp'

    setGeneratedPreview(previewUrl)
    setGenerationJobId(nextJobId)
    setImageTitle(
      template?.title
        ? `${template.title} result`
        : isPhotoLab
          ? 'Photo Lab result'
          : 'My generated look',
    )
    setSaveToGallery(false)
    setPrintExport(null)

    requestAnimationFrame(() => {
      scrollToResult()
    })

    if (isLogin || visitorId) {
      dispatch(getGenerationUsage())
    }

    if (previewUrl.startsWith('data:')) {
      setGeneratedFile(dataUrlToFile(previewUrl, previewFileName))
      return
    }

    // Signed Firebase URLs cannot be fetched in the browser (CORS).
    // Hydrate a File via our API so gallery save still works.
    setGeneratedFile(null)
    if (!nextJobId) return

    void previewSrcToFile(previewUrl, {
      filename: previewFileName,
      jobId: nextJobId,
      visitorId: isLogin ? '' : visitorId,
    })
      .then((file) => {
        setGeneratedFile(file)
      })
      .catch(() => {
        setGeneratedFile(null)
      })
  }

  const scrollToResult = () => {
    if (!resultRef.current) return

    const yOffset = -150
    const y =
      resultRef.current.getBoundingClientRect().top +
      window.pageYOffset +
      yOffset

    window.scrollTo({
      top: y,
      behavior: 'smooth',
    })
  }

  const openImagePreview = ({ src, alt, title }) => {
    if (!src) return

    const canOpenModal =
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 1024px)').matches

    if (!canOpenModal) return

    setPreviewModal({
      open: true,
      src,
      alt,
      title,
    })
  }

  const closeImagePreview = () => {
    setPreviewModal({
      open: false,
      src: '',
      alt: '',
      title: '',
    })
  }

  useEffect(() => {
    return () => {
      if (clientPreview) URL.revokeObjectURL(clientPreview)
    }
  }, [clientPreview])

  useEffect(() => {
    const currentTemplateId = template?.id || null
    const previousTemplateId = previousTemplateIdRef.current
    previousTemplateIdRef.current = currentTemplateId

    if (previousTemplateId === currentTemplateId) return
    if (previousTemplateId === null && currentTemplateId === null) return

    setPreviewModal({
      open: false,
      src: '',
      alt: '',
      title: '',
    })
    setLoading(false)
    setSaveLoading(false)
    if (generationJobId) {
      void axiosDiscardGenerationJob(
        generationJobId,
        isLogin ? '' : visitorId,
      ).catch(() => null)
    }
    setGeneratedPreview('')
    setGeneratedFile(null)
    setGenerationJobId('')
    setPrintExport(null)
    lastPrintExportErrorRef.current = ''
    lastPrintExportReadyRef.current = ''
    setSaveToGallery(false)
    setImageTitle('')
    setExtraPrompt('')
    resetMaskState()
    setClientFile(null)
    setClientPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return ''
    })
    setFaceFile(null)
    setFacePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return ''
    })
    setReferenceFiles([])
    setReferencePreviews((prev) => {
      revokePreviewUrls(prev)
      return []
    })

    if (inputRef.current) {
      inputRef.current.value = ''
    }
    if (referenceInputRef.current) {
      referenceInputRef.current.value = ''
    }
    if (faceInputRef.current) {
      faceInputRef.current.value = ''
    }
  }, [template?.id])

  useEffect(() => {
    if (isMultiReferenceMode) return

    setReferenceFiles([])
    setReferencePreviews((prev) => {
      revokePreviewUrls(prev)
      return []
    })
    if (referenceInputRef.current) {
      referenceInputRef.current.value = ''
    }
  }, [isMultiReferenceMode])

  useEffect(() => {
    if (isIdentityTransferMode) return

    setFaceFile(null)
    setFacePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return ''
    })

    if (faceInputRef.current) {
      faceInputRef.current.value = ''
    }
  }, [isIdentityTransferMode])

  const selectionComparison = useMemo(() => {
    if (!template) return null

    const afterUrl = String(
      template.afterPreviewUrl ||
        template.previewUrl ||
        template.resultImageUrl ||
        '',
    ).trim()

    let beforeUrl = String(
      template.beforePreviewUrl || template.sourceImageUrl || '',
    ).trim()

    if (!beforeUrl && template.previewSourceKey) {
      beforeUrl = String(PROTOTYPE_MAP[template.previewSourceKey] || '').trim()
    }

    if (!beforeUrl || !afterUrl) return null

    const modeLabels = isPhotoLab
      ? getModePreviewLabels(modeKey || template.id)
      : { before: 'Before', after: 'After' }

    return {
      beforeUrl,
      afterUrl,
      beforeLabel: template.beforePreviewLabel || modeLabels.before,
      afterLabel: template.afterPreviewLabel || modeLabels.after,
    }
  }, [isPhotoLab, modeKey, template])

  useEffect(() => {
    setComparisonSliderPosition(100)
  }, [template?.id, selectionComparison?.beforeUrl, selectionComparison?.afterUrl])

  const previousRestoreStyleRef = useRef(restoreStyle)

  useEffect(() => {
    if (!isRestoreColorizeMode) {
      previousRestoreStyleRef.current = restoreStyle
      return
    }

    if (previousRestoreStyleRef.current === restoreStyle) return

    previousRestoreStyleRef.current = restoreStyle
    setGeneratedPreview('')
    setGeneratedFile(null)
  }, [isRestoreColorizeMode, restoreStyle])

  const previousPictureStyleRef = useRef(pictureStyle)

  useEffect(() => {
    if (!isPhotoStylesMode) {
      previousPictureStyleRef.current = pictureStyle
      return
    }

    if (previousPictureStyleRef.current === pictureStyle) return

    previousPictureStyleRef.current = pictureStyle
    setGeneratedPreview('')
    setGeneratedFile(null)
  }, [isPhotoStylesMode, pictureStyle])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (clientPreview) URL.revokeObjectURL(clientPreview)

    setClientFile(file)
    setClientPreview(URL.createObjectURL(file))
    queueImageModeration(file)
    setGeneratedPreview('')
    setGeneratedFile(null)
    resetMaskState()

    if (isIdentityTransferMode) {
      setFaceFile(null)
      setFacePreview((prev) => {
        if (prev) URL.revokeObjectURL(prev)
        return ''
      })
      if (faceInputRef.current) {
        faceInputRef.current.value = ''
      }
    }

    e.target.value = ''
  }

  const handleFaceFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setFacePreview((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
    setFaceFile(file)
    queueImageModeration(file)
    setGeneratedPreview('')
    setGeneratedFile(null)

    e.target.value = ''
  }

  const handleReferenceFilesChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(
      0,
      maxReferenceImages,
    )
    if (!selected.length) {
      e.target.value = ''
      return
    }

    selected.forEach((file) => queueImageModeration(file))

    setReferencePreviews((prev) => {
      revokePreviewUrls(prev)
      return selected.map((file) => URL.createObjectURL(file))
    })
    setReferenceFiles(selected)
    setGeneratedPreview('')
    setGeneratedFile(null)
    e.target.value = ''
  }

  const trimmedExtraPrompt = String(extraPrompt || '').trim()
  const canRunRemoveObjects = hasRemovalMask || Boolean(trimmedExtraPrompt)
  const canRunSmartEdit =
    Boolean(clientFile) &&
    referenceFiles.length > 0 &&
    Boolean(trimmedExtraPrompt)
  const canRunFreePrompt = Boolean(trimmedExtraPrompt)
  const canRunIdentityTransfer = Boolean(clientFile && faceFile)

  const runGeneration = async () => {
    if (!template?.id) return
    if (!isFreePromptMode && !clientFile) return
    if (moderationBlocksGenerate()) return

    if (isRemoveObjectsMode && !canRunRemoveObjects) {
      return
    }

    if (isSmartEditMode && !canRunSmartEdit) {
      return
    }

    if (isFreePromptMode && !canRunFreePrompt) {
      return
    }

    if (isIdentityTransferMode && !canRunIdentityTransfer) {
      return
    }

    setLoading(true)
    setPrintExport(null)
    lastPrintExportErrorRef.current = ''
    lastPrintExportReadyRef.current = ''

    try {
      if (isPhotoLab) {
        const formData = new FormData()

        formData.append('mode', template.id)

        if (isSmartEditMode) {
          formData.append('photos', clientFile)
          referenceFiles.forEach((file) => {
            formData.append('photos', file)
          })
        } else if (isFreePromptMode) {
          if (clientFile) formData.append('photos', clientFile)
          referenceFiles.forEach((file) => {
            formData.append('photos', file)
          })
        } else if (isIdentityTransferMode) {
          formData.append('photos', clientFile)
          formData.append('photos', faceFile)
        } else {
          formData.append('photo', clientFile)
        }

        let normalizedExtraPrompt = String(extraPrompt || '').trim()

        const currentLangCode =
          languagesAndCodes?.languages?.[languageIndex]?.code || 'en'

        if (normalizedExtraPrompt && currentLangCode !== 'en') {
          normalizedExtraPrompt = await translateTextTo(
            normalizedExtraPrompt,
            'en',
            currentLangCode,
          )
        }

        formData.append('extraPrompt', normalizedExtraPrompt)
        formData.append('photoQuality', photoQuality || 'standard')
        if (showOutputFormat && outputFormat) {
          formData.append('outputFormat', outputFormat)
        }
        formData.append('isRegeneration', generatedPreview ? 'true' : 'false')

        if (
          (modeKey || template.id) === RESTORE_COLORIZE_MODE &&
          restoreStyle
        ) {
          formData.append('restoreStyle', restoreStyle)
        } else if ((modeKey || template.id) === RESTORE_COLORIZE_MODE) {
          formData.append('restoreStyle', DEFAULT_RESTORE_STYLE)
        }

        if ((modeKey || template.id) === PHOTO_STYLES_MODE) {
          formData.append('pictureStyle', resolvedPictureStyle)
        }

        if (!isLogin && visitorId) {
          formData.append('visitorId', visitorId)
        }

        if (isRemoveObjectsMode) {
          const maskBlob = await maskEditorRef.current?.exportMask()

          if (maskBlob) {
            formData.append('mask', maskBlob, 'photo-lab-mask.png')
          }
        }

        const result = await dispatch(
          generatePhotoLabClientImage(formData),
        ).unwrap()

        applyGenerationResult(result)

        return
      }

      const formData = new FormData()

      formData.append('templateId', template.id)
      formData.append('photo', clientFile)

      let normalizedExtraPrompt = String(extraPrompt || '').trim()

      const currentLangCode =
        languagesAndCodes?.languages?.[languageIndex]?.code || 'en'

      if (normalizedExtraPrompt && currentLangCode !== 'en') {
        normalizedExtraPrompt = await translateTextTo(
          normalizedExtraPrompt,
          'en',
          currentLangCode,
        )
      }

      formData.append('extraPrompt', normalizedExtraPrompt)
      formData.append('outputFormat', outputFormat)
      formData.append('photoQuality', photoQuality || 'standard')
      formData.append('isRegeneration', generatedPreview ? 'true' : 'false')

      if (!isLogin && visitorId) {
        formData.append('visitorId', visitorId)
      }

      const result = await dispatch(
        generateYourLookClientImage(formData),
      ).unwrap()

      applyGenerationResult(result)
    } catch (error) {
      dispatch(getGenerationUsage())

      const errorMessage =
        String(error?.data?.message || error?.message || '').trim() ||
        'Generation failed. Please try again.'

      if (isPhotoLab) {
        dispatch(setPhotoLabError(errorMessage))
      } else {
        dispatch(setReadyTemplateError(errorMessage))
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateClick = () => {
    if (!template?.id) return
    if (!isFreePromptMode && !clientFile) return
    if (moderationBlocksGenerate()) return
    if (isRemoveObjectsMode && !canRunRemoveObjects) return
    if (isSmartEditMode && !canRunSmartEdit) return
    if (isFreePromptMode && !canRunFreePrompt) return
    if (isIdentityTransferMode && !canRunIdentityTransfer) return

    runGeneration()
  }

  const buildGeneratedImageFormData = (shouldSaveToGallery) => {
    const fallbackTitle = template?.title
      ? `${template.title} result`
      : isPhotoLab
        ? 'Photo Lab result'
        : 'My generated look'

    const normalizedTitle = String(imageTitle || '').trim() || fallbackTitle

    if (!generatedFile) {
      throw new Error(
        'Generated image file is not ready yet. Please wait a moment and try again.',
      )
    }

    const formData = new FormData()

    formData.append('title', normalizedTitle)
    formData.append(
      'sourceType',
      resolveGallerySourceType({
        productKey,
        modeKey: activeModeId,
        restoreStyle,
      }),
    )
    formData.append('templateId', template.id)
    formData.append('extraPrompt', extraPrompt || '')
    formData.append('outputFormat', outputFormat || '')
    formData.append('photoQuality', photoQuality || '')
    formData.append('fileFormat', generatedImageFormat || 'png')
    formData.append('saveToGallery', shouldSaveToGallery ? 'true' : 'false')

    if (shouldSaveToGallery) {
      formData.append('previewImage', generatedFile)
    }

    formData.append('image', generatedFile)

    return {
      formData,
      normalizedTitle,
    }
  }

  const downloadFromBlob = (blob, normalizedTitle, extension) => {
    const objectUrl = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = objectUrl
    link.download = `${normalizedTitle}.${extension}`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl)
    }, 1000)
  }

  const handleDownloadGeneratedImage = async () => {
    if (!generatedPreview || !generationJobId) return

    const isPrintQuality = photoQuality === 'print'
    const isPrintExportReady = printExport?.status === 'ready'

    if (printExport && !isPrintExportReady && isPrintQuality) return

    const fallbackTitle = template?.title
      ? `${template.title} result`
      : isPhotoLab
        ? 'Photo Lab result'
        : 'My generated look'

    const normalizedTitle = String(imageTitle || '').trim() || fallbackTitle
    const visitor = isLogin ? '' : visitorId

    setSaveLoading(true)

    try {
      if (isPrintQuality && isPrintExportReady) {
        const printBlob = await axiosDownloadPrintExportFile(
          printExport.jobId,
          {
            visitorId: visitor,
            title: normalizedTitle,
          },
        ).then((result) => result.blob)

        const printFormat = generatedImageFormat || 'png'
        const printExtension =
          printFormat === 'jpeg' || printFormat === 'jpg' ? 'jpg' : printFormat

        if (isLogin && saveToGallery) {
          const saveFormData = buildGeneratedImageFormData(true).formData
          saveFormData.set('fileFormat', printFormat)
          saveFormData.set('printExportJobId', printExport.jobId)
          saveFormData.delete('image')
          await dispatch(createGeneratedImage(saveFormData)).unwrap()
        }

        downloadFromBlob(printBlob, normalizedTitle, printExtension)

        if (!isLogin || !saveToGallery) {
          await axiosDiscardPrintExportJob(printExport.jobId, visitor)
          setPrintExport(null)
        }

        if (isLogin || visitorId) {
          dispatch(getGenerationUsage())
        }

        return
      }

      // Same endpoint for Draft / Standard / Premium / Print (Print returns 202 + job).
      const exported = await axiosExportGenerationJob(generationJobId, {
        photoQuality,
        fileFormat: generatedImageFormat || 'png',
        title: normalizedTitle,
        visitorId: visitor,
      })

      if (exported?.printExport) {
        setPrintExport(exported.printExport)
        const message =
          'Preparing print file… Download will start when ready.'
        if (isPhotoLab) {
          dispatch(setPhotoLabMessage(message))
        } else {
          dispatch(setReadyTemplateMessage(message))
        }
        return
      }

      const blob = exported?.blob
      if (!blob) {
        throw new Error('Export file is missing')
      }

      const exportFormat = exported?.fileFormat || generatedImageFormat || 'png'
      const extension =
        exportFormat === 'jpeg' || exportFormat === 'jpg' ? 'jpg' : exportFormat

      if (isLogin && saveToGallery) {
        const saveFormData = buildGeneratedImageFormData(true).formData
        saveFormData.set(
          'image',
          new File([blob], `${normalizedTitle}.${extension}`, {
            type: blob.type || `image/${exportFormat}`,
          }),
        )
        saveFormData.set('fileFormat', generatedImageFormat || exportFormat)
        saveFormData.set('photoQuality', photoQuality || '')
        await dispatch(createGeneratedImage(saveFormData)).unwrap()
      }

      downloadFromBlob(blob, normalizedTitle, extension)

      if (isLogin || visitorId) {
        dispatch(getGenerationUsage())
      }
    } catch (error) {
      const errorMessage =
        String(error?.data?.message || error?.message || '').trim() ||
        'Failed to save or download your image.'

      if (isPhotoLab) {
        dispatch(setPhotoLabError(errorMessage))
      } else {
        dispatch(setReadyTemplateError(errorMessage))
      }
    } finally {
      setSaveLoading(false)
    }
  }

  const renderPreviewCard = ({
    src,
    alt,
    eyebrow,
    title,
    description,
    empty = false,
    onPreview,
    action,
    borderClassName = 'border-white/10',
    imageFit = 'cover',
    imagePadding = true,
    children,
    titleTranslate = true,
    overlay = null,
  }) => {
    const useContain = imageFit === 'contain'

    return (
      <div
        className={`${WORKSPACE_PREVIEW_FRAME_CLASS} ${borderClassName}`}
      >
        {src && !empty ? (
          <>
            {!useContain ? (
              <>
                <Photo
                  src={src}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 1024px) 90vw, 420px"
                  className="scale-110 object-[center_18%] opacity-25 blur-2xl"
                />

                <div className="absolute inset-0 bg-black/20" />
              </>
            ) : null}

            {useContain ? (
              imagePadding ? (
                <div className="absolute inset-0 z-[1] p-3">
                  <div className="relative h-full w-full">
                    <Photo
                      src={src}
                      alt={alt}
                      fill
                      sizes="(max-width: 1024px) 90vw, 420px"
                      className="object-contain"
                    />
                  </div>
                </div>
              ) : (
                <Photo
                  src={src}
                  alt={alt}
                  fill
                  sizes="(max-width: 1024px) 90vw, 420px"
                  className="z-[1] object-contain"
                />
              )
            ) : (
              <Photo
                src={src}
                alt={alt}
                fill
                sizes="(max-width: 1024px) 90vw, 420px"
                className="z-[1] object-[center_18%] transition duration-700 group-hover:scale-[1.018]"
              />
            )}

            {overlay}

            {onPreview ? (
              <button
                type="button"
                onClick={onPreview}
                className="absolute right-3 top-3 z-[3] hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 opacity-0 backdrop-blur-md transition hover:bg-black/40 hover:text-white group-hover:opacity-100 lg:inline-flex"
                aria-label="Open image preview"
              >
                <Maximize2 size={15} />
              </button>
            ) : null}

            <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4">
              {eyebrow ? (
                <Text
                  as="p"
                  variant="caption"
                  color="soft"
                  caseMode="sentence"
                  className={PHOTO_OVERLAY_TEXT_OUTLINE}
                >
                  {eyebrow}
                </Text>
              ) : null}

              <Text
                as="p"
                variant="body"
                color="white"
                translate={titleTranslate}
                className={clsx('mt-1 line-clamp-1', PHOTO_OVERLAY_TEXT_OUTLINE)}
              >
                {title}
              </Text>

              {description ? (
                <Text
                  as="p"
                  variant="caption"
                  color="muted"
                  caseMode="sentence"
                  className={clsx('mt-1 line-clamp-1', PHOTO_OVERLAY_TEXT_OUTLINE)}
                >
                  {description}
                </Text>
              ) : null}

              {action ? <div className="mt-3">{action}</div> : null}
            </div>
          </>
        ) : (
          children
        )}
      </div>
    )
  }

  if (!template) {
    return (
      <section className="gradient-border-card p-5 sm:p-6 lg:p-7">
        <Text as="h2" variant="h2" color="white" caseMode="sentence">
          {emptyStateTitle}
        </Text>

        <Text className="mt-3 max-w-2xl" color="muted" caseMode="sentence">
          {emptyStateDescription}
        </Text>
      </section>
    )
  }

  const resolvedPromptLabel = promptLabel || 'User prompt'

  const resolvedPromptPlaceholder =
    template?.promptPlaceholder || promptPlaceholder

  const resolvedPromptHint = isPhotoLab
    ? ''
    : template?.promptHint || promptHint

  const resolvedWorkspaceDescription = isRemoveObjectsMode
    ? 'Upload your photo, paint a mask, describe what to remove, or both - then generate.'
    : isEnhanceQualityMode
      ? 'Upload your photo, choose Export size above the prompt, then generate a cleaner version of the same photo.'
      : isPhotoStylesMode
        ? 'Upload one photo, pick a style above the preview, then generate.'
        : isSmartEditMode
          ? 'Upload the Main photo, add Other photos (up to 5), write the user prompt, then generate.'
          : isFreePromptMode
            ? 'Describe what you want. Generate from the prompt alone, or attach a photo / extra photos - your call.'
          : isIdStylePhotoMode
            ? 'Upload a clear face photo. Name the country and the document or service, then generate.'
          : isIdentityTransferMode
          ? 'Upload a Reference photo, then a Photo with your face - keep the shot, transfer your identity.'
          : workspaceDescription

  const reviewFiles = uploadsForModeration()
  const hasFlaggedUpload = reviewFiles.some(
    (file) => imageChecks[imageCheckKey(file)] === 'flagged',
  )
  const hasFailedUpload = reviewFiles.some(
    (file) => imageChecks[imageCheckKey(file)] === 'error',
  )
  const hasPendingUpload = reviewFiles.some((file) => {
    const status = imageChecks[imageCheckKey(file)]
    return status !== 'clear' && status !== 'flagged' && status !== 'error'
  })

  const isGenerateDisabled =
    (!isFreePromptMode && !clientFile) ||
    moderationBlocksGenerate() ||
    (isRemoveObjectsMode && !canRunRemoveObjects) ||
    (isSmartEditMode && !canRunSmartEdit) ||
    (isFreePromptMode && !canRunFreePrompt) ||
    (isIdStylePhotoMode && !trimmedExtraPrompt) ||
    (isIdentityTransferMode && !canRunIdentityTransfer)

  const formatMissingRequirements = (items = []) => {
    const list = items.filter(Boolean)
    if (!list.length) return 'Complete the required steps to continue.'
    if (list.length === 1) return `Add ${list[0]} to continue.`
    if (list.length === 2) return `Add ${list[0]} and ${list[1]} to continue.`
    return `Add ${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]} to continue.`
  }

  const getGenerateDisabledHint = () => {
    if (hasFlaggedUpload) return PHOTO_FLAGGED_MESSAGE
    if (hasFailedUpload) return PHOTO_CHECK_FAILED_MESSAGE
    if (hasPendingUpload) return PHOTO_CHECK_PENDING_MESSAGE

    if (isSmartEditMode) {
      return formatMissingRequirements([
        !clientFile ? 'the Main photo' : '',
        !referenceFiles.length ? 'Other photos' : '',
        !trimmedExtraPrompt ? 'the user prompt' : '',
      ])
    }

    if (isFreePromptMode) {
      return formatMissingRequirements([
        !trimmedExtraPrompt ? 'the user prompt' : '',
      ])
    }

    if (isIdStylePhotoMode) {
      return formatMissingRequirements([
        !clientFile ? 'your photo' : '',
        !trimmedExtraPrompt
          ? 'the country and document or service in the user prompt'
          : '',
      ])
    }

    if (isIdentityTransferMode) {
      return formatMissingRequirements([
        !clientFile ? 'a Reference photo' : '',
        !faceFile ? 'a Photo with your face' : '',
      ])
    }

    if (isRemoveObjectsMode) {
      const missingPhoto = !clientFile
      const missingMaskOrPrompt = !canRunRemoveObjects

      if (missingPhoto && missingMaskOrPrompt) {
        return 'Add your photo, then paint a removal mask and/or write a user prompt to continue.'
      }
      if (missingPhoto) return 'Upload your photo to continue.'
      if (missingMaskOrPrompt) {
        return 'Paint a removal mask, add a user prompt, or both before generating.'
      }
      return 'Add your photo, then paint a removal mask and/or write a user prompt to continue.'
    }

    if (isPhotoStylesMode) {
      const styleLabel =
        getPictureStyleMeta(resolvedPictureStyle)?.shortLabel || 'Coloring page'

      if (!clientFile) {
        return `Upload your photo to continue. A style is already selected above (${styleLabel}) - change it if you want another look.`
      }

      return `A style is selected above (${styleLabel}). Upload your photo to continue.`
    }

    if (!clientFile) {
      return (
        actionCardLabels.descriptionDisabled ||
        'Upload your photo to continue.'
      )
    }

    return (
      actionCardLabels.descriptionDisabled ||
      'Complete the required steps to continue.'
    )
  }

  const resolvedActionCardLabels = {
    ...actionCardLabels,
    titleDisabled: actionCardLabels.titleDisabled || 'Almost ready',
    descriptionDisabled: getGenerateDisabledHint(),
  }

  // Kept for possible admin/debug reuse; workspace no longer shows mode preview.
  const renderSelectionPreviewCard = ({ onPreview, action } = {}) => {
    if (selectionComparison) {
      return (
        <div className={`${WORKSPACE_PREVIEW_FRAME_CLASS} border-white/10`}>
          <BeforeAfterComparisonSlider
            beforeSrc={selectionComparison.beforeUrl}
            afterSrc={selectionComparison.afterUrl}
            beforeLabel={selectionComparison.beforeLabel}
            afterLabel={selectionComparison.afterLabel}
            onPositionChange={setComparisonSliderPosition}
            showLabels={false}
            className="absolute inset-0"
          />

          {onPreview ? (
            <button
              type="button"
              onClick={() =>
                onPreview(
                  resolveComparisonPreviewTarget(
                    selectionComparison,
                    comparisonSliderPosition,
                    {
                      title: template.title || selectionEyebrow,
                    },
                  ),
                )
              }
              className="absolute right-3 top-3 z-[3] hidden h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/30 text-white/80 opacity-0 backdrop-blur-md transition hover:bg-black/40 hover:text-white group-hover:opacity-100 lg:inline-flex"
              aria-label="Open image preview"
            >
              <Maximize2 size={15} />
            </button>
          ) : null}

          <ComparisonPreviewBadge
            beforeLabel={selectionComparison.beforeLabel}
            afterLabel={selectionComparison.afterLabel}
            position={comparisonSliderPosition}
            shineSeed={`${template.id}-${selectionComparison.afterUrl}`}
            wrapperClassName="pointer-events-none absolute bottom-4 right-4 z-[5]"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4">
            <Text
              as="p"
              variant="caption"
              color="soft"
              caseMode="sentence"
              className={PHOTO_OVERLAY_TEXT_OUTLINE}
            >
              {selectionEyebrow}
            </Text>

            <Text
              as="p"
              variant="body"
              color="white"
              className={clsx('mt-1 line-clamp-1', PHOTO_OVERLAY_TEXT_OUTLINE)}
            >
              {template.title}
            </Text>

            {template.category ? (
              <Text
                as="p"
                variant="caption"
                color="muted"
                caseMode="sentence"
                className={clsx('mt-1 line-clamp-1', PHOTO_OVERLAY_TEXT_OUTLINE)}
              >
                {template.category}
              </Text>
            ) : null}

            {action ? (
              <div className="pointer-events-auto mt-3">{action}</div>
            ) : null}
          </div>
        </div>
      )
    }

    if (template?.previewUrl) {
      return renderPreviewCard({
        src: template.previewUrl,
        alt: template.title,
        eyebrow: selectionEyebrow,
        title: template.title,
        description: template.category,
        onPreview: onPreview
          ? () =>
              onPreview({
                src: template.previewUrl,
                alt: template.title,
                title: template.title || selectionEyebrow,
              })
          : undefined,
        action,
      })
    }

    const modeLabels = isPhotoLab
      ? getModePreviewLabels(modeKey || template.id)
      : { before: 'Before', after: 'After' }

    return (
      <div className={`${WORKSPACE_PREVIEW_FRAME_CLASS} border-white/10`}>
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-white/[0.04] via-transparent to-primary/10 px-5 text-center">
          <Text as="p" variant="caption" color="soft" caseMode="sentence">
            {selectionEyebrow}
          </Text>
          <Text
            as="p"
            variant="body"
            color="white"
            caseMode="sentence"
            className="mt-2"
          >
            {template.title}
          </Text>
          {template.category ? (
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-1"
            >
              {template.category}
            </Text>
          ) : null}
          <Text
            as="p"
            variant="caption"
            color="muted"
            caseMode="sentence"
            className="mt-4 max-w-[220px]"
          >
            {modeLabels.before} → {modeLabels.after} example preview will appear
            here soon.
          </Text>
        </div>
      </div>
    )
  }

  // Mode settings stay mounted for the mode (no jump after upload).
  // Only the remove-objects mask canvas still waits for a photo.
  const showRemoveObjectsSettings = isRemoveObjectsMode
  const showRemoveObjectsMaskFrame = isRemoveObjectsMode && Boolean(clientFile)
  const showRestoreStyleSettings =
    isRestoreColorizeMode && Boolean(onRestoreStyleChange) && Boolean(restoreStyle)
  const showIdentitySourceWorkspace = isIdentityTransferMode
  const showSmartEditSourceWorkspace = isSmartEditMode
  const showFreePromptSourceWorkspace = isFreePromptMode
  const showPictureStyleWorkspace = isPhotoStylesMode
  const hasPhotoLabModeSettings =
    showRemoveObjectsSettings ||
    showRestoreStyleSettings ||
    showIdentitySourceWorkspace ||
    showSmartEditSourceWorkspace ||
    showFreePromptSourceWorkspace ||
    showPictureStyleWorkspace

  const promptHelperProductKey = isPhotoLab ? 'photo_lab' : 'ready_template'
  const promptHelperModeId = isPhotoLab ? activeModeId : 'default'
  const promptHelperModeTitle =
    template?.title || template?.label || resolvedPromptLabel || 'Prompt helper'
  const promptHelperMaxPhotos = isIdentityTransferMode
    ? 2
    : isMultiReferenceMode
      ? 1 + maxReferenceImages
      : 1
  const promptHelperContextImageUrl = !isPhotoLab
    ? String(
        template?.afterPreviewUrl ||
          template?.previewUrl ||
          template?.resultImageUrl ||
          '',
      ).trim()
    : ''
  const promptHelperSeedFiles = (() => {
    if (!isPhotoLab) return clientFile ? [clientFile] : []
    if (isSmartEditMode || isFreePromptMode) {
      const files = []
      if (clientFile) files.push(clientFile)
      referenceFiles.forEach((file) => {
        if (file) files.push(file)
      })
      return files.slice(0, promptHelperMaxPhotos)
    }
    if (isIdentityTransferMode) {
      const files = []
      if (clientFile) files.push(clientFile)
      if (faceFile) files.push(faceFile)
      return files.slice(0, promptHelperMaxPhotos)
    }
    return clientFile ? [clientFile] : []
  })()
  const promptHelperSeedLabels = (() => {
    if (isSmartEditMode || isFreePromptMode) {
      return promptHelperSeedFiles.map((_, index) => `Image ${index + 1}`)
    }
    if (isIdentityTransferMode) {
      return promptHelperSeedFiles.map((_, index) =>
        index === 0 ? 'Reference photo' : 'Face photo',
      )
    }
    return promptHelperSeedFiles.map(() => 'Source photo')
  })()
  const promptHelperHint = getPromptHelperUserPromptHint({
    productKey: promptHelperProductKey,
    modeId: promptHelperModeId,
    pictureStyle: isPhotoStylesMode ? resolvedPictureStyle : '',
  })
  const userPromptMaxLength = resolveUserPromptMaxLength({
    isFreePrompt: isFreePromptMode,
    isSmartEdit: isSmartEditMode,
  })
  const userPromptLength = String(extraPrompt || '').length
  const showUserPromptCount = userPromptLength >= Math.floor(userPromptMaxLength * 0.8)
  // Free Prompt can help without photos. Every other Photo Lab / CYL mode
  // expects work photos before Helper can write a useful prompt.
  const promptHelperNeedsPhotosFirst = (() => {
    if (isFreePromptMode) return false
    if (isSmartEditMode) {
      return !clientFile || referenceFiles.length === 0
    }
    if (isIdentityTransferMode) {
      return !clientFile || !faceFile
    }
    return !clientFile
  })()

  const renderPromptEditor = (className = '') => (
    <div
      {...{ [WORKSPACE_PREP_PROMPT_ATTR]: '' }}
      className={clsx(USER_PROMPT_EDITOR_CLASSNAME, className)}
    >
      <div className="mb-2 flex shrink-0 items-center justify-between gap-3">
        <Text
          as="p"
          variant="section-title"
          color="white"
          caseMode="sentence"
          className="text-lg font-semibold md:text-xl"
        >
          {resolvedPromptLabel}
        </Text>
        <div className="flex shrink-0 items-center gap-2">
          {promptHelperHint ? (
            <InfoHint
              placement="bottom"
              align="end"
              text={promptHelperHint}
              label="User prompt hint"
              widthClassName="w-[260px]"
            />
          ) : null}
          <PromptHelperTriggerButton
            disabled={loading}
            needsPhotosFirst={promptHelperNeedsPhotosFirst}
            onClick={() => setPromptHelperOpen(true)}
          />
        </div>
      </div>

      <Input
        as="textarea"
        rows={USER_PROMPT_TEXTAREA_ROWS}
        autoGrow
        fillHeight
        placeholder={resolvedPromptPlaceholder}
        hint={resolvedPromptHint}
        value={extraPrompt}
        maxLength={userPromptMaxLength}
        onChange={(e) =>
          setExtraPrompt(
            String(e.target.value || '').slice(0, userPromptMaxLength),
          )
        }
        caseMode="sentence"
        className={USER_PROMPT_INPUT_GROUP_CLASSNAME}
        inputClassName={USER_PROMPT_TEXTAREA_INPUT_CLASSNAME}
        helpClassName={resolvedPromptHint ? 'shrink-0' : 'hidden'}
      />
      {showUserPromptCount ? (
        <Text
          as="p"
          variant="caption"
          color="faint"
          caseMode="sentence"
          className="mt-1.5 text-right text-[11px] leading-none"
        >
          {userPromptLength} / {userPromptMaxLength}
        </Text>
      ) : null}
    </div>
  )

  const renderPhotoLabModeSettings = () => {
    if (showRemoveObjectsSettings) {
      return (
        <div className="flex min-w-0 flex-col gap-3">
          <PhotoLabMaskToolbar
            showTitle={false}
            maskEditorRef={maskEditorRef}
            maskTool={maskTool}
            onMaskToolChange={setMaskTool}
            maskPaintActive={maskPaintActive}
            onMaskPaintActiveChange={setMaskPaintActive}
            maskBrushSize={maskBrushSize}
            onMaskBrushSizeChange={setMaskBrushSize}
            maskZoomState={maskZoomState}
            disabled={loading || !clientFile}
            onClearMask={() => {
              setHasRemovalMask(false)
              setGeneratedPreview('')
            }}
          />

          {clientFile && !maskPaintActive && maskZoomState.zoom > 1 ? (
            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="text-center"
            >
              Drag the photo to move it. Tap Brush to paint again.
            </Text>
          ) : null}
        </div>
      )
    }

    if (showRestoreStyleSettings) {
      return (
        <RestoreStyleToolbar
          restoreStyle={restoreStyle}
          onRestoreStyleChange={onRestoreStyleChange}
          disabled={loading}
          showTitle={false}
        />
      )
    }

    if (showIdentitySourceWorkspace) {
      return renderIdentityTransferSources()
    }

    if (showSmartEditSourceWorkspace) {
      return renderSmartEditSources()
    }

    if (showFreePromptSourceWorkspace) {
      return renderFreePromptSources()
    }

    if (showPictureStyleWorkspace) {
      return (
        <PictureStyleToolbar
          pictureStyle={resolvedPictureStyle}
          onPictureStyleChange={onPictureStyleChange}
          disabled={loading || !onPictureStyleChange}
        />
      )
    }

    return null
  }

  const renderStandardResultPreview = () =>
    generatedPreview
      ? renderPreviewCard({
          src: generatedPreview,
          alt: 'Generated result',
          eyebrow: 'AI generated result',
          title: isRemoveObjectsMode
            ? 'Your edited photo is ready'
            : 'Your new look is ready',
          onPreview: () =>
            openImagePreview({
              src: generatedPreview,
              alt: 'Generated result',
              title: imageTitle || 'Generated result',
            }),
        })
      : renderPreviewCard({
          empty: true,
          children: (
            <div className="px-6 text-center">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-cyan-300">
                <Sparkles size={24} />
              </span>

              <Text as="p" variant="body" color="white" caseMode="sentence">
                Result preview
              </Text>

              <Text
                as="p"
                variant="caption"
                color="muted"
                caseMode="sentence"
                className="mt-2 max-w-[260px]"
              >
                {isRemoveObjectsMode
                  ? 'Paint a mask, add a prompt, or both, then click generate.'
                  : 'Upload your photo and click generate to create your AI result.'}
              </Text>
            </div>
          ),
        })

  const renderStandardUploadPhotoCard = () => {
    if (isRemoveObjectsMode) {
      return renderPreviewCard({
        empty: true,
        borderClassName: 'border-dashed border-white/15',
        children: (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="group flex h-full w-full flex-col items-center justify-center p-5 text-center transition hover:bg-white/[0.035]"
          >
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-primary-soft">
              <ImagePlus size={24} />
            </span>

            <Text as="span" variant="body" color="white" caseMode="sentence">
              Upload your photo
            </Text>

            <Text
              as="span"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-2 max-w-[260px]"
            >
              Upload a photo, then paint a mask and/or describe what to remove.
            </Text>
          </button>
        ),
      })
    }

    if (clientPreview) {
      const {
        hasExtras,
        safeStep,
        displaySrc,
        stackSrcs,
        canGoLeft,
        canGoRight,
        goLeft,
        goRight,
      } = photoStackCarousel

      let eyebrow = 'Uploaded photo'
      let title = clientFile?.name || 'Uploaded photo'
      let titleTranslate = !clientFile?.name

      if (isIdentityTransferMode) {
        if (!hasExtras || safeStep === 0) {
          eyebrow = 'Reference photo'
          title = clientFile?.name || 'Reference photo'
          titleTranslate = !clientFile?.name
        } else {
          eyebrow = 'Face'
          title = faceFile?.name || 'Photo with your face'
          titleTranslate = !faceFile?.name
        }
      } else if (isSmartEditMode || isFreePromptMode) {
        if (!hasExtras || safeStep === 0) {
          eyebrow = 'Main photo'
          title = clientFile?.name || 'Main photo'
          titleTranslate = !clientFile?.name
        } else {
          eyebrow = `Other ${safeStep}`
          title =
            referenceFiles[safeStep - 1]?.name || `Other ${safeStep}`
          titleTranslate = !referenceFiles[safeStep - 1]?.name
        }
      }

      return renderPreviewCard({
        src: displaySrc,
        alt: eyebrow,
        eyebrow,
        title,
        titleTranslate,
        borderClassName: 'border-dashed border-white/15',
        onPreview: () =>
          openImagePreview({
            src: displaySrc,
            alt: eyebrow,
            title,
          }),
        action: isIdentityTransferMode || isMultiReferenceMode ? null : (
          <Button
            type="button"
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
            className="h-[38px] rounded-full border-white/10 bg-white/[0.08] px-5 hover:bg-white/[0.12]"
          >
            Change photo
          </Button>
        ),
        overlay: hasExtras ? (
          <>
            <PhotoStackNavButtons
              canGoLeft={canGoLeft}
              canGoRight={canGoRight}
              onLeft={goLeft}
              onRight={goRight}
            />
            <PhotoStackDetailCards stackSrcs={stackSrcs} />
          </>
        ) : null,
      })
    }

    return renderPreviewCard({
      empty: true,
      borderClassName: 'border-dashed border-white/15',
      children: (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="group flex h-full w-full flex-col items-center justify-center p-5 text-center transition hover:bg-white/[0.035]"
        >
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-primary-soft">
            <ImagePlus size={24} />
          </span>

          <Text as="span" variant="body" color="white" caseMode="sentence">
            {isIdentityTransferMode
              ? 'Upload Reference photo'
              : isSmartEditMode || isFreePromptMode
                ? 'Upload Main photo'
                : 'Upload your photo'}
          </Text>

          <Text
            as="span"
            variant="caption"
            color="muted"
            caseMode="sentence"
            className="mt-2 max-w-[230px]"
          >
            {isIdentityTransferMode
              ? 'Use the source buttons - Reference photo first, then Face photo.'
              : isSmartEditMode
                ? 'Use the source buttons - Main photo first, then Other photos (up to 5).'
                : isFreePromptMode
                  ? 'Photos are optional. Write your prompt, then generate - or add a Main photo first.'
                : isPhotoStylesMode
                  ? 'Pick a style in the settings column, then upload this photo.'
                  : 'Choose a clear portrait photo for the best result.'}
          </Text>
        </button>
      ),
    })
  }

  const renderIdentityTransferSources = () => {
    if (!isIdentityTransferMode) return null

    const sources = [
      {
        key: 'reference',
        label: 'Reference photo',
        uploaded: Boolean(clientFile),
        disabled: loading,
        onClick: () => inputRef.current?.click(),
      },
      {
        key: 'face',
        label: 'Face photo',
        uploaded: Boolean(faceFile),
        disabled: loading || !clientFile,
        onClick: () => faceInputRef.current?.click(),
      },
    ]

    return (
      <div className="overflow-visible">
        <div className="flex flex-col gap-2">
          {sources.map((source) => (
            <Button
              key={source.key}
              type="button"
              variant="secondary"
              shape="soft"
              active={source.uploaded}
              disabled={source.disabled}
              fullWidth
              onClick={source.onClick}
              className={SOURCE_UPLOAD_BUTTON_CLASS}
              leftIcon={
                <span
                  aria-hidden
                  className={clsx(
                    'h-3.5 w-3.5 shrink-0 rounded-full border',
                    source.uploaded
                      ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_#12141c]'
                      : 'border-white/40 bg-transparent',
                  )}
                />
              }
            >
              {source.label}
            </Button>
          ))}
        </div>

        <input
          ref={faceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFaceFileChange}
        />
      </div>
    )
  }

  const renderMultiReferenceSources = ({
    mainLabel,
    detailsLabel,
    detailsRequireMain = true,
  }) => {
    const detailCount = referenceFiles.length
    const sources = [
      {
        key: 'main',
        label: mainLabel,
        countLabel: '',
        uploaded: Boolean(clientFile),
        disabled: loading,
        onClick: () => inputRef.current?.click(),
      },
      {
        key: 'details',
        label: detailsLabel,
        countLabel:
          detailCount > 0 ? `${detailCount}/${maxReferenceImages}` : '',
        uploaded: detailCount > 0,
        disabled: loading || (detailsRequireMain && !clientFile),
        onClick: () => referenceInputRef.current?.click(),
      },
    ]

    return (
      <div className="overflow-visible">
        <div className="grid grid-cols-2 gap-2">
          {sources.map((source) => (
            <Button
              key={source.key}
              type="button"
              variant="secondary"
              shape="soft"
              active={source.uploaded}
              disabled={source.disabled}
              fullWidth
              onClick={source.onClick}
              className={SOURCE_UPLOAD_BUTTON_CLASS}
              leftIcon={
                <span
                  aria-hidden
                  className={clsx(
                    'h-3.5 w-3.5 shrink-0 rounded-full border',
                    source.uploaded
                      ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_#12141c]'
                      : 'border-white/40 bg-transparent',
                  )}
                />
              }
            >
              <span className="block min-w-0 text-left leading-tight">
                <span className="block break-words">{source.label}</span>
                {source.countLabel ? (
                  <span className="block tabular-nums opacity-90">
                    {source.countLabel}
                  </span>
                ) : null}
              </span>
            </Button>
          ))}
        </div>

        <input
          ref={referenceInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleReferenceFilesChange}
        />
      </div>
    )
  }

  const renderSmartEditSources = () => {
    if (!isSmartEditMode) return null

    return renderMultiReferenceSources({
      mainLabel: 'Main photo',
      detailsLabel: 'Other photos',
      detailsRequireMain: true,
    })
  }

  const renderFreePromptSources = () => {
    if (!isFreePromptMode) return null

    return renderMultiReferenceSources({
      mainLabel: 'Main photo',
      detailsLabel: 'Other photos',
      detailsRequireMain: true,
    })
  }

  const renderRemoveObjectsResultPreview = () =>
    generatedPreview
      ? renderPreviewCard({
          src: generatedPreview,
          alt: 'Generated result',
          eyebrow: 'AI generated result',
          title: 'Your edited photo is ready',
          onPreview: () =>
            openImagePreview({
              src: generatedPreview,
              alt: 'Generated result',
              title: imageTitle || 'Generated result',
            }),
        })
      : renderPreviewCard({
          empty: true,
          children: (
            <div className="px-6 text-center">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-cyan-300">
                <Sparkles size={24} />
              </span>

              <Text as="p" variant="body" color="white" caseMode="sentence">
                Result preview
              </Text>

              <Text
                as="p"
                variant="caption"
                color="muted"
                caseMode="sentence"
                className="mt-2 max-w-[260px]"
              >
                Paint a mask, add a prompt, or both, then click generate.
              </Text>
            </div>
          ),
        })

  const renderRemoveObjectsMaskFrame = () => (
    <div
      className={`${WORKSPACE_PREVIEW_FRAME_CLASS} border-dashed border-white/15`}
    >
      <PhotoLabMaskEditor
        key={
          clientFile
            ? `${clientFile.name}-${clientFile.lastModified}-${clientFile.size}`
            : 'no-file'
        }
        ref={maskEditorRef}
        imageFile={clientFile}
        brushSize={maskBrushSize}
        tool={maskTool}
        paintActive={maskPaintActive}
        onPanModeEnter={() => setMaskPaintActive(false)}
        onFitView={() => setMaskPaintActive(true)}
        onZoomChange={setMaskZoomState}
        disabled={loading}
        onHasMaskChange={setHasRemovalMask}
        fillContainer
        viewportPadding={0}
        className="absolute inset-0 h-full w-full"
      />

      <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-black/80 via-black/45 to-transparent p-4">
        <Text
          as="p"
          variant="caption"
          color="soft"
          caseMode="sentence"
          className={PHOTO_OVERLAY_TEXT_OUTLINE}
        >
          Uploaded photo
        </Text>

        <Text
          as="p"
          variant="body"
          color="white"
          caseMode="sentence"
          className={clsx('mt-1 line-clamp-1', PHOTO_OVERLAY_TEXT_OUTLINE)}
          translate={false}
        >
          {clientFile?.name || 'Uploaded photo'}
        </Text>

        <div className="mt-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="h-[38px] rounded-full border-white/10 bg-white/[0.08] px-5 hover:bg-white/[0.12]"
          >
            Change photo
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <section className="gradient-border-card p-5 sm:p-6 lg:p-7">
      <div className="mb-6">
        <Text as="h2" variant="h2" color="white" caseMode="sentence">
          {workspaceTitle}
        </Text>

        <Text className="mt-3 max-w-2xl" color="muted" caseMode="sentence">
          {resolvedWorkspaceDescription}
        </Text>

        {isIdStylePhotoMode ? (
          <>
            <Text className="mt-2 max-w-3xl" color="muted" caseMode="none">
              {ID_STYLE_PROMPT_INSTRUCTION}
            </Text>
            <Text
              className="mt-2 max-w-3xl"
              color="white"
              caseMode="none"
            >
              {ID_STYLE_DISCLAIMER}
            </Text>
          </>
        ) : null}
      </div>

      <div className="mb-5 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0 md:col-span-2 lg:col-span-1">
          <div className={WORKSPACE_PREP_FRAME_CLASSNAME}>
            <div className={WORKSPACE_PREP_BODY_CLASSNAME}>
              {hasPhotoLabModeSettings || showOutputFormat ? (
                <div
                  className={clsx(
                    WORKSPACE_PREP_SETTINGS_CLASSNAME,
                    'flex flex-col gap-4',
                  )}
                >
                  {hasPhotoLabModeSettings
                    ? renderPhotoLabModeSettings()
                    : null}
                  {showOutputFormat ? (
                    <OutputFormatSelect
                      outputFormat={outputFormat}
                      setOutputFormat={setOutputFormat}
                      outputFormats={outputFormats}
                      isFormatAllowed={isFormatAllowed}
                      getOptionLockedReason={getOptionLockedReason}
                      planKey={planKey}
                      isLogin={isLogin}
                      disabled={loading}
                    />
                  ) : null}
                </div>
              ) : null}
              <div
                {...{ [WORKSPACE_PREP_OPTIONS_ATTR]: '' }}
                className={WORKSPACE_PREP_OPTIONS_CLASSNAME}
              >
                <div className="shrink-0">
                  <ExportSizeSelect
                    photoQuality={photoQuality}
                    setPhotoQuality={handleExportSizeChange}
                    photoQualities={photoQualities}
                    isQualityAllowed={isQualityAllowed}
                    getOptionLockedReason={getOptionLockedReason}
                    planKey={planKey}
                    isLogin={isLogin}
                    disabled={loading}
                  />
                </div>
                {renderPromptEditor()}
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {showRemoveObjectsMaskFrame
            ? renderRemoveObjectsMaskFrame()
            : renderStandardUploadPhotoCard()}
        </div>

        <div ref={resultRef} className="min-w-0">
          {isRemoveObjectsMode
            ? renderRemoveObjectsResultPreview()
            : renderStandardResultPreview()}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      <div className="grid items-stretch gap-5 lg:grid-cols-2">
        <GenerationActionCard
          generatedPreview={generatedPreview}
          loading={loading}
          disabled={isGenerateDisabled}
          onGenerate={handleGenerateClick}
          planHint={planHint}
          creditCost={creditCost}
          {...resolvedActionCardLabels}
        />

        <GenerationSaveCard
          active={Boolean(generatedPreview)}
          onDownload={handleDownloadGeneratedImage}
          isLogin={isLogin}
          saveToGallery={saveToGallery}
          setSaveToGallery={setSaveToGallery}
          imageTitle={imageTitle}
          setImageTitle={setImageTitle}
          saveLoading={saveLoading}
          generatedImageFormat={generatedImageFormat}
          setGeneratedImageFormat={setGeneratedImageFormat}
          generatedImageFormats={generatedImageFormats}
          isGeneratedImageFormatAllowed={isGeneratedImageFormatAllowed}
          formatLockedText={lockedText}
        />
      </div>

      <ImagePreviewModal
        open={previewModal.open}
        onClose={closeImagePreview}
        src={previewModal.src}
        alt={previewModal.alt}
        title={previewModal.title}
      />

      <ExportSizeChangeConfirmModal
        open={Boolean(pendingExportSize)}
        nextLabel={
          photoQualities.find((item) => item.id === pendingExportSize)?.label ||
          pendingExportSize ||
          ''
        }
        onCancel={handleCancelExportSizeChange}
        onConfirm={handleConfirmExportSizeChange}
      />

      <PromptHelperModal
        open={promptHelperOpen}
        onClose={() => setPromptHelperOpen(false)}
        productKey={promptHelperProductKey}
        modeId={promptHelperModeId}
        modeTitle={promptHelperModeTitle}
        maxPhotos={promptHelperMaxPhotos}
        restoreStyle={isRestoreColorizeMode ? restoreStyle : ''}
        pictureStyle={isPhotoStylesMode ? resolvedPictureStyle : ''}
        seedMessage={extraPrompt}
        contextImageUrl={promptHelperContextImageUrl}
        contextImageLabel="Template look"
        seedFiles={promptHelperSeedFiles}
        seedFileLabels={promptHelperSeedLabels}
        onUsePrompt={(nextPrompt) => {
          setExtraPrompt(
            String(nextPrompt || '').trim().slice(0, userPromptMaxLength),
          )
          setPromptHelperOpen(false)
        }}
      />
    </section>
  )
}

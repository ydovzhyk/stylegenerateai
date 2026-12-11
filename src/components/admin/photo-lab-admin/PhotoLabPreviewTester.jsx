'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import Button from '@/components/shared/button/Button'
import Input from '@/components/shared/input/Input'
import Photo from '@/components/shared/photo/Photo'
import Text from '@/components/shared/text/Text'
import ImagePreviewModal from '@/components/shared/image-preview-modal/ImagePreviewModal'
import PromptHelperModal from '@/components/shared/prompt-helper/PromptHelperModal'
import PromptHelperTriggerButton from '@/components/shared/prompt-helper/PromptHelperTriggerButton'
import PhotoLabMaskEditor, {
  PHOTO_LAB_MASK_BRUSH_SIZES,
} from '@/components/admin/photo-lab-admin/PhotoLabMaskEditor'
import PhotoLabMaskToolbar, {
  DEFAULT_MASK_ZOOM_STATE,
} from '@/components/photo-lab/PhotoLabMaskToolbar'
import PictureStyleToolbar from '@/components/photo-lab/PictureStyleToolbar'
import {
  createPhotoLabTemplate,
  generatePhotoLabAdminPreview,
} from '@/store/photo-lab/photo-lab-operations'
import {
  PHOTO_CHECK_FAILED_MESSAGE,
  PHOTO_FLAGGED_MESSAGE,
  imageCheckKey,
  moderateUploadedImage,
} from '@/utils/moderation/moderate-image'
import { PROTOTYPE_MAP } from '@/constants/prototype-source-map'
import {
  DEFAULT_PHOTO_QUALITY,
  PHOTO_QUALITIES,
  getPhotoQuality,
} from '@/constants/photo-quality'
import {
  DEFAULT_RESTORE_STYLE,
  RESTORE_COLORIZE_MODE,
  RESTORE_STYLE_IDS,
  getRestoreStyleMeta,
} from '@/constants/restore-styles'
import {
  DEFAULT_PICTURE_STYLE,
  PHOTO_STYLES_MODE,
} from '@/constants/picture-styles'
import {
  USER_PROMPT_TEXTAREA_INPUT_CLASSNAME,
  USER_PROMPT_TEXTAREA_ROWS,
} from '@/constants/user-prompt'
import {
  DEFAULT_RESTORED_PROTOTYPE_ID,
  RESTORED_PROTOTYPE_SOURCES,
  formatRestoreSourceLabel,
  getRestoredPrototypeSource,
} from '@/constants/restored-prototype-sources'
import {
  DEFAULT_IDENTITY_TRANSFER_PROTOTYPE_ID,
  IDENTITY_TRANSFER_PROTOTYPE_SOURCES,
  formatIdentityTransferSourceLabel,
  getIdentityTransferPrototypeSource,
  getIdentityTransferSubjectGender,
} from '@/constants/identity-transfer-prototype-sources'
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Eraser,
  ImagePlus,
  Loader2,
  Paintbrush,
  Palette,
  PenLine,
  Sparkles,
  UserRound,
  WandSparkles,
} from 'lucide-react'

const ENHANCE_QUALITY_MODE = 'enhance_quality'
const REMOVE_OBJECTS_MODE = 'remove_objects'
const SMART_EDIT_MODE = 'smart_edit'
const FREE_PROMPT_MODE = 'free_prompt'
const IDENTITY_TRANSFER_MODE = 'identity_transfer'
const SMART_EDIT_MAX_REFERENCE_IMAGES = 5
const SMART_EDIT_MAX_TOTAL_IMAGES = 1 + SMART_EDIT_MAX_REFERENCE_IMAGES
const FREE_PROMPT_MAX_REFERENCE_IMAGES = 5
const FREE_PROMPT_MAX_TOTAL_IMAGES = 1 + FREE_PROMPT_MAX_REFERENCE_IMAGES
const IDENTITY_TRANSFER_REQUIRED_IMAGES = 2

const RESTORE_STYLES = RESTORE_STYLE_IDS.map((id) => ({
  id,
  label: getRestoreStyleMeta(id).label,
  description: getRestoreStyleMeta(id).description,
}))

const PHOTO_LAB_TEST_MODES = [
  {
    id: 'professional_portrait',
    title: 'Professional Portrait',
    label: 'LinkedIn / CV',
    icon: BriefcaseBusiness,
  },
  {
    id: 'restore_colorize',
    title: 'Restore & Colorize',
    label: 'Old photo',
    icon: Sparkles,
  },
  {
    id: 'smart_edit',
    title: 'Smart Edit',
    label: 'Prompt edit',
    icon: WandSparkles,
  },
  {
    id: 'free_prompt',
    title: 'Free Prompt',
    label: 'Find yourself',
    icon: PenLine,
  },
  {
    id: 'identity_transfer',
    title: 'Identity Transfer',
    label: 'Same shot, your face',
    icon: UserRound,
  },
  {
    id: 'remove_objects',
    title: 'Remove Objects',
    label: 'Cleanup',
    icon: Eraser,
  },
  {
    id: 'enhance_quality',
    title: 'Enhance Quality',
    label: 'Sharper & clearer',
    icon: ImagePlus,
  },
  {
    id: 'creative_retouch',
    title: 'Creative Retouch',
    label: 'Instagram polish',
    icon: Paintbrush,
  },
  {
    id: 'photo_styles',
    title: 'Photo Styles',
    label: 'Restyle your photo',
    icon: Palette,
  },
]

const RACE_OPTIONS = [
  { value: 'european', label: 'European' },
  { value: 'afro', label: 'Afro' },
  { value: 'arab', label: 'Arabic' },
  { value: 'asian', label: 'Asian' },
]

const PERSON_OPTIONS = [
  { value: 'man', label: 'Man' },
  { value: 'woman', label: 'Woman' },
]

const VIEW_OPTIONS = [
  { value: 'front', label: 'Front' },
  { value: '3q', label: '3/4 view' },
]

function getPrototypeGender({ race, gender }) {
  if (race === 'european') return gender
  return `${race}_${gender === 'man' ? 'male' : 'female'}`
}

function makePreviewSourceKey({ race, gender, view }) {
  if (!race || !gender || !view) return ''

  const prototypeGender = getPrototypeGender({ race, gender })

  return `${prototypeGender}_${view}_color`
}

async function srcToFile(src, filename = 'photo-lab-prototype.png') {
  const response = await fetch(src)

  if (!response.ok) {
    throw new Error('Failed to load prototype image')
  }

  const blob = await response.blob()

  return new File([blob], filename, {
    type: blob.type || 'image/png',
  })
}

export default function PhotoLabPreviewTester() {
  const dispatch = useDispatch()
  const mainInputRef = useRef(null)
  const referenceInputRef = useRef(null)
  const maskEditorRef = useRef(null)

  const [selectedModeId, setSelectedModeId] = useState(
    PHOTO_LAB_TEST_MODES[0].id,
  )
  const [restoreStyle, setRestoreStyle] = useState(DEFAULT_RESTORE_STYLE)
  const [pictureStyle, setPictureStyle] = useState(DEFAULT_PICTURE_STYLE)
  const [photoQuality, setPhotoQuality] = useState(DEFAULT_PHOTO_QUALITY)

  const [race, setRace] = useState('european')
  const [gender, setGender] = useState('man')
  const [view, setView] = useState('front')

  const [mainSourceFile, setMainSourceFile] = useState(null)
  const [referenceSourceFiles, setReferenceSourceFiles] = useState([])
  const [sourceUploadPreviews, setSourceUploadPreviews] = useState([])
  const [activeSourceIndex, setActiveSourceIndex] = useState(0)

  const [additionalPrompt, setAdditionalPrompt] = useState('')
  const [resultPreview, setResultPreview] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [isSavingTemplate, setIsSavingTemplate] = useState(false)
  const [templateTitle, setTemplateTitle] = useState('')
  const [restoredPrototypeId, setRestoredPrototypeId] = useState(
    DEFAULT_RESTORED_PROTOTYPE_ID,
  )
  const [identityTransferPrototypeId, setIdentityTransferPrototypeId] =
    useState(DEFAULT_IDENTITY_TRANSFER_PROTOTYPE_ID)
  const [maskTool, setMaskTool] = useState('brush')
  const [maskPaintActive, setMaskPaintActive] = useState(true)
  const [maskBrushSize, setMaskBrushSize] = useState(
    PHOTO_LAB_MASK_BRUSH_SIZES.small,
  )
  const [hasRemovalMask, setHasRemovalMask] = useState(false)
  const [maskZoomState, setMaskZoomState] = useState(DEFAULT_MASK_ZOOM_STATE)
  const [error, setError] = useState('')
  const [imageChecks, setImageChecks] = useState({})
  const moderationSerialRef = useRef(new Map())
  const [previewModal, setPreviewModal] = useState({
    open: false,
    src: '',
    alt: '',
    title: '',
  })
  const [promptHelperOpen, setPromptHelperOpen] = useState(false)

  const selectedMode = useMemo(() => {
    return (
      PHOTO_LAB_TEST_MODES.find((mode) => mode.id === selectedModeId) ||
      PHOTO_LAB_TEST_MODES[0]
    )
  }, [selectedModeId])

  const isEnhanceQualityMode = selectedModeId === ENHANCE_QUALITY_MODE
  const isRestoreColorizeMode = selectedModeId === RESTORE_COLORIZE_MODE
  const isRemoveObjectsMode = selectedModeId === REMOVE_OBJECTS_MODE
  const isSmartEditMode = selectedModeId === SMART_EDIT_MODE
  const isFreePromptMode = selectedModeId === FREE_PROMPT_MODE
  const isIdentityTransferMode = selectedModeId === IDENTITY_TRANSFER_MODE
  const isPhotoStylesMode = selectedModeId === PHOTO_STYLES_MODE

  const promptHelperMaxPhotos = isIdentityTransferMode
    ? IDENTITY_TRANSFER_REQUIRED_IMAGES
    : isSmartEditMode
      ? SMART_EDIT_MAX_TOTAL_IMAGES
      : isFreePromptMode
        ? FREE_PROMPT_MAX_TOTAL_IMAGES
        : 1
  const promptHelperSeedFiles = (() => {
    if (isSmartEditMode || isFreePromptMode) {
      const files = []
      if (mainSourceFile) files.push(mainSourceFile)
      referenceSourceFiles.forEach((file) => {
        if (file) files.push(file)
      })
      return files.slice(0, promptHelperMaxPhotos)
    }
    if (isIdentityTransferMode) {
      const files = []
      if (mainSourceFile) files.push(mainSourceFile)
      if (referenceSourceFiles[0]) files.push(referenceSourceFiles[0])
      return files.slice(0, promptHelperMaxPhotos)
    }
    return mainSourceFile ? [mainSourceFile] : []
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
  const promptHelperNeedsPhotosFirst = (() => {
    if (isFreePromptMode) return false
    if (isSmartEditMode) {
      return !mainSourceFile || referenceSourceFiles.length === 0
    }
    if (isIdentityTransferMode) {
      return !mainSourceFile || !referenceSourceFiles[0]
    }
    return !mainSourceFile
  })()
  const canUsePrototypeSource =
    !isEnhanceQualityMode &&
    !isRemoveObjectsMode &&
    !isSmartEditMode &&
    !isFreePromptMode
  const requiresUploadedSource =
    isEnhanceQualityMode || isRemoveObjectsMode || isSmartEditMode

  const uploadedFilesForModeration = useMemo(() => {
    const files = []
    if (mainSourceFile) files.push(mainSourceFile)
    referenceSourceFiles.forEach((file) => files.push(file))
    return files
  }, [mainSourceFile, referenceSourceFiles])

  const moderationBlocksGenerate = uploadedFilesForModeration.some(
    (file) => imageChecks[imageCheckKey(file)] !== 'clear',
  )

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
          setError(PHOTO_FLAGGED_MESSAGE)
        }
      })
      .catch(() => {
        if (moderationSerialRef.current.get(key) !== serial) return

        setImageChecks((prev) => ({ ...prev, [key]: 'error' }))
        setError(PHOTO_CHECK_FAILED_MESSAGE)
      })
  }

  const selectedPhotoQuality = useMemo(() => {
    return getPhotoQuality(photoQuality)
  }, [photoQuality])

  const previewSourceKey = useMemo(() => {
    return makePreviewSourceKey({ race, gender, view })
  }, [race, gender, view])

  const prototypeSrc = useMemo(() => {
    if (isRestoreColorizeMode) {
      return getRestoredPrototypeSource(restoredPrototypeId).src
    }

    if (isIdentityTransferMode) {
      return getIdentityTransferPrototypeSource(identityTransferPrototypeId)
        .src
    }

    return PROTOTYPE_MAP[previewSourceKey] || PROTOTYPE_MAP.man_front_color
  }, [
    identityTransferPrototypeId,
    isIdentityTransferMode,
    isRestoreColorizeMode,
    previewSourceKey,
    restoredPrototypeId,
  ])

  const restoreSourceLabel = useMemo(() => {
    if (!isRestoreColorizeMode) return ''

    if (mainSourceFile?.name) {
      return formatRestoreSourceLabel(mainSourceFile.name)
    }

    return getRestoredPrototypeSource(restoredPrototypeId).label
  }, [isRestoreColorizeMode, mainSourceFile, restoredPrototypeId])

  const identityTransferSourceLabel = useMemo(() => {
    if (!isIdentityTransferMode) return ''

    if (mainSourceFile?.name) {
      return formatIdentityTransferSourceLabel(mainSourceFile.name)
    }

    return getIdentityTransferPrototypeSource(identityTransferPrototypeId)
      .label
  }, [identityTransferPrototypeId, isIdentityTransferMode, mainSourceFile])

  const activeSourcePreviewItem = useMemo(() => {
    return sourceUploadPreviews[activeSourceIndex] || null
  }, [activeSourceIndex, sourceUploadPreviews])

  const activeSourcePreview =
    activeSourcePreviewItem?.url || (canUsePrototypeSource ? prototypeSrc : '')
  const isUsingUploadedSource = Boolean(mainSourceFile)
  const hasMultipleSourcePhotos =
    !isEnhanceQualityMode &&
    !isRestoreColorizeMode &&
    !isRemoveObjectsMode &&
    sourceUploadPreviews.length > 1

  useEffect(() => {
    if (
      selectedModeId === ENHANCE_QUALITY_MODE ||
      selectedModeId === RESTORE_COLORIZE_MODE ||
      selectedModeId === REMOVE_OBJECTS_MODE ||
      selectedModeId === SMART_EDIT_MODE ||
      selectedModeId === FREE_PROMPT_MODE ||
      selectedModeId === IDENTITY_TRANSFER_MODE
    ) {
      // Slot roles differ per mode (Detail vs face) - reset supporting uploads.
      setReferenceSourceFiles([])

      if (referenceInputRef.current) {
        referenceInputRef.current.value = ''
      }
    }

    if (
      selectedModeId === SMART_EDIT_MODE ||
      selectedModeId === FREE_PROMPT_MODE
    ) {
      // Match client: uploaded slots only, not prototypes.
      setMainSourceFile(null)
      setResultPreview('')
      setError('')

      if (mainInputRef.current) {
        mainInputRef.current.value = ''
      }
    }

    if (selectedModeId === RESTORE_COLORIZE_MODE) {
      setRestoredPrototypeId(DEFAULT_RESTORED_PROTOTYPE_ID)
    }

    if (selectedModeId === IDENTITY_TRANSFER_MODE) {
      setIdentityTransferPrototypeId(DEFAULT_IDENTITY_TRANSFER_PROTOTYPE_ID)
    }
  }, [selectedModeId])

  useEffect(() => {
    if (isRestoreColorizeMode && restoreSourceLabel) {
      setTemplateTitle(restoreSourceLabel)
      return
    }

    if (isIdentityTransferMode && identityTransferSourceLabel) {
      setTemplateTitle(identityTransferSourceLabel)
    }
  }, [
    identityTransferSourceLabel,
    isIdentityTransferMode,
    isRestoreColorizeMode,
    restoreSourceLabel,
  ])

  useEffect(() => {
    if (!isIdentityTransferMode || mainSourceFile) return

    setGender(
      getIdentityTransferSubjectGender(identityTransferPrototypeId) === 'woman'
        ? 'woman'
        : 'man',
    )
  }, [identityTransferPrototypeId, isIdentityTransferMode, mainSourceFile])

  useEffect(() => {
    if (!mainSourceFile) {
      setMaskZoomState(DEFAULT_MASK_ZOOM_STATE)
    }
  }, [mainSourceFile])

  useEffect(() => {
    setAdditionalPrompt('')
    setResultPreview('')
    setError('')
  }, [selectedMode])

  useEffect(() => {
    if (!mainSourceFile) {
      setSourceUploadPreviews([])
      setActiveSourceIndex(0)
      return
    }

    const previewItems =
      isEnhanceQualityMode || isRestoreColorizeMode || isRemoveObjectsMode
        ? [
            {
              type: 'main',
              label: 'Source photo',
              url: URL.createObjectURL(mainSourceFile),
            },
          ]
        : isIdentityTransferMode
          ? [
              {
                type: 'main',
                label: 'Reference',
                url: URL.createObjectURL(mainSourceFile),
              },
              ...referenceSourceFiles.map((file) => ({
                type: 'reference',
                label: 'Your face',
                url: URL.createObjectURL(file),
              })),
            ]
          : [
              {
                type: 'main',
                label: 'Main photo',
                url: URL.createObjectURL(mainSourceFile),
              },
              ...referenceSourceFiles.map((file, index) => ({
                type: 'reference',
                label:
                  isSmartEditMode || isFreePromptMode
                    ? `Other ${index + 1}`
                    : `Reference ${index + 1}`,
                url: URL.createObjectURL(file),
              })),
            ]

    setSourceUploadPreviews(previewItems)
    setActiveSourceIndex(0)

    return () => {
      previewItems.forEach((item) => URL.revokeObjectURL(item.url))
    }
  }, [
    isEnhanceQualityMode,
    isIdentityTransferMode,
    isRestoreColorizeMode,
    isRemoveObjectsMode,
    isFreePromptMode,
    isSmartEditMode,
    mainSourceFile,
    referenceSourceFiles,
  ])

  const resolveSourceFiles = async () => {
    if (isFreePromptMode) {
      if (!mainSourceFile) return []
      return [mainSourceFile, ...referenceSourceFiles].slice(
        0,
        FREE_PROMPT_MAX_TOTAL_IMAGES,
      )
    }

    if (isEnhanceQualityMode || isRemoveObjectsMode || isSmartEditMode) {
      if (!mainSourceFile) {
        throw new Error(
          isSmartEditMode
            ? 'Upload the Main photo before generating'
            : 'Upload a source photo before generating',
        )
      }

      if (isSmartEditMode) {
        return [mainSourceFile, ...referenceSourceFiles].slice(
          0,
          SMART_EDIT_MAX_TOTAL_IMAGES,
        )
      }

      return [mainSourceFile]
    }

    if (isIdentityTransferMode) {
      const referenceFile = mainSourceFile
        ? mainSourceFile
        : await srcToFile(
            getIdentityTransferPrototypeSource(identityTransferPrototypeId)
              .src,
            `${identityTransferPrototypeId}.png`,
          )

      const faceFile = referenceSourceFiles[0]
        ? referenceSourceFiles[0]
        : await srcToFile(
            PROTOTYPE_MAP[previewSourceKey] || PROTOTYPE_MAP.man_front_color,
            `${previewSourceKey || 'face-prototype'}.png`,
          )

      return [referenceFile, faceFile]
    }

    if (isRestoreColorizeMode) {
      if (mainSourceFile) {
        return [mainSourceFile]
      }

      const restoredSource = getRestoredPrototypeSource(restoredPrototypeId)
      const prototypeFile = await srcToFile(
        restoredSource.src,
        `${restoredSource.id}.png`,
      )

      return [prototypeFile]
    }

    if (mainSourceFile) {
      return [mainSourceFile, ...referenceSourceFiles].slice(
        0,
        SMART_EDIT_MAX_TOTAL_IMAGES,
      )
    }

    const prototypeFile = await srcToFile(
      prototypeSrc,
      `${previewSourceKey || 'prototype'}.png`,
    )

    return [prototypeFile]
  }

  const goToPreviousSourcePhoto = () => {
    setActiveSourceIndex((currentIndex) => {
      if (!sourceUploadPreviews.length) return 0
      return currentIndex === 0
        ? sourceUploadPreviews.length - 1
        : currentIndex - 1
    })
  }

  const goToNextSourcePhoto = () => {
    setActiveSourceIndex((currentIndex) => {
      if (!sourceUploadPreviews.length) return 0
      return currentIndex === sourceUploadPreviews.length - 1
        ? 0
        : currentIndex + 1
    })
  }

  const clearUploadedSources = () => {
    setMainSourceFile(null)
    setReferenceSourceFiles([])
    setHasRemovalMask(false)
    setResultPreview('')
    setError('')
    maskEditorRef.current?.clearMask()

    if (mainInputRef.current) {
      mainInputRef.current.value = ''
    }

    if (referenceInputRef.current) {
      referenceInputRef.current.value = ''
    }
  }

  const openImagePreview = useCallback(({ src, alt, title }) => {
    if (!src) return

    setPreviewModal({
      open: true,
      src,
      alt,
      title,
    })
  }, [])

  const closeImagePreview = useCallback(() => {
    setPreviewModal({
      open: false,
      src: '',
      alt: '',
      title: '',
    })
  }, [])

  const openSourceImagePreview = useCallback(() => {
    if (!activeSourcePreview) return

    const sourceLabel = activeSourcePreviewItem?.label || 'Prototype source'

    openImagePreview({
      src: activeSourcePreview,
      alt: 'Source preview',
      title: `${selectedMode.title} - ${sourceLabel}`,
    })
  }, [
    activeSourcePreview,
    activeSourcePreviewItem?.label,
    openImagePreview,
    selectedMode.title,
  ])

  const openResultImagePreview = useCallback(() => {
    if (!resultPreview) return

    openImagePreview({
      src: resultPreview,
      alt: 'Generated Photo Lab preview',
      title: `${selectedMode.title} - Generated preview`,
    })
  }, [openImagePreview, resultPreview, selectedMode.title])

  const handleGenerate = async () => {
    const normalizedAdditionalPrompt = String(additionalPrompt || '').trim()

    if (requiresUploadedSource && !mainSourceFile) {
      setError('Upload a source photo before generating')
      return
    }

    if (moderationBlocksGenerate) {
      const flagged = uploadedFilesForModeration.some(
        (file) => imageChecks[imageCheckKey(file)] === 'flagged',
      )
      const failed = uploadedFilesForModeration.some(
        (file) => imageChecks[imageCheckKey(file)] === 'error',
      )

      if (flagged) setError(PHOTO_FLAGGED_MESSAGE)
      else if (failed) setError(PHOTO_CHECK_FAILED_MESSAGE)
      return
    }

    if (isRemoveObjectsMode) {
      const maskBlob = await maskEditorRef.current?.exportMask()

      if (!maskBlob && !normalizedAdditionalPrompt) {
        setError(
          'Paint a removal mask, add a user prompt, or both before generating',
        )
        return
      }
    }

    if (isSmartEditMode) {
      if (!referenceSourceFiles.length) {
        setError('Smart Edit requires at least one Other photo')
        return
      }

      if (!normalizedAdditionalPrompt) {
        setError('Smart Edit requires a short user prompt')
        return
      }
    }

    if (isFreePromptMode && !normalizedAdditionalPrompt) {
      setError('Free Prompt requires a user prompt')
      return
    }

    if (
      isIdentityTransferMode &&
      mainSourceFile &&
      !referenceSourceFiles.length
    ) {
      setError('Identity Transfer requires a Face photo')
      return
    }

    setError('')
    setIsGenerating(true)

    try {
      const resolvedSourceFiles = await resolveSourceFiles()

      const formData = new FormData()

      formData.append('mode', selectedMode.id)
      formData.append('photoQuality', selectedPhotoQuality.id)
      formData.append('additionalPrompt', normalizedAdditionalPrompt)

      if (selectedMode.id === RESTORE_COLORIZE_MODE) {
        formData.append('restoreStyle', restoreStyle)
      }

      if (selectedMode.id === PHOTO_STYLES_MODE) {
        formData.append('pictureStyle', pictureStyle)
      }

      resolvedSourceFiles.forEach((file) => {
        formData.append('photos', file)
      })

      if (isRemoveObjectsMode) {
        const maskBlob = await maskEditorRef.current?.exportMask()

        if (maskBlob) {
          formData.append('mask', maskBlob, 'photo-lab-mask.png')
        }
      }

      const data = await dispatch(
        generatePhotoLabAdminPreview(formData),
      ).unwrap()

      setResultPreview(data?.previewUrl || data?.imageUrl || data?.url || '')
    } catch (e) {
      setError(
        e?.data?.message ||
          e?.message ||
          'Failed to generate Photo Lab preview',
      )
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSaveTemplate = async () => {
    const normalizedTitle = String(templateTitle || '').trim()

    if (!resultPreview) {
      setError('Generate preview before saving template')
      return
    }

    if (!normalizedTitle) {
      setError('Template title is required')
      return
    }

    if (!isRestoreColorizeMode && !gender) {
      setError('Select man or woman before saving template')
      return
    }

    if (requiresUploadedSource && !mainSourceFile) {
      setError('Upload a source photo before saving template')
      return
    }

    if (
      (isSmartEditMode || isFreePromptMode) &&
      !String(additionalPrompt || '').trim()
    ) {
      setError(
        isFreePromptMode
          ? 'Free Prompt template requires a user prompt'
          : 'Smart Edit template requires a user prompt',
      )
      return
    }

    setError('')
    setIsSavingTemplate(true)

    try {
      const resolvedSourceFiles = await resolveSourceFiles()

      const formData = new FormData()

      formData.append('mode', selectedMode.id)
      formData.append('title', normalizedTitle)
      formData.append(
        'subjectGender',
        isRestoreColorizeMode
          ? restoreSourceLabel.toLowerCase() === 'lady'
            ? 'woman'
            : 'man'
          : isIdentityTransferMode && !mainSourceFile
            ? getIdentityTransferSubjectGender(identityTransferPrototypeId)
            : gender,
      )
      formData.append('generatedImageUrl', resultPreview)
      if (isSmartEditMode || isFreePromptMode) {
        formData.append('prompt', String(additionalPrompt || '').trim())
      }

      resolvedSourceFiles.forEach((file) => {
        formData.append('photos', file)
      })

      await dispatch(createPhotoLabTemplate(formData)).unwrap()

      setTemplateTitle('')
    } catch (e) {
      setError(
        e?.data?.message || e?.message || 'Failed to save Photo Lab template',
      )
    } finally {
      setIsSavingTemplate(false)
    }
  }

  return (
    <div className="rounded-[24px] border border-white/10 bg-background-soft/70 p-4 sm:p-5 md:p-6">
      <div className="mb-5">
        <Text as="h3" variant="h3" color="white" caseMode="sentence">
          Photo Lab testing workspace
        </Text>

        <Text
          as="p"
          variant="body-sm"
          color="muted"
          caseMode="sentence"
          className="mt-2 max-w-3xl"
        >
          {isEnhanceQualityMode
            ? 'Enhance Quality uses one uploaded source photo. Test export size before saving showcase templates.'
            : isRestoreColorizeMode
              ? 'Restore & Colorize uses one old photo. Pick a restored preset or upload your own source, then test restore type and quality before saving showcase templates.'
              : isSmartEditMode
                ? 'Smart Edit uses a Main photo plus Other photos (up to 5). Describe the change in the user prompt - required, same as the public page.'
                : isIdentityTransferMode
                  ? 'Identity Transfer uses a reference scene plus a face photo. Pick a scene preset and a face prototype, or upload your own photos.'
                  : isRemoveObjectsMode
                    ? 'Remove Objects uses one uploaded photo. Paint a mask, describe what to remove, or both - at least one is required.'
                    : 'This admin workspace is for testing Photo Lab modes before connecting them to the public page. The first uploaded image is always sent as the primary identity source.'}
        </Text>
      </div>

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <Text
              as="p"
              variant="caption"
              color="faint"
              caseMode="sentence"
              className="mb-3 uppercase tracking-[0.18em]"
            >
              Photo Lab mode
            </Text>

            <div className="flex flex-col gap-3">
              {PHOTO_LAB_TEST_MODES.map((mode) => {
                const Icon = mode.icon
                const active = selectedModeId === mode.id

                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSelectedModeId(mode.id)}
                    disabled={isGenerating || isSavingTemplate}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                      active
                        ? 'border-primary/45 bg-primary/15'
                        : 'border-white/10 bg-background-soft/70 hover:border-primary/25'
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-primary-soft">
                      <Icon size={18} />
                    </span>

                    <span>
                      <Text
                        as="span"
                        variant="body-sm"
                        color="white"
                        caseMode="sentence"
                      >
                        {mode.title}
                      </Text>

                      <Text
                        as="span"
                        variant="caption"
                        color="muted"
                        caseMode="sentence"
                        className="mt-0.5 block"
                      >
                        {mode.label}
                      </Text>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {isRestoreColorizeMode ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <Text
                as="p"
                variant="caption"
                color="faint"
                caseMode="sentence"
                className="mb-3 uppercase tracking-[0.18em]"
              >
                Restore type
              </Text>

              <div className="flex flex-col gap-3">
                {RESTORE_STYLES.map((style) => {
                  const active = restoreStyle === style.id

                  return (
                    <label
                      key={style.id}
                      className={`cursor-pointer rounded-2xl border px-4 py-3 transition ${
                        active
                          ? 'border-amber-300/35 bg-amber-300/10'
                          : 'border-white/10 bg-background-soft/70'
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="restoreStyle"
                          value={style.id}
                          checked={active}
                          onChange={() => setRestoreStyle(style.id)}
                          disabled={isGenerating || isSavingTemplate}
                          className="mt-1 h-4 w-4 accent-[var(--primary)]"
                        />

                        <span>
                          <Text
                            as="span"
                            variant="body-sm"
                            color="soft"
                            caseMode="sentence"
                          >
                            {style.label}
                          </Text>

                          <Text
                            as="span"
                            variant="caption"
                            color="muted"
                            caseMode="sentence"
                            className="mt-1 block"
                          >
                            {style.description}
                          </Text>
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ) : null}

          {isPhotoStylesMode ? (
            <PictureStyleToolbar
              pictureStyle={pictureStyle}
              onPictureStyleChange={setPictureStyle}
              disabled={isGenerating || isSavingTemplate}
              showTitle
            />
          ) : null}

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <Text
              as="p"
              variant="caption"
              color="faint"
              caseMode="sentence"
              className="mb-3 uppercase tracking-[0.18em]"
            >
              Export size
            </Text>

            <div className="flex flex-col gap-3">
              {Object.values(PHOTO_QUALITIES).map((quality) => {
                const active = photoQuality === quality.id

                return (
                  <label
                    key={quality.id}
                    className={`cursor-pointer rounded-2xl border px-4 py-3 transition ${
                      active
                        ? 'border-primary/35 bg-primary/10'
                        : 'border-white/10 bg-background-soft/70'
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="photo-quality"
                        value={quality.id}
                        checked={active}
                        onChange={() => setPhotoQuality(quality.id)}
                        disabled={isGenerating || isSavingTemplate}
                        className="mt-1 h-4 w-4 accent-[var(--primary)]"
                      />

                      <span>
                        <Text
                          as="span"
                          variant="body-sm"
                          color="soft"
                          caseMode="sentence"
                        >
                          {quality.label}
                        </Text>

                        <Text
                          as="span"
                          variant="caption"
                          color="muted"
                          caseMode="sentence"
                          className="mt-1 block"
                        >
                          {quality.description}
                        </Text>
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>

            <Text
              as="p"
              variant="caption"
              color="muted"
              caseMode="sentence"
              className="mt-3"
            >
              Active: {selectedPhotoQuality.label} -{' '}
              {selectedPhotoQuality.description}
            </Text>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Text
                  as="h4"
                  variant="caption"
                  caseMode="sentence"
                  className="text-foreground-soft"
                >
                  {isEnhanceQualityMode ||
                  isRestoreColorizeMode ||
                  isRemoveObjectsMode
                    ? 'Source photo'
                    : isSmartEditMode || isFreePromptMode
                      ? 'Main + Other photos'
                      : 'Source images'}
                </Text>
              </div>

              {isSmartEditMode || isFreePromptMode ? (
                <div className="mb-4">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      {
                        key: 'main',
                        label: 'Main photo',
                        countLabel: '',
                        uploaded: Boolean(mainSourceFile),
                        disabled: isGenerating || isSavingTemplate,
                        onClick: () => mainInputRef.current?.click(),
                      },
                      {
                        key: 'details',
                        label: 'Other photos',
                        countLabel:
                          referenceSourceFiles.length > 0
                            ? `${referenceSourceFiles.length}/${isFreePromptMode ? FREE_PROMPT_MAX_REFERENCE_IMAGES : SMART_EDIT_MAX_REFERENCE_IMAGES}`
                            : '',
                        uploaded: referenceSourceFiles.length > 0,
                        disabled:
                          isGenerating ||
                          isSavingTemplate ||
                          !mainSourceFile,
                        onClick: () => referenceInputRef.current?.click(),
                      },
                    ].map((source) => (
                      <Button
                        key={source.key}
                        type="button"
                        variant="secondary"
                        shape="soft"
                        active={source.uploaded}
                        disabled={source.disabled}
                        fullWidth
                        onClick={source.onClick}
                        className="h-auto min-h-10 justify-start gap-1.5 px-2.5 py-1.5 text-left text-[11px] font-medium leading-tight"
                        leftIcon={
                          <span
                            aria-hidden
                            className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                              source.uploaded
                                ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_#12141c]'
                                : 'border-white/40 bg-transparent'
                            }`}
                          />
                        }
                      >
                        <span className="block min-w-0 text-left leading-tight">
                          <span className="block break-words">
                            {source.label}
                          </span>
                          {source.countLabel ? (
                            <span className="block tabular-nums opacity-90">
                              {source.countLabel}
                            </span>
                          ) : null}
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  className={`mb-4 grid gap-3 ${isEnhanceQualityMode || isRestoreColorizeMode || isRemoveObjectsMode ? '' : 'sm:grid-cols-2'}`}
                >
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => mainInputRef.current?.click()}
                    disabled={isGenerating || isSavingTemplate}
                    className="h-auto min-h-10 w-full justify-start px-2.5 py-1.5 text-left text-[11px] font-medium leading-tight"
                  >
                    {isEnhanceQualityMode ||
                    isRestoreColorizeMode ||
                    isRemoveObjectsMode
                      ? 'Upload photo'
                      : isIdentityTransferMode
                        ? 'Upload Reference photo'
                        : 'Upload main photo'}
                  </Button>

                  {!isEnhanceQualityMode &&
                  !isRestoreColorizeMode &&
                  !isRemoveObjectsMode ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => referenceInputRef.current?.click()}
                      disabled={
                        isGenerating ||
                        isSavingTemplate ||
                        (!isIdentityTransferMode && !mainSourceFile)
                      }
                      className="h-auto min-h-10 w-full justify-start px-2.5 py-1.5 text-left text-[11px] font-medium leading-tight"
                    >
                      {isIdentityTransferMode
                        ? 'Upload Photo with your face'
                        : 'Upload references'}
                    </Button>
                  ) : null}
                </div>
              )}

              {!isUsingUploadedSource && canUsePrototypeSource ? (
                <div className="mb-4 rounded-2xl border border-white/10 bg-background-soft/70 p-4">
                  <Text
                    as="p"
                    variant="caption"
                    color="faint"
                    caseMode="sentence"
                    className="mb-3 uppercase tracking-[0.18em]"
                  >
                    Prototype source
                  </Text>

                  {isRestoreColorizeMode ? (
                    <div className="flex flex-col gap-2">
                      {RESTORED_PROTOTYPE_SOURCES.map((source) => {
                        const active = restoredPrototypeId === source.id

                        return (
                          <label
                            key={source.id}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition ${
                              active
                                ? 'border-amber-300/35 bg-amber-300/10'
                                : 'border-white/10 bg-white/[0.03]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="restored-prototype"
                              value={source.id}
                              checked={active}
                              onChange={() => {
                                setRestoredPrototypeId(source.id)
                                setResultPreview('')
                                setError('')
                              }}
                              disabled={isGenerating || isSavingTemplate}
                              className="h-4 w-4 accent-[var(--primary)]"
                            />

                            <Text
                              as="span"
                              variant="caption"
                              color="soft"
                              caseMode="sentence"
                            >
                              {source.label}
                            </Text>
                          </label>
                        )
                      })}
                    </div>
                  ) : (
                    <>
                      {isIdentityTransferMode ? (
                        <div className="mb-4">
                          <Text
                            as="p"
                            variant="caption"
                            color="muted"
                            caseMode="sentence"
                            className="mb-2"
                          >
                            Reference scene
                          </Text>

                          <div className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
                            {IDENTITY_TRANSFER_PROTOTYPE_SOURCES.map(
                              (source) => {
                                const active =
                                  identityTransferPrototypeId === source.id

                                return (
                                  <label
                                    key={source.id}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition ${
                                      active
                                        ? 'border-amber-300/35 bg-amber-300/10'
                                        : 'border-white/10 bg-white/[0.03]'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name="identity-transfer-prototype"
                                      value={source.id}
                                      checked={active}
                                      onChange={() => {
                                        setIdentityTransferPrototypeId(
                                          source.id,
                                        )
                                        setResultPreview('')
                                        setError('')
                                      }}
                                      disabled={
                                        isGenerating || isSavingTemplate
                                      }
                                      className="h-4 w-4 accent-[var(--primary)]"
                                    />

                                    <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                                      <Photo
                                        src={source.src}
                                        alt={source.label}
                                        fill
                                        sizes="40px"
                                      />
                                    </span>

                                    <Text
                                      as="span"
                                      variant="caption"
                                      color="soft"
                                      caseMode="sentence"
                                    >
                                      {source.label}
                                    </Text>
                                  </label>
                                )
                              },
                            )}
                          </div>

                          <Text
                            as="p"
                            variant="caption"
                            color="muted"
                            caseMode="sentence"
                            className="mb-2 mt-4"
                          >
                            Face identity
                          </Text>
                        </div>
                      ) : null}

                      <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <Text
                          as="p"
                          variant="caption"
                          color="muted"
                          caseMode="sentence"
                          className="mb-2"
                        >
                          Race
                        </Text>

                        <div className="flex flex-col gap-2">
                          {RACE_OPTIONS.map((option) => (
                            <label
                              key={option.value}
                              className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                            >
                              <input
                                type="radio"
                                name="photo-lab-race"
                                value={option.value}
                                checked={race === option.value}
                                onChange={() => {
                                  setRace(option.value)
                                  setResultPreview('')
                                  setError('')
                                }}
                                disabled={isGenerating || isSavingTemplate}
                                className="h-4 w-4 accent-[var(--primary)]"
                              />

                              <Text
                                as="span"
                                variant="caption"
                                color="soft"
                                caseMode="sentence"
                              >
                                {option.label}
                              </Text>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Text
                          as="p"
                          variant="caption"
                          color="muted"
                          caseMode="sentence"
                          className="mb-2"
                        >
                          Person
                        </Text>

                        <div className="flex flex-col gap-2">
                          {PERSON_OPTIONS.map((option) => (
                            <label
                              key={option.value}
                              className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                            >
                              <input
                                type="radio"
                                name="photo-lab-person"
                                value={option.value}
                                checked={gender === option.value}
                                onChange={() => {
                                  setGender(option.value)
                                  setResultPreview('')
                                  setError('')
                                }}
                                disabled={isGenerating || isSavingTemplate}
                                className="h-4 w-4 accent-[var(--primary)]"
                              />

                              <Text
                                as="span"
                                variant="caption"
                                color="soft"
                                caseMode="sentence"
                              >
                                {option.label}
                              </Text>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Text
                          as="p"
                          variant="caption"
                          color="muted"
                          caseMode="sentence"
                          className="mb-2"
                        >
                          View
                        </Text>

                        <div className="flex flex-col gap-2">
                          {VIEW_OPTIONS.map((option) => (
                            <label
                              key={option.value}
                              className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                            >
                              <input
                                type="radio"
                                name="photo-lab-view"
                                value={option.value}
                                checked={view === option.value}
                                onChange={() => {
                                  setView(option.value)
                                  setResultPreview('')
                                  setError('')
                                }}
                                disabled={isGenerating || isSavingTemplate}
                                className="h-4 w-4 accent-[var(--primary)]"
                              />

                              <Text
                                as="span"
                                variant="caption"
                                color="soft"
                                caseMode="sentence"
                              >
                                {option.label}
                              </Text>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                    </>
                  )}

                  <Text
                    as="p"
                    variant="caption"
                    color="muted"
                    caseMode="sentence"
                    className="mt-3"
                  >
                    {isRestoreColorizeMode
                      ? `Active prototype: ${restoreSourceLabel}`
                      : isIdentityTransferMode
                        ? `Active: ${identityTransferSourceLabel} · face ${previewSourceKey}`
                        : `Active prototype: ${previewSourceKey}`}
                  </Text>
                </div>
              ) : isUsingUploadedSource ? (
                <div className="mb-4 rounded-2xl border border-primary/15 bg-primary/5 p-4">
                  <Text
                    as="p"
                    variant="body-sm"
                    color="soft"
                    caseMode="sentence"
                  >
                    {isEnhanceQualityMode
                      ? 'This photo will be cleaned up and used as the before image when saving a showcase template.'
                      : isRestoreColorizeMode
                        ? 'This uploaded old photo will be restored and used as the before image when saving a showcase template.'
                        : isRemoveObjectsMode
                          ? 'Paint over the object or distraction you want removed. The red overlay is only a guide; the server receives a precise PNG mask. You can also skip the mask and describe what to remove in the prompt below.'
                          : isSmartEditMode
                            ? 'Showcase saves Main + Other 1-5 on the before card as a stack, the user prompt for View prompt, and the generated result as after.'
                            : isFreePromptMode
                              ? 'Showcase saves optional Main + Other photos, the user prompt for View prompt, and the generated result as after. No-photo Free Prompt templates are allowed.'
                            : isIdentityTransferMode
                              ? 'Showcase template will save three images: Reference (before), Photo with your face (inset), and the generated result (after).'
                              : 'Main photo is sent first and used as the primary identity source. Reference photos are sent after it as supporting identity sources.'}
                  </Text>

                  <Text
                    as="p"
                    variant="caption"
                    color="muted"
                    caseMode="sentence"
                    className="mt-2"
                  >
                    {isEnhanceQualityMode ||
                    isRestoreColorizeMode ||
                    isRemoveObjectsMode
                      ? `Selected: ${mainSourceFile?.name || 'Not selected'}`
                      : isSmartEditMode || isFreePromptMode
                        ? `Main: ${mainSourceFile?.name || 'Not selected'} · Other: ${referenceSourceFiles.length} / ${isFreePromptMode ? FREE_PROMPT_MAX_REFERENCE_IMAGES : SMART_EDIT_MAX_REFERENCE_IMAGES}`
                        : `Main: ${mainSourceFile?.name || 'Not selected'} · References: ${referenceSourceFiles.length} / ${SMART_EDIT_MAX_REFERENCE_IMAGES}`}
                  </Text>

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={clearUploadedSources}
                    disabled={isGenerating || isSavingTemplate}
                    className="mt-3 w-auto"
                  >
                    {isEnhanceQualityMode ||
                    isRestoreColorizeMode ||
                    isRemoveObjectsMode ||
                    isSmartEditMode
                      ? 'Remove photo'
                      : 'Use prototype instead'}
                  </Button>
                </div>
              ) : null}

              {isRemoveObjectsMode && mainSourceFile ? (
                <PhotoLabMaskToolbar
                  className="mb-4"
                  maskEditorRef={maskEditorRef}
                  maskTool={maskTool}
                  onMaskToolChange={setMaskTool}
                  maskPaintActive={maskPaintActive}
                  onMaskPaintActiveChange={setMaskPaintActive}
                  maskBrushSize={maskBrushSize}
                  onMaskBrushSizeChange={setMaskBrushSize}
                  maskZoomState={maskZoomState}
                  disabled={isGenerating || isSavingTemplate}
                  onClearMask={() => {
                    setHasRemovalMask(false)
                    setResultPreview('')
                    setError('')
                  }}
                />
              ) : null}

              {isRemoveObjectsMode ? (
                <PhotoLabMaskEditor
                  key={
                    mainSourceFile
                      ? `${mainSourceFile.name}-${mainSourceFile.lastModified}-${mainSourceFile.size}`
                      : 'no-file'
                  }
                  ref={maskEditorRef}
                  imageFile={mainSourceFile}
                  brushSize={maskBrushSize}
                  tool={maskTool}
                  paintActive={maskPaintActive}
                  onPanModeEnter={() => setMaskPaintActive(false)}
                  onFitView={() => setMaskPaintActive(true)}
                  onZoomChange={setMaskZoomState}
                  disabled={isGenerating || isSavingTemplate}
                  onHasMaskChange={setHasRemovalMask}
                />
              ) : (
              <div className="relative flex min-h-[420px] cursor-zoom-in items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-white/15 bg-background-soft/70 p-2 text-center">
                {activeSourcePreview ? (
                  <>
                    <button
                      type="button"
                      onClick={openSourceImagePreview}
                      aria-label="Open source preview"
                      className="absolute inset-0 z-[1] cursor-zoom-in"
                    />

                    <div className="relative z-0 mx-auto h-[520px] w-full">
                      <Photo
                        src={activeSourcePreview}
                        alt="Source preview"
                        fill
                        sizes="(max-width: 1024px) 90vw, 640px"
                        className="rounded-[18px] object-contain"
                      />
                    </div>

                    {activeSourcePreviewItem ? (
                      <span className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
                        {activeSourcePreviewItem.label}
                      </span>
                    ) : isIdentityTransferMode ? (
                      <span className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
                        {identityTransferSourceLabel}
                      </span>
                    ) : isRestoreColorizeMode ? (
                      <span className="pointer-events-none absolute left-4 top-4 z-[2] rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
                        {restoreSourceLabel}
                      </span>
                    ) : null}

                    {hasMultipleSourcePhotos ? (
                      <>
                        <button
                          type="button"
                          onClick={goToPreviousSourcePhoto}
                          disabled={isGenerating || isSavingTemplate}
                          className="absolute left-4 top-1/2 z-[2] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur transition hover:border-primary/40 hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label="Previous source photo"
                        >
                          <ChevronLeft size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={goToNextSourcePhoto}
                          disabled={isGenerating || isSavingTemplate}
                          className="absolute right-4 top-1/2 z-[2] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white backdrop-blur transition hover:border-primary/40 hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                          aria-label="Next source photo"
                        >
                          <ChevronRight size={18} />
                        </button>

                        <span className="pointer-events-none absolute bottom-4 left-1/2 z-[2] -translate-x-1/2 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs text-white backdrop-blur">
                          {activeSourceIndex + 1} /{' '}
                          {sourceUploadPreviews.length}
                        </span>
                      </>
                    ) : null}
                  </>
                ) : (
                  <div className="max-w-sm px-4">
                    <Text
                      as="p"
                      variant="body"
                      color="white"
                      caseMode="sentence"
                    >
                      {isEnhanceQualityMode
                        ? 'Upload a source photo'
                        : isRestoreColorizeMode
                          ? 'Pick a restored preset or upload a photo'
                          : isSmartEditMode
                            ? 'Upload Main photo'
                            : isIdentityTransferMode
                              ? 'Pick a scene preset or upload Reference + face'
                              : 'Upload main source photo'}
                    </Text>

                    <Text
                      as="p"
                      variant="body-sm"
                      color="muted"
                      caseMode="sentence"
                      className="mt-2"
                    >
                      {isEnhanceQualityMode
                        ? 'Upload one dark, blurry, noisy, compressed, or hazy photo to test clarity cleanup.'
                        : isRestoreColorizeMode
                          ? 'Use one old photo for restore testing. Preset restored photos are selected above by default.'
                          : isSmartEditMode
                            ? 'Use the buttons above - Main photo first, then Other photos (up to 5).'
                            : isIdentityTransferMode
                              ? 'Image 1 = Reference scene. Image 2 = Face identity. Preset scenes are selected above by default.'
                              : 'The main photo will always be sent first. You can add up to five supporting reference photos after it.'}
                    </Text>
                  </div>
                )}
              </div>
              )}

              <input
                ref={mainInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = Array.from(e.target.files || [])[0] || null
                  setMainSourceFile(file)
                  // Smart Edit keeps Detail slots when Main is replaced (same as client).
                  if (!isSmartEditMode) {
                    setReferenceSourceFiles([])
                    if (referenceInputRef.current) {
                      referenceInputRef.current.value = ''
                    }
                  }
                  setHasRemovalMask(false)
                  setMaskPaintActive(true)
                  setMaskTool('brush')
                  setResultPreview('')
                  setError('')
                  if (file) queueImageModeration(file)
                  e.target.value = ''
                }}
              />

              <input
                ref={referenceInputRef}
                type="file"
                accept="image/*"
                multiple={!isIdentityTransferMode}
                className="hidden"
                onChange={(e) => {
                  const maxFiles = isIdentityTransferMode
                    ? 1
                    : SMART_EDIT_MAX_REFERENCE_IMAGES
                  const files = Array.from(e.target.files || []).slice(
                    0,
                    maxFiles,
                  )
                  setReferenceSourceFiles(files)
                  setResultPreview('')
                  setError('')
                  files.forEach((file) => queueImageModeration(file))
                  e.target.value = ''
                }}
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <Text
                  as="h4"
                  variant="caption"
                  caseMode="sentence"
                  className="text-foreground-soft"
                >
                  Generated preview
                </Text>

                {resultPreview ? (
                  <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs text-primary-soft">
                    Ready
                  </span>
                ) : null}
              </div>

              <div className="flex min-h-[420px] items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-white/15 bg-background-soft/70 p-2 text-center">
                {isGenerating ? (
                  <div>
                    <Loader2 className="mx-auto mb-4 animate-spin text-primary-soft" />
                    <Text
                      as="p"
                      variant="body"
                      color="white"
                      caseMode="sentence"
                    >
                      Generating preview...
                    </Text>
                  </div>
                ) : resultPreview ? (
                  <div className="relative flex w-full cursor-zoom-in items-center justify-center">
                    <button
                      type="button"
                      onClick={openResultImagePreview}
                      aria-label="Open generated preview"
                      className="absolute inset-0 z-[1] cursor-zoom-in"
                    />

                    <div className="relative z-0 mx-auto h-[520px] w-full">
                      <Photo
                        src={resultPreview}
                        alt="Generated Photo Lab preview"
                        fill
                        sizes="(max-width: 1024px) 90vw, 640px"
                        className="rounded-[18px] object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="max-w-sm px-4">
                    <Text
                      as="p"
                      variant="body"
                      color="white"
                      caseMode="sentence"
                    >
                      No result yet
                    </Text>

                    <Text
                      as="p"
                      variant="body-sm"
                      color="muted"
                      caseMode="sentence"
                      className="mt-2"
                    >
                      Upload a source image, adjust settings, and run a test
                      generation.
                    </Text>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <Text
                as="p"
                className="text-sm font-medium text-white"
                caseMode="sentence"
              >
                User prompt
              </Text>
              <PromptHelperTriggerButton
                disabled={isGenerating || isSavingTemplate}
                needsPhotosFirst={promptHelperNeedsPhotosFirst}
                onClick={() => setPromptHelperOpen(true)}
              />
            </div>
            <Input
              id="photo-lab-additional-prompt"
              as="textarea"
              rows={USER_PROMPT_TEXTAREA_ROWS}
              autoGrow
              inputClassName={USER_PROMPT_TEXTAREA_INPUT_CLASSNAME}
              placeholder={
                isEnhanceQualityMode
                  ? 'Example: Clearer background details, less noise in shadows.'
                  : isRemoveObjectsMode
                    ? "Example: Remove the seagulls near the man's feet."
                    : isSmartEditMode
                      ? 'Example: Dress the woman in the orange hooded puffer jacket from the reference. Fit it naturally to her body. Keep the result photorealistic.'
                      : isFreePromptMode
                        ? 'Example: A cinematic portrait of a woman in a red coat under neon rain, shallow depth of field, photorealistic.'
                      : isIdentityTransferMode
                        ? 'Example: Keep my hairstyle. Or: Keep my hairstyle and add red lipstick.'
                        : 'Example: Soft smile, light blazer, natural office background.'
              }
              hint={
                isRemoveObjectsMode
                  ? 'Paint a mask, enter a prompt, or both. Required if no mask is painted.'
                  : isSmartEditMode || isFreePromptMode
                    ? ''
                    : isIdentityTransferMode
                      ? 'Optional. Default hairstyle is from Reference; write “Keep my hairstyle” to use the face photo. Other edits can be added in the same prompt.'
                      : 'Optional. This will be combined with the server-side Photo Lab prompt.'
              }
              caseMode="sentence"
              value={additionalPrompt}
              onChange={(e) => setAdditionalPrompt(e.target.value)}
              disabled={isGenerating || isSavingTemplate}
              helpClassName={
                isSmartEditMode || isFreePromptMode ? 'hidden' : undefined
              }
            />

            <div className="mt-4">
              <Input
                id="photo-lab-template-title"
                label="Template title"
                placeholder={
                  isRestoreColorizeMode ? 'Kyiv' : 'Professional LinkedIn portrait'
                }
                caseMode="sentence"
                value={templateTitle}
                onChange={(e) => setTemplateTitle(e.target.value)}
                disabled={isGenerating || isSavingTemplate}
              />
            </div>

            <div className="mt-4 grid gap-3 rounded-2xl border border-white/10 bg-background-soft/70 p-4 sm:grid-cols-2">
              <div>
                <Text
                  as="p"
                  variant="caption"
                  color="muted"
                  caseMode="sentence"
                >
                  Mode
                </Text>
                <Text
                  as="p"
                  variant="body-sm"
                  color="white"
                  caseMode="sentence"
                  className="mt-1"
                >
                  {selectedMode.title}
                </Text>
              </div>

              <div>
                <Text
                  as="p"
                  variant="caption"
                  color="muted"
                  caseMode="sentence"
                  className="mb-2"
                >
                  Subject
                </Text>

                {isRestoreColorizeMode ||
                (isIdentityTransferMode && !mainSourceFile) ? (
                  <>
                    <Text
                      as="p"
                      variant="body-sm"
                      color="white"
                      caseMode="sentence"
                    >
                      {(isRestoreColorizeMode
                        ? restoreSourceLabel
                        : identityTransferSourceLabel) || 'Not selected'}
                    </Text>

                    <Text
                      as="p"
                      variant="caption"
                      color="muted"
                      caseMode="sentence"
                      className="mt-1"
                    >
                      Filled automatically from the active source photo.
                    </Text>
                  </>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {PERSON_OPTIONS.map((option) => (
                      <label
                        key={`template-${option.value}`}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
                      >
                        <input
                          type="radio"
                          name="photo-lab-template-subject"
                          value={option.value}
                          checked={gender === option.value}
                          onChange={() => setGender(option.value)}
                          disabled={isGenerating || isSavingTemplate}
                          className="h-4 w-4 accent-[var(--primary)]"
                        />

                        <Text
                          as="span"
                          variant="caption"
                          color="soft"
                          caseMode="sentence"
                        >
                          {option.label}
                        </Text>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={handleGenerate}
                loading={isGenerating}
                disabled={
                  isGenerating ||
                  isSavingTemplate ||
                  moderationBlocksGenerate ||
                  (requiresUploadedSource && !mainSourceFile) ||
                  (isRemoveObjectsMode &&
                    !hasRemovalMask &&
                    !String(additionalPrompt || '').trim()) ||
                  (isSmartEditMode &&
                    (!referenceSourceFiles.length ||
                      !String(additionalPrompt || '').trim())) ||
                  (isFreePromptMode &&
                    !String(additionalPrompt || '').trim()) ||
                  (isIdentityTransferMode &&
                    mainSourceFile &&
                    !referenceSourceFiles.length)
                }
                fullWidth
                className="w-auto"
              >
                {resultPreview
                  ? 'Regenerate test preview'
                  : 'Generate test preview'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={handleSaveTemplate}
                loading={isSavingTemplate}
                disabled={isGenerating || isSavingTemplate || !resultPreview}
                fullWidth
                className="w-auto"
              >
                Save as template
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setResultPreview('')
                  setError('')
                }}
                disabled={isGenerating || isSavingTemplate || !resultPreview}
                fullWidth
                className="w-auto"
              >
                Clear result
              </Button>
            </div>

            {error ? (
              <div className="mt-3 min-h-5 text-xs leading-5 text-danger">
                {error}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <ImagePreviewModal
        open={previewModal.open}
        onClose={closeImagePreview}
        src={previewModal.src}
        alt={previewModal.alt}
        title={previewModal.title}
      />

      <PromptHelperModal
        open={promptHelperOpen}
        onClose={() => setPromptHelperOpen(false)}
        productKey="photo_lab"
        modeId={selectedMode.id}
        modeTitle={selectedMode.title}
        maxPhotos={promptHelperMaxPhotos}
        seedMessage={additionalPrompt}
        seedFiles={promptHelperSeedFiles}
        seedFileLabels={promptHelperSeedLabels}
        onUsePrompt={(nextPrompt) => {
          setAdditionalPrompt(String(nextPrompt || '').trim())
          setPromptHelperOpen(false)
        }}
      />
    </div>
  )
}

'use client'

import clsx from 'clsx'
import { Sparkles } from 'lucide-react'
import Button from '@/components/shared/button/Button'
import { HoverTip } from '@/components/shared/tooltip/Tooltip'
import { PROMPT_HELPER_PHOTOS_FIRST_HINT } from '@/constants/prompt-helper'

/**
 * Shared Help with prompt control.
 * When needsPhotosFirst, button is disabled and shows the universal tip.
 */
export default function PromptHelperTriggerButton({
  disabled = false,
  needsPhotosFirst = false,
  onClick,
  className = 'shrink-0 gap-1.5',
}) {
  const isLocked = disabled || needsPhotosFirst

  const helperButton = (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={isLocked}
      onClick={onClick}
      className={clsx(
        !isLocked && 'prompt-helper-btn-shine',
        'border-white/18 bg-white/[0.07] text-white/90',
        'hover:border-white/35 hover:bg-white/[0.11] hover:text-white',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]',
        className,
      )}
      leftIcon={<Sparkles size={14} className="text-slate-100/90" />}
    >
      Help with prompt
    </Button>
  )

  if (!needsPhotosFirst) return helperButton

  return (
    <HoverTip
      text={PROMPT_HELPER_PHOTOS_FIRST_HINT}
      placement="bottom"
      align="end"
      widthClassName="w-[260px]"
    >
      <span className="inline-flex">{helperButton}</span>
    </HoverTip>
  )
}

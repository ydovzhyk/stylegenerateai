'use client'

import clsx from 'clsx'
import { Info } from 'lucide-react'
import Tooltip, { HoverTip } from '@/components/shared/tooltip/Tooltip'

export { HoverTip, Tooltip }

/** Shared Info icon + tooltip used across Imagine, Photo Lab, and action cards. */
export default function InfoHint({
  text,
  label = 'More info',
  align = 'center',
  placement = 'top',
  widthClassName = 'w-[210px]',
  textAlign = 'left',
  translate = true,
  className = '',
  // Kept for call-site compatibility; tip text color is fixed (turquoise).
  tone: _tone = 'accent',
}) {
  return (
    <Tooltip
      text={text}
      align={align}
      placement={placement}
      widthClassName={widthClassName}
      textAlign={textAlign}
      translate={translate}
      className={clsx(
        'inline-flex cursor-pointer text-foreground-muted transition-colors hover:text-secondary',
        className,
      )}
    >
      <Info size={14} aria-label={label} />
    </Tooltip>
  )
}

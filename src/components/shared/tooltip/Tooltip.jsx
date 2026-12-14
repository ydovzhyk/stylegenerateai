'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { useTranslate } from '@/utils/translate/translate'

/** Above workspace chrome; matches Select menuPortal (20000). */
const TIP_Z_INDEX = 20000
const TIP_GAP_PX = 12
const VIEWPORT_PAD_PX = 8

/** Brand turquoise - same tip text color everywhere. */
const TIP_TEXT_CLASS = 'text-secondary'

function computeTipBox(
  anchorRect,
  tipSize,
  { align = 'center', placement = 'top' },
) {
  const width = tipSize?.width || 210
  const height = tipSize?.height || 48

  let top =
    placement === 'bottom'
      ? anchorRect.bottom + TIP_GAP_PX
      : anchorRect.top - TIP_GAP_PX - height

  let left
  if (align === 'start') {
    left = anchorRect.left
  } else if (align === 'end') {
    left = anchorRect.right - width
  } else {
    left = anchorRect.left + anchorRect.width / 2 - width / 2
  }

  const maxLeft = Math.max(
    VIEWPORT_PAD_PX,
    window.innerWidth - width - VIEWPORT_PAD_PX,
  )
  const maxTop = Math.max(
    VIEWPORT_PAD_PX,
    window.innerHeight - height - VIEWPORT_PAD_PX,
  )

  left = Math.min(Math.max(VIEWPORT_PAD_PX, left), maxLeft)
  top = Math.min(Math.max(VIEWPORT_PAD_PX, top), maxTop)

  return { top, left }
}

function PortalTipBubble({
  anchorRef,
  open,
  align = 'center',
  placement = 'top',
  widthClassName = 'w-[210px]',
  textAlign = 'left',
  children,
}) {
  const tipRef = useRef(null)
  const [style, setStyle] = useState(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current
    if (!anchor || typeof window === 'undefined') return

    const tipSize = tipRef.current
      ? {
          width: tipRef.current.offsetWidth,
          height: tipRef.current.offsetHeight,
        }
      : null

    setStyle(
      computeTipBox(anchor.getBoundingClientRect(), tipSize, {
        align,
        placement,
      }),
    )
  }, [align, anchorRef, placement])

  useLayoutEffect(() => {
    if (!open) {
      setStyle(null)
      return undefined
    }

    updatePosition()
    const raf = window.requestAnimationFrame(updatePosition)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  if (!mounted || !open) return null

  return createPortal(
    <span
      ref={tipRef}
      role="tooltip"
      className={clsx(
        'pointer-events-none fixed rounded-2xl border border-white/10 bg-[#151821] px-3 py-2 text-xs leading-relaxed shadow-2xl shadow-black/30',
        TIP_TEXT_CLASS,
        widthClassName,
        textAlign === 'center' ? 'text-center' : 'text-left',
      )}
      style={{
        top: style?.top ?? 0,
        left: style?.left ?? 0,
        visibility: style ? 'visible' : 'hidden',
        zIndex: TIP_Z_INDEX,
      }}
    >
      {children}
    </span>,
    document.body,
  )
}

/**
 * Shared hover / focus tooltip used across the app.
 * Tip always portals to document.body so overflow parents cannot clip it.
 */
export default function Tooltip({
  text,
  children,
  align = 'center',
  placement = 'top',
  widthClassName = 'w-[210px]',
  textAlign = 'left',
  showOnFocus = false,
  translate = true,
  className = '',
}) {
  const translatedText = useTranslate(text, { caseMode: 'sentence' })
  const content = translate ? translatedText : text
  const anchorRef = useRef(null)
  const [open, setOpen] = useState(false)

  if (!content) return children || null

  const fillWidth = /\bw-full\b/.test(className || '')

  return (
    <span className={className || undefined}>
      <span
        ref={anchorRef}
        className={clsx(
          'relative',
          fillWidth ? 'flex w-full' : 'inline-flex',
        )}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocusCapture={
          showOnFocus
            ? () => {
                setOpen(true)
              }
            : undefined
        }
        onBlurCapture={
          showOnFocus
            ? (event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setOpen(false)
                }
              }
            : undefined
        }
      >
        {children}
        <PortalTipBubble
          anchorRef={anchorRef}
          open={open}
          align={align}
          placement={placement}
          widthClassName={widthClassName}
          textAlign={textAlign}
        >
          {content}
        </PortalTipBubble>
      </span>
    </span>
  )
}

/** @deprecated Prefer `Tooltip` - kept for existing imports. */
export const HoverTip = Tooltip

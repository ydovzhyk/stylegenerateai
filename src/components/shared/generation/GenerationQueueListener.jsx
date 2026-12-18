'use client'

import { useEffect, useRef } from 'react'
import { toast } from 'react-toastify'

/**
 * Listens for generation-queue CustomEvents from the job poller and surfaces
 * a calm toast when the user is waiting in line (server at capacity).
 */
export default function GenerationQueueListener() {
  const lastKeyRef = useRef('')

  useEffect(() => {
    function onQueue(event) {
      const detail = event?.detail || {}
      const message = String(detail.queueMessage || '').trim()
      if (!message) return

      const key = `${detail.jobId || ''}:${detail.queuePosition || 0}:${message}`
      if (key === lastKeyRef.current) return
      lastKeyRef.current = key

      toast.info(message, {
        toastId: `generation-queue-${detail.jobId || 'job'}`,
        autoClose: 5000,
      })
    }

    window.addEventListener('generation-queue', onQueue)
    return () => window.removeEventListener('generation-queue', onQueue)
  }, [])

  return null
}

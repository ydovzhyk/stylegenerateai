'use client'

import { useCallback, useEffect, useState } from 'react'
import Button from '@/components/shared/button/Button'
import Text from '@/components/shared/text/Text'
import { axiosGetGenerationLoad } from '@/services/api/generation-load'

const REFRESH_MS = 4000

function MetricCard({ label, value, hint, alert = false }) {
  return (
    <div
      className={`rounded-2xl border px-4 py-3 ${
        alert
          ? 'border-amber-400/40 bg-amber-400/10'
          : 'border-white/10 bg-black/25'
      }`}
    >
      <Text
        as="p"
        variant="caption"
        color="faint"
        className="mb-1 uppercase tracking-[0.18em]"
      >
        {label}
      </Text>
      <Text as="p" variant="h3" color="white" className="tabular-nums">
        {value}
      </Text>
      {hint ? (
        <Text as="p" variant="caption" color="muted" className="mt-1">
          {hint}
        </Text>
      ) : null}
    </div>
  )
}

function formatTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString()
}

function formatShortTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatAvg(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return '—'
  return n < 10 ? n.toFixed(1) : String(Math.round(n))
}

export default function GenerationLoadPanel() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const load = useCallback(async () => {
    try {
      const next = await axiosGetGenerationLoad()
      setData(next)
      setError('')
    } catch (err) {
      setError(
        String(
          err?.response?.data?.message ||
            err?.message ||
            'Failed to load generation metrics',
        ),
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!autoRefresh) return undefined
    const timer = setInterval(() => {
      void load()
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [autoRefresh, load])

  const caps = data?.caps || {}
  const counters = data?.counters || {}
  const memory = data?.memory || {}
  const redis = data?.redis || {}
  const history = data?.history || null
  const lastHour = history?.windows?.lastHour || null
  const last24h = history?.windows?.last24h || null
  const recentMinutes = Array.isArray(history?.recentMinutes)
    ? history.recentMinutes
    : []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" onClick={() => void load()} loading={loading}>
          Refresh now
        </Button>
        <Button
          size="sm"
          variant={autoRefresh ? 'secondary' : 'ghost'}
          onClick={() => setAutoRefresh((v) => !v)}
        >
          Auto-refresh {autoRefresh ? 'on' : 'off'}
        </Button>
        <Text as="p" variant="caption" color="muted">
          Live every {REFRESH_MS / 1000}s · history sample every{' '}
          {(history?.sampleIntervalMs || 5000) / 1000}s · keep{' '}
          {history?.retentionDays ?? 30}d
        </Text>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3">
          <Text as="p" variant="body" color="white">
            {error}
          </Text>
        </div>
      ) : null}

      {data?.queueAlert ? (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3">
          <Text as="p" variant="body" color="white">
            Queue alert: {data.queued} jobs waiting (alert from{' '}
            {caps.queueAlertDepth ?? '—'}).
          </Text>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active now"
          value={data?.activeGenerations ?? '—'}
          hint={`Image ${data?.processingImage ?? 0} · Video ${data?.processingVideo ?? 0}`}
          alert={Boolean(data?.queueAlert)}
        />
        <MetricCard
          label="Queued now"
          value={data?.queued ?? '—'}
          hint={`Max depth ${caps.maxQueueDepth ?? '—'}`}
          alert={Boolean(data?.queueAlert)}
        />
        <MetricCard
          label="Peak last hour"
          value={lastHour ? lastHour.activePeak : '—'}
          hint={
            lastHour
              ? `Avg ${formatAvg(lastHour.activeAvg)} · queue peak ${lastHour.queuedPeak}`
              : 'Collecting history…'
          }
        />
        <MetricCard
          label="Peak last 24h"
          value={last24h ? last24h.activePeak : '—'}
          hint={
            last24h
              ? `Avg ${formatAvg(last24h.activeAvg)} · alert mins ${last24h.queueAlertMinutes}`
              : 'Collecting history…'
          }
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
          <Text
            as="h2"
            variant="h3"
            color="white"
            caseMode="sentence"
            className="mb-3"
          >
            Last hour
          </Text>
          <div className="grid gap-2">
            <Text as="p" variant="body" color="muted">
              Avg concurrent: {formatAvg(lastHour?.activeAvg)}
            </Text>
            <Text as="p" variant="body" color="muted">
              Peak concurrent: {lastHour?.activePeak ?? '—'}
            </Text>
            <Text as="p" variant="body" color="muted">
              Avg queued: {formatAvg(lastHour?.queuedAvg)}
            </Text>
            <Text as="p" variant="body" color="muted">
              Peak queued: {lastHour?.queuedPeak ?? '—'}
            </Text>
            <Text as="p" variant="body" color="muted">
              Minutes sampled: {lastHour?.sampleMinutes ?? 0}
            </Text>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
          <Text
            as="h2"
            variant="h3"
            color="white"
            caseMode="sentence"
            className="mb-3"
          >
            Last 24 hours
          </Text>
          <div className="grid gap-2">
            <Text as="p" variant="body" color="muted">
              Avg concurrent: {formatAvg(last24h?.activeAvg)}
            </Text>
            <Text as="p" variant="body" color="muted">
              Peak concurrent: {last24h?.activePeak ?? '—'}
            </Text>
            <Text as="p" variant="body" color="muted">
              Avg queued: {formatAvg(last24h?.queuedAvg)}
            </Text>
            <Text as="p" variant="body" color="muted">
              Peak queued: {last24h?.queuedPeak ?? '—'}
            </Text>
            <Text as="p" variant="body" color="muted">
              Queue-alert minutes: {last24h?.queueAlertMinutes ?? 0}
            </Text>
            <Text as="p" variant="body" color="muted">
              Memory RSS peak: {last24h?.memoryRssPeakMb ?? '—'} MB
            </Text>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
        <Text
          as="h2"
          variant="h3"
          color="white"
          caseMode="sentence"
          className="mb-2"
        >
          Recent minute history
        </Text>
        <Text as="p" variant="caption" color="muted" className="mb-3">
          Stored in Mongo (survives restart). Come back later — you do not need
          to watch this page live.
        </Text>

        {recentMinutes.length === 0 ? (
          <Text as="p" variant="body" color="muted">
            No samples yet. After ~1 minute of server uptime the first row
            appears.
          </Text>
        ) : (
          <div className="max-h-72 overflow-auto overscroll-contain">
            <table className="min-w-full text-left text-sm text-white/80">
              <thead className="sticky top-0 z-10 bg-[#0b0b0f] text-xs uppercase tracking-wide text-white/45">
                <tr>
                  <th className="px-2 py-2 font-medium">Minute</th>
                  <th className="px-2 py-2 font-medium">Avg active</th>
                  <th className="px-2 py-2 font-medium">Peak active</th>
                  <th className="px-2 py-2 font-medium">Peak queued</th>
                  <th className="px-2 py-2 font-medium">RSS peak</th>
                  <th className="px-2 py-2 font-medium">Alerts</th>
                </tr>
              </thead>
              <tbody>
                {[...recentMinutes].reverse().map((row) => (
                  <tr
                    key={String(row.bucketAt)}
                    className="border-t border-white/8"
                  >
                    <td className="px-2 py-2 whitespace-nowrap">
                      {formatShortTime(row.bucketAt)}
                    </td>
                    <td className="px-2 py-2 tabular-nums">
                      {formatAvg(row.activeAvg)}
                    </td>
                    <td className="px-2 py-2 tabular-nums">{row.activePeak}</td>
                    <td className="px-2 py-2 tabular-nums">{row.queuedPeak}</td>
                    <td className="px-2 py-2 tabular-nums">
                      {row.memoryRssPeakMb} MB
                    </td>
                    <td className="px-2 py-2 tabular-nums">
                      {row.queueAlertHits}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCard
          label="Memory RSS now"
          value={memory.rssMb != null ? `${memory.rssMb} MB` : '—'}
          hint={
            memory.heapUsedMb != null
              ? `Heap ${memory.heapUsedMb}/${memory.heapTotalMb} MB`
              : undefined
          }
        />
        <MetricCard
          label="Runtime"
          value={data?.role || '—'}
          hint={
            redis.configured
              ? redis.enabled
                ? 'Redis connected'
                : `Redis configured (${redis.lastError || 'not ready'})`
              : 'Redis not configured'
          }
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
        <Text
          as="h2"
          variant="h3"
          color="white"
          caseMode="sentence"
          className="mb-3"
        >
          Caps
        </Text>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Text as="p" variant="body" color="muted">
            Concurrent image: {caps.maxConcurrentImage ?? '—'}
          </Text>
          <Text as="p" variant="body" color="muted">
            Concurrent video: {caps.maxConcurrentVideo ?? '—'}
          </Text>
          <Text as="p" variant="body" color="muted">
            Per user / visitor: {caps.maxPerActor ?? '—'}
          </Text>
          <Text as="p" variant="body" color="muted">
            Max queue depth: {caps.maxQueueDepth ?? '—'}
          </Text>
          <Text as="p" variant="body" color="muted">
            Queue alert at: {caps.queueAlertDepth ?? '—'}
          </Text>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4">
        <Text
          as="h2"
          variant="h3"
          color="white"
          caseMode="sentence"
          className="mb-3"
        >
          Counters (since process start)
        </Text>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <Text as="p" variant="body" color="muted">
            Accepted: {counters.accepted ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Started: {counters.started ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Completed: {counters.completed ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Failed: {counters.failed ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Rejected queue full: {counters.rejectedQueueFull ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Rejected per-user: {counters.rejectedPerActor ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Provider timeouts: {counters.providerTimeouts ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Provider errors: {counters.providerErrors ?? 0}
          </Text>
          <Text as="p" variant="body" color="muted">
            Queue alerts: {counters.queueAlerts ?? 0}
          </Text>
        </div>
        <Text as="p" variant="caption" color="faint" className="mt-3">
          Live updated {formatTime(data?.time)} · process started{' '}
          {formatTime(counters.startedAt)}
        </Text>
      </div>
    </div>
  )
}

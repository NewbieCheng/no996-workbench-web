/**
 * Map the official execution bridge snapshot into the small, honest step
 * projection shown by ProcessPanel. Only observed fields survive; absent or
 * malformed snapshots map to null, and no stage list is invented here.
 */
import type { ScriptRunSnapshotView, ScriptRunStepView } from './types.ts'

const RUN_PHASE_LABELS: Readonly<Record<string, string>> = {
  idle: '空闲',
  running: '执行中',
  processing: '等待官方返回',
  completed: '已完成',
  failed: '失败',
  cancelled: '已取消',
}

const STEP_SOURCE_LABELS: Readonly<Record<string, string>> = {
  bridge: '页面执行桥',
  prompt: '官方受理',
  wait: '官方等待',
  events: '官方事件',
  verify: '结果校验',
}

export function scriptRunPhaseLabel(phase: string | null | undefined): string {
  if (!phase) return '未知状态'
  return RUN_PHASE_LABELS[phase] ?? '未知状态'
}

export function scriptRunStepSourceLabel(source: string | null | undefined): string {
  if (!source) return '未知来源'
  if (source.startsWith('session/')) {
    return STEP_SOURCE_LABELS[source.slice('session/'.length)] ?? '未知来源'
  }
  return STEP_SOURCE_LABELS[source] ?? '未知来源'
}

function textOf(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function mapStep(raw: unknown): ScriptRunStepView | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const id = textOf(record.id, 120)
  const message = textOf(record.message, 240)
  if (!id || !message) return null
  return {
    id,
    message,
    phase: textOf(record.phase, 32) ?? '',
    at: finiteNumber(record.at),
    source: textOf(record.source, 48) ?? '',
    seq: finiteNumber(record.seq),
  }
}

export function readScriptRunSnapshot(raw: unknown): ScriptRunSnapshotView | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const rawSteps = Array.isArray(record.steps) ? record.steps : null
  const phase = textOf(record.phase, 32)
  if (!phase && !rawSteps) return null
  const seen = new Set<string>()
  const steps: ScriptRunStepView[] = []
  for (const entry of rawSteps ?? []) {
    const step = mapStep(entry)
    if (!step || seen.has(step.id)) continue
    seen.add(step.id)
    steps.push(step)
  }
  return {
    phase,
    message: textOf(record.message, 240) ?? '',
    startedAt: finiteNumber(record.startedAt),
    finishedAt: finiteNumber(record.finishedAt),
    steps,
  }
}

export function formatRunStepClock(at: number | null): string {
  if (at === null || !Number.isFinite(at)) return ''
  return new Date(at).toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

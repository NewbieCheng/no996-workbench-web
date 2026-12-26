/**
 * Pure batch orchestration for `moments:day`. The action only produces one
 * post per call, so the page calls it once per version. Successes are kept
 * even when a later version fails or the user cancels; failures are reported
 * per version so they can be retried individually. No React/DOM/host access.
 */
import type { StudioExecutionOutcome } from '../../types.ts'
import type { MomentVariant } from './options.ts'

export interface MomentDaySuccess {
  readonly kind: MomentVariant
  readonly body: string
  readonly date: string
  readonly topic: string
  readonly outcome: Pick<StudioExecutionOutcome, 'receiptId' | 'sessionId' | 'turn' | 'seq'>
}

export interface MomentDayFailure {
  readonly kind: MomentVariant
  readonly message: string
}

export interface RunMomentDayBatchResult {
  readonly successes: readonly MomentDaySuccess[]
  readonly failures: readonly MomentDayFailure[]
  readonly cancelled: boolean
}

export interface RunMomentDayBatchInput {
  readonly kinds: readonly MomentVariant[]
  readonly run: (kind: MomentVariant) => Promise<MomentDaySuccess>
  readonly isCancelled?: () => boolean
}

export async function runMomentDayBatch(input: RunMomentDayBatchInput): Promise<RunMomentDayBatchResult> {
  const successes: MomentDaySuccess[] = []
  const failures: MomentDayFailure[] = []
  let cancelled = false
  for (const kind of input.kinds) {
    if (input.isCancelled?.()) {
      cancelled = true
      break
    }
    try {
      const success = await input.run(kind)
      successes.push(success)
    } catch (error) {
      if (input.isCancelled?.() || (error instanceof Error && error.message === '__cancelled__')) {
        cancelled = true
        break
      }
      failures.push({ kind, message: error instanceof Error ? error.message : '执行失败' })
    }
    if (input.isCancelled?.()) {
      cancelled = true
      break
    }
  }
  return { successes, failures, cancelled }
}

/** Parse one verified `moments:day` outcome; rejects missing/truncated/other-date output. */
export function parseMomentDayOutcome(
  outcome: Pick<StudioExecutionOutcome, 'items' | 'itemsTruncated'>,
  expectedDate: string,
): { readonly body: string; readonly date: string; readonly topic: string } {
  if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整的朋友圈候选')
  const parsed = JSON.parse(outcome.items[0]?.text ?? '') as { date?: unknown; topic?: unknown; body?: unknown }
  const body = typeof parsed.body === 'string' ? parsed.body.trim().slice(0, 5000) : ''
  const date = typeof parsed.date === 'string' ? parsed.date : ''
  const topic = typeof parsed.topic === 'string' ? parsed.topic.trim().slice(0, 500) : ''
  if (!body || date !== expectedDate) throw Error('候选内容不完整')
  return { body, date, topic }
}

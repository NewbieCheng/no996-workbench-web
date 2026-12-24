/**
 * 视觉四页执行适配：文字方案生成、局部改写、取消与候选采用标记。
 *
 * 仅通过官方 execution 适配器与 submitStudioAction 执行；附件与图片回执
 * 不在此伪造，结果仅为可编辑文字候选。
 */
import { useCallback, useRef, useState } from 'react'
import { submitStudioAction } from '../../../studio-action.ts'
import { visualFields } from '../../../../../../../../shared/studio-domains/visual.ts'
import type { StudioContext } from '../../../types.ts'
import type { VisualPageId } from '../../../pages/visual-model.ts'
import { candidateDisplayLabel, fieldValues } from '../model.ts'
import { IDLE_RESULT, IDLE_REWRITE, type ExecResultState, type RewriteRunState, type VisualCandidateField, type VisualInput, type VisualRunPhase } from '../config.ts'

export function useVisualExecution(pageId: VisualPageId, formFingerprint: string, context?: StudioContext) {
  const [result, setResult] = useState<ExecResultState>(IDLE_RESULT)
  const [rewrite, setRewrite] = useState<RewriteRunState>(IDLE_REWRITE)
  const abortRef = useRef<AbortController | null>(null)
  const runningRef = useRef(false)
  const resultRef = useRef(result)
  resultRef.current = result
  const status = context?.execution?.status()
  const connected = status?.state === 'ready'
  const busy = result.phase === 'running' || rewrite.phase === 'running'

  const cancel = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const setCandidate = useCallback((key: string, value: string) => {
    setResult((prev) => {
      if (prev.phase !== 'done') return prev
      return {
        ...prev,
        adopted: false,
        edited: true,
        candidates: prev.candidates.map((field) => (field.key === key ? { ...field, value } : field)),
      }
    })
  }, [])

  const markAdopted = useCallback((fingerprint: string) => {
    setResult((prev) => (prev.phase === 'done' ? { ...prev, adopted: true, formFingerprint:fingerprint } : prev))
  }, [])

  const run = useCallback(async (
    input: VisualInput,
    options?: { readonly existingScreens?: number },
  ): Promise<{ readonly phase: VisualRunPhase; readonly message: string } | null> => {
    if (runningRef.current) return null
    setRewrite(IDLE_REWRITE)
    const previous = resultRef.current
    const incomplete = (state: ExecResultState) => setResult(previous.phase === 'done'
      ? { ...previous, message: `${state.message} 下方保留的是上一次成功的候选。` }
      : state)
    const adapter = context?.execution
    if (!adapter) {
      const message = '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    }
    const adapterStatus = adapter.status()
    if (adapterStatus.state !== 'ready') {
      const message = adapterStatus.reason || '当前空间尚未配置可用模型，无法提交。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    }
    runningRef.current = true
    const controller = new AbortController()
    abortRef.current = controller
    setResult({ ...IDLE_RESULT, phase: 'running', message: '正在通过当前空间官方会话执行，请稍候…' })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        const message = '已取消本次执行；输入、未采用结果与手写草稿均保留。'
        incomplete({ ...IDLE_RESULT, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      if (!outcome || typeof outcome !== 'object') {
        const message = '执行适配器未返回有效结果，原稿未改变。'
        incomplete({ ...IDLE_RESULT, phase: 'error', message })
        return { phase: 'error', message }
      }
      const rawStatus = typeof outcome.status === 'string' ? outcome.status : ''
      const receiptId = typeof outcome.receiptId === 'string' ? outcome.receiptId : ''
      const sessionId = typeof outcome.sessionId === 'string' ? outcome.sessionId : ''
      const meta = {
        receiptId,
        sessionId,
        ...(typeof outcome.turn === 'number' && Number.isFinite(outcome.turn) ? { turn: outcome.turn } : {}),
        ...(typeof outcome.seq === 'number' && Number.isFinite(outcome.seq) ? { seq: outcome.seq } : {}),
      }
      if (rawStatus === 'completed') {
        const fields = visualFields(pageId, options?.existingScreens)
        const values = fieldValues(outcome,fields.map(f=>f[2]))
        const candidates = fields.map(([key,label,maxLength,multiline],index)=>({
          key,label:`${label}（可编辑）`,maxLength,multiline,value:values[index],hint:'留空则保持原内容不变',
        }))
        const message = '官方会话已完成；结果仅为文字方案，请确认后采用到创作。'
        setResult({
          ...IDLE_RESULT,
          ...meta,
          phase: 'done',
          message,
          candidates,
          lastMode: 'generate',
          formFingerprint,
        })
        return { phase: 'done', message }
      }
      if (rawStatus === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消本次执行；输入与草稿已保留。'
        incomplete({ ...IDLE_RESULT, ...meta, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      if (rawStatus === 'failed' || rawStatus === 'rejected') {
        const message = outcome.error || outcome.message || '执行未成功，请稍后重试。'
        incomplete({ ...IDLE_RESULT, ...meta, phase: 'error', message })
        return { phase: 'error', message }
      }
      const pendingMessage = outcome.message || outcome.error
        || (rawStatus === 'accepted' || rawStatus === 'processing' || rawStatus === 'input-required'
          ? '官方任务尚未完成回填，请稍候或在右侧官方会话中确认。'
          : '官方执行尚未完成回填，请查看右侧官方会话。')
      incomplete({ ...IDLE_RESULT, ...meta, phase: 'pending', message: pendingMessage })
      return { phase: 'pending', message: pendingMessage }
    } catch (error) {
      if (controller.signal.aborted) {
        const message = '已取消本次执行；输入、未采用结果与手写草稿均保留。'
        incomplete({ ...IDLE_RESULT, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      const message = error instanceof Error && error.message ? error.message : '执行失败，请稍后重试。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      runningRef.current = false
    }
  }, [context, pageId, formFingerprint])

  const runRewrite = useCallback(async (
    input: VisualInput,
    target: VisualCandidateField,
  ): Promise<{ readonly phase: VisualRunPhase; readonly message: string } | null> => {
    if (runningRef.current) return null
    if (resultRef.current.phase !== 'done') {
      const message = '只有已完成的结果才能局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    const adapter = context?.execution
    if (!adapter) {
      const message = '当前宿主未提供 AI 执行入口，无法局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    const adapterStatus = adapter.status()
    if (adapterStatus.state !== 'ready') {
      const message = adapterStatus.reason || '当前空间尚未配置可用模型，无法局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    runningRef.current = true
    const controller = new AbortController()
    abortRef.current = controller
    const label = candidateDisplayLabel(target.label)
    setRewrite({
      ...IDLE_REWRITE,
      phase: 'running',
      targetKey: target.key,
      targetLabel: label,
      message: `正在局部改写「${label}」…`,
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        const message = '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      if (!outcome || typeof outcome !== 'object') {
        const message = '执行适配器未返回有效结果，原有候选结果保持不变。'
        setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
        return { phase: 'error', message }
      }
      const rawStatus = typeof outcome.status === 'string' ? outcome.status : ''
      const receiptId = typeof outcome.receiptId === 'string' ? outcome.receiptId : ''
      const sessionId = typeof outcome.sessionId === 'string' ? outcome.sessionId : ''
      const runMeta = {
        receiptId,
        sessionId,
        ...(typeof outcome.turn === 'number' && Number.isFinite(outcome.turn) ? { turn: outcome.turn } : {}),
        ...(typeof outcome.seq === 'number' && Number.isFinite(outcome.seq) ? { seq: outcome.seq } : {}),
      }
      if (rawStatus === 'completed') {
        const [nextValue] = fieldValues(outcome,[target.maxLength])
        const message = `已完成局部改写「${label}」，仅更新该项；请确认后采用到创作。`
        setResult((prev) => {
          if (prev.phase !== 'done') return prev
          const hasTarget = prev.candidates.some((field) => field.key === target.key && field.value === target.value)
          if (!hasTarget) return prev
          const { turn: _oldTurn, seq: _oldSeq, ...withoutOldRun } = prev
          return {
            ...withoutOldRun,
            ...runMeta,
            phase: 'done',
            candidates: prev.candidates.map((field) => (
              field.key === target.key
                ? { ...field, value: nextValue }
                : field
            )),
            adopted: false,
            lastMode: 'rewrite',
            rewriteTargetKey: target.key,
            rewriteTargetLabel: label,
            message,
          }
        })
        setRewrite(IDLE_REWRITE)
        return { phase: 'done', message }
      }
      if (rawStatus === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      if (rawStatus === 'failed' || rawStatus === 'rejected') {
        const message = outcome.error || outcome.message || '局部改写未成功，请稍后重试。'
        setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
        return { phase: 'error', message }
      }
      const pendingMessage = outcome.message || outcome.error
        || (rawStatus === 'accepted' || rawStatus === 'processing' || rawStatus === 'input-required'
          ? '官方任务尚未完成回填，请稍候或在右侧官方会话中确认。'
          : '官方执行尚未完成回填，请查看右侧官方会话。')
      setRewrite({
        ...IDLE_REWRITE,
        phase: 'pending',
        targetKey: target.key,
        targetLabel: label,
        message: pendingMessage,
        receiptId,
        sessionId,
      })
      return { phase: 'pending', message: pendingMessage }
    } catch (error) {
      if (controller.signal.aborted) {
        const message = '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      const message = error instanceof Error && error.message ? error.message : '局部改写失败，请稍后重试。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
      return { phase: 'error', message }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      runningRef.current = false
    }
  }, [context, pageId])

  return { connected, status, result, rewrite, busy, run, runRewrite, cancel, setCandidate, markAdopted, setResult }
}

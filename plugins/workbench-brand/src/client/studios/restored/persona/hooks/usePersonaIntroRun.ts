/**
 * `persona:intro` execution only. A completed response is decoded and handed
 * to the candidate queue; this hook never writes the draft or a history
 * version. Cancel/switch/unmount makes late results ineligible.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { submitStudioAction } from '../../../studio-action.ts'
import type {
  StudioActions,
  StudioContext,
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioReference,
} from '../../../types.ts'
import { studioWorkKey, studioWorkKeyString } from '../../shared/candidate/model.ts'
import { notify } from '../../shared/restored.tsx'
import { formatRef, profilePairs } from '../draft.ts'
import {
  buildIntroEvidence,
  decodeIntroOutcome,
  resolveIntroSources,
} from '../intro.ts'
import type { PersonaAiState, PersonaProfile } from '../types.ts'

export interface PersonaIntroCompleted {
  readonly outcome: StudioExecutionOutcome
  /** Decoded values in the fixed 12-field order. */
  readonly values: readonly string[]
  /** Evidence-based source labels for the same order. */
  readonly sources: readonly string[]
  readonly workKey: string
  /** Friendly fallback token when the host returned no receipt/session fact. */
  readonly requestToken: string
  readonly startProfile: PersonaProfile
  readonly startRevisions: ReadonlyMap<string, number>
}

export interface UsePersonaIntroRunArgs {
  readonly context?: StudioContext
  readonly actions: StudioActions | undefined
  readonly mountedRef: { readonly current: boolean }
  readonly introText: string
  readonly draftRef: { readonly current: PersonaProfile }
  readonly confirmedRef: { readonly current: readonly boolean[] }
  readonly revisionsRef: { readonly current: ReadonlyMap<string, number> }
  readonly personaRef: StudioReference | null
  readonly productRef: StudioReference | null
  readonly materials: readonly StudioReference[]
  readonly materialIds: readonly string[]
  /** Non-empty while a selected reference is unavailable; blocks before submit. */
  readonly referenceBlockedMessage: string
  readonly onCompleted: (input: PersonaIntroCompleted) => {
    readonly queued: number
    readonly message: string
  }
  /** Records an official Session from this page after a real completed run. */
  readonly onVerifiedSession?: (sessionId: string) => void
}

export function usePersonaIntroRun(args: UsePersonaIntroRunArgs) {
  const {
    context, actions, mountedRef, introText, draftRef, confirmedRef, revisionsRef,
    personaRef, productRef, materials, materialIds, referenceBlockedMessage,
    onCompleted, onVerifiedSession,
  } = args
  const [aiState, setAiState] = useState<PersonaAiState>('idle')
  const [aiMessage, setAiMessage] = useState('')
  const aiStateRef = useRef<PersonaAiState>(aiState)
  aiStateRef.current = aiState
  const abortRef = useRef<AbortController | null>(null)
  const runSeqRef = useRef(0)
  const requestSeqRef = useRef(0)

  /** Invalidate the in-flight run (switch/new draft/unmount); late results are dropped. */
  const invalidateIntroRun = useCallback((): void => {
    runSeqRef.current += 1
    abortRef.current?.abort()
    abortRef.current = null
  }, [])

  useEffect(() => () => {
    runSeqRef.current += 1
    abortRef.current?.abort()
  }, [])

  const isBusy = useCallback((): boolean => {
    const state = aiStateRef.current
    return state === 'running' || state === 'pending'
  }, [])

  const runIntroSkill = useCallback(async (): Promise<void> => {
    const intro = introText.trim()
    if (!intro) {
      setAiMessage('请先介绍自己。')
      return
    }
    if (aiStateRef.current === 'running') return
    const adapter = context?.execution
    const adapterStatus = adapter?.status()
    if (!adapter || adapterStatus?.state !== 'ready') {
      const message = adapterStatus?.reason
        || '当前宿主未提供可用的 AI 执行入口；可手动填写右侧人设档案。'
      setAiMessage(message)
      notify(actions, message, 'warning')
      return
    }
    if (referenceBlockedMessage) {
      setAiMessage(referenceBlockedMessage)
      notify(actions, referenceBlockedMessage, 'warning')
      return
    }
    const draft = draftRef.current
    const platform = draft.platforms.trim() || context?.prefill?.platform || '通用'
    const filledProfile = Object.fromEntries(
      profilePairs(draft).filter(([, value]) => value.trim()).map(([label, value]) => [label, value.trim()]),
    )
    const params: Record<string, string> = {
      conversation: JSON.stringify([{ role: 'user', text: intro }]),
      profile: JSON.stringify(filledProfile),
      guidance: '根据用户的一句话自我介绍补全 12 项人设字段；未提及的字段明确写「待补充：还缺什么」，不要编造资历、案例、数字或客户评价。',
    }
    const executionForm: StudioFormState = {
      topic: intro.slice(0, 200),
      productRefId: productRef?.id ?? '',
      productText: productRef ? formatRef(productRef) : '',
      personaRefId: personaRef?.id ?? '',
      personaText: personaRef ? formatRef(personaRef) : '',
      goal: '一句话生成人设卡',
      platform,
      params,
    }
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    const input: StudioExecutionInput = {
      pageId: 'persona',
      actionId: 'persona:intro',
      methodId: 'persona-intro',
      mode: 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: personaRef ?? null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal: 'intro-persona',
      goalLabel: '一句话生成人设卡',
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    const runId = ++runSeqRef.current
    const controller = new AbortController()
    abortRef.current = controller
    const requestToken = `request-${++requestSeqRef.current}`
    const workKey = studioWorkKeyString(studioWorkKey(context, 'persona', 'persona:current'))
    const startProfile = draft
    const startConfirmed = [...confirmedRef.current]
    const startRevisions = new Map(revisionsRef.current)
    const materialEvidence = selectedMaterials
      .map((ref) => (typeof ref.content === 'string' ? ref.content : ''))
      .filter((text) => text.trim().length > 0)
    setAiState('running')
    setAiMessage('正在通过「persona:intro」根据你的一句话生成字段候选…')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      // Cancelled, unmounted or superseded runs must never reach the new draft.
      if (runId !== runSeqRef.current || !mountedRef.current) return
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次生成；当前草稿保持不变。')
        return
      }
      if (outcome.status === 'cancelled') {
        setAiState('cancelled')
        setAiMessage(outcome.message || outcome.error || '已取消本次生成；当前草稿保持不变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `生成人设卡失败：${outcome.error || outcome.message || '请查看官方会话。'}`
          : (outcome.message || outcome.error || '官方会话仍在处理中；当前草稿未被修改。')
        setAiState(failed ? 'error' : 'pending')
        setAiMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      if (outcome.sessionId) onVerifiedSession?.(outcome.sessionId)
      // Domain validation already decoded items into 12 ordered texts; only an
      // empty items list falls back to the legacy JSON text shape.
      const decoded = decodeIntroOutcome(outcome)
      if (!decoded.ok) {
        setAiState('error')
        setAiMessage(decoded.error)
        notify(actions, decoded.error, 'error')
        return
      }
      const evidence = buildIntroEvidence(intro, startProfile, startConfirmed, materialEvidence)
      const sources = resolveIntroSources(decoded.values, evidence)
      const completion = onCompleted({
        outcome,
        values: decoded.values,
        sources,
        workKey,
        requestToken,
        startProfile,
        startRevisions,
      })
      setAiState('completed')
      setAiMessage(completion.message)
      notify(actions, completion.message, 'info')
    } catch (error) {
      if (runId !== runSeqRef.current || !mountedRef.current) return
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次生成；当前草稿保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setAiState('error')
        setAiMessage(`生成失败：${message}。当前草稿未改变。`)
        notify(actions, `生成失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }, [
    actions, confirmedRef, context, draftRef, introText, materialIds, materials,
    mountedRef, onCompleted, onVerifiedSession, personaRef, productRef,
    referenceBlockedMessage, revisionsRef,
  ])

  return {
    aiState,
    aiMessage,
    setAiState,
    setAiMessage,
    runIntroSkill,
    invalidateIntroRun,
    isBusy,
  }
}

/**
 * Product-facing artwork stage for a verified native right-sidebar tab.
 *
 * Every visible fact comes from the validated tab binding, live tab info and
 * an explicitly registered read-only snapshot. When no snapshot exists the
 * stage says so and never renders placeholder or generated prose as artwork.
 */
import { useEffect, useReducer, useRef, useState } from 'react'
import { Banner, Button, Chip, EmptyState } from '../../../../../shared/workbench-ui/client/ui.tsx'
import type {
  NativeWorkspaceDegradedContext,
  NativeWorkspaceRenderContext,
} from './render-types.ts'
import {
  nativeArtifactContentRegistry,
  type NativeArtifactBlock,
  type NativeArtifactContentResolution,
} from './artifact-content.ts'
import type { WorkTabBinding } from './contract.ts'

type StageAction = 'continue' | 'return'

type ActionOutcome =
  | { readonly kind: 'idle' }
  | { readonly kind: 'pending'; readonly action: StageAction }
  | { readonly kind: 'success'; readonly action: StageAction; readonly message: string }
  | { readonly kind: 'error'; readonly action: StageAction; readonly message: string }

type ChipTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger'

/** Re-render on controller notifications (for example when live `tabInfo` is observed). */
function useControllerUpdates(controller: NativeWorkspaceRenderContext['controller']): void {
  const [, forceUpdate] = useReducer((value: number) => value + 1, 0)
  useEffect(() => {
    if (!controller || typeof controller.subscribe !== 'function') return undefined
    const unsubscribe = controller.subscribe(() => forceUpdate())
    return typeof unsubscribe === 'function' ? unsubscribe : undefined
  }, [controller])
}

function readVerification(
  controller: NativeWorkspaceRenderContext['controller'],
  binding: WorkTabBinding,
): { readonly label: string; readonly tone: ChipTone; readonly status: string } {
  if (controller.isDisposed()) return { label: '适配器已释放', tone: 'neutral', status: 'disposed' }
  try {
    const verification = controller.getTabVerification(binding)
    if (verification.status === 'confirmed' && verification.verified) {
      return { label: '绑定已核验', tone: 'ok', status: 'confirmed' }
    }
    if (verification.status === 'stale') return { label: '绑定已变化', tone: 'warn', status: 'stale' }
    if (verification.status === 'closed') return { label: '页签已关闭', tone: 'warn', status: 'closed' }
    return { label: '待核验', tone: 'neutral', status: 'pending' }
  } catch {
    return { label: '核验状态不可读', tone: 'warn', status: 'unknown' }
  }
}

function readContent(
  registry: NativeWorkspaceRenderContext['contentRegistry'],
  binding: WorkTabBinding,
): NativeArtifactContentResolution {
  try {
    return (registry ?? nativeArtifactContentRegistry).resolve(binding)
  } catch {
    return { status: 'error', message: '读取内容来源时出错，未显示任何正文。' }
  }
}

function contentBadge(content: NativeArtifactContentResolution): { readonly label: string; readonly tone: ChipTone } {
  if (content.status === 'ready') return { label: '只读正文', tone: 'ok' }
  if (content.status === 'stale') return { label: '快照已过期', tone: 'warn' }
  if (content.status === 'error') return { label: '读取失败', tone: 'danger' }
  return { label: '无正文快照', tone: 'neutral' }
}

function ArtifactBlocks({ blocks }: { readonly blocks: readonly NativeArtifactBlock[] }) {
  return (
    <div className="no996-artifact__content" data-no996-artifact-content="ready">
      {blocks.map((block, index) => {
        const key = `${block.type}-${block.id ?? index}`
        if (block.type === 'heading') {
          return <h2 key={key} className="no996-artifact__heading">{block.text}</h2>
        }
        if (block.type === 'quote') {
          return <blockquote key={key} className="no996-artifact__quote">{block.text}</blockquote>
        }
        if (block.type === 'list') {
          return (
            <ul key={key} className="no996-artifact__list">
              {block.items.map((item, itemIndex) => <li key={`${key}-${itemIndex}`}>{item}</li>)}
            </ul>
          )
        }
        return <p key={key} className="no996-artifact__paragraph">{block.text}</p>
      })}
    </div>
  )
}

function ArtifactContent({ content }: { readonly content: NativeArtifactContentResolution }) {
  if (content.status === 'ready') {
    const { snapshot, sourceLabel } = content
    return (
      <div className="no996-artifact__readable" data-no996-artifact-source={content.sourceId}>
        <div className="no996-artifact__source">
          <span>{snapshot.kindLabel ?? '作品内容'}</span>
          <span className="no996-artifact__dot" aria-hidden="true">·</span>
          <span>{sourceLabel}</span>
        </div>
        {snapshot.summary ? <p className="no996-artifact__summary">{snapshot.summary}</p> : null}
        <ArtifactBlocks blocks={snapshot.blocks} />
      </div>
    )
  }
  if (content.status === 'stale') {
    return (
      <Banner tone="warn" role="status" data-no996-artifact-stale="true">
        {content.message}
      </Banner>
    )
  }
  if (content.status === 'error') {
    return (
      <Banner tone="error" role="alert" data-no996-artifact-error="true">
        {content.message} 可稍后重试，或回到原对话从作品页重新打开。
      </Banner>
    )
  }
  return (
    <div className="no996-artifact__empty" data-no996-artifact-empty="true">
      <EmptyState
        compact
        title="当前页没有可读正文"
        hint="需从作品页保存后打开：这一版还没有接入可读的内容快照，或作品尚未保存。请回到作品页保存这一版，再重新打开作品。"
      />
      <p className="no996-artifact__hint">
        {content.reason === 'no-provider'
          ? '尚未注册只读内容来源。'
          : '已注册的内容来源没有返回这一修订的快照。'}
      </p>
    </div>
  )
}

/** Safe empty state for a tab whose live params or session could not be verified. */
export function NativeArtifactDegradedStage(props: NativeWorkspaceDegradedContext) {
  return (
    <section
      className="no996-artifact no996-artifact--degraded wb-ui"
      aria-label="作品页"
      data-no996-artifact-stage="degraded"
      data-no996-workspace-degraded={props.reason}
    >
      <header className="no996-artifact__header">
        <div className="no996-artifact__heading">
          <span className="no996-artifact__eyebrow">作品 · 原生右栏</span>
          <h1 className="no996-artifact__title">作品页暂不可用</h1>
        </div>
        <div className="no996-artifact__badges">
          <Chip tone="warn">已安全降级</Chip>
        </div>
      </header>
      <div className="no996-artifact__body">
        <EmptyState
          compact
          title="未显示任何作品数据"
          hint="当前页签的绑定或会话没有通过核验。可以关闭此页签，或回到原对话后重新打开作品。"
        />
        <p className="no996-artifact__degraded-message" role="status">{props.message}</p>
      </div>
    </section>
  )
}

/** The default body renderer for the workbench's native artwork tab type. */
export function NativeArtifactStage(props: NativeWorkspaceRenderContext) {
  const { binding, info, params, title, visible, controller } = props
  useControllerUpdates(controller)

  const [outcome, setOutcome] = useState<ActionOutcome>({ kind: 'idle' })
  const mountedRef = useRef(true)
  const actionSequence = useRef(0)
  const busyRef = useRef(false)
  useEffect(() => {
    // StrictMode re-runs effects after an immediate cleanup: restore liveness.
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      actionSequence.current += 1
    }
  }, [])

  const verification = readVerification(controller, binding)
  const content = readContent(props.contentRegistry, binding)
  const contentState = contentBadge(content)
  const disposed = controller.isDisposed()
  let returnDepth = 0
  try {
    returnDepth = controller.getSnapshot().returnDepth
  } catch {
    returnDepth = 0
  }
  const busy = outcome.kind === 'pending'
  const heading = title.trim() || '作品'

  const runAction = async (action: StageAction): Promise<void> => {
    if (busyRef.current || controller.isDisposed()) return
    const token = ++actionSequence.current
    busyRef.current = true
    setOutcome({ kind: 'pending', action })
    try {
      if (action === 'continue') {
        const result = await controller.openOrReuse(binding)
        if (token !== actionSequence.current || !mountedRef.current) return
        if (result.ok) {
          setOutcome({
            kind: 'success',
            action,
            message: '已定位到本作原对话；可继续在原生输入框里说明修改要求。',
          })
        } else {
          setOutcome({
            kind: 'error',
            action,
            message: `${result.message} ${result.fallback.message}`,
          })
        }
        return
      }
      const result = await controller.returnToWork()
      if (token !== actionSequence.current || !mountedRef.current) return
      if (result.ok) {
        setOutcome({ kind: 'success', action, message: '已返回本作原对话。' })
      } else {
        setOutcome({
          kind: 'error',
          action,
          message: `${result.message} ${result.fallback.message}`,
        })
      }
    } catch {
      if (token !== actionSequence.current || !mountedRef.current) return
      setOutcome({
        kind: 'error',
        action,
        message: action === 'continue'
          ? '未能定位到原对话，请使用原生会话入口重试。'
          : '未能返回本作，请重试或使用原生会话入口。',
      })
    } finally {
      if (token === actionSequence.current) busyRef.current = false
    }
  }

  const feedback = outcome.kind === 'pending'
    ? outcome.action === 'continue' ? '正在定位原对话…' : '正在返回本作…'
    : outcome.kind === 'idle' ? '' : outcome.message

  return (
    <section
      className="no996-artifact wb-ui"
      aria-label={`作品：${heading}`}
      data-no996-artifact-stage="ready"
      data-no996-artifact-work={binding.workId}
      data-no996-artifact-revision={binding.revision}
      data-no996-artifact-scope={binding.scope ?? ''}
      data-no996-artifact-verified={String(verification.status === 'confirmed')}
      data-no996-artifact-visible={String(visible)}
    >
      <header className="no996-artifact__header">
        <div className="no996-artifact__heading">
          <span className="no996-artifact__eyebrow">作品 · 原生右栏</span>
          <h1 className="no996-artifact__title" title={heading} data-no996-artifact-title="true">{heading}</h1>
        </div>
        <div className="no996-artifact__badges">
          <span data-no996-artifact-verification={verification.status}>
            <Chip tone={verification.tone}>{verification.label}</Chip>
          </span>
          <span data-no996-artifact-content-state={content.status}>
            <Chip tone={contentState.tone}>{contentState.label}</Chip>
          </span>
        </div>
      </header>

      <div className="no996-artifact__body">
        <ArtifactContent content={content} />

        <section className="no996-artifact__identity" aria-label="作品定位与版本">
          <h2 className="no996-artifact__identity-title">定位与版本</h2>
          <dl className="no996-artifact__meta">
            <div><dt>作品标识</dt><dd title={binding.workId}>{binding.workId}</dd></div>
            <div><dt>范围</dt><dd>{binding.scope ?? '未指定'}</dd></div>
            <div><dt>作品修订</dt><dd>修订 {binding.revision}</dd></div>
            <div><dt>绑定版本</dt><dd>{binding.bindingVersion}</dd></div>
            <div><dt>原会话</dt><dd title={binding.sessionId}>{binding.sessionId}</dd></div>
            <div><dt>页签</dt><dd title={info.tab.id}>{info.tab.id}</dd></div>
            <div>
              <dt>面板</dt>
              <dd title={info.panel.id}>{info.panel.id}{info.panel.isFloating ? ' · 悬浮' : ''}</dd>
            </div>
            <div><dt>定位参数</dt><dd title={params.schema}>{params.schema}</dd></div>
          </dl>
        </section>
      </div>

      <footer className="no996-artifact__footer">
        <div className="no996-artifact__actions">
          <Button
            variant="primary"
            size="sm"
            disabled={busy || disposed}
            onClick={() => { void runAction('continue') }}
            data-no996-artifact-action="continue"
            title="定位到作品绑定的原生会话；不会新建会话或发送消息"
          >
            {outcome.kind === 'pending' && outcome.action === 'continue' ? '正在定位…' : '继续原对话'}
          </Button>
          {returnDepth > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={busy || disposed}
              onClick={() => { void runAction('return') }}
              data-no996-artifact-action="return"
              title="按已保存的现场栈回到本作"
            >
              {outcome.kind === 'pending' && outcome.action === 'return' ? '正在返回…' : '返回本作'}
            </Button>
          ) : null}
          <span className="no996-artifact__action-note">仅切换与定位，不发送、不改稿</span>
        </div>
        {feedback ? (
          <p
            className={`no996-artifact__feedback no996-artifact__feedback--${outcome.kind}`}
            role="status"
            aria-live="polite"
            data-no996-artifact-outcome={outcome.kind}
            data-no996-artifact-outcome-action={outcome.kind === 'idle' ? '' : outcome.action}
          >
            {feedback}
          </p>
        ) : null}
      </footer>
    </section>
  )
}

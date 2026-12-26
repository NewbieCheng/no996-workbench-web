import type { ManualTitleItem, TitlePlatform } from '../options.ts'
import type { TitlesRunState } from './TitlesForm.tsx'

export interface TitlesHeroProps {
  readonly runState: TitlesRunState
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
  readonly platform: TitlePlatform
  readonly goalLabel: string
  readonly countLabel: string
  readonly selectedPersonaLabel: string | null
  readonly historyStatus: 'loading' | 'ready' | 'unavailable' | 'error'
  readonly historySaving: boolean
}

interface HeroRunFact {
  readonly label: string
  readonly hint: string
  readonly tone: 'idle' | 'live' | 'wait' | 'error' | 'done'
}

const RUN_HERO: Readonly<Record<TitlesRunState, HeroRunFact>> = {
  idle: { label: '尚未运行 AI', hint: '等待第一份创作简报', tone: 'idle' },
  running: { label: 'AI 运行中', hint: '官方会话运行中', tone: 'live' },
  pending: { label: '等待回填', hint: '结果尚未回填，原稿不变', tone: 'wait' },
  error: { label: '执行未完成', hint: '现有草稿保持不变', tone: 'error' },
  done: { label: '执行已结束', hint: '可核对本次结果', tone: 'done' },
}

function versionFact(
  status: TitlesHeroProps['historyStatus'],
  saving: boolean,
): { readonly label: string; readonly hint: string } {
  if (saving) return { label: '正在保存…', hint: '正在写入历史版本' }
  if (status === 'ready') return { label: '草稿自动保存', hint: '可保存版本或回看历史' }
  if (status === 'error') return { label: '草稿存储异常', hint: '请先保存版本或重载核对' }
  if (status === 'loading') return { label: '正在读取草稿', hint: '正在核对业务存储' }
  return { label: '仅本地草稿', hint: '当前空间未接入业务存储' }
}

/**
 * Editorial masthead for the title workshop. Every number and state shown
 * here comes from real page props: run state, candidate rows, selection,
 * platform/goal/count settings and history storage status.
 */
export function TitlesHero(props: TitlesHeroProps) {
  const {
    runState, items, selectedId, platform, goalLabel, countLabel,
    selectedPersonaLabel, historyStatus, historySaving,
  } = props
  const aiCount = items.filter((item) => item.origin === 'ai').length
  const manualCount = items.length - aiCount
  const target = items.find((item) => item.id === selectedId) ?? null
  const targetIndex = target ? items.indexOf(target) : -1
  const run = RUN_HERO[runState]
  const version = versionFact(historyStatus, historySaving)
  return (
    <header className="tl-hero" aria-label="标题工坊">
      <div className="tl-hero__lead">
        <p className="tl-hero__eyebrow">
          <span className="tl-hero__mark" aria-hidden="true" />
          <span className="tl-hero__eyebrowZh">标题工坊</span>
          <span className="tl-hero__eyebrowEn">THE TITLE DESK</span>
          <span className="tl-hero__issue">NO. 01</span>
        </p>
        <h2 className="tl-hero__title">
          把想说的，<br />
          磨成一句<span className="tl-hero__accent">想点的</span>
          <span className="tl-hero__dot" aria-hidden="true">。</span>
        </h2>
        <p className="tl-hero__lede">
          先交代写给谁、发在哪；再到候选区逐条打磨。生成、手写、指哪改、改写与保存，都留在同一张工作台。
        </p>
        <p className="tl-hero__meta">
          <span className="tl-hero__metaItem">发布平台 <b>{platform}</b></span>
          <span className="tl-hero__metaItem">写作目标 <b>{goalLabel}</b></span>
          <span className="tl-hero__metaItem">计划候选 <b>{countLabel}</b></span>
          <span className="tl-hero__metaItem">人设引用 <b>{selectedPersonaLabel ?? '未引用'}</b></span>
        </p>
      </div>
      <dl className="tl-hero__facts" aria-label="当前创作摘要">
        <div className="tl-hero__fact" data-tl-hero="run">
          <dt>运行</dt>
          <dd>
            <span className={`tl-hero__statusDot is-${run.tone}`} aria-hidden="true" />
            <strong>{run.label}</strong>
          </dd>
          <dd className="tl-hero__factHint">{run.hint}</dd>
        </div>
        <div className="tl-hero__fact" data-tl-hero="version">
          <dt>版本</dt>
          <dd>
            <strong>{version.label}</strong>
          </dd>
          <dd className="tl-hero__factHint">{version.hint}</dd>
        </div>
        <div className="tl-hero__fact" data-tl-hero="candidates">
          <dt>候选草稿</dt>
          <dd>
            <strong>{items.length} 条</strong>
          </dd>
          <dd className="tl-hero__factHint">
            {items.length > 0 ? `AI 回填 ${aiCount} 条 · 手动 ${manualCount} 条` : '尚无标题草稿'}
          </dd>
        </div>
        <div className="tl-hero__fact" data-tl-hero="target">
          <dt>改写目标</dt>
          <dd>
            <strong>{target ? `第 ${targetIndex + 1} 条` : '未选择'}</strong>
          </dd>
          <dd className="tl-hero__factHint">
            {target
              ? `${target.origin === 'ai' ? 'AI 回填' : '手动草稿'} · 可局部改写`
              : '在标题候选中指定'}
          </dd>
        </div>
      </dl>
    </header>
  )
}

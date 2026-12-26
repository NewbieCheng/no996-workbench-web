/**
 * 人设工作室概览区（纯展示）：路径眉题、主标题、当前身份与真实草稿进度。
 * 不访问存储或网络；值全部由 PersonaWorkspaceView 从现有状态注入。
 */
import type { PersonaResolutionStatus } from '../../../../studio-knowledge/persona.ts'

type PersonaHeroTone = 'reading' | 'ready' | 'idle' | 'attention'

function personaHeroStateOf(
  catalogState: 'idle' | 'loading' | 'ready' | 'error' | 'unbound',
  resolutionStatus: PersonaResolutionStatus,
): { readonly label: string; readonly detail: string; readonly tone: PersonaHeroTone } {
  if (catalogState === 'idle' || catalogState === 'loading') {
    return {
      label: '正在读取知识库',
      detail: '正在读取当前工作区知识库中的角色与模板；下方草稿可以先编辑。',
      tone: 'reading',
    }
  }
  if (catalogState === 'unbound') {
    return {
      label: '尚未绑定知识库',
      detail: '当前工作区未绑定知识库；仍可手动填写右侧档案或恢复旧草稿。',
      tone: 'attention',
    }
  }
  if (catalogState === 'error') {
    return {
      label: '知识库读取失败',
      detail: '知识库目录读取失败；草稿编辑不受影响，可在下方「角色与模板」中重试读取。',
      tone: 'attention',
    }
  }
  switch (resolutionStatus) {
    case 'ok':
      return {
        label: '当前人设已选用',
        detail: '来自当前工作区知识库；仅表示已选用角色，不代表本页草稿已归档。',
        tone: 'ready',
      }
    case 'none':
      return {
        label: '尚未选用当前人设',
        detail: '新任务不会自动附带人设；可在下方「角色与模板」中选择。',
        tone: 'idle',
      }
    case 'uninitialized':
      return {
        label: '知识库尚未初始化',
        detail: '当前没有人设可用；草稿内容仍保留在页面。',
        tone: 'attention',
      }
    case 'unavailable':
      return {
        label: '当前人设暂不可用',
        detail: '知识库目录离线或已切换；草稿内容仍保留在页面。',
        tone: 'attention',
      }
    default:
      return {
        label: '当前人设需重新确认',
        detail: '已选角色发生变化或失联；新任务不会附带旧版本，请重新选择。',
        tone: 'attention',
      }
  }
}

export function PersonaStudioHero(props: {
  readonly uid: string
  readonly currentPersonaTitle: string
  readonly filledIntroCount: number
  readonly confirmedIntroCount: number
  readonly catalogState: 'idle' | 'loading' | 'ready' | 'error' | 'unbound'
  readonly resolutionStatus: PersonaResolutionStatus
  readonly hasDocumentDraft: boolean
}) {
  const {
    uid, currentPersonaTitle, filledIntroCount, confirmedIntroCount,
    catalogState, resolutionStatus, hasDocumentDraft,
  } = props
  const state = personaHeroStateOf(catalogState, resolutionStatus)
  return (
    <header className="persona-studio-hero" aria-labelledby={`${uid}-studio-title`}>
      <div className="persona-studio-hero__main">
        <p className="persona-studio-hero__eyebrow">
          <span className="persona-studio-hero__brand">人设工作室</span>
          <span className="persona-studio-hero__sep" aria-hidden="true">/</span>
          <span>建立人设</span>
          <span className="persona-studio-hero__sep" aria-hidden="true">/</span>
          <span>{hasDocumentDraft ? '模板副本' : '本地草稿'}</span>
        </p>
        <h2 className="persona-studio-hero__title" id={`${uid}-studio-title`}>
          <span>你是谁，</span>
          <span>决定内容怎么<em>开口</em>。</span>
        </h2>
        <p className="persona-studio-hero__lede">
          {hasDocumentDraft
            ? '你正在编辑一份模板副本：修改只留在本地草稿，不会改动知识库原模板；归档并回读成功后才成为正式角色。'
            : '用一句话介绍自己，AI 会把能读到的信息整理成三组 12 项人设档案，供你逐项核对。未提到的部分会如实标为待补充；所有结果先留在本页草稿，归档与选用由你另行决定。'}
        </p>
      </div>
      <aside className="persona-studio-hero__aside" aria-label="当前身份与草稿状态">
        <span className="persona-studio-hero__status" data-persona-hero-status={state.tone} role="status">
          <span className="persona-studio-hero__dot" aria-hidden="true" />
          {state.label}
        </span>
        <div className="persona-studio-hero__identity">
          <span className="persona-studio-hero__kicker">当前身份</span>
          <strong className="persona-studio-hero__name">{currentPersonaTitle}</strong>
          <p className="persona-studio-hero__detail">{state.detail}</p>
        </div>
        {hasDocumentDraft ? (
          <div className="persona-studio-hero__draft">
            <span className="persona-studio-hero__kicker">正在编辑</span>
            <strong>模板副本</strong>
            <p className="persona-studio-hero__draftMeta">本地草稿 · 尚未归档</p>
          </div>
        ) : (
          <dl className="persona-studio-hero__stats">
            <div className="persona-studio-hero__stat">
              <dt>已填写</dt>
              <dd><strong>{filledIntroCount}</strong><span>/ 12</span></dd>
            </div>
            <div className="persona-studio-hero__stat">
              <dt>已确认</dt>
              <dd><strong>{confirmedIntroCount}</strong><span>/ 12</span></dd>
            </div>
          </dl>
        )}
      </aside>
    </header>
  )
}

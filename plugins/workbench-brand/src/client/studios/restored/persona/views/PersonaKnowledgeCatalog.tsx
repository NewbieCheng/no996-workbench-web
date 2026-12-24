/**
 * 人设目录受控视图：知识库加载/未绑定/错误/可用各态、正式角色与模板卡片。
 * 不直接访问账号、存储或服务；重试、选择与复制均由页面回调注入。
 */
import type {
  StudioKnowledgePersonaCatalog,
  StudioKnowledgePersonaItem,
} from '../../../../studio-knowledge/knowledge-types.ts'
import type { PersonaResolution, PersonaSelectionPreference } from '../../../../studio-knowledge/persona.ts'
import { Button, Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function PersonaKnowledgeCatalog(props: {
  readonly catalogState: 'idle' | 'loading' | 'ready' | 'error' | 'unbound'
  readonly catalogError: string
  readonly catalog: StudioKnowledgePersonaCatalog | null
  readonly templateInitState: 'idle' | 'initializing' | 'done' | 'failed' | 'readonly' | 'uninitialized' | 'unavailable'
  readonly templateInitError: string
  readonly resolvedPersona: PersonaResolution
  readonly personaPreference: PersonaSelectionPreference | null
  readonly personaActionBusy: boolean
  readonly roleList: readonly StudioKnowledgePersonaItem[]
  readonly templateList: readonly StudioKnowledgePersonaItem[]
  readonly onRefresh: (autoInit?: boolean) => void
  readonly onClearCurrent: () => void
  readonly onSelectRole: (role: StudioKnowledgePersonaItem) => void
  readonly onUseTemplate: (template: StudioKnowledgePersonaItem) => void
}) {
  const {
    catalogState, catalogError, catalog, templateInitState, templateInitError, resolvedPersona,
    personaPreference, personaActionBusy, roleList, templateList, onRefresh, onClearCurrent,
    onSelectRole, onUseTemplate,
  } = props
  if (catalogState === 'idle' || catalogState === 'loading') {
    return (
      <p className="persona-knowledge-status" data-persona-knowledge-status="loading" role="status">
        正在读取当前工作区知识库的角色与模板…
      </p>
    )
  }
  if (catalogState === 'unbound') {
    return (
      <div className="persona-knowledge-status" data-persona-knowledge-status="unbound" role="status">
        <p>当前工作区尚未绑定可用知识库，无法读取角色与模板：{catalogError || '请先在知识库面板连接并初始化知识库。'}。</p>
        <p>未写入任何默认模板，也没有内置示例卡片；仍可编辑空白草稿或已恢复的旧草稿。</p>
      </div>
    )
  }
  if (catalogState === 'error') {
    return (
      <div className="persona-knowledge-status" data-persona-knowledge-status="error" role="alert">
        <p>读取当前知识库的人设与模板失败：{catalogError}</p>
        <Button variant="outline" size="sm" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => onRefresh()}>
          重试读取
        </Button>
      </div>
    )
  }
  if (!catalog?.available) {
    return (
      <div className="persona-knowledge-status" data-persona-knowledge-status="unavailable" role="status">
        <p>
          {catalog?.reason === 'NOT_INITIALIZED'
            ? '当前知识库尚未初始化，暂时没有可读取的角色或模板；未写入任何默认模板。'
            : '当前知识库暂不可用（目录离线或已切换），没有可读取的角色或模板；未写入任何文件。'}
        </p>
        <Button variant="outline" size="sm" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => onRefresh()}>
          重新读取知识库
        </Button>
      </div>
    )
  }
  const locked = Boolean(catalog.readOnly || catalog.lockConflict)
  return (
    <>
      {templateInitState === 'initializing' ? (
        <p className="persona-knowledge-status" data-persona-knowledge-status="initializing" role="status">
          正在当前知识库内一次性初始化默认人设模板（仅默认文件夹，不覆盖已有文件）…
        </p>
      ) : null}
      {templateInitState === 'failed' ? (
        <div className="persona-knowledge-warning" data-persona-template-init-error="" role="alert">
          <p>默认模板初始化失败：{templateInitError} 未覆盖任何已有文件，也未创建内置卡片；可稍后重试。</p>
          <Button variant="outline" size="sm" className="persona-btn persona-btn--outline persona-btn--sm" onClick={() => onRefresh()}>
            重试初始化模板
          </Button>
        </div>
      ) : null}
      {locked ? (
        <p className="persona-knowledge-warning" data-persona-knowledge-readonly="" role="status">
          当前知识库为只读或被其它实例锁定，未写入默认模板；仍可查看已有角色与模板，草稿只保留在本地。
        </p>
      ) : null}
      {catalog.available && resolvedPersona.status !== 'ok' && resolvedPersona.status !== 'none' ? (
        <p className="persona-knowledge-warning" data-persona-knowledge-warning={resolvedPersona.status} role="alert">
          {resolvedPersona.message}
        </p>
      ) : null}
      <p className="persona-template-drawer__hint" data-persona-knowledge-source={catalog.libraryId ?? ''}>
        角色与模板全部实时读取自当前工作区绑定的知识库（{catalog.libraryId ?? '未识别 ID'}）；模板删除后不会复活，也没有内置兜底卡片。
        修改、移动或删除角色文档请在知识库面板完成；本页只读取并保存当前工作区选择。
      </p>
      <div className="persona-knowledge-head">
        <strong>正式角色</strong>
        <span>{roleList.length} 个</span>
        {personaPreference ? (
          <Button variant="ghost" size="sm" className="persona-btn persona-btn--ghost persona-btn--sm" data-persona-clear-current="" onClick={onClearCurrent}>
            取消当前人设
          </Button>
        ) : null}
      </div>
      {roleList.length === 0 ? (
        <p className="persona-knowledge-empty" data-persona-roles-empty="">
          当前知识库还没有正式角色（kind: persona）。可用下方模板新建角色草稿，或新建空白草稿；归档并回读成功后才出现在这里。
        </p>
      ) : (
        <div className="persona-card-grid" data-persona-roles="">
          {roleList.map((role, index) => {
            const active = personaPreference?.rel === role.rel
            const stale = active && resolvedPersona.status !== 'ok'
            return (
              <Pressable
                key={role.rel}
                className={`persona-card-tile persona-knowledge-card${active ? ' is-active' : ''}`}
                data-persona-role={role.rel}
                aria-pressed={active}
                disabled={personaActionBusy}
                title={`${role.rel} · 哈希 ${role.hash.slice(0, 12)}…`}
                onClick={() => onSelectRole(role)}
              >
                <span className="persona-card-tile__top">
                  <span className="persona-card-tile__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <span className="persona-card-tile__title">{role.title}</span>
                </span>
                <span className="persona-card-tile__tagline">{role.excerpt || '（暂无摘要）'}</span>
                <span className="persona-card-tile__foot">
                  <span className="persona-knowledge-card__rel">{role.rel}</span>
                  {active ? <span className="persona-card-tile__active">{stale ? '当前（需重新选择）' : '当前人设'}</span> : null}
                </span>
              </Pressable>
            )
          })}
        </div>
      )}
      <div className="persona-knowledge-head">
        <strong>人设模板</strong>
        <span>{templateList.length} 个</span>
        <Button variant="ghost" size="sm" className="persona-btn persona-btn--ghost persona-btn--sm" data-persona-knowledge-refresh="" onClick={() => onRefresh(false)}>
          刷新列表
        </Button>
      </div>
      {templateList.length === 0 ? (
        <p className="persona-knowledge-empty" data-persona-templates-empty="">
          当前没有模板文档（kind: persona-template）。可在知识库「{catalog.templateDir || '01-关于我/人设模板'}」文件夹添加或新建 Markdown 模板，或直接新建空白草稿。
        </p>
      ) : (
        <div className="persona-card-grid" data-persona-templates="">
          {templateList.map((template) => (
            <Pressable
              key={template.rel}
              className="persona-card-tile persona-knowledge-card"
              data-persona-template={template.rel}
              disabled={personaActionBusy}
              title={`${template.rel} · 哈希 ${template.hash.slice(0, 12)}…`}
              onClick={() => onUseTemplate(template)}
            >
              <span className="persona-card-tile__top">
                <span className="persona-card-tile__index">模板</span>
                <span className="persona-card-tile__title">{template.title}</span>
              </span>
              <span className="persona-card-tile__tagline">{template.excerpt || '（暂无摘要）'}</span>
              <span className="persona-card-tile__foot">
                <span className="persona-knowledge-card__rel">{template.rel}</span>
                <span className="persona-card-tile__active">复制为草稿</span>
              </span>
            </Pressable>
          ))}
        </div>
      )}
    </>
  )
}

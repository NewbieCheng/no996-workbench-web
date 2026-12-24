/** Controlled conversation-sidebar view: project binding summary, pinned files
 * picker, update hint and quick links. All data and mutations are injected. */
import { Banner, Button, Pressable, SearchField, Select, SkeletonRows } from '../../../../../shared/workbench-ui/client/ui'
import type { Tab } from './sidebar-runtime'

export interface KnowledgeSidebarViewProps {
  presentation: string | undefined
  sid: string
  meta: any
  readOnly: boolean
  offline: boolean
  ready: boolean
  failed: string | null
  bindingRes: any
  bindingError: string | null
  files: any[]
  filesLoading: boolean
  pickerOpen: boolean
  pickerQuery: string
  setPickerQuery: (value: string) => void
  filteredFiles: any[]
  pinned: string[]
  pinnedSet: Set<string>
  boundProjectId: string | null
  boundProject: any
  draftsOfBound: any[]
  currentRevision: number | null
  seenRevision: number | null
  showUpdate: boolean
  writeDisabled: boolean
  sideState: string
  sideProjectOptions: any[]
  opError: string | null
  notice: string | null
  onRetry: () => void
  openWithIntent: (intent?: { projectId?: string | null; docRel?: string | null }) => void
  openTab: (tab: Tab) => void
  markSeen: () => void
  mutateBinding: (patch: { projectId?: string | null; pinned?: string[] }, message: string) => Promise<void>
  togglePin: (rel: string) => Promise<void> | void
  togglePicker: () => void
}

export function KnowledgeSidebarView(props: KnowledgeSidebarViewProps) {
  const { presentation, sid, meta, readOnly, offline, ready, failed, bindingRes, bindingError, files, filesLoading, pickerOpen, pickerQuery, setPickerQuery, filteredFiles, pinned, pinnedSet, boundProjectId, boundProject, draftsOfBound, currentRevision, seenRevision, showUpdate, writeDisabled, sideState, sideProjectOptions, opError, notice, onRetry, openWithIntent, openTab, markSeen, mutateBinding, togglePin, togglePicker } = props
  return (
    <div
      className={`nkb-side wb-ui ${presentation === 'overlay' ? 'nkb-side--overlay' : ''}`.trim()}
      data-workbench-knowledge-summary=""
      data-nkb-sidebar-summary=""
      data-nkb-side-state={sideState}
      data-nkb-side-session={sid}
      data-nkb-side-revision={currentRevision !== null ? String(currentRevision) : ''}
      data-nkb-side-readonly={readOnly ? 'true' : 'false'}
      role="group"
      aria-label="知识库会话摘要"
    >
      <div className="nkb-side__head">
        <span className="nkb-side__title">知识库</span>
        {meta && meta.configured && meta.initialized ? (
          <span className="nkb-side__meta" data-nkb-side-meta="">{offline ? '离线' : readOnly ? '只读' : `资料 ${meta.docsCount ?? 0} 份 · r${currentRevision ?? 0}`}</span>
        ) : null}
      </div>

      {failed ? (
        <Banner
          tone="warn"
          role="status"
          data-nkb-side-service-error=""
          action={<Button variant="ghost" size="sm" onClick={() => onRetry()} data-nkb-side-retry="">重试</Button>}
        >
          知识库服务暂不可用：{failed}
        </Banner>
      ) : null}

      {!sid ? <p className="nkb-side__note" data-nkb-side-no-session="">未获取到当前会话标识，无法读取知识库绑定。</p> : null}

      {sid && !meta && !failed ? (
        <div className="nkb-side__loading" data-nkb-side-loading="">
          <SkeletonRows rows={3} label="正在读取知识库与当前会话绑定…" />
        </div>
      ) : null}

      {sid && failed && !meta ? (
        <Banner
          tone="error"
          role="alert"
          data-nkb-side-error=""
          action={<Button variant="ghost" size="sm" onClick={() => onRetry()} data-nkb-side-retry="">重试</Button>}
        >
          知识库服务暂不可用。
        </Banner>
      ) : null}

      {sid && meta && (!meta.configured || !meta.initialized) ? (
        <div className="nkb-side__empty" data-nkb-side-uninitialized="">
          <div>{meta.configured ? '知识库尚未初始化，请先完成目录确认。' : '尚未配置知识库。'}</div>
          <Button variant="outline" size="sm" onClick={() => openWithIntent({})} data-nkb-side-setup="">去设置知识库</Button>
        </div>
      ) : null}

      {sid && ready ? (
        <>
          {offline ? (
            <Banner tone="warn" role="status" data-nkb-side-offline="">知识库根目录离线，已保留本地视图；恢复后自动补齐。</Banner>
          ) : null}
          {readOnly ? (
            <Banner tone="warn" role="status" data-nkb-side-readonly-banner="">只读模式：另一个实例正在写入此目录，会话绑定与资料选取已停用。</Banner>
          ) : null}
          {bindingError ? (
            <Banner
              tone="error"
              role="alert"
              data-nkb-side-binding-error=""
              action={<Button variant="ghost" size="sm" onClick={() => onRetry()} data-nkb-side-retry="">重试</Button>}
            >
              读取会话绑定失败：{bindingError}
            </Banner>
          ) : null}
          {!bindingRes && !bindingError ? (
            <div className="nkb-side__loading" data-nkb-side-loading="">
              <SkeletonRows rows={2} label="正在读取当前会话绑定…" />
            </div>
          ) : null}

          {bindingRes ? (
            <>
              <div className="nkb-side__field">
                <span className="nkb-side__label">绑定项目</span>
                <Select
                  ariaLabel="为当前会话选择绑定项目"
                  value={boundProjectId ?? ''}
                  onChange={(value) => { void mutateBinding({ projectId: value || null }, value ? '已绑定项目。' : '已取消项目绑定。') }}
                  options={sideProjectOptions}
                  disabled={writeDisabled}
                  triggerData={{ 'data-nkb-side-project-select': '' }}
                  triggerClassName="nkb-side__select"
                  className="nkb-side__selectwrap"
                />
              </div>

              {boundProjectId && boundProject ? (
                <div className="nkb-side__project" data-nkb-side-project={boundProject.id}>
                  <div className="nkb-side__project-name" data-nkb-side-project-name="">{boundProject.name}</div>
                  <div className="nkb-side__row"><span className="nkb-side__rowlabel">下一步</span><span data-nkb-side-next="">{boundProject.next || '待补充'}</span></div>
                  <div className="nkb-side__row"><span className="nkb-side__rowlabel">最新交付</span>
                    <span className="nkb-side__value">
                      {boundProject.delivery && boundProject.delivery.exists ? (
                        <Pressable
                          className="wb-link nkb-side__link"
                          onClick={() => openWithIntent({ projectId: boundProject.id, docRel: boundProject.delivery.rel })}
                          data-nkb-side-open-delivery={boundProject.delivery.rel}
                          title={boundProject.delivery.rel}
                        >{boundProject.delivery.name || String(boundProject.delivery.rel).split('/').pop()}</Pressable>
                      ) : boundProject.delivery ? <span className="nkb-status nkb-status--warn">原交付文件已不存在</span> : <span className="nkb-side__muted" data-nkb-side-delivery-none="">未指定</span>}
                    </span>
                  </div>
                  {draftsOfBound.length > 0 ? (
                    <div className="nkb-side__hint" data-nkb-side-drafts="">有新文件 {draftsOfBound.length} 个（仅提示，不替换正式交付）</div>
                  ) : null}
                </div>
              ) : boundProjectId ? (
                <div className="nkb-side__empty" data-nkb-side-project-missing="">
                  绑定项目已不存在（可能已被删除）。请重新选择绑定项目。
                </div>
              ) : (
                <div className="nkb-side__empty" data-nkb-side-unbound="">当前会话尚未绑定项目</div>
              )}

              {showUpdate ? (
                <div className="nkb-side__update" role="status" data-nkb-side-update="">
                  <span>本会话上次查看 r{seenRevision} 后，知识库有更新（当前 r{currentRevision}）。</span>
                  <Button variant="ghost" size="sm" onClick={markSeen} data-nkb-side-mark-seen="" aria-label="将知识库更新标记为已读">知道了</Button>
                </div>
              ) : null}

              <div className="nkb-side__section-head">
                <span className="nkb-side__label">已选取资料（{pinned.length}）</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={togglePicker}
                  disabled={writeDisabled}
                  aria-expanded={pickerOpen}
                  data-nkb-side-pick-toggle=""
                >{pickerOpen ? '收起选取' : '选取资料'}</Button>
              </div>
              {pinned.length === 0 ? (
                <p className="nkb-side__note" data-nkb-side-pinned-empty="">尚未选取资料</p>
              ) : (
                <ul className="nkb-side__pins" data-nkb-side-pinned="">
                  {pinned.map((rel) => (
                    <li key={rel} className="nkb-side__pin" data-nkb-side-pinned-item={rel}>
                      <Pressable
                        className="wb-link nkb-side__pin-link"
                        onClick={() => openWithIntent({ projectId: boundProjectId, docRel: rel })}
                        title={rel}
                        data-nkb-side-open-pinned={rel}
                      >{String(rel).split('/').pop()}</Pressable>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void togglePin(rel)}
                        disabled={writeDisabled}
                        aria-label={`取消选取 ${rel}`}
                        data-nkb-side-unpin={rel}
                      >取消选取</Button>
                    </li>
                  ))}
                </ul>
              )}
              {pickerOpen ? (
                <div className="nkb-side__picker" data-nkb-side-picker="">
                  <SearchField
                    value={pickerQuery}
                    onChange={(value) => setPickerQuery(value)}
                    placeholder="筛选库内文件…"
                    ariaLabel="筛选库内文件"
                    size="sm"
                    fullWidth
                    inputData={{ 'data-nkb-side-filter': '' }}
                    clearLabel="清除筛选"
                  />
                  {filesLoading ? <p className="nkb-side__note">正在读取库内文件…</p> : files.length === 0 ? (
                    <p className="nkb-side__note">知识库暂无可选取文件。</p>
                  ) : filteredFiles.length === 0 ? (
                    <p className="nkb-side__note">没有匹配的文件。</p>
                  ) : (
                    <ul className="nkb-side__filelist">
                      {filteredFiles.slice(0, 60).map((f: any) => {
                        const isPinned = pinnedSet.has(f.rel)
                        return (
                          <li key={f.rel} className="nkb-side__filerow">
                            <Button
                              variant={isPinned ? 'outline' : 'ghost'}
                              size="sm"
                              onClick={() => void togglePin(f.rel)}
                              disabled={writeDisabled}
                              aria-pressed={isPinned}
                              aria-label={`${isPinned ? '取消选取' : '选取'} ${f.rel}`}
                              data-nkb-side-pick-file={f.rel}
                            >{isPinned ? '已选取' : '选取'}</Button>
                            <span className="nkb-side__filename" title={f.rel}>{f.rel}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  {filteredFiles.length > 60 ? <p className="nkb-side__note">仅显示前 60 项，请继续输入筛选。</p> : null}
                </div>
              ) : null}
            </>
          ) : null}
        </>
      ) : null}

      {opError ? <Banner tone="error" role="alert" data-nkb-side-error-message="">{opError}</Banner> : null}
      {notice ? <Banner tone="ok" role="status" aria-live="polite" data-nkb-side-notice="">{notice}</Banner> : null}

      {ready ? (
        <div className="nkb-side__quick" data-nkb-side-quick="">
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="home" onClick={() => openTab('home')}>总控台</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="projects" onClick={() => openTab('projects')}>项目</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="skills" onClick={() => openTab('skills')}>技能库</Pressable>
          <Pressable className="wb-link nkb-side__quicklink" data-nkb-side-open-tab="recent" onClick={() => openTab('recent')}>最近更新</Pressable>
        </div>
      ) : null}
      <div className="nkb-side__footer">
        <Button variant="outline" size="sm" onClick={() => openWithIntent()} data-nkb-side-open="">打开知识库</Button>
      </div>
    </div>
  )
}

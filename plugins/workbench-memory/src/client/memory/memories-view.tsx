/** Controlled memories workspace: search/filter toolbar, list, read-only detail
 * with version history. All data and callbacks are injected by MemoryPanel. */
import { IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconClockOutlineRegular, IconDatabaseOutlineRegular, IconEditOutlineRegular, IconPlusOutlineRegular, IconSearchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Chip, EmptyState, IconButton, InfoHelp, Pressable, SearchField, Select, SkeletonRows } from '../../../../../shared/workbench-ui/client/ui'
import { memoryCategoryLabel, type MemoryCategoryFilter } from '../overview-model'
import { ATTRIBUTION_LABEL, AUTHORITY_LABEL, DOC_STATUS_LABEL, PRIVACY_LABEL, SCOPE_HINT, SCOPE_LABEL } from './labels'
import { formatTime } from './auto-model'
import type { ScopeFilter, StatusFilter } from './filters'
import { Badge, EmptyBlock } from './primitives'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface MemoriesViewProps {
  uiMode: UiMode
  query: string
  setQuery: (value: string) => void
  searching: boolean
  categoryFilter: MemoryCategoryFilter
  setCategoryFilter: (value: any) => void
  scopeFilter: ScopeFilter
  setScopeFilter: (value: any) => void
  statusFilter: StatusFilter
  setStatusFilter: (value: any) => void
  filtersActive: boolean
  hasQuery: boolean
  clearSearchAndFilters: () => void
  clearFilters: () => void
  searchError: string | null
  searchResult: any
  listItems: any[]
  filteredDocuments: any[]
  documents: any[]
  isWide: boolean
  showWorkspaceList: boolean
  selectedDoc: any
  selectDoc: (id: string) => void
  startCreate: () => void
  startEdit: (doc: any) => void
  openHistory: (id: string) => void
  historyLoading: boolean
  historyError: string | null
  history: any
  backToList: () => void
  templateName: (key: string) => string
}

export function MemoriesView({
  uiMode, query, setQuery, searching, categoryFilter, setCategoryFilter, scopeFilter, setScopeFilter,
  statusFilter, setStatusFilter, filtersActive, hasQuery, clearSearchAndFilters, clearFilters, searchError,
  searchResult, listItems, filteredDocuments, documents, isWide, showWorkspaceList, selectedDoc, selectDoc,
  startCreate, startEdit, openHistory, historyLoading, historyError, history, backToList, templateName,
}: MemoriesViewProps) {
  return (
                <div className="nwm-memories">
                  {/* Hook contract: data-nwm-field="search" on the SearchField input; the three
                      toolbar Select triggers emit data-nwm-field="category", data-nwm-field="scope"
                      and data-nwm-field="status". */}
                  <div className="wb-toolbar nwm-toolbar">
                    <SearchField
                      value={query}
                      onChange={setQuery}
                      placeholder="搜索标题、正文、标签或历史版本…"
                      ariaLabel="搜索记忆"
                      inputData={{ 'data-nwm-field': 'search' }}
                      className="nwm-search"
                      size="md"
                    />
                    {searching ? <span className="wb-spinner nwm-search-spinner" aria-hidden="true" /> : null}
                    {uiMode === 'developer' ? (
                      <div className="wb-filters nwm-filters">
                        <Select
                          label="分类"
                          value={categoryFilter}
                          onChange={(value) => setCategoryFilter(value as MemoryCategoryFilter)}
                          ariaLabel="按分类筛选"
                          triggerData={{ 'data-nwm-field': 'category' }}
                          options={[
                            { value: 'all', label: '全部分类' },
                            { value: 'profile', label: '关于我' },
                            { value: 'preference', label: '我的偏好' },
                            { value: 'business', label: '我的业务' },
                            { value: 'experience', label: '我的经验' },
                            { value: 'case', label: '优秀案例' },
                            { value: 'uncategorized', label: '未分类' },
                          ]}
                        />
                        <Select
                          label="范围"
                          value={scopeFilter}
                          onChange={(value) => setScopeFilter(value as any)}
                          ariaLabel="按作用域筛选"
                          triggerData={{ 'data-nwm-field': 'scope' }}
                          options={[
                            { value: 'all', label: '全部范围' },
                            { value: 'personal', label: '个人' },
                            { value: 'workspace', label: '工作区' },
                            { value: 'project', label: '项目' },
                          ]}
                        />
                        <Select
                          label="状态"
                          value={statusFilter}
                          onChange={(value) => setStatusFilter(value as any)}
                          ariaLabel="按状态筛选"
                          triggerData={{ 'data-nwm-field': 'status' }}
                          options={[
                            { value: 'active', label: '生效中' },
                            { value: 'archived', label: '已归档' },
                            { value: 'all', label: '全部' },
                          ]}
                        />
                        <InfoHelp label="作用域说明" className="nwm-scope-help">
                          <div className="wb-help__row">
                            <Chip tone="accent">个人</Chip>
                            <span>{SCOPE_HINT.personal}</span>
                          </div>
                          <div className="wb-help__row">
                            <Chip tone="ok">工作区</Chip>
                            <span>{SCOPE_HINT.workspace}</span>
                          </div>
                          <div className="wb-help__row">
                            <Chip>项目</Chip>
                            <span>{SCOPE_HINT.project}</span>
                          </div>
                          <p>会话级绑定见「自动记忆」中的绑定查询与 trace 范围。</p>
                        </InfoHelp>
                        {filtersActive || hasQuery ? (
                          <Pressable className="wb-link nwm-reset" onClick={clearSearchAndFilters}>
                            重置
                          </Pressable>
                        ) : null}
                      </div>
                    ) : hasQuery || categoryFilter !== 'all' ? (
                      <div className="wb-filters nwm-filters">
                        <Pressable className="wb-link nwm-reset" onClick={clearSearchAndFilters}>
                          重置
                        </Pressable>
                      </div>
                    ) : null}
                  </div>

                  {searchError ? (
                    <Banner tone="error" role="alert">
                      搜索失败：{searchError}
                    </Banner>
                  ) : null}

                  <div className="wb-list-head nwm-list__head">
                    <div className="wb-list-head__meta">
                      <span className="wb-count">
                        {hasQuery
                          ? searching
                            ? '搜索中…'
                            : `搜索“${query.trim()}” · ${categoryFilter === 'all' ? (searchResult?.total ?? listItems.length) : listItems.length} 条`
                          : `共 ${filteredDocuments.length} 条`}
                      </span>
                      {categoryFilter !== 'all' ? (
                        <span className="nwm-filter-chip" data-nwm-category-chip={categoryFilter}>
                          <Chip tone="accent">
                            {memoryCategoryLabel(categoryFilter)}
                            <Pressable
                              className="nwm-chip-clear"
                              onClick={() => setCategoryFilter('all')}
                              data-nwm-clear-category=""
                              aria-label="清除分类筛选"
                            >
                              <IconCloseOutlineRegular size={12} />
                            </Pressable>
                          </Chip>
                        </span>
                      ) : null}
                      {uiMode === 'developer' && scopeFilter !== 'all' ? (
                        <Chip>
                          {SCOPE_LABEL[scopeFilter] ?? scopeFilter}
                          <Pressable className="nwm-chip-clear" onClick={() => setScopeFilter('all')} aria-label="清除范围筛选">
                            <IconCloseOutlineRegular size={12} />
                          </Pressable>
                        </Chip>
                      ) : null}
                      {uiMode === 'developer' && statusFilter !== 'active' ? (
                        <Chip>
                          {statusFilter === 'archived' ? '已归档' : '全部状态'}
                          <Pressable className="nwm-chip-clear" onClick={() => setStatusFilter('active')} aria-label="清除状态筛选">
                            <IconCloseOutlineRegular size={12} />
                          </Pressable>
                        </Chip>
                      ) : null}
                      {uiMode === 'developer' && hasQuery && searchResult ? (
                        <span className="nwm-list-mode">服务端搜索 · {searchResult.mode === 'history' ? '含历史' : '当前版本'}</span>
                      ) : null}
                    </div>
                  </div>

                  {listItems.length === 0 ? (
                    <div className="nwm-workspace nwm-workspace--empty">
                      {searching && hasQuery ? (
                        <div className="nwm-empty-stage">
                          <SkeletonRows rows={4} label="正在搜索记忆…" />
                        </div>
                      ) : hasQuery ? (
                        <EmptyState
                          icon={<IconSearchOutlineRegular size={20} />}
                          title="没有匹配的记忆"
                          hint={
                            categoryFilter !== 'all'
                              ? `当前分类「${memoryCategoryLabel(categoryFilter)}」内没有匹配；可以清除分类限定或换关键词。`
                              : '换个关键词，或清除范围/状态筛选后再试。'
                          }
                          action={
                            <Button variant="secondary" size="sm" onClick={clearSearchAndFilters}>
                              清除搜索与筛选
                            </Button>
                          }
                        />
                      ) : documents.length === 0 ? (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title="当前数据根还没有记忆条目"
                          hint="新建第一条记忆会通过现有 MyBrain 写入服务保存为正式版本。"
                          action={
                            uiMode === 'developer' ? (
                              <Button variant="primary" size="md" onClick={startCreate} icon={<IconPlusOutlineRegular size={16} />}>
                                新建第一条记忆
                              </Button>
                            ) : undefined
                          }
                        />
                      ) : categoryFilter !== 'all' ? (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title={`「${memoryCategoryLabel(categoryFilter)}」分类下没有条目`}
                          hint="未分类或自定义模板的记忆可以在「全部分类」找回，也可以切换分类或状态筛选。"
                          action={
                            <Button variant="primary" size="md" onClick={() => setCategoryFilter('all')}>
                              查看全部条目
                            </Button>
                          }
                        />
                      ) : (
                        <EmptyState
                          icon={<IconDatabaseOutlineRegular size={20} />}
                          title="当前筛选下没有条目"
                          hint="可以切换范围或状态筛选。"
                          action={
                            <Button variant="primary" size="md" onClick={clearFilters}>
                              清除筛选
                            </Button>
                          }
                        />
                      )}
                    </div>
                  ) : (
                    <div className={`nwm-workspace${isWide ? '' : ' nwm-workspace--narrow'}${showWorkspaceList ? '' : ' nwm-workspace--detail-only'}`}>
                      {showWorkspaceList ? (
                        <section className="nwm-list" aria-label="记忆列表">
                          <ul className="nwm-list__items">
                            {listItems.map(({ doc, snippet, matchedIn }: any) => (
                              <li key={doc.id}>
                                <Pressable
                                  className={`nwm-row ${selectedDoc?.id === doc.id ? 'is-active' : ''}`.trim()}
                                  onClick={() => selectDoc(doc.id)}
                                  data-doc-id={doc.id}
                                  aria-current={selectedDoc?.id === doc.id ? 'true' : undefined}
                                >
                                  <span className="nwm-row__top">
                                    <span className="nwm-row__title">{doc.title}</span>
                                    {uiMode === 'developer' ? <span className="nwm-row__rev">V{doc.revision}</span> : null}
                                  </span>
                                  <span className="nwm-row__badges">
                                    <Badge tone={doc.scope === 'workspace' ? 'ok' : doc.scope === 'project' ? 'neutral' : 'accent'}>
                                      {SCOPE_LABEL[doc.scope] ?? doc.scope}
                                    </Badge>
                                    {uiMode === 'developer' ? <Badge tone="muted">{templateName(doc.type)}</Badge> : null}
                                    {doc.privacy === 'private' ? <Badge tone="warn">私密</Badge> : null}
                                    {doc.status === 'archived' ? <Badge tone="warn">已归档</Badge> : null}
                                  </span>
                                  <span className="nwm-row__snippet">{snippet || '（正文为空）'}</span>
                                  <span className="nwm-row__foot">
                                    <span>{formatTime(doc.updatedAt)}</span>
                                    {uiMode === 'developer' && Array.isArray(matchedIn) && matchedIn.length > 0 ? (
                                      <span className="nwm-row__match">命中：{matchedIn.join(' / ')}</span>
                                    ) : null}
                                  </span>
                                </Pressable>
                              </li>
                            ))}
                          </ul>
                        </section>
                      ) : null}

                      {selectedDoc ? (
                        <section className="nwm-detail" aria-label="记忆详情">
                          <div className="nwm-detail__head">
                            <div className="nwm-detail__title">
                              {!isWide ? (
                                <IconButton
                                  label="返回列表"
                                  icon={<IconChevronLeftOutlineRegular size={18} />}
                                  onClick={backToList}
                                  data-nwm-secondary-back=""
                                  className="nwm-detail__back"
                                />
                              ) : null}
                              <div>
                                <p className="nwm-eyebrow">{uiMode === 'developer' ? `记忆详情 · ${selectedDoc.id}` : '记忆详情'}</p>
                                <h2>{selectedDoc.title}</h2>
                              </div>
                            </div>
                            <div className="nwm-detail__actions">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => startEdit(selectedDoc)}
                                icon={<IconEditOutlineRegular size={15} />}
                              >
                                编辑 / 改范围
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void openHistory(selectedDoc.id)}
                                disabled={historyLoading}
                                icon={<IconClockOutlineRegular size={15} />}
                              >
                                {historyLoading ? '读取历史…' : '版本历史'}
                              </Button>
                            </div>
                          </div>

                          <div className="nwm-detail__badges">
                            {uiMode === 'developer' ? <Badge tone="accent">V{selectedDoc.revision}</Badge> : null}
                            <Badge tone={selectedDoc.scope === 'workspace' ? 'ok' : selectedDoc.scope === 'project' ? 'neutral' : 'accent'}>
                              {SCOPE_LABEL[selectedDoc.scope] ?? selectedDoc.scope}
                              {selectedDoc.scope === 'project' && selectedDoc.projectId ? ` · ${selectedDoc.projectId}` : ''}
                            </Badge>
                            {uiMode === 'developer' ? <Badge tone="muted">{templateName(selectedDoc.type)}</Badge> : null}
                            <Badge tone={selectedDoc.privacy === 'private' ? 'warn' : 'muted'}>{PRIVACY_LABEL[selectedDoc.privacy] ?? selectedDoc.privacy}</Badge>
                            <Badge tone={selectedDoc.status === 'active' ? 'ok' : 'warn'}>
                              {DOC_STATUS_LABEL[selectedDoc.status] ?? selectedDoc.status}
                            </Badge>
                            {uiMode === 'developer' ? <Badge tone="muted">{AUTHORITY_LABEL[selectedDoc.authority] ?? selectedDoc.authority}</Badge> : null}
                          </div>

                          {uiMode === 'developer' ? (
                            <dl className="nwm-kv">
                              <div>
                                <dt>更新时间</dt>
                                <dd>{formatTime(selectedDoc.updatedAt)}</dd>
                              </div>
                              <div>
                                <dt>来源归属</dt>
                                <dd>{ATTRIBUTION_LABEL[selectedDoc.attribution] ?? selectedDoc.attribution}</dd>
                              </div>
                              <div>
                                <dt>有效期</dt>
                                <dd>
                                  {formatTime(selectedDoc.validFrom)} → {selectedDoc.validTo ? formatTime(selectedDoc.validTo) : '长期'}
                                </dd>
                              </div>
                              <div>
                                <dt>模板</dt>
                                <dd>
                                  {selectedDoc.templateKey} v{selectedDoc.templateVersion}
                                </dd>
                              </div>
                              {Object.keys(selectedDoc.bindings ?? {}).length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>绑定</dt>
                                  <dd>
                                    {Object.entries(selectedDoc.bindings)
                                      .map(([key, value]) => `${key}=${value}`)
                                      .join(' · ')}
                                  </dd>
                                </div>
                              ) : null}
                              {Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>标签</dt>
                                  <dd>
                                    <span className="nwm-tags">
                                      {selectedDoc.tags.map((tag: string) => (
                                        <span key={tag} className="nwm-tag">
                                          #{tag}
                                        </span>
                                      ))}
                                    </span>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                          ) : (
                            <dl className="nwm-kv">
                              <div>
                                <dt>更新时间</dt>
                                <dd>{formatTime(selectedDoc.updatedAt)}</dd>
                              </div>
                              {Array.isArray(selectedDoc.tags) && selectedDoc.tags.length > 0 ? (
                                <div className="nwm-kv__wide">
                                  <dt>标签</dt>
                                  <dd>
                                    <span className="nwm-tags">
                                      {selectedDoc.tags.map((tag: string) => (
                                        <span key={tag} className="nwm-tag">
                                          #{tag}
                                        </span>
                                      ))}
                                    </span>
                                  </dd>
                                </div>
                              ) : null}
                            </dl>
                          )}

                          <article className="nwm-body">
                            <h3>正文</h3>
                            {selectedDoc.body ? <pre>{selectedDoc.body}</pre> : <p className="nwm-muted">（正文为空）</p>}
                          </article>

                          <div className="nwm-sources">
                            <h3>依据与来源</h3>
                            {Array.isArray(selectedDoc.sources) && selectedDoc.sources.length > 0 ? (
                              <ul>
                                {selectedDoc.sources.map((source: any, index: number) => (
                                  <li key={index}>
                                    {uiMode === 'developer' ? <Badge tone="muted">{source.kind}</Badge> : null}
                                    <span>{source.text || '（未附原话）'}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="nwm-muted">这条记忆没有附带来源原话。</p>
                            )}
                            {uiMode === 'developer' && selectedDoc.revisionNote ? (
                              <p className="nwm-status__meta">
                                本版说明：<span>{selectedDoc.revisionNote}</span>
                              </p>
                            ) : null}
                          </div>

                          {historyError ? (
                            <Banner tone="error" role="alert">
                              读取历史失败：{historyError}
                            </Banner>
                          ) : null}
                          {history && history.id === selectedDoc.id ? (
                            <div className="nwm-history">
                              <div className="nwm-history__head">
                                <h3>版本历史</h3>
                                <span className="nwm-muted">
                                  共 {history.revisions?.length ?? 0} 个版本 · 当前 V{history.currentRevision}
                                </span>
                              </div>
                              <ol>
                                {[...(history.revisions ?? [])].reverse().map((entry: any) => (
                                  <li key={entry.meta?.revision ?? entry.document?.revision}>
                                    <details>
                                      <summary>
                                        <span className="nwm-history__rev">V{entry.meta?.revision ?? entry.document?.revision}</span>
                                        <span className="nwm-history__title">{entry.meta?.title ?? entry.document?.title}</span>
                                        <span className="nwm-muted">{formatTime(entry.meta?.updatedAt ?? entry.document?.updatedAt)}</span>
                                          {uiMode === 'developer' && entry.meta?.revisionNote ? <span className="nwm-history__note">{entry.meta.revisionNote}</span> : null}
                                      </summary>
                                      <pre className="nwm-history__body">{entry.document?.body || '（正文为空）'}</pre>
                                    </details>
                                  </li>
                                ))}
                              </ol>
                            </div>
                          ) : null}
                        </section>
                      ) : null}
                    </div>
                  )}
                </div>
  )
}

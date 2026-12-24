/** Controlled library sidebar: category bar, search/filter tools, results and tree. */
import { IconFolderOpenRegular, IconPlusOutlineRegular, IconSearchOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Button, Checkbox, EmptyState, IconButton, Pressable, SearchField } from '../../../../../shared/workbench-ui/client/ui'
import { knowledgeCategoryLabel, type KnowledgeCategory } from '../overview-model'
import { TreeBranch } from './tree-branch'

export interface LibraryTreeViewProps {
  categoryFilter: KnowledgeCategory
  setCategoryFilter: (value: KnowledgeCategory) => void
  query: string
  setQuery: (value: string) => void
  runSearch: (includeOverride?: boolean, queryOverride?: string) => Promise<void> | void
  showNewDoc: boolean
  setShowNewDoc: (updater: (value: boolean) => boolean) => void
  readOnly: boolean
  showNewFolder: boolean
  setShowNewFolder: (value: boolean) => void
  openNewFolderDialog: () => void
  searching: boolean
  includeArchive: boolean
  setIncludeArchive: (next: boolean) => void
  results: any[] | null
  clearLibrarySearch: () => void
  visibleResults: any[] | null
  filteredTree: any[]
  tree: any[]
  editor: any
  openDoc: (rel: string) => Promise<void> | void
}

export function LibraryTreeView(props: LibraryTreeViewProps) {
  const { categoryFilter, setCategoryFilter, query, setQuery, runSearch, showNewDoc, setShowNewDoc, readOnly, showNewFolder, setShowNewFolder, openNewFolderDialog, searching, includeArchive, setIncludeArchive, results, clearLibrarySearch, visibleResults, filteredTree, tree, editor, openDoc } = props
  return (
    <>
        {categoryFilter !== 'all' ? (
          <div className="nkb-category-bar" data-nkb-category-bar={categoryFilter} role="status">
            <span className="nkb-category-bar__text">
              正在查看「{knowledgeCategoryLabel(categoryFilter)}」：按知识库一级目录归类
              <span className="nkb-category-bar__hint">，未匹配此分类的资料保留在全部资料</span>
            </span>
            <Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category="">
              查看全部资料
            </Button>
          </div>
        ) : null}
          <aside className="nkb-panel nkb-library__side" aria-label="知识库目录" data-nkb-tree="">
            <div className="nkb-library__sidehead">
              <SearchField
                value={query}
                onChange={(value) => setQuery(value)}
                onSubmit={() => void runSearch()}
                placeholder="搜索文档或文件夹"
                ariaLabel="搜索知识库"
                size="sm"
                fullWidth
                inputData={{ 'data-nkb-search-input': '' }}
              />
              <IconButton
                label={showNewDoc ? '关闭新建文档' : '新建文档'}
                icon={<IconPlusOutlineRegular size={16} />}
                variant="outline"
                size="sm"
                onClick={() => setShowNewDoc((v) => !v)}
                disabled={readOnly}
                aria-expanded={showNewDoc}
                data-nkb-toggle-new-doc=""
              />
              <IconButton
                label={showNewFolder ? '关闭新建文件夹' : '新建文件夹'}
                icon={<IconFolderOpenRegular size={16} />}
                variant="outline"
                size="sm"
                onClick={() => {
                  if (showNewFolder) setShowNewFolder(false)
                  else openNewFolderDialog()
                }}
                disabled={readOnly}
                aria-expanded={showNewFolder}
                title={readOnly ? '只读知识库不能新建文件夹' : '在当前知识库内新建空文件夹'}
                data-nkb-toggle-new-folder=""
              />
            </div>
            <div className="nkb-library__tools">
              <Button
                variant="outline"
                size="sm"
                icon={<IconSearchOutlineRegular size={14} />}
                onClick={() => void runSearch()}
                disabled={searching || !query.trim()}
                data-nkb-search-btn=""
              >{searching ? '搜索中…' : '搜索'}</Button>
              <span className="nkb-check" data-nkb-search-include-archive="" data-nkb-include-archive="">
                <Checkbox
                  checked={includeArchive}
                  onChange={(next) => {
                    setIncludeArchive(next)
                    if (query.trim() && results !== null) void runSearch(next)
                  }}
                  label="包含归档"
                />
              </span>
              {results !== null ? (
                <Button variant="ghost" size="sm" onClick={() => clearLibrarySearch()} data-nkb-search-clear="">清除</Button>
              ) : null}
            </div>
            {includeArchive ? <p className="nkb-search__hint" data-nkb-archive-hint="">已显式包含「10-历史归档」；日常检索默认不命中归档资料。</p> : null}
            <div className="nkb-library__tree">
              {results !== null ? (
                <div className="nkb-search-results" data-nkb-search-results="">
                  <div className="nkb-library__resultshead">
                    <span>
                      搜索结果 · {(visibleResults ?? results).length}
                      {categoryFilter !== 'all' ? `（当前分类：${knowledgeCategoryLabel(categoryFilter)}）` : ''}
                      {includeArchive ? '（含历史归档）' : ''}
                    </span>
                  </div>
                  {(visibleResults ?? results).length === 0 ? (
                    categoryFilter !== 'all' && results.length > 0 ? (
                      <div data-nkb-category-search-empty="">
                        <EmptyState
                          compact
                          title={`「${knowledgeCategoryLabel(categoryFilter)}」分类内没有匹配的文档`}
                          hint={`其他分类有 ${results.length} 条结果。`}
                          action={<Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-search-all-categories="">在全部资料中查看</Button>}
                        />
                      </div>
                    ) : (
                      <EmptyState compact title="没有匹配的文档" hint="换个关键词，或调整「包含归档」后再试。" />
                    )
                  ) : (
                    <div className="nkb-results">
                      {(visibleResults ?? results).map((r: any) => (
                        <Pressable key={r.rel} className="nkb-result" onClick={() => void openDoc(r.rel)} data-nkb-search-result={r.rel}>
                          <span className="nkb-result__title">{r.title} <span className="nkb-result__rel">{r.rel}</span></span>
                          <span className="nkb-result__excerpt">{r.excerpt}</span>
                        </Pressable>
                      ))}
                    </div>
                  )}
                </div>
              ) : filteredTree.length === 0 ? (
                tree.length === 0 ? (
                  <EmptyState compact title="知识库为空" hint="可新建文档或到本地放入文件。" />
                ) : (
                  <div data-nkb-category-empty="">
                    <EmptyState
                      compact
                      title={`「${knowledgeCategoryLabel(categoryFilter)}」分类下暂无资料`}
                      action={<Button variant="outline" size="sm" onClick={() => setCategoryFilter('all')} data-nkb-clear-category-empty="">查看全部资料</Button>}
                    />
                  </div>
                )
              ) : (
                <div className="nkb-tree" role="tree" aria-label="目录树">
                  {filteredTree.map((node) => (
                    <TreeBranch
                      key={node.rel || node.name}
                      node={node}
                      depth={0}
                      currentRel={editor?.rel ?? null}
                      onOpenFile={(rel) => void openDoc(rel)}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>
    </>
  )

}

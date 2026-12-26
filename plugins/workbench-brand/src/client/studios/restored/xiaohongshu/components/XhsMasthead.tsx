/**
 * Xiaohongshu note-studio masthead: editorial opening + real draft status.
 * Purely presentational; every status comes from the caller's existing state.
 */
export interface XhsMastheadProps {
  readonly uid: string
  readonly isReferenceMode: boolean
  readonly persistNote: string
  readonly pageCount: number
  readonly donePageCount: number
  readonly versionCount: number
  readonly historyReady: boolean
  readonly executionReady: boolean
  readonly runningText: boolean
}

export function XhsMasthead({
  uid,
  isReferenceMode,
  persistNote,
  pageCount,
  donePageCount,
  versionCount,
  historyReady,
  executionReady,
  runningText,
}: XhsMastheadProps) {
  const showVersions = historyReady || versionCount > 0
  return (
    <header className="xhs-masthead" aria-labelledby={`${uid}-xhs-studio-title`}>
      <div className="xhs-masthead__copy">
        <p className="xhs-masthead__eyebrow">
          <span className="xhs-masthead__mark" aria-hidden="true" />
          NOTE STUDIO · 小红书笔记工作台
        </p>
        <h1 className="xhs-masthead__title" id={`${uid}-xhs-studio-title`}>
          把想分享的，写成一篇<span className="xhs-masthead__accent">能滑着看的笔记</span>。
        </h1>
        <p className="xhs-masthead__lead">
          从一句想法起稿，或放进参考笔记只拆结构。标题、正文、逐页配图与话题标签都留在这张稿纸上，未发布前可随时改。
        </p>
      </div>
      <dl className="xhs-masthead__meta" aria-label="当前稿件状态">
        <div className="xhs-metaItem">
          <dt>当前路径</dt>
          <dd>{isReferenceMode ? '参考复刻' : '原创笔记'}</dd>
        </div>
        <div className="xhs-metaItem">
          <dt>配图</dt>
          <dd>{pageCount > 0 ? `${donePageCount} / ${pageCount} 页已核验` : '尚未生成配图'}</dd>
        </div>
        <div className="xhs-metaItem">
          <dt>草稿</dt>
          <dd>{persistNote}</dd>
        </div>
        {showVersions ? (
          <div className="xhs-metaItem">
            <dt>版本</dt>
            <dd>{versionCount > 0 ? `已保存 ${versionCount} 个版本` : '尚无已保存版本'}</dd>
          </div>
        ) : null}
        <div className="xhs-metaItem">
          <dt>执行</dt>
          <dd>{runningText ? 'AI 正在处理本稿' : executionReady ? 'AI 执行就绪' : 'AI 执行未就绪'}</dd>
        </div>
      </dl>
    </header>
  )
}

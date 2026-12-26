/**
 * 直播控场区的受控展示组件：流程时间轴、当前章提词面板与右侧控场清单。
 *
 * 活动章节、预演计时、勾选清单与分页状态都由页面入口的 Hook 管理；这里只
 * 接收当前页数据与回调，不读写持久化或宿主服务。
 */
import { LIVE_TIMELINE_PAGE_SIZE } from '../config.ts'
import { Icon } from '../icons.tsx'
import {
  Button,
  Checkbox,
  Pressable,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { LiveChecklistItem, RestoredLiveSegment } from '../types.ts'
import { SegmentDurationField } from './duration-field.tsx'
import { EditableText } from './editable-text.tsx'
import { SidePanelPager } from './side-pager.tsx'

export interface LiveTimelinePanelProps {
  readonly product: string
  readonly segments: readonly RestoredLiveSegment[]
  readonly active: number
  readonly timelinePage: number
  readonly timelinePageCount: number
  readonly timelineItems: readonly RestoredLiveSegment[]
  readonly onAdd: () => void
  readonly onSelect: (index: number) => void
  readonly onPageChange: (next: number) => void
}

export function LiveTimelinePanel({
  product,
  segments,
  active,
  timelinePage,
  timelinePageCount,
  timelineItems,
  onAdd,
  onSelect,
  onPageChange,
}: LiveTimelinePanelProps) {
  return (
    <nav className="slr-tl" aria-label="流程时间轴">
      <div className="slr-tl__list">
        {segments.length === 0 ? (
          <div className="slr-tl__empty">
            <h3>暂无环节</h3>
            <p>
              手动添加一个直播环节，或填好上方主题后点击「生成直播脚本」。
              {product.trim() ? ` 本场主题：${product.trim()}。` : ''}
            </p>
            <Button variant="primary" size="sm" onClick={onAdd}>
              <Icon name="plus" size={13} />
              添加环节
            </Button>
          </div>
        ) : (
          timelineItems.map((seg, localIndex) => {
            const index = timelinePage * LIVE_TIMELINE_PAGE_SIZE + localIndex
            return (
              <Pressable
                key={seg.id}
                className="slr-tl__block"
                data-sel={index === active || undefined}
                style={{ flex: '1 1 0', minHeight: '74px' }}
                onClick={() => onSelect(index)}
              >
                <small>第 {String(index + 1).padStart(2, '0')} 章</small>
                <b>{seg.name.trim() || '未命名环节'}</b>
                {seg.action.trim() ? (
                  <span className="slr-tl__nodes">
                    <span className="slr-node slr-node--互动">互动</span>
                  </span>
                ) : null}
              </Pressable>
            )
          })
        )}
      </div>
      <SidePanelPager
        page={timelinePage}
        pageCount={segments.length ? timelinePageCount : 1}
        onPageChange={onPageChange}
        className="slr-tl__pager"
      />
    </nav>
  )
}

export interface LivePrompterPanelProps {
  readonly segments: readonly RestoredLiveSegment[]
  readonly active: number
  readonly playing: boolean
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onPrevChapter: () => void
  readonly onNextChapter: () => void
  readonly onMove?: (id: string, direction: -1 | 1) => void
  readonly onTogglePlay: () => void
  readonly onOpenPrompter: () => void
  readonly onCopy: (text: string) => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredLiveSegment>) => void
  readonly onAlternate: (seg: RestoredLiveSegment) => void
  readonly onAdd: () => void
}

export function LivePrompterPanel({
  segments,
  active,
  playing,
  editedIds,
  rewriteAvailable,
  running,
  onPrevChapter,
  onNextChapter,
  onMove,
  onTogglePlay,
  onOpenPrompter,
  onCopy,
  onRemove,
  onUpdate,
  onAlternate,
  onAdd,
}: LivePrompterPanelProps) {
  const current = segments.length ? segments[Math.min(active, segments.length - 1)] : null
  return (
    <section className="slr-pm" aria-label="主播提词面板">
      {current ? (
        <>
          <div className="slr-pm__head">
            <span>第 {active + 1} 章 · 当前稿</span>
            <EditableText
              value={current.name}
              onCommit={(next) => onUpdate(current.id, { name: next.trim() || '未命名环节' })}
              ariaLabel={`第 ${active + 1} 章名称`}
              placeholder="章节名称"
              className="slr-pm__name"
              singleLine
            />
          </div>
          <div className="slr-pm__scroll">
            <EditableText
              value={current.spoken}
              onCommit={(next) => onUpdate(current.id, { spoken: next })}
              ariaLabel={`第 ${active + 1} 章口播，可直接编辑`}
              placeholder="写下这一章的主播口播…"
              className="slr-pm__body"
            />
            <div className="slr-pm__note">
              {current.purpose.trim() ? (
                <p>
                  本章目的：<b>{current.purpose.trim()}</b>
                </p>
              ) : null}
              <div className="slr-pm__actionRow">
                <span>互动与动作：</span>
                <EditableText
                  value={current.action}
                  onCommit={(next) => onUpdate(current.id, { action: next })}
                  ariaLabel={`第 ${active + 1} 章互动与动作`}
                  placeholder="补充互动或动作（可选）"
                  className="slr-pm__action"
                  singleLine
                />
              </div>
              <div className="slr-pm__actionRow">
                <SegmentDurationField
                  spoken={current.spoken}
                  durationSec={current.durationSec}
                  ariaLabel={`第 ${active + 1} 章时长（秒，留空按字数估算）`}
                  onCommit={(durationSec) => onUpdate(current.id, { durationSec })}
                />
              </div>
              {editedIds.has(current.id) ? <p className="slr-flag">已手工修改</p> : null}
            </div>
          </div>
          <div className="slr-pm__foot">
            <Button size="sm"
              disabled={active === 0}
              onClick={onPrevChapter}
            >
              上一章
            </Button>
            <Button size="sm"
              disabled={active >= segments.length - 1}
              onClick={onNextChapter}
            >
              下一章
            </Button>
            {onMove ? (
              <>
                <Button size="sm"
                  disabled={active === 0}
                  aria-label={`上移第 ${active + 1} 章`}
                  title="上移这一章，顺序立即保存"
                  onClick={() => onMove(current.id, -1)}
                >
                  <Icon name="up" size={13} />
                  上移
                </Button>
                <Button size="sm"
                  disabled={active >= segments.length - 1}
                  aria-label={`下移第 ${active + 1} 章`}
                  title="下移这一章，顺序立即保存"
                  onClick={() => onMove(current.id, 1)}
                >
                  <Icon name="down" size={13} />
                  下移
                </Button>
              </>
            ) : null}
            <Button size="sm"
              disabled={!rewriteAvailable || running}
              title={
                !rewriteAvailable
                  ? 'AI 执行未就绪，暂不能换一版'
                  : running
                    ? '当前有任务执行中'
                    : '调用官方 AI 改写这一章口播'
              }
              onClick={() => onAlternate(current)}
            >
              <Icon name="refresh" size={13} />
              换一版
            </Button>
            <Button size="sm"
              aria-pressed={playing}
              disabled={segments.length < 2}
              title={segments.length < 2 ? '至少两章后可预演流程' : '本地预演流程（不代表真实时长）'}
              onClick={onTogglePlay}
            >
              <Icon name={playing ? 'pause' : 'play'} size={13} />
              {playing ? '暂停预演' : '预演流程'}
            </Button>
            <Button size="sm"
              onClick={onOpenPrompter}
            >
              <Icon name="expand" size={13} />
              全屏提词器
            </Button>
            <Button size="sm"
              onClick={() => onCopy(current.spoken.trim() || current.name.trim())}
            >
              <Icon name="copy" size={13} />
              复制本章
            </Button>
            <Button tone="danger" size="sm"
              aria-label={`删除第 ${active + 1} 章`}
              onClick={() => onRemove(current.id)}
            >
              <Icon name="trash" size={13} />
              删除
            </Button>
          </div>
          {!rewriteAvailable ? <p className="slr-flag slr-flag--muted">换一版需 AI 执行就绪</p> : null}
        </>
      ) : (
        <div className="slr-pm__empty">
          <h3>还没有直播章节</h3>
          <p>手动添加一个环节开始编辑，或填好上方主题后点击「生成直播脚本」。</p>
          <Button variant="primary" size="sm" onClick={onAdd}>
            <Icon name="plus" size={13} />
            添加环节
          </Button>
        </div>
      )}
    </section>
  )
}

export interface LiveChecklistPanelProps {
  readonly checklist: readonly LiveChecklistItem[]
  readonly done: number
  readonly page: number
  readonly pageCount: number
  readonly items: readonly LiveChecklistItem[]
  readonly checked: Readonly<Record<string, boolean>>
  readonly onCheckedChange: (key: string, checked: boolean) => void
  readonly onPageChange: (next: number) => void
}

export function LiveChecklistPanel({
  checklist,
  done,
  page,
  pageCount,
  items,
  checked,
  onCheckedChange,
  onPageChange,
}: LiveChecklistPanelProps) {
  return (
    <aside className="slr-liv__aside">
      <div className="slr-ck">
        <h5>
          控场清单（{done}/{checklist.length}）
        </h5>
        <div className="slr-ck__list">
          {items.map((item) => (
            <Checkbox
              key={item.key}
              checked={Boolean(checked[item.key])}
              onChange={(next) => onCheckedChange(item.key, next)}
              label={
                <>
                {item.text}
                <small>{item.label}</small>
                </>
              }
            />
          ))}
        </div>
        <SidePanelPager
          page={page}
          pageCount={pageCount}
          onPageChange={onPageChange}
          className="slr-ck__pager"
        />
      </div>
    </aside>
  )
}

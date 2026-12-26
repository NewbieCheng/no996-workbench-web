/**
 * 视频脚本结果区的受控展示组件：手机预览、口播稿列表与分镜表。
 *
 * 活动的分镜、预演计时与自动翻页由页面入口的 Hook 负责；本文件只接收
 * 数据与回调，不持有业务状态。
 */
import { StudioDataTable } from '../../shared/studio-ui.tsx'
import { Button, Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Icon } from '../icons.tsx'
import type { RestoredVideoSegment } from '../types.ts'
import { SegmentDurationField } from './duration-field.tsx'
import { EditableText } from './editable-text.tsx'

interface VideoSegmentToolsProps {
  readonly seg: RestoredVideoSegment
  readonly index: number
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onMove?: (id: string, direction: -1 | 1) => void
  readonly canMoveUp?: boolean
  readonly canMoveDown?: boolean
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
  readonly onRemove: (id: string) => void
}

function VideoSegmentTools({
  seg,
  index,
  rewriteAvailable,
  running,
  onUpdate,
  onMove,
  canMoveUp = false,
  canMoveDown = false,
  onCopy,
  onAlternate,
  onRemove,
}: VideoSegmentToolsProps) {
  return (
    <div className="slr-story__tools">
      <Button size="sm"
        onClick={(event) => {
          event.stopPropagation()
          onCopy(seg.spoken.trim() || seg.name.trim())
        }}
      >
        <Icon name="copy" size={13} />
        复制
      </Button>
      <Button size="sm"
        disabled={!rewriteAvailable || running}
        title={
          !rewriteAvailable
            ? 'AI 执行未就绪，暂不能换一版'
            : running
              ? '当前有任务执行中'
              : '调用官方 AI 改写这一段口播'
        }
        onClick={(event) => {
          event.stopPropagation()
          onAlternate(seg)
        }}
      >
        <Icon name="refresh" size={13} />
        换一版
      </Button>
      {onMove ? (
        <>
          <Button size="sm"
            disabled={!canMoveUp}
            aria-label={`上移第 ${index + 1} 段`}
            title="上移这一段，顺序立即保存"
            onClick={(event) => {
              event.stopPropagation()
              onMove(seg.id, -1)
            }}
          >
            <Icon name="up" size={13} />
            上移
          </Button>
          <Button size="sm"
            disabled={!canMoveDown}
            aria-label={`下移第 ${index + 1} 段`}
            title="下移这一段，顺序立即保存"
            onClick={(event) => {
              event.stopPropagation()
              onMove(seg.id, 1)
            }}
          >
            <Icon name="down" size={13} />
            下移
          </Button>
        </>
      ) : null}
      {!rewriteAvailable ? <span className="slr-flag slr-flag--muted">换一版需 AI 执行就绪</span> : null}
      <span className="slr-timechip">可手动编辑</span>
      <SegmentDurationField
        spoken={seg.spoken}
        durationSec={seg.durationSec}
        ariaLabel={`第 ${index + 1} 段时长（秒，留空按字数估算）`}
        onCommit={(durationSec) => onUpdate(seg.id, { durationSec })}
      />
      <Button tone="danger" size="sm"
        aria-label={`删除第 ${index + 1} 段`}
        onClick={(event) => {
          event.stopPropagation()
          onRemove(seg.id)
        }}
      >
        <Icon name="trash" size={13} />
        删除
      </Button>
    </div>
  )
}

export interface VideoPhonePreviewProps {
  readonly segments: readonly RestoredVideoSegment[]
  readonly active: number
  readonly playing: boolean
  readonly onSelectSegment: (index: number) => void
  readonly onTogglePlay: () => void
}

export function VideoPhonePreview({
  segments,
  active,
  playing,
  onSelectSegment,
  onTogglePlay,
}: VideoPhonePreviewProps) {
  const current = segments.length ? segments[Math.min(active, segments.length - 1)] : null
  return (
    <div className="slr-phone-wrap">
      {current ? (
        <div className="slr-phone" role="img" aria-label="竖屏手机预览">
          <div className="slr-phone__meta">
            <span className="slr-phone__seg-tag">
              {String(active + 1).padStart(2, '0')} · {current.name.trim() || '未命名分镜'}
            </span>
            <span className="slr-phone__timecode">当前稿</span>
          </div>
          <div className="slr-phone__body">
            <p
              className={`slr-phone__cap${
                current.spoken.length > 80
                  ? ' slr-phone__cap--compact'
                  : current.spoken.length > 40
                    ? ' slr-phone__cap--medium'
                    : ''
              }`}
            >
              {current.spoken.trim() || '这一段还没有口播内容。'}
            </p>
          </div>
          {current.visual.trim() ? (
            <div className="slr-phone__hint">
              <div className="slr-phone__hint-label">
                <Icon name="clapper" size={11} />
                <span>画面：</span>
              </div>
              <div className="slr-phone__hint-text">{current.visual.trim()}</div>
            </div>
          ) : null}
          <div className="slr-phone__bar">
            {segments.map((seg, index) => (
              <Pressable
                key={seg.id}
                className="slr-phone__barDot"
                style={{ flex: 1 }}
                data-on={index === active || undefined}
                aria-label={`跳到第 ${index + 1} 段：${seg.name.trim() || '未命名分镜'}`}
                aria-pressed={index === active}
                onClick={() => onSelectSegment(index)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="slr-phone slr-phone--empty" role="img" aria-label="竖屏手机预览（暂无分镜）">
          <div className="slr-phone__meta">
            <span className="slr-phone__seg-tag">竖屏 9:16</span>
            <span className="slr-phone__timecode">当前稿</span>
          </div>
          <div className="slr-phone__body">
            <p className="slr-phone__cap slr-phone__cap--compact">添加分镜后，这里会显示当前段口播。</p>
          </div>
          <div className="slr-phone__bar" aria-hidden="true">
            <span className="slr-phone__barDot slr-phone__barDot--static" />
          </div>
        </div>
      )}
      <div className="slr-phone__play">
        <Button size="sm"
          variant={playing ? 'primary' : 'secondary'}
          aria-pressed={playing}
          disabled={segments.length < 2}
          title={segments.length < 2 ? '至少两段分镜后可预演节奏' : '本地预演节奏（不代表真实时长）'}
          onClick={onTogglePlay}
        >
          <Icon name={playing ? 'pause' : 'play'} size={12} />
          <span>{playing ? '暂停预演' : '预演节奏'}</span>
        </Button>
      </div>
    </div>
  )
}

export interface VideoScriptReadProps {
  readonly product: string
  readonly segments: readonly RestoredVideoSegment[]
  readonly active: number
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onMove?: (id: string, direction: -1 | 1) => void
  readonly onSelect: (index: number) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onAdd: () => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
  readonly onRemove: (id: string) => void
}

export function VideoScriptRead({
  product,
  segments,
  active,
  editedIds,
  rewriteAvailable,
  running,
  onMove,
  onSelect,
  onUpdate,
  onAdd,
  onCopy,
  onAlternate,
  onRemove,
}: VideoScriptReadProps) {
  return (
    <div className="slr-script-read" aria-label="口播稿">
      {segments.length === 0 ? (
        <div className="slr-empty">
          <h3>还没有口播稿</h3>
          <p>
            手动添加一条分镜，或填好左侧主题后点击「生成视频脚本」。
            {product.trim() ? ` 当前主题：${product.trim()}。` : ' 当前还没有填写主题。'}
          </p>
          <Button variant="primary" size="sm" onClick={onAdd}>
            <Icon name="plus" size={13} />
            添加分镜
          </Button>
        </div>
      ) : (
        segments.map((seg, index) => (
          <article
            key={seg.id}
            className={`slr-script-block${index === active ? ' is-active' : ''}`}
            data-sel={index === active || undefined}
            aria-label={`第 ${index + 1} 段 ${seg.name.trim() || '未命名分镜'}`}
            onClick={() => onSelect(index)}
          >
            <div className="slr-script-block__head">
              <span className="slr-script-block__no">{String(index + 1).padStart(2, '0')}</span>
              <EditableText
                value={seg.name}
                onCommit={(next) => onUpdate(seg.id, { name: next.trim() || '未命名分镜' })}
                ariaLabel={`第 ${index + 1} 段名称`}
                placeholder="分镜名称"
                className="slr-script-block__name"
                singleLine
              />
              {seg.purpose.trim() ? <span className="slr-script-block__purpose">{seg.purpose.trim()}</span> : null}
              {editedIds.has(seg.id) ? <span className="slr-flag">已手工修改</span> : null}
            </div>
            <EditableText
              value={seg.spoken}
              onCommit={(next) => onUpdate(seg.id, { spoken: next })}
              ariaLabel={`第 ${index + 1} 段口播，可直接编辑`}
              placeholder="写下这一段的台词或口播…"
              className="slr-script-block__spoken"
            />
            <div className="slr-script-block__visualRow">
              <span className="slr-story__visualLabel">画面：</span>
              <EditableText
                value={seg.visual}
                onCommit={(next) => onUpdate(seg.id, { visual: next })}
                ariaLabel={`第 ${index + 1} 段画面提示`}
                placeholder="补充画面提示（可选）"
                className="slr-story__visual"
                singleLine
              />
            </div>
            <VideoSegmentTools
              seg={seg}
              index={index}
              rewriteAvailable={rewriteAvailable}
              running={running}
              onUpdate={onUpdate}
              onMove={onMove}
              canMoveUp={index > 0}
              canMoveDown={index < segments.length - 1}
              onCopy={onCopy}
              onAlternate={onAlternate}
              onRemove={onRemove}
            />
          </article>
        ))
      )}
    </div>
  )
}

export interface VideoStoryboardProps {
  readonly product: string
  readonly segments: readonly RestoredVideoSegment[]
  readonly active: number
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onMove?: (id: string, direction: -1 | 1) => void
  readonly onSelect: (index: number) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onAdd: () => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
  readonly onRemove: (id: string) => void
}

export function VideoStoryboard({
  product,
  segments,
  active,
  rewriteAvailable,
  running,
  onMove,
  onSelect,
  onUpdate,
  onAdd,
  onCopy,
  onAlternate,
  onRemove,
}: VideoStoryboardProps) {
  const current = segments.length ? segments[Math.min(active, segments.length - 1)] : null
  const activeId = current?.id
  const indexOf = (id: string): number => segments.findIndex((item) => item.id === id)
  return (
    <div className="slr-storyboard" aria-label="分镜表">
      {segments.length === 0 ? (
        <div className="slr-empty">
          <h3>还没有分镜</h3>
          <p>
            手动添加一条分镜，或填好左侧主题后点击「生成视频脚本」。
            {product.trim() ? ` 当前主题：${product.trim()}。` : ' 当前还没有填写主题。'}
          </p>
          <Button variant="primary" size="sm" onClick={onAdd}>
            <Icon name="plus" size={13} />
            添加分镜
          </Button>
        </div>
      ) : (
        <>
          <StudioDataTable<RestoredVideoSegment>
            className="slr-storyboard__table"
            columns={[
              {
                key: 'no',
                label: '序号',
                width: '56px',
                render: (seg) => (
                  <span className="slr-storyboard__no">{String(indexOf(seg.id) + 1).padStart(2, '0')}</span>
                ),
              },
              {
                key: 'name',
                label: '分镜',
                width: '132px',
                render: (seg) => (
                  <EditableText
                    value={seg.name}
                    onCommit={(next) => onUpdate(seg.id, { name: next.trim() || '未命名分镜' })}
                    ariaLabel={`${seg.name.trim() || '分镜'}名称`}
                    placeholder="分镜名称"
                    className="slr-table-editable slr-table-editable--name"
                    singleLine
                  />
                ),
              },
              {
                key: 'spoken',
                label: '口播',
                render: (seg) => (
                  <EditableText
                    value={seg.spoken}
                    onCommit={(next) => onUpdate(seg.id, { spoken: next })}
                    ariaLabel={`${seg.name.trim() || '分镜'}口播，可直接编辑`}
                    placeholder="写下这一段的台词或口播…"
                    className="slr-table-editable slr-table-editable--spoken"
                  />
                ),
              },
              {
                key: 'visual',
                label: '画面',
                render: (seg) => (
                  <EditableText
                    value={seg.visual}
                    onCommit={(next) => onUpdate(seg.id, { visual: next })}
                    ariaLabel={`${seg.name.trim() || '分镜'}画面提示`}
                    placeholder="补充画面提示（可选）"
                    className="slr-table-editable"
                    singleLine
                  />
                ),
              },
            ]}
            rows={segments}
            rowKey={(seg) => seg.id}
            selectedKey={activeId}
            onRowClick={(seg) => onSelect(Math.max(0, indexOf(seg.id)))}
            actions={(seg) => (
              <VideoSegmentTools
                seg={seg}
                index={indexOf(seg.id)}
                rewriteAvailable={rewriteAvailable}
                running={running}
                onUpdate={onUpdate}
                onMove={onMove}
                canMoveUp={indexOf(seg.id) > 0}
                canMoveDown={indexOf(seg.id) < segments.length - 1}
                onCopy={onCopy}
                onAlternate={onAlternate}
                onRemove={onRemove}
              />
            )}
          />
          <div className="slr-storyboard__foot">
            <span className="slr-timechip">点选一行可在「口播稿」里预览该段</span>
            {!rewriteAvailable ? <span className="slr-flag slr-flag--muted">换一版需 AI 执行就绪</span> : null}
            <Button variant="primary" size="sm" onClick={onAdd}>
              <Icon name="plus" size={13} />
              添加分镜
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

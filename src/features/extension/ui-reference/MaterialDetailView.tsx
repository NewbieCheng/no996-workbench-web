import { useEffect, useState } from 'react'
import type { Dispatch } from 'react'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Play,
  Trash2,
} from 'lucide-react'
import { createPreviewNotice } from '../../../local/ui-reference/index.ts'
import type { UiPreviewNotice } from '../../../local/ui-reference/index.ts'
import ExtensionConfirmDialog from './ConfirmDialog.tsx'
import { PLATFORM_META } from './fixtures.ts'
import { defaultMediaTab, platformBadgeClass } from './model.ts'
import type {
  ExtensionAction,
  MaterialMediaTab,
  SavedMaterial,
} from './types.ts'

export interface MaterialDetailViewProps {
  material: SavedMaterial
  materials: readonly SavedMaterial[]
  dispatch: Dispatch<ExtensionAction>
  onNotice?: (notice: UiPreviewNotice) => void
}

interface MediaChip {
  key: string
  label: string
  tab: MaterialMediaTab
  index: number
}

const MEDIA_TAB_ORDER: readonly MaterialMediaTab[] = ['image', 'video', 'cover']

export default function MaterialDetailView({
  material,
  materials,
  dispatch,
  onNotice,
}: MaterialDetailViewProps) {
  const [mediaTab, setMediaTab] = useState<MaterialMediaTab>(() => defaultMediaTab(material))
  const [mediaIndex, setMediaIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    setMediaTab(defaultMediaTab(material))
    setMediaIndex(0)
    setLightboxOpen(false)
    setConfirmDelete(false)
  }, [material.id])

  const meta = PLATFORM_META[material.platformId]
  const media = material.media

  const counts: Record<MaterialMediaTab, number> = {
    image: media.images.length,
    video: media.videos.length,
    cover: media.covers.length,
  }
  const tabLabels: Record<MaterialMediaTab, string> = {
    image: `图片 ${counts.image}`,
    video: `视频 ${counts.video}`,
    cover: `封面 ${counts.cover}`,
  }
  const activeList: readonly string[] =
    mediaTab === 'image' ? media.images : mediaTab === 'video' ? media.videos : media.covers
  const listLength = activeList.length
  const activeIndex = listLength > 0 ? Math.min(mediaIndex, listLength - 1) : 0
  const poster = media.covers[0] ?? media.images[0]
  const attachmentChips: MediaChip[] = [
    ...media.covers.map((_, index) => ({
      key: `cover-${index}`,
      label: media.covers.length > 1 ? `封面 ${index + 1}` : '封面',
      tab: 'cover' as const,
      index,
    })),
    ...media.images.map((_, index) => ({
      key: `image-${index}`,
      label: `图片 ${index + 1}`,
      tab: 'image' as const,
      index,
    })),
    ...media.videos.map((_, index) => ({
      key: `video-${index}`,
      label: `视频 ${index + 1}`,
      tab: 'video' as const,
      index,
    })),
  ]

  function preview(label: string, effect: string) {
    onNotice?.(createPreviewNotice(label, { target: material.title, effect }))
  }

  function selectMediaTab(tab: MaterialMediaTab) {
    setMediaTab(tab)
    setMediaIndex(0)
    setLightboxOpen(false)
  }

  function selectAttachment(chip: MediaChip) {
    setMediaTab(chip.tab)
    setMediaIndex(chip.index)
    setLightboxOpen(false)
  }

  function emptyText(): string {
    if (mediaTab === 'video') return '暂无视频（示例素材不含真实视频文件）'
    if (mediaTab === 'cover') return '暂无封面'
    return '暂无图片'
  }

  const statsChips = [
    `赞 ${material.likes}`,
    `评 ${material.comments}`,
    `藏 ${material.collects}`,
  ]

  return (
    <div className="extref-detail" data-testid="material-detail-view">
      <div className="extref-detail__toolbar">
        <button
          type="button"
          className="extref-btn extref-btn--ghost extref-btn--sm"
          onClick={() => dispatch({ type: 'close-material-detail' })}
        >
          <ArrowLeft size={16} /> 返回素材库
        </button>
        <div className="extref-detail__toolbar-actions">
          <button
            type="button"
            className="extref-btn extref-btn--outline extref-btn--sm"
            onClick={() => preview('复制原帖链接', '仅展示复制入口位置，不访问真实链接，也不写入剪贴板。')}
          >
            <Copy size={14} /> 复制原帖链接
          </button>
          <button
            type="button"
            className="extref-btn extref-btn--ghost extref-btn--sm"
            onClick={() => preview('打开原文', '仅展示“打开原文”入口，不打开外部页面或网络地址。')}
          >
            <ExternalLink size={14} /> 打开原文
          </button>
          <button
            type="button"
            className="extref-btn extref-btn--danger-ghost extref-btn--sm"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={14} /> 删除
          </button>
        </div>
      </div>

      <div className="extref-detail__layout">
        <aside className="extref-rail" aria-label="素材列表">
          <div className="extref-rail__head">
            <span>记录</span>
            <strong>{materials.length}</strong>
          </div>
          <ul className="extref-rail__list">
            {materials.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`extref-rail__item${item.id === material.id ? ' is-active' : ''}`}
                  aria-current={item.id === material.id ? 'true' : undefined}
                  onClick={() => dispatch({ type: 'open-material-detail', id: item.id })}
                >
                  <span className="extref-rail__thumb" aria-hidden="true">
                    {item.media.covers[0] ?? item.media.images[0] ? (
                      <img
                        src={item.media.covers[0] ?? item.media.images[0]}
                        alt=""
                        width={40}
                        height={50}
                      />
                    ) : (
                      '·'
                    )}
                  </span>
                  <span className="extref-rail__copy">
                    <strong>{item.title}</strong>
                    <span>{item.author || '未知作者'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="extref-stage">
          <header className="extref-stage__head">
            <h2 className="extref-stage__title">{material.title}</h2>
            <p className="extref-stage__meta">
              {meta.label}
              {material.author ? ` · ${material.author}` : ' · 未知作者'}
            </p>
            <div className="extref-stage__chips">
              {statsChips.map((chip) => (
                <span key={chip} className="extref-stat-chip">
                  {chip}
                </span>
              ))}
              <span className="extref-stat-chip extref-stat-chip--soft">
                来自：{material.batchTitle}
              </span>
            </div>
          </header>

          <section className="extref-media-panel" aria-label="媒体预览">
            <div className="extref-media-tabs" role="tablist" aria-label="媒体类型">
              {MEDIA_TAB_ORDER.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={mediaTab === tab}
                  className={`extref-media-tabs__btn${mediaTab === tab ? ' is-active' : ''}`}
                  disabled={counts[tab] === 0}
                  onClick={() => selectMediaTab(tab)}
                >
                  {tabLabels[tab]}
                </button>
              ))}
            </div>

            {mediaTab === 'video' && listLength > 0 ? (
              <div className="extref-media-frame extref-media-frame--video">
                {poster ? (
                  <img className="extref-media-frame__image" src={poster} alt={`${material.title} 视频封面（示例）`} />
                ) : (
                  <div className="extref-media-frame__placeholder">视频预览（示例）</div>
                )}
                <div className="extref-media-frame__shade" aria-hidden="true" />
                <button
                  type="button"
                  className="extref-play-btn"
                  aria-label="播放视频示例"
                  onClick={() => setLightboxOpen(true)}
                >
                  <Play size={22} fill="currentColor" />
                  <span>点击播放（示例）</span>
                </button>
              </div>
            ) : listLength > 0 && activeList[activeIndex] ? (
              <div className="extref-media-frame">
                <img
                  key={activeList[activeIndex]}
                  className="extref-media-frame__image"
                  src={activeList[activeIndex]}
                  alt={`${material.title}（${activeIndex + 1}/${listLength}）`}
                />
                {listLength > 1 ? (
                  <>
                    <button
                      type="button"
                      className="extref-carousel-btn extref-carousel-btn--prev"
                      aria-label="上一张示例图片"
                      onClick={() => setMediaIndex((activeIndex - 1 + listLength) % listLength)}
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <button
                      type="button"
                      className="extref-carousel-btn extref-carousel-btn--next"
                      aria-label="下一张示例图片"
                      onClick={() => setMediaIndex((activeIndex + 1) % listLength)}
                    >
                      <ChevronRight size={20} />
                    </button>
                    <span className="extref-carousel-meta">
                      {activeIndex + 1}/{listLength}
                    </span>
                  </>
                ) : null}
              </div>
            ) : (
              <div className="extref-media-frame extref-media-frame--empty">
                <span>{emptyText()}</span>
                <button
                  type="button"
                  className="extref-link-btn"
                  onClick={() => preview('打开原文', '仅展示入口位置，不打开外部链接。')}
                >
                  打开原文
                </button>
              </div>
            )}

            <div className="extref-attach-block">
              <span className="extref-attach-block__label">附件</span>
              <div className="extref-attach-list">
                {attachmentChips.map((chip) => {
                  const active = mediaTab === chip.tab && activeIndex === chip.index
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      className={`extref-attach-chip${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => selectAttachment(chip)}
                    >
                      {chip.label}
                    </button>
                  )
                })}
                {attachmentChips.length === 0 ? <span className="extref-muted-text">暂无附件</span> : null}
              </div>
            </div>
          </section>

          <section className="extref-stage__body">
            <div className="extref-stage__body-head">
              <span className="extref-attach-block__label">正文（虚构示例）</span>
              <span className="extref-stage__time">采集时间：{material.captureTimeLabel}</span>
            </div>
            <p className="extref-stage__content">{material.body || '暂无正文'}</p>
            <div className="extref-tag-row">
              <span className={`extref-platform-badge ${platformBadgeClass(material.platformId)}`} aria-hidden="true">
                {meta.badge}
              </span>
              {material.tags.map((tag) => (
                <span key={tag} className="extref-tag">
                  #{tag}
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>

      {lightboxOpen ? (
        <div className="extref-lightbox" role="dialog" aria-modal="true" aria-label="视频预览（示例）">
          <button
            type="button"
            className="extref-lightbox__backdrop"
            aria-label="关闭视频预览"
            onClick={() => setLightboxOpen(false)}
          />
          <div className="extref-lightbox__panel">
            <div className="extref-lightbox__top">
              <strong>视频预览（示例）</strong>
              <button
                type="button"
                className="extref-btn extref-btn--ghost extref-btn--xs"
                onClick={() => setLightboxOpen(false)}
              >
                关闭
              </button>
            </div>
            <div className="extref-lightbox__stage">
              <span className="extref-lightbox__icon" aria-hidden="true">
                <Play size={28} />
              </span>
              <strong>{material.title}</strong>
              <p>视频播放器占位 · UI 预览不加载真实视频文件或网络流。</p>
            </div>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <ExtensionConfirmDialog
          title="删除这条示例素材？"
          message={`确定从当前预览素材库移除「${material.title}」？仅影响本页内存示例，不会改动任何真实数据。`}
          confirmLabel="删除示例素材"
          tone="danger"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false)
            dispatch({ type: 'delete-materials', ids: [material.id] })
          }}
        />
      ) : null}
    </div>
  )
}

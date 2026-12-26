import { useRef, useState, type CSSProperties, type RefObject } from 'react'
import {
  Button,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../glyphs.tsx'
import { renderRichText } from '../render.tsx'
import { IMAGE_BLOCK, splitBlocks, type ImageBlockRef } from '../article.ts'
import { normalizeWechatBlockIds } from '../model.ts'
import { TEMPLATES, THEMES, WECHAT_TITLE_MAX, type ArticleTemplate, type WechatThemeKey } from '../options.ts'

export interface WechatPreviewPanelProps {
  readonly uid: string
  readonly title: string
  readonly content: string
  /** Stable block IDs aligned with splitBlocks(content); old callers may omit. */
  readonly blockIds?: readonly string[]
  readonly articleTemplate: ArticleTemplate
  readonly themeKey: WechatThemeKey
  readonly displayTitle: string
  readonly previewEditing: boolean
  readonly selectedImage: number | null
  readonly persistNote: string
  readonly images: readonly ImageBlockRef[]
  readonly previewRef: RefObject<HTMLElement>
  readonly onToggleEditing: () => void
  readonly onTitleChange: (value: string) => void
  readonly onContentChange: (value: string) => void
  readonly onInsertHeading: () => void
  readonly onSelectTheme: (key: WechatThemeKey) => void
  /** Local layout switch only: changes the paper's class, never the text or image order. */
  readonly onSelectTemplate?: (template: ArticleTemplate) => void
  readonly onSelectImage: (index: number | null) => void
  readonly onImageFiles: (files: FileList | null, replaceBlockIndex: number | null) => void
  readonly onMoveSelectedImage: (direction: -1 | 1) => void
  readonly onRemoveSelectedImage: () => void
  readonly onCopyMarkdown: () => void
  readonly onCopyPlain: () => void
  readonly onCopyWechat: () => void
  readonly onDownloadHtml?: () => void
  /** Optional: point at a title, body block or image to carry a located draft to the native chat. */
  readonly onTargetPick?: (target: { readonly id: string; readonly label: string; readonly text: string }) => void
  /** True while article AI work or another native-draft handoff is in flight. */
  readonly targetDisabled?: boolean
}

/** 校样台：右侧独立的排版、校样与取走栏。文案与图片顺序只由传入的稿子决定。 */
export function WechatPreviewPanel(props: WechatPreviewPanelProps) {
  const {
    uid, title, content, articleTemplate, themeKey, displayTitle, previewEditing,
    selectedImage, persistNote, images, previewRef,
  } = props
  const imageFileRef = useRef<HTMLInputElement | null>(null)
  const replaceImageRef = useRef<HTMLInputElement | null>(null)
  const replaceTargetRef = useRef<number | null>(null)
  const [targeting, setTargeting] = useState(false)

  const selectedTheme = THEMES.find((theme) => theme.key === themeKey) ?? THEMES[0]
  const selectedTemplate = TEMPLATES.find((template) => template.value === articleTemplate) ?? TEMPLATES[0]
  const articleStyle = { '--no996-article-color': selectedTheme.color } as CSSProperties
  const targetUnavailable = Boolean(props.targetDisabled)
  const blocks = splitBlocks(content)
  const blockIds = normalizeWechatBlockIds(props.blockIds, blocks)
  const paragraphs = content.trim() ? blocks.length : 0
  const headingCount = content.split('\n').filter((line) => /^#{2,4}\s+/.test(line.trim())).length

  const pick = (target: { id: string; label: string; text: string }) => {
    if (!targeting || !props.onTargetPick) return
    props.onTargetPick(target)
    setTargeting(false)
  }
  const targetProps = (
    id: string,
    label: string,
    text: string,
    mode: 'text' | 'image' = 'text',
    disabled = false,
  ) => {
    if (!targeting || !props.onTargetPick || targetUnavailable) return {}
    const pickWhole = () => {
      if (!disabled) pick({ id, label, text })
    }
    const pickFromTextMouseUp = (event: {
      currentTarget: EventTarget
      stopPropagation(): void
    }) => {
      event.stopPropagation()
      if (disabled) return
      if (typeof window !== 'undefined') {
        const selection = window.getSelection()
        if (selection && !selection.isCollapsed) {
          const anchor = selection.anchorNode
          const focus = selection.focusNode
          const container = event.currentTarget as Node
          const inside = anchor && focus && container.contains(anchor) && container.contains(focus)
          if (!inside) return
          const selectedText = selection.toString()
          if (selectedText.trim()) {
            pick({ id, label: `${label} · 选段`, text: selectedText })
            return
          }
        }
      }
      pickWhole()
    }
    return {
      'data-studio-target': id,
      'data-studio-target-label': label,
      role: 'button' as const,
      tabIndex: 0,
      title: `指哪改：${label}`,
      style: { cursor: 'crosshair', outline: '1px dashed var(--primary, #007e73)', outlineOffset: 3 },
      ...(mode === 'image'
        ? {
            onClick: (event: { stopPropagation(): void }) => {
              event.stopPropagation()
              pickWhole()
            },
          }
        : { onMouseUp: pickFromTextMouseUp }),
      onKeyDown: (event: { key: string; preventDefault(): void; stopPropagation(): void }) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        event.stopPropagation()
        pickWhole()
      },
    }
  }

  const articleBody = content.trim() ? (
    blocks.map((block, blockIndex) => {
      const blockId = blockIds[blockIndex] ?? String(blockIndex)
      const match = IMAGE_BLOCK.exec(block)
      if (match) {
        const imageIndex = images.findIndex((item) => item.blockIndex === blockIndex)
        const selected = selectedImage !== null && imageIndex === selectedImage
        return (
          <img
            key={`${uid}-img-${blockId}`}
            className="wx-paperImage"
            src={match[2]}
            alt={match[1] || '配图'}
            onClick={() => props.onSelectImage(imageIndex >= 0 ? imageIndex : null)}
            style={{
              cursor: 'pointer',
              outline: selected ? '2px solid var(--primary, #007e73)' : 'none',
              outlineOffset: 2,
            }}
            {...targetProps(`image:${blockId}`, `配图 ${imageIndex + 1}${match[1] ? `「${match[1]}」` : ''}`, match[1] || '', 'image')}
          />
        )
      }
      return (
        <div
          className="no996-preview-rich"
          key={`${uid}-block-${blockId}`}
          {...targetProps(`content:${blockId}`, `正文第 ${blockIndex + 1} 段`, block)}
        >
          {renderRichText(block, `${uid}-article-${blockId}`)}
        </div>
      )
    })
  ) : (
    <div className="no996-preview-empty wx-paperEmpty">
      <p className="wx-paperEmpty__title">这一页，还空着。</p>
      <p className="wx-paperEmpty__hint">
        在左侧写下写作要求并生成初稿，或切到「已有正文」把现成的稿子贴进来；标题与正文会在这里同步排出纸面。
      </p>
      <div className="wx-paperEmpty__rule" aria-hidden="true"><span /><span /><span /></div>
    </div>
  )

  return (
    <section className="wx-panel wx-preview" aria-label="公众号预览">
      <header className="wx-panelHead wx-proofTop">
        <div className="wx-proofTop__identity">
          <p className="wx-eyebrow">校样台 <span aria-hidden="true">/</span> PROOF</p>
          <div className="wx-proofTop__titleRow">
            <span className="wx-panelTitle">排版与校样</span>
            <span className="no996-preview-badge">仅本地 · 未发布</span>
          </div>
        </div>
        <div className="wx-proofTop__view">
          <Button size="sm"
            aria-pressed={previewEditing}
            onClick={() => {
              setTargeting(false)
              props.onToggleEditing()
            }}
            icon={<Glyph name={previewEditing ? 'book' : 'wand'} size={12} />}
          >
            {previewEditing ? '预览' : '编辑'}
          </Button>
          {props.onTargetPick ? (
            <Button
              size="sm"
              aria-pressed={targeting}
              data-studio-action="target-pick"
              disabled={targetUnavailable ? !targeting : previewEditing && !targeting}
              title={targetUnavailable && !targeting ? '正在执行或带入中，稍候再选位置；原稿保持不变' : undefined}
              onClick={() => setTargeting((value) => !value)}
              icon={<Glyph name="wand" size={12} />}
            >
              {targeting ? '选好了' : '指哪改'}
            </Button>
          ) : null}
          <Button size="sm"
            onClick={() => imageFileRef.current?.click()}
            icon={<Glyph name="image" size={12} />}
          >
            插图
          </Button>
        </div>
        <Input
          ref={imageFileRef}
          className="ssc-fileHidden"
          containerClassName="ssc-fileHiddenField"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          aria-label="选择要插入的图片"
          onChange={(event) => {
            const files = event.target.files
            props.onImageFiles(files, null)
            event.target.value = ''
          }}
        />
        <Input
          ref={replaceImageRef}
          className="ssc-fileHidden"
          containerClassName="ssc-fileHiddenField"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          aria-label="选择要更换的图片"
          onChange={(event) => {
            const files = event.target.files
            const target = replaceTargetRef.current
            props.onImageFiles(files, target)
            replaceTargetRef.current = null
            event.target.value = ''
          }}
        />
      </header>

      <div className="wx-proofControls">
        <div className="wx-proofRow">
          <span className="wx-proofRow__label">主题</span>
          <div className="wx-themeRail" role="group" aria-label="排版风格">
            {THEMES.map((theme) => (
              <Pressable
                key={theme.key}
                className="ssc-theme-dot wx-themePick"
                aria-label={`排版风格：${theme.name}`}
                aria-pressed={themeKey === theme.key}
                title={theme.name}
                onClick={() => props.onSelectTheme(theme.key)}
              >
                <span
                  className="wx-themePick__chip"
                  style={{ backgroundColor: theme.color }}
                  aria-hidden="true"
                />
                <span className="wx-themePick__name">{theme.name}</span>
                {themeKey === theme.key ? <span className="wx-themePick__on" aria-hidden="true">✓</span> : null}
              </Pressable>
            ))}
          </div>
        </div>
        {props.onSelectTemplate ? (
          <div className="wx-proofRow">
            <span className="wx-proofRow__label">版式</span>
            <div className="wx-templateRail" role="group" aria-label="文章版式">
              {TEMPLATES.map((template) => (
                <Pressable
                  key={template.value}
                  className="wx-templatePick"
                  aria-pressed={articleTemplate === template.value}
                  onClick={() => props.onSelectTemplate?.(template.value)}
                >
                  <span className={`wx-templatePick__glyph is-${template.value}`} aria-hidden="true" />
                  {template.label}
                </Pressable>
              ))}
            </div>
          </div>
        ) : null}
        <p className="wx-proofControls__note">主题与版式只改变纸面样式，不改文字、图片顺序或分区；当前纸面为「{selectedTheme.name} · {selectedTemplate.label}」。</p>
      </div>

      {targeting ? (
        <p className="ssc-hint wx-targetHint" role="status" data-studio-target-hint="">
          点标题、段落或图片；正文里拖选一小段后松手，就只带选段。不会自动发送，也不会修改原文。
        </p>
      ) : null}

      {images.length > 0 ? (
        <div className="wx-imageRail" aria-label="已插入图片管理">
          <span className="ssc-hint">图片 {images.length} 张（点选预览中的图片可调整）</span>
          {images.map((image, index) => (
            <span key={image.id ?? `${image.blockIndex}-${index}`} className="wx-imageRail__item">
              <Pressable
                className="ssc-text-btn wx-imageThumb"
                aria-pressed={selectedImage === index}
                aria-label={`选择配图 ${index + 1}`}
                onClick={() => props.onSelectImage(index)}
              >
                <img
                  src={image.url}
                  alt={image.alt || `配图 ${index + 1}`}
                />
              </Pressable>
              {selectedImage === index ? (
                <>
                  <Pressable
                    className="ssc-text-btn"
                    disabled={image.blockIndex <= 0}
                    onClick={() => props.onMoveSelectedImage(-1)}
                  >
                    前移
                  </Pressable>
                  <Pressable
                    className="ssc-text-btn"
                    disabled={image.blockIndex >= blocks.length - 1}
                    onClick={() => props.onMoveSelectedImage(1)}
                  >
                    后移
                  </Pressable>
                  <Pressable
                    className="ssc-text-btn"
                    onClick={() => {
                      replaceTargetRef.current = image.blockIndex
                      replaceImageRef.current?.click()
                    }}
                  >
                    更换图片
                  </Pressable>
                  <Pressable className="ssc-text-btn" onClick={props.onRemoveSelectedImage}>
                    删除图片
                  </Pressable>
                </>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}

      <div className="wx-panelBody wx-previewBody">
        <div className="studio-preview-canvas">
          {previewEditing ? (
            <div className="no996-wechat-editor wx-editorSheet">
              <div className="wx-editorSheet__head">
                <span className="wx-eyebrow">编辑原稿 · DRAFT</span>
                <span className="ssc-hint">改动会实时写回当前稿；切回「预览」即可看到排版后的纸面。</span>
              </div>
              <label className="no996-sr-only" htmlFor={`${uid}-title`}>
                文章标题
              </label>
              <Input
                id={`${uid}-title`}
                type="text"
                containerClassName="editor-titleField"
                inputClassName="editor-title"
                data-studio-field="title"
                aria-label="文章标题"
                value={title}
                maxLength={WECHAT_TITLE_MAX}
                placeholder="输入文章标题，例如：AI 时代，什么能力更值钱？"
                onChange={(event) => props.onTitleChange(event.target.value)}
              />
              <div className="no996-editor-meta">
                <span>
                  {title.length}/{WECHAT_TITLE_MAX}
                </span>
                <Pressable className="ssc-text-btn" onClick={props.onInsertHeading}>
                  插入小标题
                </Pressable>
              </div>
              <div className="editor-bodyWrap">
                <label className="no996-sr-only" htmlFor={`${uid}-body`}>
                  正文
                </label>
                <TextArea
                  id={`${uid}-body`}
                  containerClassName="editor-bodyField"
                  textareaClassName="editor-body-input"
                  data-studio-field="body"
                  aria-label="正文"
                  rows={16}
                  value={content}
                  placeholder={'写文章正文…\n\n用「## 小标题」分节，空行分段；切回预览会同步显示排版。图片用「## 小标题」后空行插入。'}
                  onChange={(event) => props.onContentChange(event.target.value)}
                />
              </div>
              <div className="no996-editor-foot">
                <span>{persistNote} · 未发布</span>
                <span>{content.length} 字</span>
              </div>
            </div>
          ) : (
            <div className="no996-wechat-preview">
              <article
                ref={previewRef}
                className={`no996-wechat-paper no996-article-preview is-${articleTemplate}`}
                style={articleStyle}
                data-theme={themeKey}
                data-template={articleTemplate}
              >
                <div className="wx-paperMasthead">
                  <span className="no996-paper-kicker">公众号文章 · 本地排版预览</span>
                  <span className="wx-paperMeta">{selectedTheme.name} · {selectedTemplate.label}</span>
                </div>
                <h1
                  className="no996-article-title"
                  {...targetProps('title', '标题', displayTitle)}
                >
                  {displayTitle}
                </h1>
                {articleBody}
              </article>
            </div>
          )}
        </div>
      </div>

      <footer className="wx-proofFoot">
        <div className="wx-proofFoot__head">
          <span className="wx-eyebrow">取走 <span aria-hidden="true">/</span> EXPORT</span>
          <span className="ssc-hint">{persistNote} · 未发布</span>
        </div>
        <div className="wx-exportRow">
          <Button variant="primary" size="sm"
            data-studio-action="copy-wechat"
            onClick={props.onCopyWechat}
            icon={<Glyph name="send" size={12} />}
          >
            复制到公众号
          </Button>
          <Button size="sm" onClick={props.onCopyPlain}>
            复制纯文本
          </Button>
          <Button size="sm"
            onClick={props.onCopyMarkdown}
            icon={<Glyph name="clipboard" size={12} />}
          >
            复制 Markdown
          </Button>
          <Button
            size="sm"
            data-studio-action="download-html"
            disabled={!content.trim()}
            title={content.trim() ? '下载当前标题与正文的独立 .html 文件；不含编辑控件、选中框或脚本' : '还没有可导出的正文'}
            onClick={props.onDownloadHtml}
            icon={<Glyph name="book" size={12} />}
          >
            下载 HTML
          </Button>
        </div>
        <p className="ssc-hint wx-exportNote">
          {content.trim()
            ? '导出只含当前标题与正文；服务端样式、编辑控件、选中框与脚本都不会进入文件。'
            : '还没有正文：复制与下载不会生成空文件。'}
        </p>
        <dl className="wx-colophon" aria-label="稿纸数据">
          <div><dt>标题</dt><dd>{title.length}/{WECHAT_TITLE_MAX}</dd></div>
          <div><dt>正文</dt><dd>{content.length} 字</dd></div>
          <div><dt>段落</dt><dd>{paragraphs}</dd></div>
          <div><dt>小节</dt><dd>{headingCount}</dd></div>
          <div><dt>配图</dt><dd>{images.length} 张</dd></div>
        </dl>
      </footer>
    </section>
  )
}

import { useRef, type CSSProperties, type RefObject } from 'react'
import {
  Button,
  Input,
  Pressable,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { Glyph } from '../glyphs.tsx'
import { renderRichText } from '../render.tsx'
import { IMAGE_BLOCK, splitBlocks, type ImageBlockRef } from '../article.ts'
import { THEMES, WECHAT_TITLE_MAX, type ArticleTemplate, type WechatThemeKey } from '../options.ts'

export interface WechatPreviewPanelProps {
  readonly uid: string
  readonly title: string
  readonly content: string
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
  readonly onSelectImage: (index: number | null) => void
  readonly onImageFiles: (files: FileList | null, replaceBlockIndex: number | null) => void
  readonly onMoveSelectedImage: (direction: -1 | 1) => void
  readonly onRemoveSelectedImage: () => void
  readonly onCopyMarkdown: () => void
  readonly onCopyPlain: () => void
  readonly onCopyWechat: () => void
}

/** 公众号预览/编辑面板：右侧本地排版、图片管理与复制动作。 */
export function WechatPreviewPanel(props: WechatPreviewPanelProps) {
  const {
    uid, title, content, articleTemplate, themeKey, displayTitle, previewEditing,
    selectedImage, persistNote, images, previewRef,
  } = props
  const imageFileRef = useRef<HTMLInputElement | null>(null)
  const replaceImageRef = useRef<HTMLInputElement | null>(null)
  const replaceTargetRef = useRef<number | null>(null)

  const selectedTheme = THEMES.find((theme) => theme.key === themeKey) ?? THEMES[0]
  const articleStyle = { '--no996-article-color': selectedTheme.color } as CSSProperties

  const articleBody = content.trim() ? (
    splitBlocks(content).map((block, blockIndex) => {
      const match = IMAGE_BLOCK.exec(block)
      if (match) {
        const imageIndex = images.findIndex((item) => item.blockIndex === blockIndex)
        const selected = selectedImage !== null && imageIndex === selectedImage
        return (
          <img
            key={`${uid}-img-${blockIndex}`}
            src={match[2]}
            alt={match[1] || '配图'}
            onClick={() => props.onSelectImage(imageIndex >= 0 ? imageIndex : null)}
            style={{
              display: 'block',
              maxWidth: '100%',
              margin: '16px auto',
              borderRadius: 8,
              cursor: 'pointer',
              outline: selected ? '2px solid var(--primary, #007e73)' : 'none',
              outlineOffset: 2,
            }}
          />
        )
      }
      return (
        <div className="no996-preview-rich" key={`${uid}-block-${blockIndex}`}>
          {renderRichText(block, `${uid}-article-${blockIndex}`)}
        </div>
      )
    })
  ) : (
    <p className="no996-preview-empty">正文会显示在这里。</p>
  )

  return (
    <section className="wx-panel wx-preview" aria-label="公众号预览">
      <header className="wx-panelHead">
        <span className="wx-panelTitle">文章预览</span>
        <span className="no996-preview-badge">公众号</span>
        <Button
          className="ssc-btn ssc-btn--secondary ssc-btn--compact"
          aria-pressed={previewEditing}
          onClick={props.onToggleEditing}
          icon={<Glyph name={previewEditing ? 'book' : 'wand'} size={12} />}
        >
          {previewEditing ? '预览' : '编辑'}
        </Button>
        <Button
          className="ssc-btn ssc-btn--secondary ssc-btn--compact"
          onClick={() => imageFileRef.current?.click()}
          icon={<Glyph name="image" size={12} />}
        >
          插图
        </Button>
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
        <Button
          className="ssc-btn ssc-btn--secondary ssc-btn--compact"
          onClick={props.onCopyMarkdown}
          icon={<Glyph name="clipboard" size={12} />}
        >
          复制 Markdown
        </Button>
        <Button className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={props.onCopyPlain}>
          复制纯文本
        </Button>
        <Button
          className="ssc-btn ssc-btn--primary ssc-btn--compact"
          data-studio-action="copy-wechat"
          onClick={props.onCopyWechat}
          icon={<Glyph name="send" size={12} />}
        >
          复制到公众号
        </Button>
      </header>

      <div
        className="ssc-theme-dots"
        role="group"
        aria-label="排版风格"
        style={{ padding: '8px 16px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
      >
        <span className="ssc-hint">排版风格</span>
        {THEMES.map((theme) => (
          <Pressable
            key={theme.key}
            className={`ssc-theme-dot${themeKey === theme.key ? ' is-active' : ''}`}
            style={{ backgroundColor: theme.color }}
            aria-label={`排版风格：${theme.name}`}
            aria-pressed={themeKey === theme.key}
            title={theme.name}
            onClick={() => props.onSelectTheme(theme.key)}
          />
        ))}
      </div>

      {images.length > 0 ? (
        <div
          style={{
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            flexWrap: 'wrap',
            padding: '0 16px 8px',
          }}
          aria-label="已插入图片管理"
        >
          <span className="ssc-hint">图片 {images.length} 张（点选预览中的图片可调整）</span>
          {images.map((image, index) => (
            <span key={`${image.blockIndex}-${index}`} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <Pressable
                className="ssc-text-btn"
                aria-pressed={selectedImage === index}
                onClick={() => props.onSelectImage(index)}
              >
                <img
                  src={image.url}
                  alt={image.alt || `配图 ${index + 1}`}
                  style={{ height: 36, width: 50, objectFit: 'cover', borderRadius: 5, display: 'block' }}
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
                    disabled={image.blockIndex >= splitBlocks(content).length - 1}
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
            <div className="no996-wechat-editor">
              <label className="no996-sr-only" htmlFor={`${uid}-title`}>
                文章标题
              </label>
              <Input
                id={`${uid}-title`}
                type="text"
                className="editor-titleWrap"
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
              <div className="no996-editor-body-wrap">
                <label className="no996-sr-only" htmlFor={`${uid}-body`}>
                  正文
                </label>
                <TextArea
                  id={`${uid}-body`}
                  className="editor-bodyWrap"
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
                <div className="no996-paper-kicker">公众号文章 · 本地排版预览</div>
                <h1 className="no996-article-title">{displayTitle}</h1>
                {articleBody}
              </article>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

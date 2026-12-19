import { useId, useState, type FormEvent } from 'react'
import {
  Check,
  Clock3,
  Eye,
  FilePenLine,
  Heart,
  MessageCircle,
  PencilLine,
  Plus,
  RotateCcw,
  Star,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  UI05_MEMORY_REFS,
  WECHAT_SAMPLE,
  WECHAT_THEMES,
  XHS_COVERS,
  XHS_LAYOUTS,
  XHS_SAMPLE,
  addTag,
  buildWechatDraft,
  buildXhsDraft,
  countChars,
  normalizeTag,
  parseArticleBlocks,
  removeTag,
  wechatChecks,
  wechatStats,
  xhsChecks,
  xhsStats,
  type WechatArticleData,
  type WechatThemeId,
  type XhsCoverTone,
  type XhsLayoutId,
  type XhsNoteData,
} from './content-data.ts'
import {
  ActionNote,
  AsideCard,
  Checklist,
  ChoiceChips,
  ConfirmButton,
  DraftReferenceCard,
  MemoryReferences,
  PageShell,
  Segmented,
  TextAreaField,
  TextField,
  citeBlock,
  useUi05Feedback,
} from './shared.tsx'

type SocialMode = 'edit' | 'preview'

/* ------------------------------------------------------------------ */
/* 小红书工坊                                                          */
/* ------------------------------------------------------------------ */

export function XiaohongshuStudio(props: SuperPageProps) {
  const [data, setData] = useState<XhsNoteData>(XHS_SAMPLE)
  const [mode, setMode] = useState<SocialMode>('edit')
  const [coverTone, setCoverTone] = useState<XhsCoverTone>('warm')
  const [layout, setLayout] = useState<XhsLayoutId>('journal')
  const [tagInput, setTagInput] = useState('')
  const { feedback, announce } = useUi05Feedback(props.notify)
  const tagInputId = useId()

  const stats = xhsStats(data)
  const checks = xhsChecks(data)
  const paragraphs = data.body.replace(/\r\n/g, '\n').split(/\n+/).map((line) => line.trim()).filter(Boolean)
  const passCount = checks.filter((check) => check.ok).length
  const coverOption = XHS_COVERS.find((item) => item.id === coverTone) ?? XHS_COVERS[0]
  const layoutOption = XHS_LAYOUTS.find((item) => item.id === layout) ?? XHS_LAYOUTS[0]

  function patch(next: Partial<XhsNoteData>) {
    setData((previous) => ({ ...previous, ...next }))
  }

  function switchMode(next: SocialMode) {
    setMode(next)
    if (next === 'preview') {
      announce('已切换到小红书笔记预览视图（离线排版示意），不会发布、上传或同步到真实平台。')
    } else {
      announce('已切回编辑视图；刚才的正文、话题与条件仍保留在本页内存中。')
    }
  }

  function chooseCover(next: XhsCoverTone) {
    const label = XHS_COVERS.find((item) => item.id === next)?.label ?? '暖橙'
    setCoverTone(next)
    announce(`封面配色已切换为「${label}」，只改变离线预览的配色，不生成或上传真实封面图。`)
  }

  function chooseLayout(next: XhsLayoutId) {
    const label = XHS_LAYOUTS.find((item) => item.id === next)?.label ?? '日记体'
    setLayout(next)
    announce(`正文预览排版已切换为「${label}」，不会改写原始正文。`)
  }

  function onSubmitTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = addTag(data.tags, tagInput)
    if (!result.added) {
      const reason = result.reason === 'duplicate'
        ? '这个话题已经在列表里。'
        : result.reason === 'limit'
          ? '本页样例最多 10 个话题，请先移除一个。'
          : result.reason === 'too-long'
            ? '单个话题请控制在 16 字以内。'
            : '先输入一个话题词，再加入话题。'
      announce(reason)
      return
    }
    const clean = normalizeTag(tagInput)
    setData((previous) => ({ ...previous, tags: result.tags }))
    setTagInput('')
    announce(`已添加话题 #${clean}（仅本页内存）。`)
  }

  function removeTagAction(tag: string) {
    setData((previous) => ({ ...previous, tags: removeTag(previous.tags, tag) }))
    announce(`已移除话题 #${tag}（仅本页内存）。`)
  }

  function resetSample() {
    setData(XHS_SAMPLE)
    setCoverTone('warm')
    setLayout('journal')
    setMode('edit')
    setTagInput('')
    announce('已恢复小红书笔记示例，封面配色、排版与编辑状态一并重置；共享草稿不受影响。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildXhsDraft(data), '小红书笔记全文')
  }

  const actions = (
    <>
      <Segmented
        ariaLabel="小红书笔记视图：编辑或预览"
        value={mode}
        onChange={switchMode}
        options={[
          { value: 'edit', label: '编辑', icon: PencilLine },
          { value: 'preview', label: '预览', icon: Eye },
        ]}
      />
      <ConfirmButton
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将恢复示例笔记与封面/排版条件，本页手动修改被清除。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置示例
      </ConfirmButton>
      <button type="button" className="ui05-btn ui05-btn-primary" onClick={citeDraft}>
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用全文到草稿
      </button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="封面与排版"
        badge="条件"
        hint="只改变离线预览的配色与段落样式，不会生成图片，也不会改写原始正文。"
      >
        <div className="ui05-aside-field">
          <span className="ui05-field-label"><span>封面配色</span><em>{coverOption.label}</em></span>
          <ChoiceChips
            ariaLabel="封面配色"
            value={coverTone}
            onChange={chooseCover}
            options={XHS_COVERS.map((item) => ({ value: item.id, label: item.label, description: item.hint }))}
          />
        </div>
        <div className="ui05-aside-field">
          <span className="ui05-field-label"><span>正文排版</span><em>{layoutOption.label}</em></span>
          <ChoiceChips
            ariaLabel="正文排版"
            value={layout}
            onChange={chooseLayout}
            options={XHS_LAYOUTS.map((item) => ({ value: item.id, label: item.label, description: item.hint }))}
          />
        </div>
      </AsideCard>
      <AsideCard
        title="发布前检查"
        badge="实时"
        hint="随标题、正文与话题实时更新，仅用于写作自查，不代表平台审核结果。"
      >
        <Checklist items={checks} />
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={UI05_MEMORY_REFS.xiaohongshu} />
    </>
  )

  return (
    <PageShell
      pageId="xiaohongshu"
      variant="xiaohongshu"
      eyebrow="内容创作 · 小红书图文"
      icon={Heart}
      title="像给同事分享一样，把一篇笔记写清楚"
      description="标题、封面文案、正文与话题都可编辑；在「编辑」与「预览」之间来回切换不会丢内容。预览只做本地排版示意，不会上传或发布。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="小红书条件栏与记忆引用"
    >
      {mode === 'edit' ? (
        <>
          <div className="ui05-stat-strip" aria-label="当前笔记统计">
            <div><span>标题</span><b>{stats.titleLength}<em>/20 字</em></b></div>
            <div><span>正文</span><b>{stats.bodyLength}<em>/1000 字</em></b></div>
            <div><span>段落</span><b>{stats.paragraphCount}<em> 段</em></b></div>
            <div><span>话题</span><b>{stats.tagCount}<em>/10 个</em></b></div>
            <div><span>自查</span><b>{passCount}<em>/{checks.length} 通过</em></b></div>
          </div>

          <section className="ui05-card">
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">笔记正文</span>
                <h3>编辑图文内容</h3>
              </div>
              <span className="ui05-pill">本地草稿 · 未保存</span>
            </div>
            <div className="ui05-form-grid">
              <TextField
                label="封面文案"
                value={data.cover}
                onChange={(next) => patch({ cover: next })}
                maxLength={24}
                hint="显示在预览封面的主标题；自查建议 16 字以内，上限 24 字仅为编辑限制。"
                placeholder="一句话让人想点开"
              />
              <TextField
                label="笔记标题"
                value={data.title}
                onChange={(next) => patch({ title: next })}
                maxLength={30}
                hint="建议 20 字以内；上限 30 字仅为编辑限制。"
                placeholder="场景 + 人群 + 疑问或结果"
              />
              <TextAreaField
                label="正文"
                value={data.body}
                onChange={(next) => patch({ body: next })}
                rows={16}
                maxLength={1200}
                hint="空行会在预览里分段；数字清单可直接写在行首。「清单体」预览会给每段加序号标记。"
                placeholder="像跟朋友讲清楚一件事那样写"
              />

              <div className="ui05-field ui05-field-wide">
                <div className="ui05-field-label">
                  <span>话题标签 · {data.tags.length}/10</span>
                  <em>不含 # 号，最多 16 字</em>
                </div>
                <div className="ui05-tag-editor" aria-label="已添加的话题标签">
                  {data.tags.map((tag) => (
                    <span className="ui05-tag-chip" key={tag}>
                      #{tag}
                      <button type="button" aria-label={`移除话题 ${tag}`} onClick={() => removeTagAction(tag)}>
                        <X size={12} strokeWidth={2.1} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  {data.tags.length === 0 ? <span className="ui05-muted-line">还没有话题标签。</span> : null}
                </div>
                <form className="ui05-inline-form" onSubmit={onSubmitTag}>
                  <label className="ui05-sr-only" htmlFor={tagInputId}>添加话题标签</label>
                  <input
                    id={tagInputId}
                    className="ui05-input"
                    type="text"
                    value={tagInput}
                    maxLength={24}
                    placeholder="输入话题词，例如：冷泡茶"
                    onChange={(event) => setTagInput(event.target.value)}
                  />
                  <button type="submit" className="ui05-btn ui05-btn-soft">
                    <Plus size={15} strokeWidth={1.75} aria-hidden="true" /> 添加话题
                  </button>
                </form>
              </div>
            </div>
          </section>

          <ActionNote>切到「预览」查看手机端排版示意；右侧检查清单会随输入实时更新。所有内容只留在本页内存，刷新即恢复样例。</ActionNote>
        </>
      ) : (
        <section className="ui05-card ui05-social-stage">
          <div className="ui05-card-head">
            <div>
              <span className="ui05-kicker">笔记预览 · 离线排版示意</span>
              <h3>读者会看到的笔记</h3>
            </div>
            <span className="ui05-pill">不会发布 · 示例数据</span>
          </div>

          <div className="ui05-xhs-layout">
            <article
              className={`ui05-xhs-phone ${layout === 'checklist' ? 'is-checklist' : ''}`.trim()}
              data-cover={coverTone}
              data-layout={layout}
              aria-label="小红书笔记预览样例"
            >
              <header className="ui05-xhs-bar">
                <span className="ui05-xhs-brand">小红书 · 笔记预览</span>
                <span aria-hidden="true">···</span>
              </header>
              <div className="ui05-xhs-cover">
                <span className="ui05-xhs-cover-kicker">工位茶单 · 04（示例）</span>
                <p className="ui05-xhs-cover-text">{data.cover.trim() || '封面文案待补充'}</p>
                <span className="ui05-xhs-cover-foot">阿澄的工位茶单</span>
              </div>
              <div className="ui05-xhs-content">
                <h4>{data.title.trim() || '标题待补充'}</h4>
                <div className="ui05-note-body">
                  {paragraphs.length > 0
                    ? paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)
                    : <p className="ui05-muted-line">正文为空，切回编辑开始写。</p>}
                </div>
                <div className="ui05-xhs-tags">
                  {data.tags.map((tag) => <span key={tag}>#{tag}</span>)}
                </div>
                <div className="ui05-xhs-foot">
                  <span>作者：阿澄的工位茶单（示例）</span>
                  <span>编辑于今天</span>
                </div>
                <div className="ui05-xhs-actions" aria-label="示例互动数据">
                  <span><Heart size={14} strokeWidth={1.75} aria-hidden="true" /> 128</span>
                  <span><Star size={14} strokeWidth={1.75} aria-hidden="true" /> 96</span>
                  <span><MessageCircle size={14} strokeWidth={1.75} aria-hidden="true" /> 12</span>
                  <em>示例数据</em>
                </div>
              </div>
            </article>

            <aside className="ui05-preview-side" aria-label="预览说明">
              <div className="ui05-preview-note">
                <span className="ui05-kicker">预览说明</span>
                <h4>这是排版示意，不是已发布笔记</h4>
                <p>正文与封面只在本地排版，不会上传图片、不会生成真实封面、不会同步账号或发布。互动数字均为固定示例。</p>
              </div>
              <ul className="ui05-preview-tips">
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>右侧检查清单随编辑实时更新，当前 {passCount}/{checks.length} 项通过。</span></li>
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>点「引用全文到草稿」会把当前标题、正文与话题放进共享草稿。</span></li>
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>切回「编辑」不会丢失刚才的修改；刷新页面则恢复示例。</span></li>
              </ul>
              <div className="ui05-preview-meta">
                <span><Heart size={13} strokeWidth={1.75} aria-hidden="true" /> 封面配色：{coverOption.label}</span>
                <span><PencilLine size={13} strokeWidth={1.75} aria-hidden="true" /> 正文排版：{layoutOption.label}</span>
                <span><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 预计阅读：约 {Math.max(1, Math.ceil(stats.bodyLength / 300))} 分钟</span>
              </div>
            </aside>
          </div>
        </section>
      )}
    </PageShell>
  )
}

/* ------------------------------------------------------------------ */
/* 公众号工坊                                                          */
/* ------------------------------------------------------------------ */

export function WechatStudio(props: SuperPageProps) {
  const [data, setData] = useState<WechatArticleData>(WECHAT_SAMPLE)
  const [mode, setMode] = useState<SocialMode>('edit')
  const [theme, setTheme] = useState<WechatThemeId>('magazine')
  const { feedback, announce } = useUi05Feedback(props.notify)

  const stats = wechatStats(data)
  const checks = wechatChecks(data)
  const blocks = parseArticleBlocks(data.body)
  const passCount = checks.filter((check) => check.ok).length
  const themeOption = WECHAT_THEMES.find((item) => item.id === theme) ?? WECHAT_THEMES[0]

  function patch(next: Partial<WechatArticleData>) {
    setData((previous) => ({ ...previous, ...next }))
  }

  function switchMode(next: SocialMode) {
    setMode(next)
    if (next === 'preview') {
      announce('已切换到公众号文章预览视图（离线排版示意），不会发布、群发、上传或同步到真实公众号后台。')
    } else {
      announce('已切回编辑视图；刚才的标题、摘要、正文与排版条件仍保留在本页内存中。')
    }
  }

  function chooseTheme(next: WechatThemeId) {
    const label = WECHAT_THEMES.find((item) => item.id === next)?.label ?? '留白杂志'
    setTheme(next)
    announce(`排版主题已切换为「${label}」，只改变离线预览样式，不修改正文。`)
  }

  function resetSample() {
    setData(WECHAT_SAMPLE)
    setTheme('magazine')
    setMode('edit')
    announce('已恢复公众号文章示例，排版主题与编辑状态一并重置；共享草稿不受影响。')
  }

  function citeDraft() {
    citeBlock(props, announce, buildWechatDraft(data), '公众号文章全文')
  }

  const actions = (
    <>
      <Segmented
        ariaLabel="公众号文章视图：编辑或预览"
        value={mode}
        onChange={switchMode}
        options={[
          { value: 'edit', label: '编辑', icon: PencilLine },
          { value: 'preview', label: '预览', icon: Eye },
        ]}
      />
      <ConfirmButton
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将恢复示例文章与排版主题，本页手动修改被清除。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置示例
      </ConfirmButton>
      <button type="button" className="ui05-btn ui05-btn-primary" onClick={citeDraft}>
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用全文到草稿
      </button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="排版主题"
        badge="条件"
        hint="只改变离线预览的字体、留白与小标题样式，不修改正文，也不会生成真实文章或封图。"
      >
        <div className="ui05-aside-field">
          <span className="ui05-field-label"><span>文章版式</span><em>{themeOption.label}</em></span>
          <ChoiceChips
            ariaLabel="公众号排版主题"
            value={theme}
            onChange={chooseTheme}
            options={WECHAT_THEMES.map((item) => ({ value: item.id, label: item.label, description: item.hint }))}
          />
        </div>
      </AsideCard>
      <AsideCard
        title="发布前检查"
        badge="实时"
        hint="随标题、摘要与正文实时更新，仅用于写作自查，不代表平台审核结果。"
      >
        <Checklist items={checks} />
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={UI05_MEMORY_REFS['wechat-article']} />
    </>
  )

  return (
    <PageShell
      pageId="wechat-article"
      variant="wechat"
      eyebrow="内容创作 · 公众号长文"
      icon={PencilLine}
      title="给长文一点呼吸：先写顺，再调版式"
      description="标题、摘要与正文均可编辑，用「## 」写小标题、「> 」写引用。切到「预览」查看杂志式排版；这只是离线预览，不会保存或群发。"
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="公众号条件栏与记忆引用"
    >
      {mode === 'edit' ? (
        <>
          <div className="ui05-stat-strip" aria-label="当前文章统计">
            <div><span>标题</span><b>{stats.titleLength}<em>/64 字</em></b></div>
            <div><span>摘要</span><b>{stats.digestLength}<em>/120 字</em></b></div>
            <div><span>正文</span><b>{stats.bodyLength}<em> 字</em></b></div>
            <div><span>小标题</span><b>{stats.headingCount}<em> 个</em></b></div>
            <div><span>预计阅读</span><b>{stats.readingMinutes}<em> 分钟</em></b></div>
          </div>

          <section className="ui05-card">
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">长文正文</span>
                <h3>编辑文章内容</h3>
              </div>
              <span className="ui05-pill">本地草稿 · 未保存</span>
            </div>
            <div className="ui05-form-grid">
              <TextField
                label="文章标题"
                value={data.title}
                onChange={(next) => patch({ title: next })}
                maxLength={64}
                hint="建议把核心观点放进标题前半句；64 字为编辑上限。"
                placeholder="一个具体场景 + 一个想讲清的观点"
              />
              <TextAreaField
                label="摘要 / 导语"
                value={data.digest}
                onChange={(next) => patch({ digest: next })}
                rows={2}
                maxLength={120}
                hint="出现在标题下方，承担「为什么值得读完」的理由。"
                placeholder="用一到两句话概括文章价值"
              />
              <TextAreaField
                label="正文"
                value={data.body}
                onChange={(next) => patch({ body: next })}
                rows={20}
                maxLength={20000}
                hint="轻量排版标记：以「## 」开头的行为小标题，「> 」开头的行为引用，空行分段；预览会即时呈现对应版式。"
                placeholder="从读者的一个具体场景写起"
              />
            </div>
          </section>

          <ActionNote>右侧检查清单随标题、摘要、正文实时更新；切到「预览」查看排版。所有内容只存在本页内存，不保存到知识库或公众号后台。</ActionNote>
        </>
      ) : (
        <section className="ui05-card ui05-social-stage">
          <div className="ui05-card-head">
            <div>
              <span className="ui05-kicker">文章预览 · 离线排版示意</span>
              <h3>读者会看到的版式</h3>
            </div>
            <span className="ui05-pill">不会发布 · 不会群发</span>
          </div>

          <div className="ui05-wechat-wrap">
            <article
              className={`ui05-wechat-sheet ui05-wechat-${theme}`.trim()}
              data-theme={theme}
              aria-label="公众号文章排版预览样例"
            >
              <header className="ui05-wechat-header">
                <span>公众号文章 · 排版预览</span>
                <span>{themeOption.label} · 示意</span>
              </header>
              <h2 className="ui05-wechat-title">{data.title.trim() || '标题待补充'}</h2>
              <p className="ui05-wechat-byline">
                阿澄的工位茶单 · 预计阅读 {stats.readingMinutes} 分钟 · 示例作者
              </p>
              <p className="ui05-wechat-digest">{data.digest.trim() || '摘要待补充'}</p>
              <div className="ui05-wechat-body">
                {blocks.length > 0 ? blocks.map((block, index) => {
                  if (block.kind === 'heading') return <h3 key={`${index}-${block.text}`}>{block.text}</h3>
                  if (block.kind === 'quote') return <blockquote key={`${index}-${block.text}`}>{block.text}</blockquote>
                  return <p key={`${index}-${block.text}`}>{block.text}</p>
                }) : <p className="ui05-muted-line">正文为空，切回编辑开始写。</p>}
              </div>
              <footer className="ui05-wechat-footer">— 示例排版 · 不生成真实阅读数 —</footer>
            </article>

            <aside className="ui05-preview-side" aria-label="预览说明">
              <div className="ui05-preview-note">
                <span className="ui05-kicker">预览说明</span>
                <h4>这是离线排版，不是已发布文章</h4>
                <p>不会上传、不会保存到公众号后台、不会群发或生成分享链接。阅读时长仅按正文字数估算，不代表真实阅读数据。</p>
              </div>
              <ul className="ui05-preview-tips">
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>当前排版主题：{themeOption.label}，切换只改变预览样式。</span></li>
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>正文含 {stats.headingCount} 个小标题、{stats.paragraphCount} 个段落，检查清单显示 {passCount}/{checks.length} 项通过。</span></li>
                <li><Check size={13} strokeWidth={2} aria-hidden="true" /><span>点「引用全文到草稿」把标题、摘要与正文一起放进共享草稿，交给右侧助手继续看。</span></li>
              </ul>
              <div className="ui05-preview-meta">
                <span><Clock3 size={13} strokeWidth={1.75} aria-hidden="true" /> 预计阅读：{stats.readingMinutes} 分钟</span>
                <span><PencilLine size={13} strokeWidth={1.75} aria-hidden="true" /> 正文字数：{countChars(data.body)} 字</span>
              </div>
            </aside>
          </div>
        </section>
      )}
    </PageShell>
  )
}

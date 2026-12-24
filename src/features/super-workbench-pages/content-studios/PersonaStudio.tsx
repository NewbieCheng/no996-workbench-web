import { useId, useState } from 'react'
import { Archive, FilePenLine, RotateCcw, UserRound } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { Button, Input, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  ARCHIVE_SAMPLE,
  PERSONA_CARD_SAMPLE,
  STYLE_OPTIONS,
  CONTENT_STUDIOS_MEMORY_REFS,
  buildArchiveDraft,
  buildPersonaCardDraft,
  styleOption,
  type ArchiveData,
  type PersonaCardData,
  type StyleId,
} from './content-data.ts'
import {
  AsideCard,
  ChoiceChips,
  ConfirmButton,
  DraftReferenceCard,
  MemoryReferences,
  PageShell,
  citeBlock,
  useContentStudiosFeedback,
} from './shared.tsx'

export interface PersonaStudioProps extends SuperPageProps {
  readonly variant: 'persona' | 'archive'
}

export function PersonaStudio(props: PersonaStudioProps) {
  const isArchive = props.variant === 'archive'
  const [card, setCard] = useState<PersonaCardData>(PERSONA_CARD_SAMPLE)
  const [archive, setArchive] = useState<ArchiveData>(ARCHIVE_SAMPLE)
  const { feedback, announce } = useContentStudiosFeedback(props.notify)
  const previewId = useId()

  const styleId: StyleId = isArchive ? archive.styleId : card.styleId
  const style = styleOption(styleId)

  function chooseStyle(next: StyleId) {
    const label = styleOption(next).label
    if (isArchive) setArchive((previous) => ({ ...previous, styleId: next }))
    else setCard((previous) => ({ ...previous, styleId: next }))
    announce(`表达风格已切换为「${label}」，预览中的风格关键词、示范句与引用草稿会同步使用该风格。`)
  }

  function resetSample() {
    if (isArchive) setArchive(ARCHIVE_SAMPLE)
    else setCard(PERSONA_CARD_SAMPLE)
    announce('已恢复示例内容，本页手动修改被清除。')
  }

  function citeDraft() {
    const block = isArchive ? buildArchiveDraft(archive) : buildPersonaCardDraft(card)
    citeBlock(props, announce, block, isArchive ? '人设档案' : '人设账号卡')
  }

  const actions = (
    <>
      <ConfirmButton
        className="content-studios-btn content-studios-btn-ghost"
        confirmLabel="再点一次确认重置"
        icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        重置示例
      </ConfirmButton>
      <Button
        className="content-studios-btn content-studios-btn-primary"
        icon={<FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" />}
        onClick={citeDraft}
      >
        引用到草稿
      </Button>
    </>
  )

  const aside = (
    <>
      <AsideCard
        title="表达风格"
        badge="条件"
        hint="选择后立即更新预览里的风格关键词与示范句，引用草稿时也会写入所选风格。"
      >
        <ChoiceChips
          ariaLabel="表达风格"
          value={styleId}
          onChange={chooseStyle}
          options={STYLE_OPTIONS.map((option) => ({
            value: option.id,
            label: option.label,
            description: option.summary,
          }))}
        />
        <div className="content-studios-style-sample">
          <span>风格示范</span>
          <q>{style.sample}</q>
        </div>
      </AsideCard>
      <DraftReferenceCard
        draft={props.draft}
        setDraft={props.setDraft}
        assistant={props.assistant}
        announce={announce}
      />
      <MemoryReferences items={CONTENT_STUDIOS_MEMORY_REFS[isArchive ? 'archive' : 'persona']} />
    </>
  )

  return (
    <PageShell
      pageId={isArchive ? 'archive' : 'persona'}
      variant={props.variant}
      eyebrow={isArchive ? '内容创作 · 人设底稿' : '内容创作 · 人设与风格'}
      icon={isArchive ? Archive : UserRound}
      title={isArchive ? '一份随时能翻的完整人设底稿' : '把口吻定下来，再去写第一句'}
      description={
        isArchive
          ? '把身份、受众痛点、品牌故事与代表样例收进同一页。修改任意字段，上方封面与风格示范会立即更新。'
          : '先决定「谁在说、对谁说、说到哪为止」。修改字段或切换表达风格，预览名片会实时变化；所有改动只留在本页内存。'
      }
      actions={actions}
      feedback={feedback}
      aside={aside}
      asideLabel="人设条件栏与记忆引用"
    >
      {isArchive ? (
        <>
          <section className="content-studios-card content-studios-archive-preview" aria-labelledby={previewId}>
            <div className="content-studios-card-head">
              <div>
                <span className="content-studios-kicker">实时预览</span>
                <h3 id={previewId}>人设档案封面</h3>
              </div>
              <span className="content-studios-pill">{style.label} · 示例</span>
            </div>
            <div className="content-studios-archive-hero">
              <span className="content-studios-avatar" aria-hidden="true">澄</span>
              <div className="content-studios-profile-copy">
                <span className="content-studios-kicker">{archive.identity.trim() || '身份背景待补充'}</span>
                <h4>{archive.account.trim() || '未命名账号'}</h4>
                <p className="content-studios-profile-tagline">{archive.tagline.trim() || '写一句让人记住你的定位。'}</p>
              </div>
            </div>
            <dl className="content-studios-profile-grid">
              <div>
                <dt>目标读者</dt>
                <dd>{archive.audience.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>受众痛点</dt>
                <dd>{archive.painPoints.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>内容栏目</dt>
                <dd>{archive.columns.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>口头禅 / 风格关键词</dt>
                <dd>{archive.catchphrases.trim() || '待补充'} <span className="content-studios-inline-style">· {style.keywords}</span></dd>
              </div>
            </dl>
            <blockquote className="content-studios-style-quote">
              <span>代表样例</span>
              <p>“{archive.sample.trim() || '尚未填写代表样例。'}”</p>
            </blockquote>
          </section>

          <section className="content-studios-card">
            <div className="content-studios-card-head">
              <div>
                <span className="content-studios-kicker">可编辑字段</span>
                <h3>身份、故事与表达</h3>
              </div>
              <span className="content-studios-pill">本地草稿 · 未保存</span>
            </div>
            <div className="content-studios-form-grid">
              <Input
                containerClassName="content-studios-field"
                label="账号名"
                className="content-studios-input"
                value={archive.account}
                onChange={(event) => setArchive((previous) => ({ ...previous, account: event.target.value }))}
                placeholder="例如：阿澄的工位茶单"
              />
              <Input
                containerClassName="content-studios-field"
                label="身份背景"
                className="content-studios-input"
                value={archive.identity}
                onChange={(event) => setArchive((previous) => ({ ...previous, identity: event.target.value }))}
                placeholder="用一句话说清你是谁、凭什么由你来说"
              />
              <Input
                containerClassName="content-studios-field content-studios-field-wide"
                label="一句话定位"
                className="content-studios-input"
                value={archive.tagline}
                onChange={(event) => setArchive((previous) => ({ ...previous, tagline: event.target.value }))}
                placeholder="读者记住你的那句话"
              />
              <Input
                containerClassName="content-studios-field content-studios-field-wide"
                label="目标读者"
                className="content-studios-input"
                value={archive.audience}
                onChange={(event) => setArchive((previous) => ({ ...previous, audience: event.target.value }))}
                placeholder="年龄、处境与正在面对的问题"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="受众痛点"
                className="content-studios-textarea"
                value={archive.painPoints}
                onChange={(event) => setArchive((previous) => ({ ...previous, painPoints: event.target.value }))}
                rows={2}
                placeholder="他们嘴上在抱怨什么，真正想要什么"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="品牌故事 / 经历"
                className="content-studios-textarea"
                value={archive.brandStory}
                onChange={(event) => setArchive((previous) => ({ ...previous, brandStory: event.target.value }))}
                rows={4}
                placeholder="为什么由你来做这件事"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="口头禅"
                className="content-studios-textarea"
                value={archive.catchphrases}
                onChange={(event) => setArchive((previous) => ({ ...previous, catchphrases: event.target.value }))}
                rows={2}
                placeholder="用 / 分隔，最多留三句真正会说的话"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="内容栏目"
                className="content-studios-textarea"
                value={archive.columns}
                onChange={(event) => setArchive((previous) => ({ ...previous, columns: event.target.value }))}
                rows={2}
                placeholder="固定栏目名 + 一句话说明"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="代表样例"
                className="content-studios-textarea"
                value={archive.sample}
                onChange={(event) => setArchive((previous) => ({ ...previous, sample: event.target.value }))}
                rows={4}
                hint="选一段最能代表口吻的原文，作为后续写作的风格锚点。"
                placeholder="粘贴或写下 100 字左右的代表段落"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="写作边界 / 不说什么"
                className="content-studios-textarea"
                value={archive.boundaries}
                onChange={(event) => setArchive((previous) => ({ ...previous, boundaries: event.target.value }))}
                rows={3}
                placeholder="禁用词、不能承诺的事、必须标注的信息"
              />
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="content-studios-card content-studios-persona-preview" aria-labelledby={previewId}>
            <div className="content-studios-card-head">
              <div>
                <span className="content-studios-kicker">实时预览</span>
                <h3 id={previewId}>账号名片</h3>
              </div>
              <span className="content-studios-pill">修改即更新 · 示例</span>
            </div>
            <div className="content-studios-profile">
              <span className="content-studios-avatar" aria-hidden="true">澄</span>
              <div className="content-studios-profile-copy">
                <span className="content-studios-kicker">{style.label} · 人设样例</span>
                <h4>{card.account.trim() || '未命名账号'}</h4>
                <p className="content-studios-profile-tagline">{card.tagline.trim() || '写一句让人记住你的定位。'}</p>
                <div className="content-studios-tag-row">
                  {style.keywords.split(' · ').map((keyword) => (
                    <span className="content-studios-tag content-studios-tag-accent" key={keyword}>{keyword}</span>
                  ))}
                </div>
              </div>
            </div>
            <dl className="content-studios-profile-grid">
              <div>
                <dt>目标读者</dt>
                <dd>{card.audience.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>内容支柱</dt>
                <dd>{card.pillars.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>语气关键词</dt>
                <dd>{card.voice.trim() || '待补充'}</dd>
              </div>
              <div>
                <dt>写作边界</dt>
                <dd>{card.boundaries.trim() || '待补充'}</dd>
              </div>
            </dl>
            <blockquote className="content-studios-style-quote">
              <span>风格示范 · {style.label}</span>
              <p>“{style.sample}”</p>
            </blockquote>
          </section>

          <section className="content-studios-card">
            <div className="content-studios-card-head">
              <div>
                <span className="content-studios-kicker">可编辑字段</span>
                <h3>这张名片写给谁看</h3>
              </div>
              <span className="content-studios-pill">本地草稿 · 未保存</span>
            </div>
            <div className="content-studios-form-grid">
              <Input
                containerClassName="content-studios-field"
                label="账号名"
                className="content-studios-input"
                value={card.account}
                onChange={(event) => setCard((previous) => ({ ...previous, account: event.target.value }))}
                placeholder="例如：阿澄的工位茶单"
              />
              <Input
                containerClassName="content-studios-field"
                label="语气关键词"
                className="content-studios-input"
                value={card.voice}
                onChange={(event) => setCard((previous) => ({ ...previous, voice: event.target.value }))}
                placeholder="例如：先给结论，再讲体感"
              />
              <Input
                containerClassName="content-studios-field content-studios-field-wide"
                label="一句话定位"
                className="content-studios-input"
                value={card.tagline}
                onChange={(event) => setCard((previous) => ({ ...previous, tagline: event.target.value }))}
                placeholder="读者记住你的那句话"
              />
              <Input
                containerClassName="content-studios-field content-studios-field-wide"
                label="目标读者"
                className="content-studios-input"
                value={card.audience}
                onChange={(event) => setCard((previous) => ({ ...previous, audience: event.target.value }))}
                placeholder="你为哪一群人的哪个时刻写作"
              />
              <Input
                containerClassName="content-studios-field content-studios-field-wide"
                label="内容支柱"
                className="content-studios-input"
                value={card.pillars}
                onChange={(event) => setCard((previous) => ({ ...previous, pillars: event.target.value }))}
                placeholder="用 · 分隔固定栏目，例如：周一工位茶单 · 周三配料表拆解"
              />
              <TextArea
                containerClassName="content-studios-field content-studios-field-wide"
                label="写作边界 / 不说什么"
                className="content-studios-textarea"
                value={card.boundaries}
                onChange={(event) => setCard((previous) => ({ ...previous, boundaries: event.target.value }))}
                rows={3}
                placeholder="禁用词、不能承诺的事、必须标注的信息"
              />
            </div>
          </section>
        </>
      )}
    </PageShell>
  )
}

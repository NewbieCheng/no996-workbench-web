import { useId, useState } from 'react'
import { Archive, FilePenLine, RotateCcw, UserRound } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  ARCHIVE_SAMPLE,
  PERSONA_CARD_SAMPLE,
  STYLE_OPTIONS,
  UI05_MEMORY_REFS,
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
  TextAreaField,
  TextField,
  citeBlock,
  useUi05Feedback,
} from './shared.tsx'

export interface PersonaStudioProps extends SuperPageProps {
  readonly variant: 'persona' | 'archive'
}

export function PersonaStudio(props: PersonaStudioProps) {
  const isArchive = props.variant === 'archive'
  const [card, setCard] = useState<PersonaCardData>(PERSONA_CARD_SAMPLE)
  const [archive, setArchive] = useState<ArchiveData>(ARCHIVE_SAMPLE)
  const { feedback, announce } = useUi05Feedback(props.notify)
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
        className="ui05-btn ui05-btn-ghost"
        confirmLabel="再点一次确认重置"
        onArm={() => announce('再次点击将恢复示例内容，本页手动修改会被清除。')}
        onConfirm={resetSample}
      >
        <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> 重置示例
      </ConfirmButton>
      <button type="button" className="ui05-btn ui05-btn-primary" onClick={citeDraft}>
        <FilePenLine size={15} strokeWidth={1.75} aria-hidden="true" /> 引用到草稿
      </button>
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
        <div className="ui05-style-sample">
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
      <MemoryReferences items={UI05_MEMORY_REFS[isArchive ? 'archive' : 'persona']} />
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
          <section className="ui05-card ui05-archive-preview" aria-labelledby={previewId}>
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">实时预览</span>
                <h3 id={previewId}>人设档案封面</h3>
              </div>
              <span className="ui05-pill">{style.label} · 示例</span>
            </div>
            <div className="ui05-archive-hero">
              <span className="ui05-avatar" aria-hidden="true">澄</span>
              <div className="ui05-profile-copy">
                <span className="ui05-kicker">{archive.identity.trim() || '身份背景待补充'}</span>
                <h4>{archive.account.trim() || '未命名账号'}</h4>
                <p className="ui05-profile-tagline">{archive.tagline.trim() || '写一句让人记住你的定位。'}</p>
              </div>
            </div>
            <dl className="ui05-profile-grid">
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
                <dd>{archive.catchphrases.trim() || '待补充'} <span className="ui05-inline-style">· {style.keywords}</span></dd>
              </div>
            </dl>
            <blockquote className="ui05-style-quote">
              <span>代表样例</span>
              <p>“{archive.sample.trim() || '尚未填写代表样例。'}”</p>
            </blockquote>
          </section>

          <section className="ui05-card">
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">可编辑字段</span>
                <h3>身份、故事与表达</h3>
              </div>
              <span className="ui05-pill">本地草稿 · 未保存</span>
            </div>
            <div className="ui05-form-grid">
              <TextField
                label="账号名"
                value={archive.account}
                onChange={(next) => setArchive((previous) => ({ ...previous, account: next }))}
                placeholder="例如：阿澄的工位茶单"
              />
              <TextField
                label="身份背景"
                value={archive.identity}
                onChange={(next) => setArchive((previous) => ({ ...previous, identity: next }))}
                placeholder="用一句话说清你是谁、凭什么由你来说"
              />
              <TextField
                label="一句话定位"
                value={archive.tagline}
                onChange={(next) => setArchive((previous) => ({ ...previous, tagline: next }))}
                placeholder="读者记住你的那句话"
                wide
              />
              <TextField
                label="目标读者"
                value={archive.audience}
                onChange={(next) => setArchive((previous) => ({ ...previous, audience: next }))}
                placeholder="年龄、处境与正在面对的问题"
                wide
              />
              <TextAreaField
                label="受众痛点"
                value={archive.painPoints}
                onChange={(next) => setArchive((previous) => ({ ...previous, painPoints: next }))}
                rows={2}
                placeholder="他们嘴上在抱怨什么，真正想要什么"
              />
              <TextAreaField
                label="品牌故事 / 经历"
                value={archive.brandStory}
                onChange={(next) => setArchive((previous) => ({ ...previous, brandStory: next }))}
                rows={4}
                placeholder="为什么由你来做这件事"
              />
              <TextAreaField
                label="口头禅"
                value={archive.catchphrases}
                onChange={(next) => setArchive((previous) => ({ ...previous, catchphrases: next }))}
                rows={2}
                placeholder="用 / 分隔，最多留三句真正会说的话"
              />
              <TextAreaField
                label="内容栏目"
                value={archive.columns}
                onChange={(next) => setArchive((previous) => ({ ...previous, columns: next }))}
                rows={2}
                placeholder="固定栏目名 + 一句话说明"
              />
              <TextAreaField
                label="代表样例"
                value={archive.sample}
                onChange={(next) => setArchive((previous) => ({ ...previous, sample: next }))}
                rows={4}
                hint="选一段最能代表口吻的原文，作为后续写作的风格锚点。"
                placeholder="粘贴或写下 100 字左右的代表段落"
              />
              <TextAreaField
                label="写作边界 / 不说什么"
                value={archive.boundaries}
                onChange={(next) => setArchive((previous) => ({ ...previous, boundaries: next }))}
                rows={3}
                placeholder="禁用词、不能承诺的事、必须标注的信息"
              />
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="ui05-card ui05-persona-preview" aria-labelledby={previewId}>
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">实时预览</span>
                <h3 id={previewId}>账号名片</h3>
              </div>
              <span className="ui05-pill">修改即更新 · 示例</span>
            </div>
            <div className="ui05-profile">
              <span className="ui05-avatar" aria-hidden="true">澄</span>
              <div className="ui05-profile-copy">
                <span className="ui05-kicker">{style.label} · 人设样例</span>
                <h4>{card.account.trim() || '未命名账号'}</h4>
                <p className="ui05-profile-tagline">{card.tagline.trim() || '写一句让人记住你的定位。'}</p>
                <div className="ui05-tag-row">
                  {style.keywords.split(' · ').map((keyword) => (
                    <span className="ui05-tag ui05-tag-accent" key={keyword}>{keyword}</span>
                  ))}
                </div>
              </div>
            </div>
            <dl className="ui05-profile-grid">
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
            <blockquote className="ui05-style-quote">
              <span>风格示范 · {style.label}</span>
              <p>“{style.sample}”</p>
            </blockquote>
          </section>

          <section className="ui05-card">
            <div className="ui05-card-head">
              <div>
                <span className="ui05-kicker">可编辑字段</span>
                <h3>这张名片写给谁看</h3>
              </div>
              <span className="ui05-pill">本地草稿 · 未保存</span>
            </div>
            <div className="ui05-form-grid">
              <TextField
                label="账号名"
                value={card.account}
                onChange={(next) => setCard((previous) => ({ ...previous, account: next }))}
                placeholder="例如：阿澄的工位茶单"
              />
              <TextField
                label="语气关键词"
                value={card.voice}
                onChange={(next) => setCard((previous) => ({ ...previous, voice: next }))}
                placeholder="例如：先给结论，再讲体感"
              />
              <TextField
                label="一句话定位"
                value={card.tagline}
                onChange={(next) => setCard((previous) => ({ ...previous, tagline: next }))}
                placeholder="读者记住你的那句话"
                wide
              />
              <TextField
                label="目标读者"
                value={card.audience}
                onChange={(next) => setCard((previous) => ({ ...previous, audience: next }))}
                placeholder="你为哪一群人的哪个时刻写作"
                wide
              />
              <TextField
                label="内容支柱"
                value={card.pillars}
                onChange={(next) => setCard((previous) => ({ ...previous, pillars: next }))}
                placeholder="用 · 分隔固定栏目，例如：周一工位茶单 · 周三配料表拆解"
                wide
              />
              <TextAreaField
                label="写作边界 / 不说什么"
                value={card.boundaries}
                onChange={(next) => setCard((previous) => ({ ...previous, boundaries: next }))}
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

import type { StudioReference } from '../../../types.ts'
import type { XhsRunState } from '../useXhsTextRuns.ts'
import {
  Button,
  Input,
  Pressable,
  Select,
  TextArea,
} from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioActionBar,
  StudioCloseButton,
  StudioFormField,
  StudioSection,
} from '../../shared/studio-ui.tsx'
import { Glyph } from '../glyphs.tsx'
import {
  SUGGESTION_STARTERS,
  XHS_STRUCTURE_OPTIONS,
  type HandoffState,
  type XhsRunTask,
} from '../options.ts'
import type { XhsExtendedState, XhsRefItem } from '../pages.ts'

export interface XhsFormPaneProps {
  readonly uid: string
  readonly state: XhsExtendedState
  readonly persistNote: string
  readonly isReferenceMode: boolean
  readonly libraryOpen: boolean
  readonly hasReference: boolean
  readonly executionReady: boolean
  readonly executionReason?: string
  readonly runningText: boolean
  readonly activeTask: XhsRunTask | null
  readonly primaryLabel: string
  readonly primaryDisabled: boolean
  readonly referenceGenerateDisabled: boolean
  readonly rewriteDisabled: boolean
  readonly outlineDisabled: boolean
  readonly anglesDisabled: boolean
  readonly handoffState: HandoffState
  readonly canHandoff: boolean
  readonly actionHint: string
  readonly runState: XhsRunState
  readonly materials: readonly StudioReference[]
  readonly availableMaterials: readonly StudioReference[]
  readonly selectedMaterials: readonly StudioReference[]
  readonly onUpdate: (patch: Partial<XhsExtendedState>) => void
  readonly onToggleLibrary: () => void
  readonly onUseReference: (item: XhsRefItem) => void
  readonly onDeleteReference: (id: string) => void
  readonly onAddMaterial: (id: string) => void
  readonly onRemoveMaterial: (id: string) => void
  readonly onAppendTopic: (text: string) => void
  readonly onAppendMaterialSegment: () => void
  readonly onReadTextFile: (file: File | undefined) => void
  readonly onBreakdown: () => void
  readonly onGenerate: () => void
  readonly onRewrite: () => void
  readonly onAngles: () => void
  readonly onHandoff: () => void
  readonly onResetDraft: () => void
  readonly onCancelRun: () => void
}

/** 小红书左侧创作输入栏（受控）：模式、参考、素材、结构与动作条。 */
export function XhsFormPane(props: XhsFormPaneProps) {
  const {
    uid, state, persistNote, isReferenceMode, libraryOpen, executionReady, executionReason,
    runningText, activeTask, primaryLabel, primaryDisabled, referenceGenerateDisabled,
    rewriteDisabled, outlineDisabled, anglesDisabled, handoffState, canHandoff, actionHint,
    runState, hasReference, materials, availableMaterials, selectedMaterials,
  } = props
  return (
    <aside className="xhs-pane xhs-pane--form" aria-label="创作输入">
      <div className="xhs-pane__head">
        <span className="xhs-pane__title">这篇笔记想分享什么？</span>
        <span className="xhs-badge">{persistNote}</span>
      </div>
      <div className="xhs-pane__body">
        <div className="no996-workmode-switch no996-topbarSeg" role="group" aria-label="创作模式">
          <Pressable
            className={!isReferenceMode ? 'is-active' : ''}
            aria-pressed={!isReferenceMode}
            onClick={() => props.onUpdate({ workMode: 'advanced' })}
          >
            <Glyph name="sparkles" size={12} />
            <span>原创笔记</span>
          </Pressable>
          <Pressable
            className={isReferenceMode ? 'is-active' : ''}
            aria-pressed={isReferenceMode}
            onClick={() => props.onUpdate({ workMode: 'wizard' })}
          >
            <Glyph name="wand" size={12} />
            <span>参考复刻</span>
          </Pressable>
        </div>

        {isReferenceMode ? (
          <StudioSection title="参考笔记" badge="只借鉴结构">
            <StudioFormField
              label="参考笔记"
              hint="粘贴整篇笔记（标题、正文、话题与每页图片文字），或从参考库选择；人设与产品在页头切换，换产品后新稿只用当前选择。"
            >
              <TextArea
                id={`${uid}-reference`}
                className="xhs-textareaWrap"
                textareaClassName="xhs-textarea"
                data-studio-field="reference"
                aria-label="参考笔记全文"
                rows={5}
                maxLength={12000}
                value={state.referenceText}
                placeholder="粘贴整篇参考笔记：标题、正文、话题和每页图片文字…"
                onChange={(event) => props.onUpdate({ referenceText: event.target.value, breakdownBlocks: [] })}
              />
            </StudioFormField>
            <div className="xhs-formRow">
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                aria-expanded={libraryOpen}
                onClick={props.onToggleLibrary}
              >
                从参考库选择 ›
              </Button>
              <span className="xhs-hint">先拆解结构，再用你自己的想法与素材复刻，不照搬身份与经历。</span>
            </div>
            {materials.length > 0 ? (
              <StudioFormField label="已有参考素材（可选）">
                <Select
                  id={`${uid}-ref-material-add`}
                  variant="field"
                  ariaLabel="添加参考素材"
                  value=""
                  options={[
                    {
                      value: '',
                      label: availableMaterials.length > 0 ? '选择一份已有参考素材…' : '已选择全部素材',
                    },
                    ...availableMaterials.map((ref) => ({
                      value: ref.id,
                      label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
                    })),
                  ]}
                  onChange={(value) => {
                    if (value) props.onAddMaterial(value)
                  }}
                />
              </StudioFormField>
            ) : null}
            {selectedMaterials.length > 0 ? (
              <div className="xhs-chip-row">
                {selectedMaterials.map((ref) => (
                  <span key={ref.id} className="xhs-tag-chip">
                    <span>{ref.label}</span>
                    <StudioCloseButton
                      label={`取消素材引用：${ref.label}`}
                      onClick={() => props.onRemoveMaterial(ref.id)}
                      className="xhs-chip-close"
                    />
                  </span>
                ))}
              </div>
            ) : null}
          </StudioSection>
        ) : null}

        {libraryOpen ? (
          <StudioSection title="笔记参考库" badge={`${state.referenceLibrary.length} 篇`}>
            {state.referenceLibrary.length === 0 ? (
              <p className="xhs-hint">
                参考库还是空的。在右侧预览点「确认并存入参考库」，定稿会进入这里；上传整篇笔记请在上方粘贴框完成。
              </p>
            ) : (
              <ul className="xhs-libList">
                {state.referenceLibrary.map((item) => (
                  <li key={item.id} className="xhs-libItem">
                    <span className="xhs-libItem__title">{item.title}</span>
                    <span className="xhs-libItem__actions">
                      <Pressable className="xhs-text-btn" onClick={() => props.onUseReference(item)}>使用这篇笔记</Pressable>
                      <Pressable className="xhs-text-btn" aria-label={`删除参考：${item.title}`} onClick={() => props.onDeleteReference(item.id)}>删除参考</Pressable>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </StudioSection>
        ) : null}

        <StudioSection title="想法与素材">
          <StudioFormField label="这篇笔记想分享什么？" required>
            <div className="xhs-field-meta">
              <span className="xhs-counter">{state.topic.length}/1000</span>
              {state.topic ? (
                <Pressable className="xhs-text-btn" onClick={() => props.onUpdate({ topic: '' })}>清空</Pressable>
              ) : null}
            </div>
            <TextArea
              id={`${uid}-topic`}
              className="xhs-textareaWrap"
              textareaClassName="xhs-textarea"
              data-studio-field="topic"
              aria-label="这篇笔记想分享什么"
              rows={3}
              maxLength={1000}
              value={state.topic}
              placeholder="写下你想分享的内容…"
              onChange={(event) => props.onUpdate({ topic: event.target.value })}
            />
          </StudioFormField>

          <StudioFormField label="写前素材" hint="粘贴客户提问、聊天记录、会议纪要或产品资料；只填真实材料。">
            <TextArea
              id={`${uid}-material`}
              className="xhs-textareaWrap"
              textareaClassName="xhs-textarea"
              data-studio-field="materialText"
              aria-label="写前素材"
              rows={3}
              maxLength={6000}
              value={state.materialText}
              placeholder="粘贴客户提问、聊天记录、会议纪要或产品资料…"
              onChange={(event) => props.onUpdate({ materialText: event.target.value })}
            />
            <div className="xhs-formRow">
              <Button className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={props.onAppendMaterialSegment}>
                添加一段
              </Button>
              <label className="xhs-btn xhs-btn--secondary xhs-btn--compact" htmlFor={`${uid}-material-file`}>
                选文件
              </label>
              <Input
                id={`${uid}-material-file`}
                className="xhs-fileHidden"
                containerClassName="xhs-fileHiddenField"
                type="file"
                accept=".txt,.md,text/plain"
                aria-label="从文本文件追加素材"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  props.onReadTextFile(file)
                }}
              />
              <span className="xhs-hint">文本文件（.txt/.md）会追加为素材文字。</span>
            </div>
          </StudioFormField>

          <div className="xhs-field-block">
            <span className="xhs-label">输入建议</span>
            <div className="xhs-formRow">
              {SUGGESTION_STARTERS.slice(0, 1).map((starter) => (
                <Pressable key={starter} className="xhs-chip-btn" onClick={() => props.onAppendTopic(starter)}>
                  {starter}
                </Pressable>
              ))}
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                data-studio-action="angles"
                disabled={anglesDisabled}
                title={!executionReady ? (executionReason || '当前 AI 执行未就绪') : !state.topic.trim() ? '请先写下想法' : '根据当前想法生成 3 条输入建议'}
                onClick={props.onAngles}
              >
                {activeTask === 'angles' && runningText ? '正在生成建议…' : 'AI 生成建议'}
              </Button>
            </div>
            {state.suggestions.length > 0 ? (
              <div className="xhs-suggestList" role="group" aria-label="AI 输入建议">
                {state.suggestions.map((suggestion, index) => (
                  <Pressable
                    key={`${index}-${suggestion.slice(0, 12)}`}
                    className="xhs-suggestChip"
                    title="点选只填进上方想法框"
                    onClick={() => props.onAppendTopic(suggestion)}
                  >
                    {suggestion}
                  </Pressable>
                ))}
              </div>
            ) : null}
          </div>

          <div className="xhs-field-block">
            <span className="xhs-label" id={`${uid}-structure-label`}>笔记结构</span>
            <div className="xhs-segment" role="group" aria-labelledby={`${uid}-structure-label`}>
              {XHS_STRUCTURE_OPTIONS.map((option) => {
                const active = state.structure === option.value
                return (
                  <Pressable
                    key={option.label}
                    className={active ? 'is-active' : ''}
                    aria-pressed={active}
                    onClick={() => props.onUpdate({ structure: option.value })}
                  >
                    {option.label}
                  </Pressable>
                )
              })}
            </div>
            <p className="xhs-hint">默认自动匹配：由技能按主题在问题痛点、清单干货、经验复盘、对比避坑与案例拆解中选择。</p>
          </div>

          <StudioFormField label="配图数量（页）" hint="含封面；逐页生成真实图片，单页可单独重试。">
            <div className="xhs-number">
              <Input
                id={`${uid}-image-count`}
                className="xhs-inputWrap"
                containerClassName="xhs-numberField"
                inputClassName="xhs-input"
                data-studio-param="imageCount"
                aria-label="配图数量（页）"
                type="number"
                min={1}
                max={9}
                step={1}
                value={state.imageCount}
                onChange={(event) => {
                  const value = Number.parseInt(event.target.value, 10)
                  if (Number.isFinite(value)) props.onUpdate({ imageCount: Math.min(9, Math.max(1, value)) })
                }}
              />
              <span aria-hidden="true">页</span>
            </div>
          </StudioFormField>
        </StudioSection>

        <div className="xhs-actions-wrap" data-studio-actions="">
          <StudioActionBar className="xhs-actions">
            {runningText ? (
              <Button
                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                onClick={props.onCancelRun}
                icon={<Glyph name="close" size={12} />}
              >
                取消执行
              </Button>
            ) : null}
            {isReferenceMode ? (
              <>
                <Button
                  className="xhs-btn xhs-btn--primary"
                  data-studio-primary=""
                  data-studio-action="outline"
                  disabled={outlineDisabled}
                  title={!executionReady ? (executionReason || '当前宿主未提供可用的 AI 执行入口') : !hasReference ? '请先粘贴参考笔记全文或从参考库选择' : '先拆解参考笔记结构并预览'}
                  onClick={props.onBreakdown}
                  icon={<Glyph name={executionReady ? 'wand' : 'lock'} size={13} />}
                >
                  {activeTask === 'outline' && runningText ? '正在拆解参考…' : primaryLabel}
                </Button>
                <Button
                  className="xhs-btn xhs-btn--secondary"
                  data-studio-action="generate"
                  disabled={referenceGenerateDisabled}
                  title={state.breakdownBlocks.length === 0 ? '请先完成拆解预览' : '用你自己的想法与素材生成图文'}
                  onClick={props.onGenerate}
                  icon={<Glyph name="sparkles" size={13} />}
                >
                  {activeTask === 'generate' && runningText ? '正在生成图文…' : '用我的素材生成图文'}
                </Button>
              </>
            ) : (
              <Button
                className="xhs-btn xhs-btn--primary"
                data-studio-primary=""
                data-studio-action="generate"
                disabled={primaryDisabled}
                title={!executionReady ? (executionReason || '当前宿主未提供可用的 AI 执行入口') : !state.topic.trim() ? '请先写下这篇笔记想分享什么' : ''}
                onClick={props.onGenerate}
                icon={
                  activeTask === 'generate' && runningText
                    ? <span className="xhs-spinner" aria-hidden="true" />
                    : executionReady
                      ? <Glyph name="sparkles" size={13} />
                      : <Glyph name="lock" size={13} />
                }
              >
                {primaryLabel}
              </Button>
            )}
            <Button
              className="xhs-btn xhs-btn--secondary"
              data-studio-action="rewrite"
              disabled={rewriteDisabled}
              title={!executionReady ? (executionReason || '当前 AI 执行未就绪') : !state.content.trim() ? '请先填写正文或先生成初稿' : '只改写正文，保留标题、标签与已有图片'}
              onClick={props.onRewrite}
              icon={<Glyph name="sparkles" size={12} />}
            >
              {activeTask === 'rewrite' && runningText ? '正在改写正文…' : '智能改写正文'}
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary"
              data-studio-action="handoff"
              disabled={!canHandoff || handoffState === 'sending' || runningText}
              title={!canHandoff ? '当前宿主未提供 AI 对话交接入口' : '仅把当前草稿带到官方 AI 对话（不会自动发送）'}
              onClick={props.onHandoff}
              icon={<Glyph name="lock" size={12} />}
            >
              {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
            </Button>
            <Button
              className="xhs-btn xhs-btn--secondary"
              disabled={runningText}
              onClick={props.onResetDraft}
              icon={<Glyph name="reset" size={12} />}
            >
              清空草稿
            </Button>
            {actionHint ? (
              <p
                className="xhs-hint xhs-action-hint"
                role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {actionHint}
              </p>
            ) : null}
          </StudioActionBar>
        </div>
      </div>
    </aside>
  )
}

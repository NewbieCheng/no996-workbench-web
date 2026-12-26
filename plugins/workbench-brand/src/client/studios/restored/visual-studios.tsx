/**
 * 视觉工坊四页入口：产品细节图 / 模板海报 / 海报复刻 / 电商详情页。
 *
 * 入口只负责声明各页业务字段、校验规则、展示外壳与模块组合；草稿、执行、
 * 历史、采用与交接统一由 ./visual/hooks 与 ./visual/adoption.ts 提供。
 * 无参考图禁止复刻、逐屏状态隔离、参考图只记文件名不上传、附件回执不伪造
 * 等语义保留在 ./visual/model.ts、./pages/visual-model.ts 与本页字段中。
 */
import { Plus, Trash2 } from 'lucide-react'
import { RestoredColumnDivider } from './shared/restored.tsx'
import {
  Button,
  Checkbox,
  IconButton,
  Input,
  Pressable,
  Select,
  TextArea,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  COMPOSITION_OPTIONS,
  DETAIL_ROLE_OPTIONS,
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  MAX_BADGE,
  MAX_EXTRA,
  MAX_KEEP,
  MAX_KEEP_TEXT,
  MAX_PRODUCT_TEXT,
  MAX_REPLACE,
  MAX_SCREENS,
  MAX_SCREEN_COPY,
  MAX_SCREEN_TITLE,
  MAX_SUBTITLE,
  MAX_TOPIC,
  POSTER_HIERARCHY_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
  validateDetail,
  validatePosterRemake,
  validatePosters,
  validateProductImages,
  visualOptionLabel,
  type DetailScreen,
} from '../pages/visual-model.ts'
import { detailSummary, posterRemakeSummary, postersSummary, productImagesSummary } from './visual/summaries.ts'
import type { StudioPageProps } from '../types.ts'
import {
  MAX_PLAN,
  type DetailDraft,
  type PosterRemakeDraft,
  type PostersDraft,
  type ProductImagesDraft,
} from './visual/config.ts'
import {
  applyDetailCandidates,
  applyPosterRemakeCandidates,
  applyPostersCandidates,
  applyProductImagesCandidates,
  describeDetail,
  describePosterRemake,
  describePosters,
  describeProductImages,
  detailReferenceText,
  normalizeDetailDraft,
  normalizePosterRemakeDraft,
  normalizePostersDraft,
  normalizeProductImagesDraft,
  posterRemakeReferenceText,
  postersReferenceText,
  productImagesReferenceText,
  visualErrorText,
} from './visual/model.ts'
import { ReferenceListEditor } from './visual/ReferenceListEditor.tsx'
import { OutputPane } from './visual/OutputPane.tsx'
import { VisualHistoryView } from './visual/shell.tsx'
import { VisualLeftPane } from './visual/VisualLeftPane.tsx'
import { VisualPageFrame } from './visual/VisualPageFrame.tsx'
import {
  DetailTopbar,
  PosterRemakeTopbar,
  PostersTopbar,
  ProductImagesTopbar,
} from './visual/TopbarControls.tsx'
import { useVisualWorkbench } from './visual/hooks/use-visual-workbench.ts'
import { VisualStudioEntry } from './visual-chat/VisualStudioEntry.tsx'

/* -------------------------------------------------------------------------- */
/* 1. 产品细节图 (product-images)
/* -------------------------------------------------------------------------- */
function LegacyProductImagesStudio({ context, actions }: StudioPageProps) {
  const wb = useVisualWorkbench<ProductImagesDraft>({
    pageId: 'product-images',
    label: '产品细节图',
    context,
    actions,
    createDefault: createDefaultProductImagesState,
    normalize: normalizeProductImagesDraft,
    describe: describeProductImages,
    validate: validateProductImages,
    referenceText: (data) => productImagesReferenceText(data),
    applyCandidates: applyProductImagesCandidates,
  })
  const { view, setView, notice, handoffState, draft, exec, history, historyActions } = wb
  const { data: state, update } = draft
  const errors = wb.errors
  const summaryPills = productImagesSummary(state)

  const handleSave = wb.handleSave

  return (
    <VisualPageFrame
      pageId="product-images"
      title="产品细节图"
      view={view}
      onViewChange={setView}
      historyCount={history.entries.length}
      saving={history.saving}
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={() => void handleSave()}
      onBack={actions?.onBack}
      leading={<ProductImagesTopbar view={view} onViewChange={setView} historyCount={history.entries.length} state={state} update={update} />}
    >
      {view === 'history' ? (
        <VisualHistoryView
          pageId="product-images"
          pageLabel="产品细节图"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <VisualLeftPane
            persistError={wb.persistError}
            notice={notice}
            handoffState={handoffState}
            running={exec.busy}
            studioReady={wb.studioReady}
            executionReason={exec.status?.reason}
            handoffAvailable={Boolean(actions?.bringToConversation)}
            targetBusy={wb.targetHandoffBusy}
            onGenerate={() => void wb.handleGenerate()}
            onCancel={exec.cancel}
            onHandoff={() => void wb.handleHandoff()}
          >
              <div className="rv-field">
                <div className="rv-label">
                  <span>产品名称 / 描述<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <Input
                  type="text"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：哑光陶瓷保温杯 450ml，奶白色，带硅胶杯底"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
                {errors.product ? <p className="rv-error">{visualErrorText(errors.product)}</p> : null}
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>画面构图</span></div>
                <div className="rv-chips">
                  {COMPOSITION_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.composition === opt.value ? ' is-active' : ''}`}
                      aria-pressed={state.composition === opt.value}
                      onClick={() => update((p) => ({ ...p, composition: opt.value }))}
                      title={opt.description}
                    >
                      {opt.label}
                    </Pressable>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>必须保留的特征</span>
                  <span className="rv-count">{state.keepFeatures.length}/{MAX_KEEP}</span>
                </div>
                <TextArea
                  value={state.keepFeatures}
                  maxLength={MAX_KEEP}
                  placeholder="例如：杯身 LOGO 位置不变、哑光磨砂质感清晰可见"
                  onChange={(e) => update((p) => ({ ...p, keepFeatures: e.currentTarget.value }))}
                />
              </div>

              <ReferenceListEditor
                entries={state.references}
                materials={context?.materials}
                onChange={(references) => update((p) => ({ ...p, references }))}
              />

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <Input
                  type="text"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：柔和侧光、浅灰背景、无多余文字"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <TextArea
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}
          </VisualLeftPane>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            pageId="product-images"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={wb.stale}
            summaryPills={summaryPills}
            onCopy={wb.handleCopy}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void wb.handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void wb.handleRewrite(field)}
            onTarget={wb.targetHandler}
            targetBusy={wb.targetHandoffBusy}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualPageFrame>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. 模板海报 (posters)
/* -------------------------------------------------------------------------- */
/**
 * 旧版模板海报文字方案工作台：模板选择、编辑、生成、采用与历史完整保留，
 * 只能从新两栏入口的显式 legacy 链接进入，不再作为默认页面。
 */
function LegacyPostersStudio({ context, actions }: StudioPageProps) {
  const wb = useVisualWorkbench<PostersDraft>({
    pageId: 'posters',
    label: '模板海报',
    context,
    actions,
    createDefault: createDefaultPostersState,
    normalize: normalizePostersDraft,
    describe: describePosters,
    validate: validatePosters,
    referenceText: (data) => postersReferenceText(data),
    applyCandidates: applyPostersCandidates,
  })
  const { view, setView, notice, handoffState, draft, exec, history, historyActions } = wb
  const { data: state, update } = draft
  const errors = wb.errors
  const summaryPills = postersSummary(state)

  const handleSave = wb.handleSave

  return (
    <VisualPageFrame
      pageId="posters"
      title="模板海报"
      view={view}
      onViewChange={setView}
      historyCount={history.entries.length}
      saving={history.saving}
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={() => void handleSave()}
      onBack={actions?.onBack}
      leading={<PostersTopbar view={view} onViewChange={setView} historyCount={history.entries.length} state={state} update={update} />}
    >
      {view === 'history' ? (
        <VisualHistoryView
          pageId="posters"
          pageLabel="模板海报"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <VisualLeftPane
            persistError={wb.persistError}
            notice={notice}
            handoffState={handoffState}
            running={exec.busy}
            studioReady={wb.studioReady}
            executionReason={exec.status?.reason}
            handoffAvailable={Boolean(actions?.bringToConversation)}
            targetBusy={wb.targetHandoffBusy}
            onGenerate={() => void wb.handleGenerate()}
            onCancel={exec.cancel}
            onHandoff={() => void wb.handleHandoff()}
          >
              <div className="rv-field">
                <div className="rv-label">
                  <span>海报主标题<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.topic.length}/{MAX_TOPIC}</span>
                </div>
                <Input
                  type="text"
                  value={state.topic}
                  maxLength={MAX_TOPIC}
                  placeholder="例如：秋冬新品首发 · 暖意随行"
                  onChange={(e) => update((p) => ({ ...p, topic: e.currentTarget.value }))}
                />
                {errors.topic ? <p className="rv-error">{visualErrorText(errors.topic)}</p> : null}
              </div>

              <div className="rv-fieldRow">
                <div className="rv-field">
                  <div className="rv-label">
                    <span>副标题 / 卖点</span>
                    <span className="rv-count">{state.params.subtitle.length}/{MAX_SUBTITLE}</span>
                  </div>
                  <Input
                    type="text"
                    value={state.params.subtitle}
                    maxLength={MAX_SUBTITLE}
                    placeholder="例如：12小时长效保温 · 轻巧便携"
                    onChange={(e) => update((p) => ({ ...p, params: { ...p.params, subtitle: e.currentTarget.value } }))}
                  />
                </div>
                <div className="rv-field">
                  <div className="rv-label">
                    <span>角标文案</span>
                    <span className="rv-count">{state.params.badge.length}/{MAX_BADGE}</span>
                  </div>
                  <Input
                    type="text"
                    value={state.params.badge}
                    maxLength={MAX_BADGE}
                    placeholder="例如：限时上新"
                    onChange={(e) => update((p) => ({ ...p, params: { ...p.params, badge: e.currentTarget.value } }))}
                  />
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>产品 / 主体说明</span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <Input
                  type="text"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：哑光奶油白保温杯置于浅米色台面"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>主视觉重点</span></div>
                <div className="rv-chips">
                  {POSTER_VISUAL_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.params.visual === opt.value ? ' is-active' : ''}`}
                      aria-pressed={state.params.visual === opt.value}
                      onClick={() => update((p) => ({ ...p, params: { ...p.params, visual: opt.value } }))}
                    >
                      {opt.label}
                    </Pressable>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>信息层级</span></div>
                <div className="rv-chips">
                  {POSTER_HIERARCHY_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.params.hierarchy === opt.value ? ' is-active' : ''}`}
                      aria-pressed={state.params.hierarchy === opt.value}
                      onClick={() => update((p) => ({ ...p, params: { ...p.params, hierarchy: opt.value } }))}
                    >
                      {opt.label}
                    </Pressable>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <Input
                  type="text"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：暖橘点缀色、极简留白"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <TextArea
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}
          </VisualLeftPane>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            pageId="posters"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={wb.stale}
            summaryPills={summaryPills}
            onCopy={wb.handleCopy}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void wb.handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void wb.handleRewrite(field)}
            onTarget={wb.targetHandler}
            targetBusy={wb.targetHandoffBusy}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualPageFrame>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. 海报复刻 (poster-remake)
/* -------------------------------------------------------------------------- */
function LegacyPosterRemakeStudio({ context, actions }: StudioPageProps) {
  const wb = useVisualWorkbench<PosterRemakeDraft>({
    pageId: 'poster-remake',
    label: '海报复刻',
    context,
    actions,
    createDefault: createDefaultPosterRemakeState,
    normalize: normalizePosterRemakeDraft,
    describe: describePosterRemake,
    validate: validatePosterRemake,
    referenceText: (data) => posterRemakeReferenceText(data),
    applyCandidates: applyPosterRemakeCandidates,
  })
  const { view, setView, notice, handoffState, draft, exec, history, historyActions } = wb
  const { data: state, update } = draft
  const errors = wb.errors
  const summaryPills = posterRemakeSummary(state)

  const handleSave = wb.handleSave

  return (
    <VisualPageFrame
      pageId="poster-remake"
      title="海报复刻"
      view={view}
      onViewChange={setView}
      historyCount={history.entries.length}
      saving={history.saving}
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={() => void handleSave()}
      onBack={actions?.onBack}
      leading={<PosterRemakeTopbar view={view} onViewChange={setView} historyCount={history.entries.length} state={state} update={update} />}
    >
      {view === 'history' ? (
        <VisualHistoryView
          pageId="poster-remake"
          pageLabel="海报复刻"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <VisualLeftPane
            persistError={wb.persistError}
            notice={notice}
            handoffState={handoffState}
            running={exec.busy}
            studioReady={wb.studioReady}
            executionReason={exec.status?.reason}
            handoffAvailable={Boolean(actions?.bringToConversation)}
            targetBusy={wb.targetHandoffBusy}
            onGenerate={() => void wb.handleGenerate()}
            onCancel={exec.cancel}
            onHandoff={() => void wb.handleHandoff()}
          >
              <ReferenceListEditor
                title="参考海报"
                hint="上传参考图或填写参考海报说明"
                entries={state.references}
                materials={context?.materials}
                onChange={(references) => update((p) => ({ ...p, references }))}
              />
              {errors.references ? <p className="rv-error">{visualErrorText(errors.references)}</p> : null}

              <div className="rv-field">
                <div className="rv-label">
                  <span>要替换的内容</span>
                  <span className="rv-count">{state.replaceText.length}/{MAX_REPLACE}</span>
                </div>
                <TextArea
                  value={state.replaceText}
                  maxLength={MAX_REPLACE}
                  placeholder="例如：把中间的产品换成我们的保温杯，主标题改为「冬日暖饮计划」"
                  onChange={(e) => update((p) => ({ ...p, replaceText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>要保留的元素</span>
                  <span className="rv-count">{state.keepText.length}/{MAX_KEEP_TEXT}</span>
                </div>
                <TextArea
                  value={state.keepText}
                  maxLength={MAX_KEEP_TEXT}
                  placeholder="例如：保留原图构图、光影方向与顶部标题排布"
                  onChange={(e) => update((p) => ({ ...p, keepText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <Input
                  type="text"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：保持高级感，文字简洁清晰"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <TextArea
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}
          </VisualLeftPane>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            pageId="poster-remake"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={wb.stale}
            summaryPills={summaryPills}
            onCopy={wb.handleCopy}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void wb.handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void wb.handleRewrite(field)}
            onTarget={wb.targetHandler}
            targetBusy={wb.targetHandoffBusy}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualPageFrame>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. 电商详情页 (detail-page)
/* -------------------------------------------------------------------------- */
function LegacyDetailPageStudio({ context, actions }: StudioPageProps) {
  const wb = useVisualWorkbench<DetailDraft>({
    pageId: 'detail-page',
    label: '电商详情页',
    context,
    actions,
    createDefault: createDefaultDetailState,
    normalize: normalizeDetailDraft,
    describe: describeDetail,
    validate: validateDetail,
    referenceText: (data) => detailReferenceText(data),
    applyCandidates: applyDetailCandidates,
    runOptions: (data) => ({ existingScreens: data.screens.length }),
  })
  const { view, setView, notice, handoffState, draft, exec, history, historyActions } = wb
  const { data: state, update } = draft
  const errors = wb.errors
  const summaryPills = detailSummary(state)

  const handleSave = wb.handleSave
  const applyStructure = (structureId: string) => {
    const found = DETAIL_STRUCTURES.find((s) => s.value === structureId)
    if (!found) return
    update((prev) => ({
      ...prev,
      structureId,
      screens: found.roles.map((role, idx) => ({
        id: `screen-${Date.now()}-${idx}`,
        role,
        title: DETAIL_ROLE_OPTIONS.find((r) => r.value === role)?.label ?? `第 ${idx + 1} 屏`,
        copy: '',
        needsImage: true,
      })),
    }))
  }

  const updateScreen = (id: string, patch: Partial<DetailScreen>) => {
    update((prev) => ({
      ...prev,
      screens: prev.screens.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  const addScreen = () => {
    if (state.screens.length >= MAX_SCREENS) return
    update((prev) => ({
      ...prev,
      screens: [
        ...prev.screens,
        { id: `screen-${Date.now()}`, role: 'custom', title: `第 ${prev.screens.length + 1} 屏`, copy: '', needsImage: true },
      ],
    }))
  }

  return (
    <VisualPageFrame
      pageId="detail-page"
      title="电商详情页"
      view={view}
      onViewChange={setView}
      historyCount={history.entries.length}
      saving={history.saving}
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={() => void handleSave()}
      onBack={actions?.onBack}
      leading={<DetailTopbar view={view} onViewChange={setView} historyCount={history.entries.length} state={state} update={update} onStructureChange={applyStructure} />}
    >
      {view === 'history' ? (
        <VisualHistoryView
          pageId="detail-page"
          pageLabel="电商详情页"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <VisualLeftPane
            persistError={wb.persistError}
            notice={notice}
            handoffState={handoffState}
            running={exec.busy}
            studioReady={wb.studioReady}
            executionReason={exec.status?.reason}
            handoffAvailable={Boolean(actions?.bringToConversation)}
            targetBusy={wb.targetHandoffBusy}
            onGenerate={() => void wb.handleGenerate()}
            onCancel={exec.cancel}
            onHandoff={() => void wb.handleHandoff()}
          >
              <div className="rv-field">
                <div className="rv-label">
                  <span>产品名称 / 卖点概述<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <Input
                  type="text"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：轻量陶瓷保温杯 450ml，主打通勤便携与不串味"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
                {errors.product ? <p className="rv-error">{visualErrorText(errors.product)}</p> : null}
              </div>

              <div className="rv-cardHead">
                <h2 className="rv-cardTitle">分屏策划 ({state.screens.length}/{MAX_SCREENS})</h2>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={<Plus size={12} aria-hidden="true" />}
                  disabled={state.screens.length >= MAX_SCREENS}
                  onClick={addScreen}
                >
                  加一屏
                </Button>
              </div>

              <div className="rv-screenList">
                {state.screens.map((screen, idx) => (
                  <div key={screen.id} className="rv-screenCard">
                    <div className="rv-screenHead">
                      <span className="rv-screenIndex">{idx + 1}</span>
                      <div className="rv-roleSelect">
                        <Select
                          variant="toolbar"
                          size="sm"
                          value={screen.role}
                          options={DETAIL_ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
                          onChange={(value) => updateScreen(screen.id, { role: value })}
                          ariaLabel={`第 ${idx + 1} 屏角色`}
                          triggerData={{ 'data-rv-role': screen.role }}
                        />
                      </div>
                      <Input
                        type="text"
                        value={screen.title}
                        maxLength={MAX_SCREEN_TITLE}
                        placeholder="本屏标题"
                        onChange={(e) => updateScreen(screen.id, { title: e.currentTarget.value })}
                      />
                      <IconButton
                        type="button"
                        label="删除本屏"
                        icon={<Trash2 size={13} aria-hidden="true" />}
                        onClick={() => update((p) => ({ ...p, screens: p.screens.filter((s) => s.id !== screen.id) }))}
                      />
                    </div>
                    <TextArea
                      style={{ minHeight: 54 }}
                      value={screen.copy}
                      maxLength={MAX_SCREEN_COPY}
                      placeholder="本屏核心文案 / 画面要求"
                      onChange={(e) => updateScreen(screen.id, { copy: e.currentTarget.value })}
                    />
                    <Checkbox
                      checked={screen.needsImage}
                      onChange={(checked) => updateScreen(screen.id, { needsImage: checked })}
                      label={<span>本屏需要配图</span>}
                    />
                  </div>
                ))}
              </div>

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <TextArea
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}
          </VisualLeftPane>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            pageId="detail-page"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={wb.stale}
            summaryPills={summaryPills}
            onCopy={wb.handleCopy}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void wb.handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void wb.handleRewrite(field)}
            onTarget={wb.targetHandler}
            targetBusy={wb.targetHandoffBusy}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualPageFrame>
  )
}

/* -------------------------------------------------------------------------- */
/* 两栏入口：产品细节图 / 模板海报 / 海报复刻 / 电商详情页沿用 VisualStudioEntry */
/* -------------------------------------------------------------------------- */

export function RestoredPostersStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="posters"
      title="模板海报"
      context={context}
      actions={actions}
      legacy={<LegacyPostersStudio context={context} actions={actions} />}
    />
  )
}

export function RestoredProductImagesStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="product-images"
      title="产品细节图"
      context={context}
      actions={actions}
      legacy={<LegacyProductImagesStudio context={context} actions={actions} />}
    />
  )
}

export function RestoredPosterRemakeStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="poster-remake"
      title="海报复刻"
      context={context}
      actions={actions}
      legacy={<LegacyPosterRemakeStudio context={context} actions={actions} />}
    />
  )
}

export function RestoredDetailPageStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="detail-page"
      title="电商详情页"
      context={context}
      actions={actions}
      legacy={<LegacyDetailPageStudio context={context} actions={actions} />}
    />
  )
}

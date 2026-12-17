import { useState } from 'react'
import {
  AlertTriangle,
  Check,
  Info,
  LayoutGrid,
  List,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  unavailableNotice,
} from '../../../local/ui-reference/index.ts'
import {
  DEMO_PERSONA_ID,
  DEMO_QUESTIONNAIRE,
  EXAMPLE_SIMPLE_FORM,
} from './fixtures.ts'
import {
  EMPTY_QUESTIONNAIRE,
  PACKAGING_LABELS,
  POSITIONING_LABELS,
  applyMainCombo,
  applyModuleEdit,
  applySampleCandidates,
  applySimpleInheritForAdvanced,
  applyWritingUpdate,
  cloneQuestionnaire,
  createInitialRecords,
  createRecordFromForm,
  normalizeQuestionnaire,
  phaseOf,
  renameRecord,
  setDefaultRecord,
  upsertRecord,
  validateRecordName,
  type AccountCardModuleId,
  type PackagingId,
  type PersonaMode,
  type PersonaPageView,
  type PersonaQuestionnaire,
  type PersonaRecord,
  type PersonaRecordsLayout,
  type PersonaWorkPhase,
  type PositioningId,
  type ProfileField,
  type WritingMemoryUpdate,
} from './model.ts'
import PersonaFormPanel from './PersonaFormPanel.tsx'
import PersonaGeneratingPanel from './PersonaGeneratingPanel.tsx'
import PersonaPreviewPanel from './PersonaPreviewPanel.tsx'
import PersonaProfilePanel from './PersonaProfilePanel.tsx'
import PersonaRecordsPanel from './PersonaRecordsPanel.tsx'
import PersonaSelectPanel from './PersonaSelectPanel.tsx'
import './persona-reference.css'

interface NoticeState {
  text: string
  tone: 'preview' | 'error'
}

interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
}

function nowIso(): string {
  return new Date().toISOString()
}

/**
 * U7 人设与写作记忆 UI 参考（独立页面，默认导出，无必填 props）。
 *
 * 覆盖：简易版 3 步表单 / 高级版 4 步问卷 / 示例生成 / 候选定位与表达风格选择 /
 * 人设主档 5 模块与编辑 / 写作记忆卡 / 记录历史（卡片、列表、重命名、设为默认、空态）/
 * 错误与确认态。所有状态只在当前组件内存中，不调用旧 API、Agent、IndexedDB、网络或存储。
 */
export default function PersonaReferencePage() {
  const [records, setRecords] = useState<PersonaRecord[]>(() => createInitialRecords())
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_PERSONA_ID)
  const [pageView, setPageView] = useState<PersonaPageView>('work')
  const [recordsLayout, setRecordsLayout] = useState<PersonaRecordsLayout>('cards')
  const [mode, setMode] = useState<PersonaMode>('advanced')
  const [phase, setPhase] = useState<PersonaWorkPhase>('profile')
  const [questionnaire, setQuestionnaire] = useState<PersonaQuestionnaire>(() =>
    normalizeQuestionnaire(DEMO_QUESTIONNAIRE),
  )
  const [simpleStep, setSimpleStep] = useState(0)
  const [advancedStep, setAdvancedStep] = useState(0)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
  const [notice, setNotice] = useState<NoticeState | null>(null)
  const [simulateError, setSimulateError] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const selectedRecord = records.find((record) => record.id === selectedId) ?? null

  function previewAction(actionLabel: string, options: { target?: string; effect?: string } = {}) {
    setNotice({ tone: 'preview', text: createPreviewNotice(actionLabel, options).text })
  }

  function errorNotice(text: string) {
    setNotice({ tone: 'error', text })
  }

  /**
   * 写入本页内存记录并给出统一预览提示。
   * 「演示保存失败」开启时只显示示例错误，不改变记录，草稿留在组件内。
   */
  function persistRecord(next: PersonaRecord, label: string, effect: string): boolean {
    if (simulateError) {
      errorNotice(`示例错误：「${label}」被模拟为保存失败；当前草稿仍保留在本页，可关闭“演示保存失败”后重试。`)
      return false
    }
    setRecords((prev) => upsertRecord(prev, next))
    setSelectedId(next.id)
    setNotice({
      tone: 'preview',
      text: createPreviewNotice(label, { target: next.name, effect }).text,
    })
    return true
  }

  function openRecord(record: PersonaRecord) {
    setSelectedId(record.id)
    setMode(record.mode)
    setPhase(phaseOf(record))
    setQuestionnaire(cloneQuestionnaire(record.formData))
    setSimpleStep(0)
    setAdvancedStep(record.questionnaireStep ?? 0)
    setPageView('work')
    setPreviewCollapsed(false)
    setConfirm(null)
    previewAction('打开人设档案', { target: record.name, effect: '已载入本页示例记录。' })
  }

  function startNewPersona() {
    setSelectedId(null)
    setMode('simple')
    setPhase('questionnaire')
    setQuestionnaire(normalizeQuestionnaire(EMPTY_QUESTIONNAIRE))
    setSimpleStep(0)
    setAdvancedStep(0)
    setPageView('work')
    setPreviewCollapsed(false)
    previewAction('新建人设', { effect: '已进入空白简易版问卷；保存草稿后才会出现在本页记录列表。' })
  }

  function requestNewPersona() {
    if (!selectedRecord) {
      startNewPersona()
      return
    }
    setConfirm({
      title: '新建人设',
      message:
        '将进入一份空白的简易版问卷。当前页面里尚未保存的临时输入不会写回旧档案；记录列表中的示例档案会保留。',
      confirmLabel: '新建空白人设',
      tone: 'primary',
      onConfirm: startNewPersona,
    })
  }

  function switchMode(nextMode: PersonaMode) {
    if (nextMode === mode) return
    if (nextMode === 'advanced') setQuestionnaire(applySimpleInheritForAdvanced(questionnaire))
    setMode(nextMode)
    setSimpleStep(0)
    setAdvancedStep(0)
    previewAction('切换人设模式', {
      effect:
        nextMode === 'advanced'
          ? '已切换到高级版问卷，并只把简易版中已填的内容带入空字段。'
          : '已切换到简易版问卷，高级版已填内容仍保留在本页草稿中。',
    })
  }

  function handleTryExample() {
    if (mode === 'simple') {
      setQuestionnaire(normalizeQuestionnaire({ ...questionnaire, ...EXAMPLE_SIMPLE_FORM }))
      previewAction('填入示例资料', { target: '简易版问卷', effect: '已填入虚构示例资料，可直接修改或生成示例方案。' })
    } else {
      setQuestionnaire(normalizeQuestionnaire(DEMO_QUESTIONNAIRE))
      previewAction('填入示例问卷', { target: '高级版问卷', effect: '已填入虚构示例问卷，可直接修改或生成示例方案。' })
    }
  }

  function saveDraft() {
    const current = selectedRecord
    let next: PersonaRecord
    if (current) {
      next = {
        ...current,
        mode,
        formData: cloneQuestionnaire(questionnaire),
        name: questionnaire.publicName.trim() || questionnaire.role.trim() || current.name,
        questionnaireStep: mode === 'advanced' ? advancedStep : 0,
        updatedAt: nowIso(),
      }
    } else {
      next = createRecordFromForm(questionnaire, mode, records.map((record) => record.id))
      next.questionnaireStep = mode === 'advanced' ? advancedStep : 0
    }
    persistRecord(next, '保存人设草稿', '草稿已写入本页记录列表（仅内存演示，刷新后不恢复）。')
  }

  function submitGeneration() {
    if (simulateError) {
      errorNotice('示例错误：「示例生成人设方案」被模拟为失败；当前问卷仍保留在本页，可关闭“演示保存失败”后重试。')
      return
    }
    const current = selectedRecord
    let next: PersonaRecord
    if (current) {
      next = {
        ...current,
        mode,
        formData: cloneQuestionnaire(questionnaire),
        name: questionnaire.publicName.trim() || questionnaire.role.trim() || current.name,
        questionnaireStep: mode === 'advanced' ? advancedStep : 0,
        updatedAt: nowIso(),
      }
    } else {
      next = createRecordFromForm(questionnaire, mode, records.map((record) => record.id))
      next.questionnaireStep = mode === 'advanced' ? advancedStep : 0
    }
    setRecords((prev) => upsertRecord(prev, next))
    setSelectedId(next.id)
    setPhase('generating')
    previewAction('示例生成人设方案', {
      target: next.name,
      effect: '已进入示例生成过程，不会调用模型或联网检索。',
    })
  }

  function finishGeneration() {
    if (!selectedRecord) {
      errorNotice('未找到当前草稿，无法载入示例结果；已返回问卷。')
      setPhase('questionnaire')
      return
    }
    const next = applySampleCandidates(selectedRecord)
    const ok = persistRecord(
      next,
      '载入示例生成结果',
      '已载入预置的 3 套定位方案与 3 套表达风格（虚构样例），尚未选定主定位。',
    )
    if (ok) setPhase('select')
  }

  function cancelGeneration() {
    setPhase('questionnaire')
    previewAction('取消示例生成', { effect: '已返回问卷，当前填写内容仍保留在本页。' })
  }

  function handleSaveCombo(positioning: PositioningId, packaging: PackagingId) {
    if (!selectedRecord) return
    try {
      const next = applyMainCombo(selectedRecord, positioning, packaging)
      const ok = persistRecord(
        next,
        '保存主定位与表达风格',
        `已按「方案 ${positioning} · ${POSITIONING_LABELS[positioning]}」与「${PACKAGING_LABELS[packaging]}」生成示例人设主档。`,
      )
      if (ok) setPhase('profile')
    } catch (error) {
      errorNotice(error instanceof Error ? error.message : '保存主定位与表达风格失败。')
    }
  }

  function handleSaveModule(moduleId: AccountCardModuleId, fields: ProfileField[]): boolean {
    if (!selectedRecord) return false
    try {
      const next = applyModuleEdit(selectedRecord, moduleId, fields)
      return persistRecord(next, '保存本模块', '已更新当前人设主档的示例内容。')
    } catch (error) {
      errorNotice(error instanceof Error ? error.message : '保存本模块失败。')
      return false
    }
  }

  function handleSaveRaw(content: string): boolean {
    if (!selectedRecord) return false
    const next: PersonaRecord = { ...selectedRecord, content, updatedAt: nowIso() }
    return persistRecord(next, '保存档案原文', '已更新当前人设档案的示例原文。')
  }

  function handleSaveWriting(update: WritingMemoryUpdate, label: string): boolean {
    if (!selectedRecord) return false
    const next = applyWritingUpdate(selectedRecord, update)
    return persistRecord(next, label, '写作资料、规则与版本记录仅更新在本页内存。')
  }

  function handlePreviewAction(label: string) {
    previewAction(label, {
      target: selectedRecord?.name,
      effect: '仅界面演示：不写入系统剪贴板、不生成真实文件。',
    })
  }

  function handleSetDefault(record: PersonaRecord) {
    if (simulateError) {
      errorNotice('示例错误：「设为默认人设」被模拟为失败，默认标记未改变。')
      return
    }
    if (!records.some((item) => item.id === record.id)) return
    setRecords(setDefaultRecord(records, record.id))
    previewAction('设为默认人设', { target: record.name, effect: '已更新本页的默认标记（仅内存演示）。' })
  }

  function handleRename(id: string, name: string): string | null {
    const validation = validateRecordName(name)
    if (validation) return validation
    if (simulateError) return '示例错误：重命名被模拟为失败，名称未改变。'
    let next: PersonaRecord[]
    try {
      next = renameRecord(records, id, name)
    } catch (error) {
      return error instanceof Error ? error.message : '重命名失败。'
    }
    setRecords(next)
    if (selectedId === id) setQuestionnaire((prev) => ({ ...prev, publicName: name.trim() }))
    previewAction('重命名人设', { target: name.trim(), effect: '已更新本页记录名称。' })
    return null
  }

  function requestClearRecords() {
    setConfirm({
      title: '清空本页记录',
      message: '将清空当前页面内存中的全部示例人设记录，并回到空态。不会删除任何本机或云端数据。',
      confirmLabel: '清空示例记录',
      tone: 'danger',
      onConfirm: () => {
        setRecords([])
        setSelectedId(null)
        setPageView('history')
        setMode('simple')
        setPhase('questionnaire')
        setQuestionnaire(normalizeQuestionnaire(EMPTY_QUESTIONNAIRE))
        setSimpleStep(0)
        setAdvancedStep(0)
        previewAction('清空本页记录', { effect: '已清空本页内存中的示例记录，可点“恢复示例数据”还原。' })
      },
    })
  }

  function restoreDemo() {
    setRecords(createInitialRecords())
    setSelectedId(DEMO_PERSONA_ID)
    setMode('advanced')
    setPhase('profile')
    setQuestionnaire(normalizeQuestionnaire(DEMO_QUESTIONNAIRE))
    setSimpleStep(0)
    setAdvancedStep(0)
    setPreviewCollapsed(false)
    previewAction('恢复示例数据', { effect: '已恢复 3 份虚构示例档案。' })
  }

  function toggleSimulateError(checked: boolean) {
    setSimulateError(checked)
    previewAction('演示错误态', {
      effect: checked
        ? '之后的保存、重命名、设为默认与示例生成会被模拟为失败；草稿仍保留在本页。'
        : '已关闭演示错误态，保存与生成恢复为正常示例行为。',
    })
  }

  const showPreview = pageView === 'work' && phase !== 'select' && !previewCollapsed
  const currentStep = mode === 'simple' ? simpleStep : advancedStep

  return (
    <section className="persona-ref" data-testid="persona-reference-page" aria-label="人设与写作记忆 UI 参考">
      <header className="pr-header">
        <div className="pr-header__main">
          <div className="pr-title-row">
            <h1 className="pr-title">人设与写作记忆</h1>
            <span className="pr-badge pr-badge--preview">{UI_REFERENCE_LABEL}</span>
          </div>
          <p className="pr-subtitle">
            填写问卷、选择主定位与表达风格，生成一份可给其他创作工具引用的人设档案；新增的写作记忆卡把表达偏好、样文与已确认写法整理在一起。
          </p>
        </div>
        <div className="pr-header__actions">
          {pageView === 'work' && phase === 'questionnaire' ? (
            <div className="pr-mode-toggle" role="tablist" aria-label="人设模式选择">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'simple'}
                className={`pr-mode-toggle__item${mode === 'simple' ? ' is-active' : ''}`}
                onClick={() => switchMode('simple')}
              >
                简易版
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'advanced'}
                className={`pr-mode-toggle__item${mode === 'advanced' ? ' is-active' : ''}`}
                onClick={() => switchMode('advanced')}
              >
                <Plus size={13} aria-hidden="true" />
                高级版
              </button>
            </div>
          ) : null}
          <div className="pr-view-tabs" role="tablist" aria-label="人设页面视图">
            <button
              type="button"
              role="tab"
              aria-selected={pageView === 'work'}
              className={`pr-view-tabs__item${pageView === 'work' ? ' is-active' : ''}`}
              onClick={() => setPageView('work')}
            >
              工作台
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={pageView === 'history'}
              className={`pr-view-tabs__item${pageView === 'history' ? ' is-active' : ''}`}
              onClick={() => setPageView('history')}
            >
              记录
            </button>
          </div>
          {pageView === 'history' ? (
            <div className="pr-layout-toggle" role="group" aria-label="人设档案布局">
              <button
                type="button"
                className={`pr-layout-toggle__item${recordsLayout === 'cards' ? ' is-active' : ''}`}
                aria-pressed={recordsLayout === 'cards'}
                onClick={() => setRecordsLayout('cards')}
              >
                <LayoutGrid size={13} aria-hidden="true" />
                卡片
              </button>
              <button
                type="button"
                className={`pr-layout-toggle__item${recordsLayout === 'list' ? ' is-active' : ''}`}
                aria-pressed={recordsLayout === 'list'}
                onClick={() => setRecordsLayout('list')}
              >
                <List size={13} aria-hidden="true" />
                列表
              </button>
            </div>
          ) : null}
          {pageView === 'work' && phase !== 'select' && previewCollapsed ? (
            <button
              type="button"
              className="pr-btn pr-btn--outline pr-btn--sm"
              onClick={() => setPreviewCollapsed(false)}
            >
              <PanelLeftOpen size={14} aria-hidden="true" />
              展开预览
            </button>
          ) : null}
          <button type="button" className="pr-btn pr-btn--primary pr-btn--sm" onClick={requestNewPersona}>
            <Plus size={15} aria-hidden="true" />
            新建人设
          </button>
        </div>
      </header>

      <div className="pr-controls">
        <p className="pr-controls__note">
          <Info size={14} aria-hidden="true" />
          本页是独立 UI 参考：人物、样文与记录均为虚构示例，只存在当前页面内存；不调用模型、不上传、不写入存储。
        </p>
        <div className="pr-controls__actions">
          <label className="pr-check pr-check--inline">
            <input
              type="checkbox"
              checked={simulateError}
              onChange={(event) => toggleSimulateError(event.target.checked)}
            />
            <span>演示保存失败</span>
          </label>
          {records.length > 0 ? (
            <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={requestClearRecords}>
              <Trash2 size={13} aria-hidden="true" />
              清空示例记录
            </button>
          ) : (
            <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={restoreDemo}>
              <RotateCcw size={13} aria-hidden="true" />
              恢复示例数据
            </button>
          )}
        </div>
      </div>

      {notice ? (
        <div
          className={`pr-notice${notice.tone === 'error' ? ' is-error' : ''}`}
          data-tone={notice.tone}
          role={notice.tone === 'error' ? 'alert' : 'status'}
          aria-live="polite"
        >
          {notice.tone === 'error' ? (
            <AlertTriangle size={15} aria-hidden="true" />
          ) : (
            <Check size={15} aria-hidden="true" />
          )}
          <p>{notice.text}</p>
          <button type="button" className="pr-icon-btn" aria-label="关闭提示" onClick={() => setNotice(null)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {pageView === 'history' ? (
        <PersonaRecordsPanel
          records={records}
          layout={recordsLayout}
          onOpen={openRecord}
          onSetDefault={handleSetDefault}
          onCreate={requestNewPersona}
          onRename={handleRename}
        />
      ) : (
        <div className={`pr-workspace${showPreview ? '' : ' pr-workspace--single'}`}>
          {showPreview ? (
            <aside className="pr-preview">
              <PersonaPreviewPanel
                phase={phase}
                questionnaire={questionnaire}
                mode={mode}
                step={currentStep}
                record={selectedRecord}
                isDefault={Boolean(selectedRecord?.isActive)}
                onCollapse={() => setPreviewCollapsed(true)}
                onSetDefault={
                  selectedRecord && !selectedRecord.isActive ? () => handleSetDefault(selectedRecord) : undefined
                }
              />
            </aside>
          ) : null}

          <div className="pr-main">
            {phase === 'questionnaire' ? (
              <PersonaFormPanel
                key={`form-${selectedId ?? 'new'}-${mode}`}
                mode={mode}
                questionnaire={questionnaire}
                step={currentStep}
                onChange={setQuestionnaire}
                onStepChange={(nextStep) => {
                  if (mode === 'simple') setSimpleStep(nextStep)
                  else setAdvancedStep(nextStep)
                }}
                onSaveDraft={saveDraft}
                onSubmit={submitGeneration}
                onTryExample={handleTryExample}
                onAttachmentNotice={(label) => {
                  setNotice({ tone: 'preview', text: unavailableNotice(label, { target: '人设问卷' }).text })
                }}
              />
            ) : null}

            {phase === 'generating' && selectedRecord ? (
              <PersonaGeneratingPanel
                record={selectedRecord}
                onFinish={finishGeneration}
                onCancel={cancelGeneration}
              />
            ) : null}

            {phase === 'select' && selectedRecord ? (
              <PersonaSelectPanel
                key={`select-${selectedRecord.id}`}
                markdown={selectedRecord.candidatesMarkdown}
                initialPositioning={selectedRecord.selectedPositioning}
                initialPackaging={selectedRecord.selectedPackaging}
                onSave={handleSaveCombo}
                onBack={() => {
                  setPhase('questionnaire')
                  previewAction('返回编辑问卷', { effect: '已回到问卷，已填写内容仍保留在本页。' })
                }}
              />
            ) : null}

            {phase === 'profile' && selectedRecord ? (
              <PersonaProfilePanel
                key={selectedRecord.id}
                record={selectedRecord}
                onSaveModule={handleSaveModule}
                onSaveRaw={handleSaveRaw}
                onPreviewAction={handlePreviewAction}
                onChangeCombo={() => {
                  setPhase('select')
                  previewAction('更换主定位与表达风格', { effect: '已回到候选方案选择，未保存前当前主档不变。' })
                }}
                onEditQuestionnaire={() => {
                  setMode(selectedRecord.mode)
                  setPhase('questionnaire')
                  previewAction('编辑人设问卷', { effect: '已回到问卷，修改后可保存草稿或重新生成示例方案。' })
                }}
                onSetDefault={() => handleSetDefault(selectedRecord)}
                onSaveWriting={handleSaveWriting}
              />
            ) : null}

            {(phase === 'select' || phase === 'profile' || phase === 'generating') && !selectedRecord ? (
              <section className="pr-empty" data-testid="persona-work-empty">
                <p className="pr-empty__title">还没有正在编辑的人设</p>
                <p className="pr-empty__text">
                  可以新建一份人设，或切换到「记录」查看已有档案；如果记录已被清空，可在页面顶部恢复示例数据。
                </p>
                <div className="pr-empty__actions">
                  <button type="button" className="pr-btn pr-btn--primary pr-btn--sm" onClick={requestNewPersona}>
                    新建人设
                  </button>
                  <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => setPageView('history')}>
                    查看记录
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      )}

      <footer className="pr-footer">
        <span className="pr-footer__badge">{UI_REFERENCE_LABEL}</span>
        <span>{previewFooterNote('zh-CN')}</span>
      </footer>

      {confirm ? (
        <div className="pr-modal-backdrop" role="presentation">
          <div className="pr-modal" role="dialog" aria-modal="true" aria-labelledby="pr-confirm-title">
            <h3 id="pr-confirm-title">{confirm.title}</h3>
            <p>{confirm.message}</p>
            <div className="pr-modal__actions">
              <button type="button" className="pr-btn pr-btn--outline pr-btn--sm" onClick={() => setConfirm(null)}>
                取消
              </button>
              <button
                type="button"
                className={`pr-btn pr-btn--sm ${confirm.tone === 'danger' ? 'pr-btn--danger' : 'pr-btn--primary'}`}
                onClick={() => {
                  const run = confirm.onConfirm
                  setConfirm(null)
                  run()
                }}
              >
                {confirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

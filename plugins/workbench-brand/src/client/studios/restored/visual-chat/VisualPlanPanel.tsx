/**
 * Manual text-plan panel for the default two-pane visual studios.
 *
 * Presentational only. It saves a text plan + verified-image references into
 * the shared business draft/history; it never generates or edits an image.
 */
import { Download } from 'lucide-react'
import { Button, TextArea } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { MAX_PLAN } from '../visual/config.ts'

export interface VisualPlanPanelProps {
  readonly plan: string
  readonly ariaLabel?: string
  readonly saving?: boolean
  readonly notice?: string
  readonly persistError?: string
  readonly onPlanChange: (value: string) => void
  readonly onSaveDraft?: () => void
  readonly onSaveVersion?: () => void
  readonly onExportDraft?: () => void
}

export function VisualPlanPanel({
  plan,
  ariaLabel = '文字方案',
  saving = false,
  notice = '',
  persistError = '',
  onPlanChange,
  onSaveDraft,
  onSaveVersion,
  onExportDraft,
}: VisualPlanPanelProps) {
  return (
    <div className="vc-plan" data-vc-plan-editor="">
      <div className="vc-planHead">
        <span className="vc-planTitle">文字方案 / 备注（仅文字，不是图片成品）</span>
        <span className="vc-planMeta">{plan.length}/{MAX_PLAN}</span>
      </div>
      <div data-vc-plan-input="">
        <TextArea
          value={plan}
          maxLength={MAX_PLAN}
          rows={4}
          aria-label={ariaLabel}
          placeholder="手动写下画面要求、文案或修改备注；保存后进入草稿与历史。"
          onChange={(event) => onPlanChange(event.currentTarget.value)}
        />
      </div>
      <div className="vc-planActions">
        {onSaveDraft ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="save-draft"
            onClick={onSaveDraft}
            disabled={saving}
          >
            {saving ? '正在保存…' : '保存草稿'}
          </Button>
        ) : null}
        {onSaveVersion ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="save-version"
            onClick={onSaveVersion}
            disabled={saving}
          >
            保存版本
          </Button>
        ) : null}
        {onExportDraft ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            data-vc-action="export-draft"
            onClick={onExportDraft}
            icon={<Download size={13} aria-hidden="true" />}
          >
            导出当前稿
          </Button>
        ) : null}
      </div>
      <p className="vc-fine">
        生图/改图动作未接入执行桥，只通过官方对话完成；这里保存文字方案与已核验图片引用。导出是文字与引用清单，不包含未核验图片或拼图。
      </p>
      {persistError ? (
        <p className="vc-message is-warning" role="status" data-vc-persist-error="">{persistError}</p>
      ) : null}
      {notice ? (
        <p className="vc-fine" role="status" data-vc-plan-notice="">{notice}</p>
      ) : null}
    </div>
  )
}

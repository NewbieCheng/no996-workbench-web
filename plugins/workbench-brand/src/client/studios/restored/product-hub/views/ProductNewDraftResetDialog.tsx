/**
 * Explicit confirmation before replacing the single local `__new__` draft slot.
 * Replaces the former `window.confirm`; cancel keeps the existing draft untouched.
 */
import { Button, Dialog } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export function ProductNewDraftResetDialog(props: {
  /** null = closed; false = open draft only; true = also open the stage dialog after reset. */
  readonly openStage: boolean | null
  readonly onCancel: () => void
  readonly onConfirm: (openStage: boolean) => void
}) {
  const { openStage, onCancel, onConfirm } = props
  if (openStage === null) return null
  return (
    <Dialog
      open={true}
      title="本地新建草稿已有内容"
      onClose={onCancel}
      closeLabel="关闭新建草稿重置确认"
    >
      <p>
        本地「新建产品」只有 1 份草稿槽位，已有新建草稿内容。继续会重置这 1 份新建草稿并写入当前输入；
        其他产品的草稿只在本次页面会话保留，刷新后仅恢复这 1 份本地单稿。
      </p>
      <div className="ph-stageActions ph-dialogActions">
        <Button
          variant="secondary"
          onClick={onCancel}
          data-product-new-draft-cancel=""
        >
          取消（保留现有草稿）
        </Button>
        <Button
          variant="primary"
          onClick={() => onConfirm(openStage)}
          data-product-new-draft-confirm=""
        >
          重置并新建
        </Button>
      </div>
    </Dialog>
  )
}

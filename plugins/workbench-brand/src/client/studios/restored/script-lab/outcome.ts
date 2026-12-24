/**
 * 官方会话结果到脚本段落的读取规则（只接受完整、非空候选）。
 */
import type { StudioExecutionOutcome } from '../../types.ts'

export function scriptItems(outcome: StudioExecutionOutcome): string[] {
  // EditableText commits only on blur; the current snapshot cannot see typing yet.
  if (typeof document !== 'undefined' && document.activeElement?.matches('.slr-editable')) {
    throw Error('正在编辑脚本，请在官方会话查看候选')
  }
  if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整脚本候选')
  return outcome.items.map(item => {
    if (!item.text?.trim()) throw Error('脚本候选为空')
    return item.text
  })
}

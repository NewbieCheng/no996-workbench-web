/**
 * Pure orchestration for「附到原生输入框」on a local crop.
 *
 * Ordering matters: the native attachment action writes to whichever official
 * composer is currently open, so this always opens the exact tracked session
 * first, re-checks the selected work, and only then asks the host to stage the
 * image. It never creates a session, sends, or claims success on its own.
 */
import type { StudioDraftFileResult } from '../../types.ts'

export interface VisualCropAttachRequest {
  readonly sessionId: string | null
  readonly expectedImageId: string
  readonly blob: Blob
  readonly fileName: string
  /** Current displayed image id, checked before and after opening. */
  readonly getCurrentImageId: () => string | undefined
  /** Open the exact tracked official session; true only when the host confirms. */
  readonly openSession: () => boolean
  readonly attachDraftFile: (input: {
    readonly blob: Blob
    readonly fileName: string
    readonly expectedSessionId: string
  }) => StudioDraftFileResult | Promise<StudioDraftFileResult>
}

export interface VisualCropAttachOutcome {
  readonly opened: boolean
  readonly result: StudioDraftFileResult
}

function failure(opened: boolean, message: string): VisualCropAttachOutcome {
  return { opened, result: { ok: false, message } }
}

export async function attachVisualCropToSession(
  input: VisualCropAttachRequest,
): Promise<VisualCropAttachOutcome> {
  if (!input.sessionId) {
    return failure(false, '尚未绑定当前作品的原生对话，未附加图片；请先打开官方对话。')
  }
  if (input.getCurrentImageId() !== input.expectedImageId) {
    return failure(false, '当前作品已切换，局部图未加入附件；请重新框选。')
  }
  let opened = false
  try {
    opened = input.openSession() === true
  } catch {
    opened = false
  }
  if (!opened) {
    return failure(false, '未能打开当前作品的原生对话，局部图未加入附件；仍可复制或下载局部图。')
  }
  // The host may have synchronously changed the selected work while opening.
  if (input.getCurrentImageId() !== input.expectedImageId) {
    return failure(true, '当前作品已切换，局部图未加入附件；请重新框选。')
  }
  try {
    const result = await input.attachDraftFile({
      blob: input.blob,
      fileName: input.fileName,
      expectedSessionId: input.sessionId,
    })
    return { opened: true, result }
  } catch {
    return failure(true, '原生附件未能加入，尚未发送；局部图未被修改，仍可复制或下载。')
  }
}

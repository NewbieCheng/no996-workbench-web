/**
 * 采集表单本地状态结构：只描述表单字段，不承载请求或采集结果。
 */
import type {
  CaptureMode,
  PlatformId,
} from './options.ts'

export type CaptureFormField =
  | 'captureMode'
  | 'keyword'
  | 'platform'
  | 'limitInput'
  | 'strategy'
  | 'sortType'
  | 'publishTime'
  | 'minLikes'
  | 'minComments'
  | 'xhsNoteType'
  | 'xhsSearchRange'
  | 'douyinContentType'
  | 'douyinDuration'
  | 'bilibiliDuration'
  | 'urlInput'
  | 'settingsOpen'

export interface CaptureFormState {
  readonly captureMode: CaptureMode
  readonly keyword: string
  readonly platform: PlatformId
  readonly limitInput: string
  readonly strategy: string
  readonly sortType: string
  readonly publishTime: string
  readonly minLikes: string
  readonly minComments: string
  readonly xhsNoteType: string
  readonly xhsSearchRange: string
  readonly douyinContentType: string
  readonly douyinDuration: string
  readonly bilibiliDuration: string
  readonly urlInput: string
  readonly settingsOpen: boolean
}

export type CaptureFormPatch = Partial<CaptureFormState>

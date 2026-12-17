import type { Dispatch } from 'react'
import { AlertTriangle, ArrowLeft, RefreshCw, UserRound } from 'lucide-react'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

const TITLES: Record<string, string> = {
  USER_PROFILE_REQUIRED: '还缺人设卡',
  INVALID_INPUT: '还差一项关键信息',
  QC_FAILED: '这次示例生成没有完成',
  ERROR: '示例运行遇到问题',
}

export default function MomentFeedbackView({ state, dispatch }: Props) {
  const feedback = state.feedback
  if (!feedback) return null
  const isProfile = feedback.code === 'USER_PROFILE_REQUIRED'
  const isInvalidInput = feedback.code === 'INVALID_INPUT'
  const title = TITLES[feedback.code] ?? TITLES.ERROR!

  return (
    <div className="mr-feedback">
      <div className={`mr-feedback__card${isProfile ? ' mr-feedback__card--blocked' : ''}`} role="alert">
        <span className="mr-feedback__icon" aria-hidden="true">
          {isProfile ? <UserRound size={24} /> : <AlertTriangle size={24} />}
        </span>
        <h2>{title}</h2>
        <p className="mr-feedback__message">{feedback.message}</p>
        {feedback.recoveryAction ? <p className="mr-feedback__recovery">{feedback.recoveryAction}</p> : null}
        {feedback.details && feedback.details.length > 0 ? (
          <ul className="mr-feedback__details">
            {feedback.details.map((row) => (
              <li key={row}>{row}</li>
            ))}
          </ul>
        ) : null}
        <div className="mr-feedback__actions">
          <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'feedback-back' })}>
            <ArrowLeft size={15} aria-hidden="true" />
            {isProfile ? '返回上一步' : '返回修改'}
          </button>
          {isProfile ? (
            <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'feedback-profile' })}>
              <UserRound size={15} aria-hidden="true" /> 去选择示例人设
            </button>
          ) : !isInvalidInput ? (
            <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'feedback-retry' })}>
              <RefreshCw size={15} aria-hidden="true" /> 回到上一步重试
            </button>
          ) : null}
        </div>
        <p className="mr-feedback__note">
          UI 预览：此处的错误文案与恢复动作均为预置示例，不会自动重试任何真实模型或服务。
        </p>
      </div>
    </div>
  )
}

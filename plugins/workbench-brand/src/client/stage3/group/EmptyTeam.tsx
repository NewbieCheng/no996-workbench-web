import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'

export interface EmptyTeamProps {
  readonly projectionError: string | null
  readonly projectionLoading: boolean
  readonly boundSessionId: string
  readonly onRefreshProjection: () => void
  readonly onOpenConversation: () => void
}

export function EmptyTeam({
  projectionError,
  projectionLoading,
  boundSessionId,
  onRefreshProjection,
  onOpenConversation,
}: EmptyTeamProps) {
  return (
    <div className="no996-s3-empty" data-stage3-group-empty="">
      <strong>{projectionError ? '读取团队失败' : projectionLoading ? '正在读取成员…' : '尚未连接团队'}</strong>
      {!projectionLoading && <>
        <p>{projectionError || '在主对话中说明需求，主管会按需安排成员；需要按当前架构一次性派工时，请使用「按当前架构派工」。'}</p>
        <Pressable className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
          onClick={projectionError && boundSessionId ? onRefreshProjection : onOpenConversation}>
          {projectionError && boundSessionId ? '重试' : boundSessionId ? '打开主对话' : '开始团队协作'}
        </Pressable>
      </>}
    </div>
  )
}

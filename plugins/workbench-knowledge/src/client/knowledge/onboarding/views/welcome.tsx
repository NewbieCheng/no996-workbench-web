import { Button, Chip } from '../../../../../../../shared/workbench-ui/client/ui'
import type { Tone } from '../../../../../../../shared/workbench-ui/client/ui'
import type { CopyFeedback } from '../../onboarding-model'
import { BookGlyph, CopyPathButton } from '../shared'

export function WelcomeView({
  root,
  permission,
  rootLocked,
  copyState,
  onCopy,
  onInit,
  onConnect,
  onChangeRoot,
}: {
  root: string
  permission: { label: string; tone: Tone; summary: string }
  rootLocked: boolean
  copyState: CopyFeedback
  onCopy: (key: string, text: string) => void
  onInit: () => void
  onConnect: () => void
  onChangeRoot: () => void
}) {
  const noRoot = !root
  return (
    <div className="nkb-ob-welcome" data-nkb-ob-welcome="">
      <div className="nkb-ob-welcome__glyph"><BookGlyph size={30} /></div>
      <h1 className="nkb-ob-welcome__title">欢迎使用知识库</h1>
      <p className="nkb-ob-welcome__lead">选一个本地文件夹作为知识库。普通 Markdown 笔记文件夹可以直接使用，不必先整理成标准目录。</p>
      <div className="nkb-ob-welcome__actions">
        <Button variant="primary" size="lg" onClick={onInit} data-nkb-action="setup-root" data-nkb-ob-init="">选择文件夹作为知识库</Button>
        <Button variant="outline" size="lg" onClick={onConnect} data-nkb-connect-root="">连接已有知识库</Button>
      </div>
      <div className="nkb-ob-welcome__meta">
        <div className="nkb-ob-meta-row">
          <span className="nkb-ob-meta-label">当前位置</span>
          <span className={`nkb-ob-path ${noRoot ? 'is-empty' : ''}`.trim()} title={root || undefined}>{root || '尚未设置知识库位置'}</span>
          {root ? <CopyPathButton copyKey="welcome-root" text={root} copyState={copyState} onCopy={onCopy} /> : null}
        </div>
        <div className="nkb-ob-meta-row">
          <span className="nkb-ob-meta-label">权限状态</span>
          {noRoot
            ? <Chip tone="neutral">未选择位置</Chip>
            : <Chip tone={permission.tone}>{permission.label}</Chip>}
          {!noRoot && permission.summary ? <span className="nkb-ob-meta-hint">{permission.summary}</span> : null}
          <Button
            variant="ghost"
            size="sm"
            className="nkb-ob-meta-change"
            onClick={onChangeRoot}
            disabled={rootLocked}
            title={rootLocked ? '当前位置由工作台启动配置或环境变量指定，不能在此更改。' : undefined}
            data-nkb-change-root=""
          >{root ? '更改位置' : '选择位置'}</Button>
        </div>
        {rootLocked ? <p className="nkb-ob-hint">当前知识库位置由工作台或环境变量指定，不能在此更改。</p> : null}
      </div>
    </div>
  )
}

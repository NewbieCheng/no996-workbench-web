import { Banner, Button, Chip, Input } from '../../../../../../../shared/workbench-ui/client/ui'
import type { CopyFeedback } from '../../onboarding-model'
import { permissionLabel, permissionTone, restrictedBanner } from '../../onboarding-model'
import { IconCopy, LocationBar, StatStripFor } from '../shared'

export function RestrictedView({
  info,
  copyTarget,
  copyError,
  copySuggested,
  copying,
  copyState,
  onCopyTargetChange,
  onCopy,
  onSubmitCopy,
  onUseSuggested,
  onReselect,
  onReadOnlyUse,
}: {
  info: any
  copyTarget: string
  copyError: string | null
  copySuggested: string | null
  copying: boolean
  copyState: CopyFeedback
  onCopyTargetChange: (value: string) => void
  onCopy: (key: string, text: string) => void
  onSubmitCopy: () => void
  onUseSuggested: () => void
  onReselect: () => void
  onReadOnlyUse: () => void
}) {
  const permission = String(info?.permission ?? '')
  const root = typeof info?.root === 'string' ? info.root : ''
  const kindLabel = typeof info?.kindLabel === 'string' ? info.kindLabel : ''
  const summary = info?.permissions && typeof info.permissions.summary === 'string' ? info.permissions.summary : ''
  const canReadOnly = permission === 'readonly'
  const suggestion = typeof info?.copyTarget === 'string' ? info.copyTarget : ''
  const bannerTone: 'warn' | 'error' = permission === 'denied' ? 'error' : 'warn'
  return (
    <div className="nkb-ob-restricted" data-nkb-ob-restricted={permission}>
      <header className="nkb-ob-head">
        <h1 className="nkb-ob-title">该目录不能直接写入</h1>
        <p className="nkb-ob-lead">检查已完成。原位置暂时无法写入，请选择下面的方式继续；不会修改、移动或删除原目录中的任何文件。</p>
      </header>
      <LocationBar
        root={root}
        copyKey="restricted-root"
        copyState={copyState}
        onCopy={onCopy}
        onEditLocation={onReselect}
        disabled={copying}
        changeLabel="重新选择"
      />
      <div className="nkb-ob-chips">
        <Chip tone={permissionTone(permission)}>{permissionLabel(permission)}</Chip>
        {kindLabel ? <Chip>{kindLabel}</Chip> : null}
      </div>
      <Banner tone={bannerTone} role="alert" data-nkb-permission-warning="">{restrictedBanner(permission)}</Banner>
      {summary ? <p className="nkb-ob-hint">{summary}</p> : null}
      <StatStripFor info={info} />
      <section className="nkb-ob-section nkb-ob-copy" aria-label="复制并导入">
        <h2 className="nkb-ob-section-title">复制并导入到新位置</h2>
        <p className="nkb-ob-hint">复制会读取当前目录并写入一份副本到新位置，再在新位置初始化知识库；不会修改原目录中的文件。</p>
        <Input
          label="目标目录（可确认或修改）"
          value={copyTarget}
          onChange={(event) => onCopyTargetChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              onSubmitCopy()
            }
          }}
          placeholder="可写的目标目录绝对路径"
          hint={suggestion
            ? '已填入检查建议的目标位置，可在此修改。'
            : '检查结果未给出建议目标，请手动填写可写的目标目录绝对路径。'}
          disabled={copying}
          autoComplete="off"
          spellCheck={false}
          data-nkb-copy-target=""
        />
        {copySuggested ? (
          <div className="nkb-ob-suggest" role="status">
            <span className="nkb-ob-suggest__text">建议目标：<span className="nkb-ob-mono">{copySuggested}</span></span>
            <Button variant="secondary" size="sm" onClick={onUseSuggested} disabled={copying} data-nkb-ob-use-suggested="">使用建议路径</Button>
          </div>
        ) : null}
        {copyError ? <Banner tone="error" role="alert" data-nkb-copy-error="">{copyError}</Banner> : null}
        <div className="nkb-ob-actions">
          <Button
            variant="primary"
            icon={<IconCopy size={15} />}
            onClick={onSubmitCopy}
            loading={copying}
            disabled={copying}
            data-nkb-copy-import=""
          >复制并导入</Button>
          {canReadOnly ? (
            <Button variant="secondary" onClick={onReadOnlyUse} disabled={copying} data-nkb-use-readonly="">只读使用</Button>
          ) : null}
          <Button variant="secondary" onClick={onReselect} disabled={copying} data-nkb-reselect="">重新选择目录</Button>
        </div>
        {canReadOnly ? (
          <p className="nkb-ob-hint">只读使用：索引与配置保存在工作台数据目录，不向原目录写入任何内容，仍可检索并在对话中调用。</p>
        ) : null}
      </section>
    </div>
  )
}

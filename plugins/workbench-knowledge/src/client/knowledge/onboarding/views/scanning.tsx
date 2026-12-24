import { SkeletonRows } from '../../../../../../../shared/workbench-ui/client/ui'

export function ScanningView({ dataRoot }: { dataRoot: string }) {
  return (
    <div className="nkb-ob-scanning" data-nkb-ob-scanning="" role="status" aria-live="polite">
      <div className="nkb-ob-scanning__head">
        <span className="wb-spinner nkb-ob-spinner" aria-hidden="true" />
        <div className="nkb-ob-head">
          <h1 className="nkb-ob-title">正在检查目录</h1>
          <p className="nkb-ob-lead">正在只读扫描目录结构、文件类型与可用权限，不会写入任何内容。</p>
        </div>
      </div>
      <p className="nkb-ob-path">{dataRoot}</p>
      <SkeletonRows rows={3} label="正在扫描目录…" />
    </div>
  )
}

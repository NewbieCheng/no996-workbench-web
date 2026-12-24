import { useState } from 'react'
import { IconChevronDownOutlineRegular, IconChevronRightOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular, IconListPenOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui'
import { countFiles, type TreeNode } from './model'

export function TreeBranch({ node, depth, currentRel, onOpenFile }: { node: TreeNode; depth: number; currentRel: string | null; onOpenFile: (rel: string) => void }) {
  const [open, setOpen] = useState(depth === 0 && (node.children?.length ?? 0) > 0)
  const files = countFiles(node)
  if (node.type === 'file') {
    return (
      <Pressable
        className="nkb-tree__file"
        aria-current={currentRel === node.rel ? 'true' : undefined}
        onClick={() => onOpenFile(node.rel)}
        title={node.rel}
        data-nkb-tree-file={node.rel}
      >
        <span className="nkb-tree__filemark" aria-hidden="true"><IconListPenOutlineRegular size={14} /></span>
        <span className="nkb-tree__filelabel">{node.name}</span>
      </Pressable>
    )
  }
  return (
    <div className="nkb-tree__group">
      <Pressable
        className="nkb-tree__row"
        aria-expanded={open}
        aria-label={`${node.name} 目录，${open ? '已展开' : '已收起'}`}
        onClick={() => setOpen((v) => !v)}
        title={node.rel || node.name}
        data-nkb-tree-dir={node.rel || node.name}
      >
        <span className="nkb-tree__chevron" aria-hidden="true">
          {open ? <IconChevronDownOutlineRegular size={13} /> : <IconChevronRightOutlineRegular size={13} />}
        </span>
        <span className="nkb-tree__folder" aria-hidden="true">
          {open ? <IconFolderOpenRegular size={15} /> : <IconFolderCloseRegular size={15} />}
        </span>
        <span className="nkb-tree__name">{node.name}</span>
        <span className="nkb-tree__count">{files || ''}</span>
      </Pressable>
      {open && node.children && node.children.length > 0 ? (
        <div className="nkb-tree__children">
          {node.children.map((child) => <TreeBranch key={child.rel} node={child} depth={depth + 1} currentRel={currentRel} onOpenFile={onOpenFile} />)}
        </div>
      ) : null}
    </div>
  )
}

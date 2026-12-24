/**
 * 人设页三个弹层：知识库归档确认、记忆提案面板与 intro 字段编辑。
 * 复用 StudioModalOverlay，具体内容仍为既有受控组件。
 */
import type { ComponentProps } from 'react'
import { StudioModalOverlay } from '../../shared/StudioToast.tsx'
import { PersonaArchiveDialogContent } from '../components/PersonaArchiveDialogContent.tsx'
import { PersonaMemoryPanelContent } from '../components/PersonaMemoryPanelContent.tsx'
import { PersonaIntroFieldDialogContent } from '../components/PersonaIntroFieldDialogContent.tsx'

export function PersonaOverlays(props: {
  readonly archive: {
    readonly open: boolean
    readonly onClose: () => void
    readonly content: ComponentProps<typeof PersonaArchiveDialogContent>
  }
  readonly memory: {
    readonly open: boolean
    readonly onClose: () => void
    readonly content: ComponentProps<typeof PersonaMemoryPanelContent>
  }
  readonly introField: {
    readonly open: boolean
    readonly title: string
    readonly value: string
    readonly onValueChange: (value: string) => void
    readonly onCancel: () => void
    readonly onConfirm: () => void
  }
}) {
  const { archive, memory, introField } = props
  return (
    <>
      {archive.open ? (
        <StudioModalOverlay
          label={archive.content.archiveMode === 'update' ? '更新知识库原件确认' : '保存到知识库确认'}
          dataAttr={{ 'data-knowledge-dialog': archive.content.archiveMode }}
          onClose={archive.onClose}
        >
          <PersonaArchiveDialogContent {...archive.content} />
        </StudioModalOverlay>
      ) : null}
      {memory.open ? (
        <StudioModalOverlay
          label="生成记忆提案（待本人确认）"
          dataAttr={{ 'data-memory-panel': '' }}
          onClose={memory.onClose}
        >
          <PersonaMemoryPanelContent {...memory.content} />
        </StudioModalOverlay>
      ) : null}
      {introField.open ? (
        <StudioModalOverlay
          label={introField.title || '编辑人设字段'}
          onClose={introField.onCancel}
        >
          <PersonaIntroFieldDialogContent
            title={introField.title}
            value={introField.value}
            onValueChange={introField.onValueChange}
            onCancel={introField.onCancel}
            onConfirm={introField.onConfirm}
          />
        </StudioModalOverlay>
      ) : null}
    </>
  )
}

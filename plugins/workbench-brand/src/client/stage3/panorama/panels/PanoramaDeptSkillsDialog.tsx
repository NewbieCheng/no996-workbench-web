import { ExternalLink } from 'lucide-react'
import { KitButton } from '../../../design-kit/index.ts'
import { Chip, Dialog } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { DepartmentSkillDef } from '../../../../../../../shared/department-skills.ts'

export interface PanoramaDeptSkillsDialogProps {
  readonly activeDeptSkills: DepartmentSkillDef | null
  readonly onClose: () => void
  readonly onOpenPanel?: (panelId: string) => void
}

export function PanoramaDeptSkillsDialog({
  activeDeptSkills,
  onClose,
  onOpenPanel,
}: PanoramaDeptSkillsDialogProps) {
  return (
    <Dialog
      open={Boolean(activeDeptSkills)}
      onClose={onClose}
      title={activeDeptSkills ? `${activeDeptSkills.name} · 绑定 Skill` : '绑定 Skill'}
      description={activeDeptSkills ? `原生预设：${activeDeptSkills.presetId}` : undefined}
      size="md"
      footer={(
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {activeDeptSkills && onOpenPanel && (activeDeptSkills.id === 'dept-legal' || activeDeptSkills.id === 'dept-biz') ? (
            <KitButton
              variant="outline"
              size="sm"
              onClick={() => {
                const targetPanel = activeDeptSkills.id === 'dept-legal'
                  ? 'no996.dept.legal-review'
                  : 'no996.dept.business-brief'
                onClose()
                onOpenPanel(targetPanel)
              }}
            >
              {activeDeptSkills.id === 'dept-legal' ? '打开合规审核' : '打开商务提案'}
              <ExternalLink size={12} />
            </KitButton>
          ) : null}
          <KitButton variant="primary" size="sm" onClick={onClose}>关闭</KitButton>
        </div>
      )}
    >
      {activeDeptSkills ? (
        <div className="no996-pano__sourceList">
          {activeDeptSkills.skills.map((skill) => (
            <div key={skill.id} className="no996-pano__sourceRow">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{skill.name}</span>
                <span style={{ fontSize: 11.5, color: 'var(--wb-fg-2)' }}>{skill.summary}</span>
                <code style={{ fontSize: 10.5, color: 'var(--wb-muted)' }}>{skill.id}</code>
              </div>
              <Chip tone={skill.source === 'team-presets' ? 'accent' : 'ok'}>
                {skill.source === 'team-presets' ? '团队预设' : '创作工坊'}
              </Chip>
            </div>
          ))}
        </div>
      ) : null}
    </Dialog>
  )
}

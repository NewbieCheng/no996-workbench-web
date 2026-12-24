import {Briefcase, ShieldCheck} from 'lucide-react'
import type {DeptDraft,PanelConfig} from './types.ts'
import {CheckSelector} from './CheckSelector.tsx'
import { Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
export function StudioForm({cfg,draft,update}:{cfg:PanelConfig;draft:DeptDraft;update:(draft:DeptDraft)=>void}){
 const {topic,body,notes,selectedChecks}=draft
 const Icon=cfg.kind==='legal-review'?ShieldCheck:Briefcase
 const toggleCheck=(id:string)=>update({...draft,selectedChecks:selectedChecks.includes(id)?selectedChecks.filter(x=>x!==id):[...selectedChecks,id]})
 return (
  <div
    style={{
      width: '100%',
      maxWidth: 920,
      margin: '0 auto',
      padding: '20px 0 36px',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: 'var(--muted-foreground)' }}>
        <Icon size={15} aria-hidden="true" />
        <span>预设：{cfg.presetId}</span>
        <span>·</span>
        <span>Skill：<code>{cfg.skillId}</code></span>
      </span>

    </div>

    <Input
      label={cfg.topicLabel}
      type="text"
      value={topic}
      onChange={(e) => update({...draft,topic:e.currentTarget.value})}
      placeholder={cfg.topicPlaceholder}
    />

    <CheckSelector cfg={cfg} selectedChecks={selectedChecks} toggleCheck={toggleCheck} />

    <TextArea
      label={<>{cfg.bodyLabel} <span style={{ color: 'var(--primary)' }}>*</span></>}
      value={body}
      onChange={(e) => update({...draft,body:e.currentTarget.value})}
      placeholder={cfg.bodyPlaceholder}
      rows={10}
    />

    <TextArea
      label={cfg.notesLabel}
      value={notes}
      onChange={(e) => update({...draft,notes:e.currentTarget.value})}
      placeholder={cfg.notesPlaceholder}
      rows={3}
    />


  </div>
 )
}

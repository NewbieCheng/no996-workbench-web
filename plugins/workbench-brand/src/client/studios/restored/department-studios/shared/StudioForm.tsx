import {Briefcase, ShieldCheck} from 'lucide-react'
import type {DeptDraft,PanelConfig} from './types.ts'
import { CheckboxGroup, Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
export function StudioForm({cfg,draft,update}:{cfg:PanelConfig;draft:DeptDraft;update:(draft:DeptDraft)=>void}){
 const {topic,body,notes,selectedChecks}=draft
 const Icon=cfg.kind==='legal-review'?ShieldCheck:Briefcase
 return (
  <div className="dept-form">
    <div className="dept-form-meta">
      <span className="dept-form-meta-text">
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

    <CheckboxGroup
      id={`dept-${cfg.kind}-checks`}
      label={cfg.checkGroupLabel}
      layout="wrap"
      options={cfg.checks.map((item) => ({ value: item.id, label: item.label }))}
      value={selectedChecks}
      onChange={(values) => update({...draft,selectedChecks:[...values]})}
    />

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

import {Briefcase, ShieldCheck} from 'lucide-react'
import type {DeptDraft,PanelConfig} from './types.ts'
import {CheckSelector} from './CheckSelector.tsx'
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

    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.topicLabel}</span>
      <input
        type="text"
        value={topic}
        onChange={(e) => update({...draft,topic:e.currentTarget.value})}
        placeholder={cfg.topicPlaceholder}
        style={{
          width: '100%',
          height: 38,
          padding: '0 12px',
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: 'var(--card)',
          color: 'var(--foreground)',
          fontSize: 13.5,
        }}
      />
    </label>

    <CheckSelector cfg={cfg} selectedChecks={selectedChecks} toggleCheck={toggleCheck} />

    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.bodyLabel} <span style={{ color: 'var(--primary)' }}>*</span></span>
      <textarea
        value={body}
        onChange={(e) => update({...draft,body:e.currentTarget.value})}
        placeholder={cfg.bodyPlaceholder}
        rows={10}
        style={{
          width: '100%',
          minHeight: 220,
          padding: '10px 12px',
          borderRadius: 12,
          border: '1px solid var(--border)',
          background: 'var(--card)',
          color: 'var(--foreground)',
          fontSize: 13.5,
          lineHeight: 1.65,
          resize: 'vertical',
        }}
      />
    </label>

    <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.notesLabel}</span>
      <textarea
        value={notes}
        onChange={(e) => update({...draft,notes:e.currentTarget.value})}
        placeholder={cfg.notesPlaceholder}
        rows={3}
        style={{
          width: '100%',
          padding: '9px 12px',
          borderRadius: 10,
          border: '1px solid var(--border)',
          background: 'var(--card)',
          color: 'var(--foreground)',
          fontSize: 13,
          lineHeight: 1.55,
          resize: 'vertical',
        }}
      />
    </label>


  </div>
 )
}

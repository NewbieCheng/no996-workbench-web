import { Checkbox } from '@deepseek-ai/dsh-client-ui-primitives'
import type {PanelConfig} from './types.ts'
export function CheckSelector({cfg,selectedChecks,toggleCheck}:{cfg:PanelConfig;selectedChecks:readonly string[];toggleCheck:(id:string)=>void}){
 return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.checkGroupLabel}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
        {cfg.checks.map((item) => (
          <label key={item.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
            <Checkbox
              checked={selectedChecks.includes(item.id)}
              onChange={() => toggleCheck(item.id)}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </div>
 )
}

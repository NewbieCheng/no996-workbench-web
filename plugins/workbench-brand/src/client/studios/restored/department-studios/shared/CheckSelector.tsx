import { Checkbox } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type {PanelConfig} from './types.ts'
export function CheckSelector({cfg,selectedChecks,toggleCheck}:{cfg:PanelConfig;selectedChecks:readonly string[];toggleCheck:(id:string)=>void}){
 return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.checkGroupLabel}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
        {cfg.checks.map((item) => (
          <Checkbox
            key={item.id}
            id={`dept-${cfg.kind}-check-${item.id}`}
            checked={selectedChecks.includes(item.id)}
            onChange={() => toggleCheck(item.id)}
            label={item.label}
          />
        ))}
      </div>
    </div>
 )
}

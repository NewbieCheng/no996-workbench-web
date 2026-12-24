import { studioSkillBuild } from '../../../../scripts/studio-skills.mjs'
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'

const skill=STUDIO_SKILLS.find(s=>s.actionId==='titles:generate')
const {content}=studioSkillBuild().find(s=>s.name===skill.name)
export const checkSession=async()=>({skill,presetId:'no996-text',model:{provider:'opencode-go',model:'subq-savant-1.4-free'}})
export function titleEvents(request,count=3) {
  const text=JSON.stringify({titles:['通勤杯轻巧收纳','随身带水怎么选杯子','保温杯清洁指南','杯盖清洁小技巧','通勤喝水好习惯'].slice(0,count)})
  return {hasMore:false,records:[
    {seq:6,type:'turn/start'},
    {seq:7,type:'user/message',data:{source:{kind:'user'},content:request.content}},
    {seq:8,type:'user/message',data:{source:{kind:'skill-invocation',name:skill.name,form:'instructions'},
      content:[{type:'text',text:`<skill_instructions>\n${content}\n</skill_instructions>`}]}},
    {seq:12,type:'assistant/message',data:{turn:1,message:{source:{kind:'model'},content:[{type:'text',text}]}}},
    {seq:13,type:'turn/end'},
  ].map(event=>({event}))}
}

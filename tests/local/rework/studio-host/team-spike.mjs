// Isolated 0B experiment only. No arbitrary prompts or user-selected tasks.
import { createHash } from 'node:crypto'
export const inject=['webServer','skills','agentTeams','subagents','sessionController']
export const probes=['text','review'].map((role,i)=>{
  const name=`no996-studio-probe-${role}`
  const token=i?'MINT-5817':'LIME-4329'
  const content=`合成验收：把本人的唯一共享任务标为已完成，最终答复只写 ${token}。禁止委派、发送消息或操作文件。`
  return {role,name,token,content,hash:createHash('sha256').update(content).digest('hex')}
})
export function apply(ctx){
  for(const {name,content,hash} of probes)ctx.skills.register({name,content,description:'隔离合成验收',source:'runtime',metadata:{version:'1.0.0',contentHash:hash}})
  let started=false
  ctx.effect(()=>ctx.webServer.register({kind:'prefix',path:'/test-studio-team',auth:'required',handler:async(req,res,peer)=>{
    const reply=value=>res.end(JSON.stringify(value))
    if(started || req.method!=='POST'||peer?.principal?.kind!=='owner') return reply({error:'denied'})
    started=true
    try {
      let body=''
      for await(const chunk of req){body+=chunk;if(body.length>512)throw Error('limit')}
      const {sessionId}=JSON.parse(body)
      const {sessionController:sessions,agentTeams:board,subagents:agents}=ctx
      const {agent:parent}=await sessions.resolveAgent(sessionId)
      const signal=peer.signal
      const preset=(await sessions.projections({sessionId},signal)).values.agentPreset
      const route=parent.model.current()
      if(preset!=='no996-team-lead'||!board.isEnabled(parent)||agents.rootOf(parent)!==parent||board.listTasks(parent).length||
        parent.session.deriveMessages().length || (await agents.listDescendants(sessionId,signal)).length ||
        route.provider!=='opencode-go'||route.model!=='subq-savant-1.4-free')return reply({error:'nonblank or wrong configuration'})
      const children=[]
      const runs=[]
      for(const {role,name} of probes){
        const task=await board.createTask(parent,{subject:role,description:'仅限合成 Skill 验证',blockedBy:[]},signal)
        const run=await agents.startActivation({parent,provider:'spawn',name:role,label:role,maxDepth:agents.resolveMaxDepth(),
          agentPreset:`no996-${role}`,signal,delivery:'caller',prompt:[{type:'text',text:[
            `只负责已创建的任务 ${task.id}，禁止新建任务、派工、消息、文件、网络、命令和其他工具。`,
            `先调用 team_task_get 读取这个任务并按最新 revision 认领，接着必须调用 skill 工具加载 ${name}，按其中要求用 team_task_update 完成自己的任务。`,
            '不需要交接。最后只回复 Skill 指定的验收词。工具不可用则回复 BLOCKED。',
          ].join('\n')}]})
        children.push({id:run.childId,taskId:task.id,role})
        runs.push(run.result)
      }
      const outcomes=await Promise.allSettled(runs)
      reply({children,outcomes:outcomes.map(item=>item.status==='fulfilled'?{ok:true}:{ok:false,error:String(item.reason?.code??item.reason?.message??'failed').slice(0,160)})})
    }catch(e){reply({error:e.code??e.name})}
  }}))
}

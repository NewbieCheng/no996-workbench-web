import { createHash } from 'node:crypto'
import { resolveStudioAction } from '../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'

const fail = (status,message) => ({status,body:{ok:false,error:{message}}})

/** Only the authenticated owner reaches here. Never expose a resolved Skill body or workspace path. */
export async function checkStudioSkill(ctx, {method,body}, signal) {
  if (method !== 'POST') return fail(405,'仅允许 POST')
  if (typeof body?.sessionId !== 'string' || !body.sessionId || body.sessionId.length>256 ||
      typeof body.actionId !== 'string' || Object.keys(body).length!==2) return fail(400,'无效的动作或会话')
  const {sessionId,actionId} = body
  let resolved
  try { resolved = resolveStudioAction(actionId,STUDIO_SKILLS) }
  catch (error) { return fail(400,error.message) }
  const {skill,route} = resolved
  try {
    const sessions = ctx.get('sessionController')
    const skills = ctx.get('skills')
    const tools = ctx.get('tools')
    const dirs = ctx.get('workingDirectory')
    if (!sessions || !skills || !dirs) return fail(503,'SKILL_UNAVAILABLE：当前空间无法核验 Skill')
    const projection = await sessions.projections({sessionId},signal)
    if (projection?.kind!=='sequenced' || projection.values.agentPreset!==route.presetId) return fail(403,'PRESET_MISMATCH：执行预设不匹配')
    const {agent} = await sessions.resolveAgent(sessionId)
    if (!agent || agent.id!==sessionId || agent.status!=='idle' || agent.session.deriveMessages().length) return fail(409,'请使用新建的空白会话')
    if (!route.requiredTools.every(tool=>tools?.get(tool,agent))) return fail(409,'SKILL_TOOL_MISSING：执行预设缺少必需工具')
    const host = dirs.host(agent.session)
    const lookup = host===undefined ? {cwd:await dirs.ensure(agent,signal)} : {cwd:host.cwd,host:host.id}
    const actual = await skills.get(skill.name,{...lookup,scope:agent,signal})
    if (!actual || !actual.invocation.userInvocable) return fail(409,'SKILL_NOT_REGISTERED：指定 Skill 不可用')
    if (actual.source!=='runtime' || actual.provider!==skill.provider || actual.metadata?.version!==skill.version ||
        actual.metadata.contentHash!==skill.contentHash || createHash('sha256').update(actual.content).digest('hex')!==skill.contentHash) {
      return fail(409,'SKILL_VERSION_MISMATCH：当前会话的 Skill 来源、版本或正文不匹配')
    }
    const model = agent.model.current()
    if (!model?.provider || !model.model) return fail(409,'MODEL_UNAVAILABLE：请先配置模型')
    return {status:200,body:{ok:true,data:{skill,presetId:route.presetId,model:{provider:model.provider,model:model.model}}}}
  } catch { return fail(503,'SKILL_UNAVAILABLE：无法核验此会话的 Skill 或模型') }
}

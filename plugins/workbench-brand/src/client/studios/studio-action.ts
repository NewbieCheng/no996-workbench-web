import { resolveStudioAction, STUDIO_CONTRACT_VERSION } from '../../../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../../../shared/studio-skill-manifest.ts'
import { studioDigest, studioInput, studioRequest, validateStudioOutput, verifyDirectStudioTurn } from '../../../../../shared/studio-action-validation.ts'
import { buildStudioContextReceipt, studioFieldPolicy, studioReferencePolicy, type StudioContextReferenceFact, type StudioReferenceKind } from '../../../../../shared/studio-context-policy.ts'
import type { StudioExecutionAdapter, StudioExecutionInput, StudioReference } from './types.ts'

export function studioBinding(actionId:string) {
  try {
    const {skill,route} = resolveStudioAction(actionId,STUDIO_SKILLS)
    return `${skill.name} · v${skill.version} · ${route.presetId}`
  } catch { return 'Skill 未注册或版本不符，暂不可用' }
}

export function submitStudioAction(adapter:StudioExecutionAdapter, input:StudioExecutionInput, options:Parameters<StudioExecutionAdapter['submit']>[1]) {
  const {action} = resolveStudioAction(input.actionId ?? '',STUDIO_SKILLS)
  if (action.pageId!==input.pageId) throw Error('ACTION_MISMATCH：动作与页面不符')
  return adapter.submit(input,options)
}

function reference(kind:string, value:StudioReference) {
  const {content,contentHash,sourceRel}=value
  if (typeof content!=='string' || !content.trim()) return null
  if (sourceRel && !contentHash) throw Error('引用不完整，请重新选择资料')
  const body=content.replace(/\r\n?/g,'\n')
  return {kind,contentHash,sourceRel,content:body.slice(0,6000),truncated:body.length>6000,originalLength:body.length}
}

export function prepareStudioAction(input:StudioExecutionInput) {
  const {action,route,skill} = resolveStudioAction(input.actionId ?? '',STUDIO_SKILLS)
  if (action.pageId!==input.pageId || (action.adoption.mode==='target')!==(input.mode==='rewrite')) throw Error('ACTION_MISMATCH：动作与表单不符')
  const {topic,productText,personaText,platform,goal}=input.form
  const values:Record<string,string|undefined>={...input.params,topic,productText,personaText,platform,goal,
    targetText:input.targetText,targetItemId:input.targetItemId}
  const excludedFields=new Set(studioFieldPolicy(action.actionId))
  const rawInput=Object.fromEntries(action.inputs.filter(k=>values[k]!==undefined&&!excludedFields.has(k)).map(k=>[k,values[k]]))
  const fields = studioInput(action,rawInput)
  const refs=[]
  const sentReferences:StudioContextReferenceFact[]=[]
  const rejectedReferences:{readonly kind:string;readonly id?:string;readonly label?:string;readonly reason:string}[]=[]
  for (const key of excludedFields) {
    if (typeof values[key]==='string'&&values[key]?.trim()) rejectedReferences.push({kind:'field',id:key,label:key,reason:'此动作不使用该字段'})
  }
  const allowedKinds=new Set<StudioReferenceKind>(studioReferencePolicy(action.actionId,action.references))
  // Declared kinds keep their manifest order; any undeclared kind supplied by
  // the caller is still inspected so it can be reported as rejected, never sent.
  const loopKinds:readonly ('product'|'persona'|'materials')[]=[
    ...action.references,
    ...(['product','persona','materials'] as const).filter((kind)=>!action.references.includes(kind)),
  ]
  for (const kind of loopKinds) {
    if (kind==='materials') {
      for (const value of input.materials??[]) {
        if (!allowedKinds.has('material')) {
          rejectedReferences.push({kind:'material',id:value.id,label:value.label,reason:'此动作不使用该类上下文'})
          continue
        }
        const ref=reference(kind,value)
        if (ref) {
          refs.push(ref)
          sentReferences.push({kind:'material',id:value.id,label:value.label,version:value.version,contentHash:value.contentHash,sourceRel:value.sourceRel,hasText:true,truncated:ref.truncated})
        } else {
          rejectedReferences.push({kind:'material',id:value.id,label:value.label,reason:'该引用没有可读取正文，未带入请求'})
        }
      }
    } else if (input[kind]) {
      const value=input[kind] as StudioReference
      const contextKind:StudioReferenceKind=kind==='persona'?'persona':'product'
      if (!allowedKinds.has(contextKind)) {
        rejectedReferences.push({kind:contextKind,id:value.id,label:value.label,reason:'此动作不使用该类上下文'})
        continue
      }
      const ref=reference(kind,value)
      if (ref) {
        refs.push(ref)
        sentReferences.push({kind:contextKind,id:value.id,label:value.label,version:value.version,contentHash:value.contentHash,sourceRel:value.sourceRel,hasText:true,truncated:ref.truncated})
      } else {
        rejectedReferences.push({kind:contextKind,id:value.id,label:value.label,reason:'该引用没有可读取正文，未带入请求'})
      }
    }
  }
  if (refs.length>6) throw Error('单次最多引用 6 份资料，请减少选择')
  const request=studioRequest(skill,fields,refs)
  const contextReceipt=buildStudioContextReceipt({
    spaceId:input.spaceId??null,
    projectId:input.projectId??null,
    documentId:input.documentId??null,
    pageId:action.pageId,
    actionId:action.actionId,
    actionLabel:action.label,
    mode:input.mode,
    skillName:skill.name,
    skillVersion:skill.version,
    presetId:route.presetId,
    outputContract:action.output,
    declaredReferences:action.references,
    requestFields:fields,
    sentReferences,
    rejectedReferences,
    memoryContextIds:input.memoryContextIds??[],
  })
  return {action,route,skill,fields,request,refs,contextReceipt}
}

export async function verifyStudioResult(prepared: ReturnType<typeof prepareStudioAction>, page: any) {
  if (page?.hasMore || !Array.isArray(page?.records)) throw Error('无法核验完整会话事件')
  const {action,skill,request,fields}=prepared
  const result=await verifyDirectStudioTurn(page.records.map((record:{event:unknown})=>record.event),skill,request)
  const items=validateStudioOutput(action,fields,result.text).map(text=>({text}))
  const evidence={actionId:action.actionId,actionContractVersion:STUDIO_CONTRACT_VERSION,skill,
    invocation:result.invocation,turn:result.turn,seq:result.seq,validation:'passed',adoption:'candidate',
    inputDigest:await studioDigest(request),outputDigest:await studioDigest(result.text)}
  return {items,text:items.map(item=>item.text).join('\n'),seq:result.seq,turn:result.turn,evidence}
}

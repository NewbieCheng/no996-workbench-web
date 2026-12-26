import {useRef,useState,useEffect} from 'react'
import {copyTextToClipboard} from '../../../clipboard.ts'
import type {StudioHistoryController} from '../../shared/history.tsx'
import {compilePrompt,createDepartmentSession,submitDepartmentRequest,verifyDepartmentResult} from './skill.ts'
import {handoffDepartmentResultTarget} from './department-result-target-handoff.ts'
import type {DepartmentResultTarget,DepartmentResultTargetOutcome} from './target-draft.ts'
import type {DepartmentSkillStudioProps,DeptDraft,PanelConfig} from './types.ts'

export function useDepartmentSession(cfg:PanelConfig,props:DepartmentSkillStudioProps,history:StudioHistoryController<DeptDraft>,draft:DeptDraft){
  const [status,setStatus]=useState({text:'',error:false})
  const [busy,setBusy]=useState(false)
  const [last,setLast]=useState<{sessionId:string;request:string}|null>(null)
  const [result,setResult]=useState('')
  const pending=useRef<AbortController|null>(null)
  const targetPending=useRef(false)
  useEffect(()=>()=>pending.current?.abort(),[])
  const show=(text:string,error=false)=>setStatus({text,error})
  function restore(data:DeptDraft,sessionId?:string){
    setResult('')
    setLast(sessionId?{sessionId,request:compilePrompt(cfg,data)}:null)
    show('已回填历史记录到编辑区')
  }
  async function copy(){
    const copied=await copyTextToClipboard(compilePrompt(cfg,draft))
    show(copied.ok?'指令已复制':'复制失败，请手动复制',!copied.ok)
  }
  function open(sessionId:string){
    props.chatDock?.open({target:sessionId,presentation:'dock',label:cfg.title})
  }
  async function readResult(sessionId:string,request:string){
    setResult(await verifyDepartmentResult(cfg,sessionId,request))
    show('已完成')
  }
  async function submit(){
    if(busy)return
    if(!draft.body.trim())return show(`请先填写「${cfg.bodyLabel}」`,true)
    const controller=new AbortController()
    pending.current=controller
    setBusy(true);show('正在准备…')
    try {
      const request=compilePrompt(cfg,draft)
      const sessionId=await createDepartmentSession(cfg)
      if(controller.signal.aborted)return
      const saved=await history.save(draft.topic.trim()||`${cfg.title} · ${new Date().toLocaleString()}`,draft,
        draft.body.trim().slice(0,120),{kind:'manual',sessionId})
      if(controller.signal.aborted)return
      if(!saved)throw Error('历史未保存，请在历史页检查并重试。未发送正文。')
      setLast({sessionId,request})
      setResult('')
      show(cfg.kind==='legal-review'?'正在复核…':'正在生成商务提案…')
      await submitDepartmentRequest(sessionId,request,controller.signal)
      await readResult(sessionId,request)
    }catch(error){show(error instanceof Error?error.message:'发起失败，草稿已保留',true)}
    finally{setBusy(false)}
  }
  async function verify(){
    if(!last||busy)return
    setBusy(true)
    try{await readResult(last.sessionId,last.request)}
    catch(error){show(error instanceof Error?error.message:'未能核验本次调用',true)}
    finally{setBusy(false)}
  }
  async function targetResult(target:DepartmentResultTarget):Promise<DepartmentResultTargetOutcome>{
    if(targetPending.current)return {ok:false,message:'上一段修改说明仍在带入原会话；原回复、填写草稿与历史记录保持不变。'}
    targetPending.current=true
    try{
      return await handoffDepartmentResultTarget({
        kind:cfg.kind,
        result,
        sessionId:last?.sessionId,
        busy,
        chatDock:props.chatDock,
        writeDraft:props.writeDraft,
      },target)
    }finally{targetPending.current=false}
  }
  return {status,busy,copy,submit,verify,restore,last,open,result,targetResult}
}

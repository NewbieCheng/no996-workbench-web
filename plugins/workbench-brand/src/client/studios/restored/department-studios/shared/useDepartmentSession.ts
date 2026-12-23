import {useRef,useState,useEffect} from 'react'
import {copyTextToClipboard} from '../../../clipboard.ts'
import type {StudioHistoryController} from '../../shared/history.tsx'
import {compilePrompt,createDepartmentSession,verifyDepartmentResult} from './skill.ts'
import type {DepartmentSkillStudioProps,DeptDraft,PanelConfig} from './types.ts'

export function useDepartmentSession(cfg:PanelConfig,props:DepartmentSkillStudioProps,history:StudioHistoryController<DeptDraft>,draft:DeptDraft){
  const [status,setStatus]=useState({text:'',error:false})
  const [busy,setBusy]=useState(false)
  const [last,setLast]=useState<{sessionId:string;request:string}|null>(null)
  const mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false}},[])
  const show=(text:string,error=false)=>setStatus({text,error})
  function restore(data:DeptDraft,sessionId?:string){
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
  async function submit(){
    if(busy)return
    if(!draft.body.trim())return show(`请先填写「${cfg.bodyLabel}」`,true)
    setBusy(true);show('正在核对会话可用技能…')
    try {
      const request=compilePrompt(cfg,draft)
      const sessionId=await createDepartmentSession(cfg)
      if(!mounted.current)return
      const saved=await history.save(draft.topic.trim()||`${cfg.title} · ${new Date().toLocaleString()}`,draft,
        draft.body.trim().slice(0,120),{kind:'manual',sessionId})
      if(!mounted.current)return
      if(!saved)throw Error('历史未保存，请在历史页检查并重试。未发送正文。')
      setLast({sessionId,request})
      if(!props.chatDock)throw Error('专属会话面板不可用，历史已保存，未发送正文。')
      open(sessionId)
      if(props.writeDraft){
        for(let attempt=0;attempt<=8;attempt++){
          if(!mounted.current)return
          if(props.writeDraft(sessionId,request))return show('已填入专属会话草稿，确认后发送。回复结束后可核验调用。')
          if(attempt<8)await new Promise(resolve=>setTimeout(resolve,100))
        }
      }
      const copied=await copyTextToClipboard(request)
      show(copied.ok?'已复制指令，请粘贴到专属会话并确认发送':'草稿填入和复制失败，未发送。请重试复制指令。',!copied.ok)
    }catch(error){show(error instanceof Error?error.message:'发起失败，草稿已保留',true)}
    finally{setBusy(false)}
  }
  async function verify(){
    if(!last||busy)return
    setBusy(true)
    try{show(await verifyDepartmentResult(cfg,last.sessionId,last.request))}
    catch(error){show(error instanceof Error?error.message:'未能核验本次调用',true)}
    finally{setBusy(false)}
  }
  return {status,busy,copy,submit,verify,restore,last,open}
}

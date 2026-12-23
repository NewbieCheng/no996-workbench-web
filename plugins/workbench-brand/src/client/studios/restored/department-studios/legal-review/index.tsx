import {Fragment,useEffect,useMemo,useRef,useState} from 'react'
import {ShieldCheck} from 'lucide-react'
import {channels,initial,type Update} from './model.ts'
import {reviewEngine} from './review-engine.ts'
import {ReviewEditor} from './ReviewEditor.tsx'
import {ReviewSettings} from './ReviewSettings.tsx'
import {RevisionPanel,type Version} from './RevisionPanel.tsx'
import css from './review.css'

export function LocalReview({hidden,openReview}:{hidden:boolean;openReview:(draft?:string)=>void}) {
  const [form,setForm]=useState(initial)
  const [active,setActive]=useState<number|null>(null)
  const [versions,setVersions]=useState<Record<number,Version>>({})
  const [error,setError]=useState('')
  const [toast,notify]=useState('')
  const context=useRef('')
  const root=useRef<HTMLDivElement>(null)
  const engine=useMemo(()=>reviewEngine(form,active??0),[form,active])
  const version=active===null?null:versions[active]
  const step=!version?0:version.checked?2:1
  const selected=form.selected.length?form.selected:[3]
  useEffect(()=>{root.current?.scrollTo(0,0)},[active,step])
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>notify(''),2600)
    return ()=>clearTimeout(timer)
  },[toast])
  const update:Update=change=>{setForm(prev=>({...prev,...change}));setError('')}
  function start(){
    if(!engine.health()&&!form.platformCheck&&!form.adCheck)return setError('请至少选择一项审核范围。')
    if(!form.body.trim())return setError('请粘贴正文，或点击下方的示例文案。')
    if(!form.selected.length&&form.platformCheck)return setError('请至少选择一个发布平台。')
    if(engine.original.length>15000)return setError('本地体验每次最多检查 15,000 字，请分段提交。未截断原稿。')
    const next=JSON.stringify({...form,selected:undefined})
    const changed=context.current!==next
    if(changed&&Object.values(versions).some(v=>v.undo.length)&&!confirm('文案或审核信息已改变。重新审核将重建各平台的修订稿，是否继续？'))return
    context.current=next
    const drafts=changed?{} as Record<number,Version>:{...versions}
    for(const i of selected)drafts[i]??={text:engine.original,undo:[],checked:false,edits:{}}
    setVersions(drafts);setActive(selected[0])
  }
  return <div className="dept-review" hidden={hidden} ref={root}>
    <style>{css}</style>
    <header><div className="inner"><div className="brand"><ShieldCheck/><h1>合规审核</h1></div>
      <div className="steps">{['提交文案','检查与修改','复检与导出'].map((label,i)=><Fragment key={label}>{i>0&&<em/>}<span className={step===i?'active':''}><i>{i+1}</i>{label}</span></Fragment>)}</div>
      <button className="preview" id="ai" onClick={()=>openReview()}>AI 复核与历史</button></div></header>
    <main><div id="entry" hidden={!!version} className="grid">
      <ReviewEditor {...{form,update,error,notify}}/>
      <ReviewSettings {...{form,update,engine,start}}/>
    </div>
    {version&&active!==null&&<RevisionPanel key={active} {...{version,engine,active,notify,openReview}} notes={form.notes}
      update={change=>setVersions(prev=>({...prev,[active]:{...prev[active],...change}}))}>
      <div className="row topline"><button className="link" id="back" onClick={()=>setActive(null)}>← 返回填写</button>
        <div className="tabs">{selected.map(i=><button key={i} aria-pressed={active===i} data-view={i} onClick={()=>setActive(i)}>{channels[i]}{versions[i].checked?' · 已复检':''}</button>)}</div>
        <small className="end">{engine.settings}</small></div>
    </RevisionPanel>}
    </main>
    <footer>本地规则仅做文字初筛，可能漏报或误报。未联网核验平台最新规则、资质和证据，也不检查图片、视频或链接。结果不代表平台放行或法律意见。</footer>
    {toast&&<div id="toast" role="status">{toast}</div>}
  </div>
}

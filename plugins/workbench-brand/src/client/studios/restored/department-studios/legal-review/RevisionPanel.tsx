import {Fragment,useMemo,useRef,useState} from 'react'
import {copyTextToClipboard} from '../../../clipboard.ts'
import {channels,groupLabels} from './model.ts'
import type {Engine} from './review-engine.ts'
import type {Issue} from './rules.ts'
import {RiskItem,RiskReport} from './RiskReport.tsx'

export type Version={text:string;undo:string[];checked:boolean;edits:Record<string,string>}
type Props={engine:Engine;version:Version;update:(change:Partial<Version>)=>void;active:number;notes:string;
  openReview:(text:string)=>void;notify:(text:string)=>void;children:import('react').ReactNode}

export function RevisionPanel({engine,version,update,active,notes,openReview,notify,children}:Props){
  const {text,undo,checked,edits}=version
  const [group,setGroup]=useState('')
  const [source,setSource]=useState(false)
  const [manual,setManual]=useState<string|null>(null)
  const panel=useRef<HTMLDivElement>(null)
  const editing=manual!==null
  const hits=useMemo(()=>engine.scan(text),[engine,text])
  const visible=hits.filter(h=>!group||h.hits.some(r=>r[0]===group))
  const healthInfo=engine.healthItems(text)
  const medical=engine.health(text)
  const key=(h:Issue)=>`${h.start}|${h.sentence}`
  const replacement=(h:Issue)=>edits[key(h)]??h.suggestion
  function modify(next:string,history=[...undo,text]){
    if(!next.trim())return notify('修订稿不能为空，请改写或补充内容。')
    if(next.length>15000)return notify('请将稿件控制在 15,000 字以内。')
    const pending:Record<string,string>={}
    const previous=hits.slice()
    for(const h of engine.scan(next)){
      const index=previous.findIndex(old=>old.sentence===h.sentence)
      if(index<0)continue
      const [old]=previous.splice(index,1)
      if(edits[key(old)]!==undefined)pending[key(h)]=edits[key(old)]
    }
    if(next!==text)update({text:next,undo:history,edits:pending,checked:false})
    setManual(null);setSource(false)
  }
  function bulk(){
    const chosen=visible.filter(h=>h.suggestion&&replacement(h).trim()&&replacement(h).trim()!==h.sentence)
    if(!chosen.length)return notify('没有可替换的建议')
    if(!confirm(`将 ${chosen.length} 处建议写入当前平台修订稿，未提供建议的句子保留。继续吗？`))return
    let next=text
    for(const h of chosen.reverse())next=next.slice(0,h.start)+replacement(h).trim()+next.slice(h.end)
    modify(next)
  }
  function selectIssue(i:number){
    setGroup('')
    requestAnimationFrame(()=>panel.current?.querySelector<HTMLElement>('#issue'+i)?.focus())
  }
  return <div id="review" ref={panel} onClickCapture={e=>{
    const button=(e.target as HTMLElement).closest('button')
    if(editing&&button&&button.id!=='save'){
      if(manual!==text&&!confirm('放弃未保存的编辑？')){e.stopPropagation();return}
      setManual(null)
    }
  }}>
    {children}
    <RiskReport {...{engine,hits,text,checked,group}} filter={setGroup}>
      {checked?<>
        <button id="continue" className="end" onClick={()=>{update({checked:false});setGroup('');setSource(false)}}>继续修改</button>
        <button id="reviewDraft" onClick={()=>openReview(text)}>带入 AI 复核</button>
        <button id="copy" onClick={async()=>notify((await copyTextToClipboard(text)).ok?'已复制当前稿':'复制失败，请手动复制当前稿')}>复制当前稿</button>
        <button className="primary" id="export" onClick={()=>engine.download('当前稿',text)}>导出文本</button>
      </>:<>
        <button id="undo" className="end" disabled={editing||!undo.length} onClick={()=>modify(undo[undo.length-1],undo.slice(0,-1))}>撤销修改</button>
        <button id="recheck" className="primary" disabled={editing} onClick={()=>{update({checked:true});setGroup('');setSource(false)}}>重新审核　→</button>
      </>}
    </RiskReport>
    <div className="grid review"><section className="box">
      <div className="row"><h2>{source?'原稿':text===engine.original?'当前稿':'修订稿'}</h2>
        <button className="link end" id="toggle" onClick={()=>setSource(!source)}>{source?'查看当前稿':'对照原稿'}</button>
        {!checked&&<button className="thin" id="edit" onClick={()=>{setSource(false);setManual(editing?null:text)}}>{editing?'取消编辑':'编辑全文'}</button>}</div>
      {editing?<><textarea autoFocus className="version" id="manual" aria-label="编辑全文" value={manual} onChange={e=>setManual(e.target.value)}/>
        <button className="primary" id="save" onClick={()=>modify(manual.trim())}>保存修改</button></>:
        <div className="article">{source?engine.original:<>{hits.map((h,i)=><Fragment key={h.start}>
          {text.slice(i?hits[i-1].end:0,h.start)}<button className={h.high?'red':'gold'} data-issue={i} onClick={()=>selectIssue(i)}>{h.sentence}</button>
        </Fragment>)}{text.slice(hits.at(-1)?.end??0)}</>}</div>}
      <div className="medSummary"><b>大健康专项审核　{medical?healthInfo[0]:'未检查'}</b>
        {healthInfo.slice(medical?1:0).map(x=><p key={x}>{x}</p>)}
        {medical&&<details><summary>专项检查范围与限制</summary>本地匹配疾病、功效、食药物质、原料外推、研究数据、背书、体验对比及人群安全等表达。词表仅用于定位；人工核对产品身份、注册备案资料、广告审查与提示语。</details>}</div>
      <div className="scope"><b>{channels[active]} · 人工核对清单</b>{engine.checks().map(x=><p key={x} className="muted">· {x}</p>)}<small>平台现行细则待核实，不作通过判断。</small></div>
      {notes&&<div className="scope"><b>产品依据或备注 · 未核验</b><p>{notes}</p></div>}
    </section><section className="box">
      <div className="row"><h2>{group?groupLabels[group]:checked?'复检明细':'逐句修改'}</h2>
        {group&&<button className="link" id="unfilter" onClick={()=>setGroup('')}>全部问题</button>}
        {!checked&&!editing&&visible.some(h=>h.suggestion)&&<button id="bulk" className="link end" onClick={bulk}>批量采纳已有建议</button>}</div>
      {visible.map(h=><RiskItem key={key(h)} issue={h} index={hits.indexOf(h)} editable={!checked&&!editing} value={replacement(h)}
        change={value=>update({edits:{...edits,[key(h)]:value}})} replace={value=>modify(text.slice(0,h.start)+value+text.slice(h.end))}/>)}
      {!visible.length&&<p className="empty">当前范围未命中词表。请继续检查隐含承诺、画面和证据。</p>}
      {checked&&<div className="scope"><button id="report" onClick={()=>engine.report(text,hits)}>下载复检记录</button><p className="note">导出仅包含当前平台的结果，不会发布。</p></div>}
    </section></div>
  </div>
}

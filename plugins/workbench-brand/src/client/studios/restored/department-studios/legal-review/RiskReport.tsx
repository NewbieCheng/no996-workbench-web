import {groupLabels} from './model.ts'
import type {Engine} from './review-engine.ts'
import type {Issue} from './rules.ts'

export function RiskReport({engine,hits,text,checked,group,filter,children}:{
  engine:Engine;hits:Issue[];text:string;checked:boolean;group:string;filter:(key:string)=>void;children:import('react').ReactNode
}) {
  const danger=hits.some(h=>h.high)
  const medical=engine.health(text)
  function verdict() {
    if(danger)return '建议暂缓发布'
    if(!medical&&engine.reason(engine.original+text))return '大健康专项未检查，需人工核对'
    if(hits.length)return '建议逐句核对'
    if(medical&&engine.identity()==='类别待确认')return '产品类别待确认'
    if(medical&&engine.identity()==='保健食品')return '待人工核对批准材料'
    return '本地词表未命中，仍需人工确认'
  }
  return <div className="box status">
    <div className="row"><h2>{checked?'复检结果 · ':''}{verdict()}</h2>
      <span className={'pill '+(danger?'red':'gold')}>{hits.length} 句待核对</span>{children}</div>
    <p className="muted">{checked?engine.changes(hits):'逐句修改后，请重新审核当前平台的稿件。'} 各平台的修订稿互不影响。</p>
    <div className="dimensions">{Object.entries(groupLabels).map(([key,label])=>{
      const matches=hits.filter(h=>h.hits.some(r=>r[0]===key))
      return <button key={key} data-group={key} aria-pressed={group===key} disabled={!engine.enabledGroup(key,text)} onClick={()=>filter(key===group?'':key)}>
        <b>{label}</b><span className={'pill '+(!matches.length?'':matches.some(h=>h.high)?'red':'gold')}>{engine.groupState(key,hits,text)}</span></button>
    })}</div>
    <div className="sub">点击审核维度筛选问题。同一句可涉及多个维度，合计按原句去重。</div>
  </div>
}

export function RiskItem({issue:h,index,editable,value,change,replace}:{
  issue:Issue;index:number;editable:boolean;value:string;change:(value:string)=>void;replace:(value:string)=>void
}) {
  const id='replacement'+index
  return <article className="issue" id={'issue'+index} tabIndex={-1}>
    <div className="row"><span className={'pill '+(h.high?'red':'gold')}>{[...new Set(h.hits.map(r=>r[0]))].join(' / ')}</span>
      <h3>{h.caution?'需结合上下文判断':h.hits[0][1]}</h3></div>
    <p className="quote">“{h.sentence}”</p>
    {h.caution && <p>这里可能在解释或否定某种说法。请阅读上下文，不要机械删词。</p>}
    {h.hits.map(r=><p key={r[1]}>{r[4]}</p>)}
    <details><summary>查看依据</summary>{h.hits.map(r=><p key={r[1]}>{r[6]?<a target="_blank" rel="noopener" href={r[6]}>{r[5]} ↗</a>:r[5]}</p>)}</details>
    {editable && <>
      <label className="muted" htmlFor={id}>{h.suggestion?'建议改写，可自行编辑':'手动改写，或确认后删除整句'}</label>
      <input id={id} placeholder="填入有依据的替代表达" value={value} onChange={e=>change(e.target.value)}/>
      <div className="actions"><button className="thin" disabled={!value.trim()} data-use={index} onClick={()=>replace(value.trim())}>替换到修订稿</button>
        <button className="link" data-remove={index} onClick={()=>{if(confirm('从修订稿删除这句话？原稿仍会保留。'))replace('')}}>删除这句</button></div>
    </>}
  </article>
}

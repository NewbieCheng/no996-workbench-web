import { useRef } from 'react'
import { sample,type Form,type Update } from './model.ts'

export function ReviewEditor({form,update,error,notify}:{form:Form;update:Update;error:string;notify:(text:string)=>void}) {
  const file=useRef<HTMLInputElement>(null)
  const body=useRef<HTMLTextAreaElement>(null)
  async function importFile(f:File) {
    if (!/\.(txt|md)$/i.test(f.name)||f.size>500000) return notify('请选择小于 500 KB 的 UTF-8 文本文件')
    try {
      const text=await f.text()
      if(text.includes('\uFFFD')) return notify('请将文件保存为 UTF-8 后再导入')
      if(!body.current?.value || confirm('用文件内容替换正文？')) update({body:text})
    } catch {notify('文件读取失败，请直接粘贴正文')}
  }
  return <section className="box compose">
    <div className="row"><h2>待审文案</h2><button className="end link" id="import" onClick={()=>file.current?.click()}>导入 TXT / MD</button>
      <input ref={file} type="file" id="file" accept=".txt,.md" hidden onChange={e=>{
        const f=e.target.files?.[0];e.target.value='';if(f)void importFile(f)
      }}/></div>
    <div className="editor">
      <input id="title" aria-label="文案标题" placeholder="输入标题（选填）" value={form.title} onChange={e=>update({title:e.target.value})}/>
      <textarea id="body" ref={body} aria-label="待审正文" placeholder="在这里粘贴你的文案、笔记正文、视频口播或直播话术……" value={form.body} onChange={e=>update({body:e.target.value})}/>
      <div className="counter">正文 {form.body.length} 字<button id="clear" className="link end" onClick={()=>{
        if(!(form.title||form.body)||confirm('清空标题和正文？'))update({title:'',body:''})
      }}>清空文案</button></div>
    </div>
    <div className="row samples"><small>试用示例</small>
      {['花草茶推广','保健食品','摄影课招生'].map((label,i)=><button key={label} className="thin" id={['tea','vitamin','course'][i]} onClick={()=>{
        if(!(form.title||form.body||form.notes)||confirm('替换当前输入的内容？'))update(sample(i))
      }}>{label}</button>)}
    </div>
    <p id="err" className="error" role="alert">{error}</p>
  </section>
}

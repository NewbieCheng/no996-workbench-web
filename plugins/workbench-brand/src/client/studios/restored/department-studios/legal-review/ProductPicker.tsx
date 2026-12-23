import { useRef, useState } from 'react'
import { categories, products, type Form, type Update } from './model.ts'

export function ProductPicker({product,update}:{product:Form['product'];update:Update}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [library,setLibrary] = useState(products)
  const [query,setQuery] = useState('')
  const [adding,setAdding] = useState(false)
  const [kind,setKind] = useState(categories[0])
  const matches = library.filter(p=>p.join('').toLowerCase().includes(query.trim().toLowerCase()))
  function bind(next:string[]|null) {
    if (next !== product) update({product:next,notes:'',manualHealth:null,
      category:next && categories.includes(next[1]) ? next[1] : categories[0],legal:categories[0]})
    dialog.current?.close()
  }
  return <div className="field">
    <label htmlFor="pick">关联产品</label>
    <button className="picker" id="pick" onClick={()=>{setAdding(false);setQuery('');dialog.current?.showModal()}}>
      <span>{product ? <><b>{product[0]}</b><small>{product[1]} · {products.includes(product)?'示例产品':'临时添加'}</small></> : '搜索产品或添加自己的产品'}</span>
      <span>{product?'更换':'选择'} ›</span>
    </button>
    {!product && <small id="productHint">非产品内容可跳过，也可以临时添加产品。</small>}
    <dialog ref={dialog} id="chooser" aria-label="关联产品">
      <div className="row"><h2>关联产品</h2><button className="link end" id="close" onClick={()=>dialog.current?.close()}>取消</button></div>
      {adding ? <>
        <label>产品名称<input id="name" maxLength={80} value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label>产品类别<select id="kind" value={kind} onChange={e=>setKind(e.target.value)}>{[...categories,'一般商品或服务'].map(c=><option key={c}>{c}</option>)}</select></label>
        <small>请以包装标签、登记或备案资料为准。拿不准时选「类别待确认」。</small>
        <div className="actions"><button id="return" onClick={()=>setAdding(false)}>返回选择</button>
          <button id="bind" disabled={!query.trim()} className="primary end" onClick={()=>{
            const next=[query.trim(),kind];setLibrary([...library,next]);bind(next)
          }}>确认关联</button></div>
      </> : <>
        <p className="sub">当前使用示例产品库。你也可以临时添加自己的产品。</p>
        <input id="query" aria-label="搜索产品" placeholder="搜索产品名称或类别" value={query} onChange={e=>setQuery(e.target.value)}/>
        <div id="matches">{matches.map(p=><button key={library.indexOf(p)} className="choice" onClick={()=>bind(p)}>{p[0]}<small>{p[1]} · {products.includes(p)?'示例':'本次添加'}</small></button>)}
          {!matches.length && <p>没找到产品，可以在下方添加。</p>}</div>
        <div className="actions"><button id="none" onClick={()=>bind(null)}>不关联产品</button>
          <button className="primary end" id="add" onClick={()=>{setKind(categories[0]);setAdding(true)}}>＋ 添加我的产品</button></div>
      </>}
    </dialog>
  </div>
}

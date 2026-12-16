import { useState, type ReactNode } from 'react';
import { BookOpen, Brain, Check, ChevronRight, FileText, Folder, FolderOpen, History, Hourglass, Layers, Pencil, Plus, Search, Star, UserRound, SlidersHorizontal, BriefcaseBusiness, Lightbulb } from 'lucide-react';
import { Button } from '@no996/ui/button';
import { GlassPanel } from '@no996/ui/GlassPanel';
import { Input } from '@no996/ui/input';
import { Textarea } from '@no996/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@no996/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@no996/ui/select';
import Projects from './Projects';
import { folders, groups, initialNotes, initialMemory, scopes, type Memory, type Note } from './samples';
import './library.css';

type Props = { page: 'memory' | 'knowledge' | 'projects'; onOpenProject: () => void; copy: string[] };

export default function LibraryPanel({ page, onOpenProject, copy }: Props) {
  return (
    <section className="wl-panel" key={page}>
      <div className="wl-content">
        {page === 'memory' ? <Memories /> : page === 'knowledge' ? <Knowledge /> : <Projects copy={copy} onOpenProject={onOpenProject} />}
      </div>
    </section>
  );
}

function useDemoStore<T extends Note>(key: string, samples: T[]) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (Array.isArray(stored) && stored.every(item => typeof item?.body === 'string' && typeof item.title === 'string')) return stored;
    } catch { /* Storage can be unavailable in private browsing. */ }
    return samples;
  });
  const [error, setError] = useState('');
  function save(item: T) {
    const next = [item, ...items];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setError('');
    } catch {
      setError('浏览器无法保存，改动仅在当前页面有效。');
    }
    setItems(next);
  }
  return { items, save, error };
}

function Heading({ title, action, onAdd, error }: { title: string; action: string; onAdd: () => void; error: string }) {
  return <>
    <div className="wl-heading">
      <h1>{title}</h1>
      <Button variant="generate" onClick={onAdd}><Plus />{action}</Button>
    </div>
    {error && <p role="alert" className="wl-alert">{error}</p>}
  </>;
}

function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (value: string) => void }) {
  return <div className="wl-field">
    {label}
    <Select items={options.map(value => ({ value, label: value }))} value={value} onValueChange={v => v && onChange(v)}>
      <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

function Editor({ title, description, draft, onChange, onClose, children, actions }: {
  title: string; description: string; draft: Note; onChange: (patch: Partial<Note>) => void;
  onClose: () => void; children?: ReactNode; actions: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="wl-editor" showCloseButton>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        <label className="wl-field">标题<Input value={draft.title} maxLength={60} onChange={e => onChange({ title: e.target.value })} /></label>
        <label className="wl-field">内容<Textarea rows={5} maxLength={5000} value={draft.body} onChange={e => onChange({ body: e.target.value })} /></label>
        {children}
        <div className="wl-actions">{actions}</div>
      </DialogContent>
    </Dialog>
  );
}

const groupIcons = [UserRound, SlidersHorizontal, BriefcaseBusiness, Lightbulb, Star];
const stats = [
  { name: '记忆条目', icon: Brain }, { name: '优秀案例', icon: Star }, { name: '待确认记忆', icon: Hourglass },
];
const all = '记忆条目';
const pending = '待确认记忆';
const history = '记忆更新记录';
const now = () => new Date().toLocaleString('zh-CN', { hour12: false });

function Memories() {
  // Each change appends a snapshot. Only the newest version of each item belongs in the counts.
  const { items, save, error } = useDemoStore<Memory>('no996.home.demo.memories.v1', initialMemory);
  const latest = new Map<string, Memory>();
  for (const item of items) if (!latest.has(item.id)) latest.set(item.id, item);
  const memories = [...latest.values()];
  const [filter, setFilter] = useState(all);
  const [draft, setDraft] = useState<Memory | null>(null);
  function entries(name: string) {
    if (name === history) return items;
    if (name === pending) return memories.filter(m => m.status === '待确认');
    return memories.filter(m => m.status !== '已拒绝' && m.status !== '待确认' && (name === all || m.group === name));
  }
  const visible = entries(filter);
  const categories = [all, ...groups, history];
  const icons = [Layers, ...groupIcons, History];
  function add() {
    setDraft({ id: '', title: '', body: '', group: groups.includes(filter) ? filter : '个人偏好', scope: scopes[0],
      version: 0, source: '手动添加', status: '已启用', time: '', action: '添加' });
  }
  function update(status: Memory['status'], action: string) {
    if (!draft) return;
    save({ ...draft, title: draft.title.trim(), body: draft.body.trim(), id: draft.id || String(Date.now()),
      status, action, time: now(), version: draft.version + 1 });
    setFilter(status === '待确认' ? pending : status === '已拒绝' ? history : draft.group);
    setDraft(null);
  }
  const invalid = !draft?.title.trim() || !draft.body.trim();
  const candidate = draft?.status === '待确认';
  return <>
    <Heading title="我的记忆" action="添加记忆" onAdd={add} error={error} />
    <GlassPanel glow={false} className="wl-stats">
      {stats.map(({ name, icon: Icon }) => <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
        <Icon size={21} /><span>{name}</span><strong>{entries(name).length}</strong>
      </button>)}
    </GlassPanel>
    <GlassPanel glow={false} className="wl-book">
      <div className="wl-index" aria-label="记忆分组">
        {categories.map((name, i) => {
          const Icon = icons[i];
          return <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            <Icon size={16} />{name === all ? '全部记忆' : name}
            {name !== history && <small>{entries(name).length}</small>}
          </button>;
        })}
      </div>
      <div className="wl-pages">
        <div className="wl-bar"><h2>{filter}</h2><small>本机演示</small></div>
        {!visible.length && <p className="wl-empty">{filter === pending ? '没有待确认的记忆。' : '这里还没有记忆，点击「添加记忆」写下第一条。'}</p>}
        {visible.map(m => {
          const Icon = groupIcons[groups.indexOf(m.group)] ?? Brain;
          const meta = `${m.source} · ${m.scope} · v${m.version} · ${m.status}`;
          return filter === history ? (
            <details className="wl-record" key={`${m.id}-${m.version}`}>
              <summary><History size={16} /><span>{m.action} · {m.title}<small>{m.time} · v{m.version}</small></span><ChevronRight size={16} /></summary>
              <p>{m.body}</p><small>{meta}</small>
            </details>
          ) : (
            <button key={m.id} className="wl-entry" onClick={() => setDraft(m)}>
              <Icon size={18} /><span><strong>{m.title}</strong><span className="wl-excerpt">{m.body}</span><small>{m.group} · {meta}</small></span><Pencil size={15} />
            </button>
          );
        })}
      </div>
    </GlassPanel>
    {draft && <Editor title={draft.id ? candidate ? '确认记忆' : '编辑记忆' : '添加记忆'}
      description={draft.id ? `${draft.source} · v${draft.version} · ${draft.status} · ${draft.time}` : '仅保存在当前浏览器，供本地演示。'}
      draft={draft} onChange={patch => setDraft({ ...draft, ...patch })} onClose={() => setDraft(null)} actions={<>
        {candidate && <Button variant="ghost" onClick={() => update('已拒绝', '拒绝')}>拒绝</Button>}
        {draft.id && !candidate && <Button variant="ghost" disabled={invalid} onClick={() => draft.status === '已启用' ? update('已停用', '停用') : update('已启用', '恢复')}>{draft.status === '已启用' ? '停用' : '恢复启用'}</Button>}
        <Button variant={candidate ? 'toolbar' : 'generate'} disabled={invalid} onClick={() => update(draft.status, draft.id ? '编辑' : '添加')}>{candidate ? '保存修改' : '保存'}</Button>
        {candidate && <Button variant="generate" disabled={invalid} onClick={() => update('已启用', '确认')}><Check />确认记忆</Button>}
      </>}>
      <div className="wl-fields">
        <Choice label="分组" options={groups} value={draft.group} onChange={group => setDraft({ ...draft, group })} />
        <Choice label="适用范围" options={scopes} value={draft.scope} onChange={scope => setDraft({ ...draft, scope })} />
      </div>
    </Editor>}
  </>;
}

function Knowledge() {
  const { items, save, error } = useDemoStore('no996.home.demo.notes.v1', initialNotes);
  const [folder, setFolder] = useState(folders[4]);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<Note | null>(null);
  const term = query.trim().toLowerCase();
  const results = items.filter(n => term ? `${n.title} ${n.body} ${n.group}`.toLowerCase().includes(term) : n.group === folder);
  function choose(name: string) { setFolder(name); setQuery(''); }
  function add() {
    if (!draft) return;
    save({ ...draft, id: String(Date.now()), title: draft.title.trim(), body: draft.body.trim(), time: now() });
    choose(draft.group);
    setDraft(null);
  }
  return <>
    <Heading title="知识库" action="新建笔记" error={error} onAdd={() => setDraft({ title: '', body: '', id: '', time: '', group: folder })} />
    <GlassPanel className="wl-book" glow={false}>
      <div className="wl-index" aria-label="知识库目录">
        {folders.map(name => {
          const active = !term && name === folder;
          const Icon = active ? FolderOpen : Folder;
          return <button key={name} aria-pressed={active} onClick={() => choose(name)}>
            <Icon size={16} />{name}<small>{items.filter(n => n.group === name).length}</small>
          </button>;
        })}
      </div>
      <div className="wl-pages">
        <div className="wl-bar"><h2>{term ? `搜索结果（${results.length}）` : folder}</h2>
          <label className="wl-search"><Search size={15} /><Input type="search" aria-label="搜索全部笔记" placeholder="搜索全部笔记" value={query} onChange={e => setQuery(e.target.value)} /></label>
        </div>
        {!results.length && <div className="wl-empty"><BookOpen size={26} />{term ? '没有匹配的笔记，换个关键词试试。' : '此目录暂无资料，点击「新建笔记」添加。'}</div>}
        {results.map((n, i) => <details className="wl-record" key={`${n.id}-${i}`} open={i === 0}>
          <summary><FileText size={17} /><span>{n.title}<small>{n.group} · {n.time}</small></span><ChevronRight size={16} /></summary>
          <p>{n.body}</p>
        </details>)}
      </div>
    </GlassPanel>
    {draft && <Editor title="新建笔记" description="仅保存在当前浏览器，不会共享或上传。" draft={draft}
      onClose={() => setDraft(null)} onChange={patch => setDraft({ ...draft, ...patch })} actions={<>
        <Button variant="toolbar" onClick={() => setDraft(null)}>取消</Button>
        <Button variant="generate" disabled={!draft.title.trim() || !draft.body.trim()} onClick={add}>保存笔记</Button>
      </>}>
      <Choice label="保存目录" options={folders} value={draft.group} onChange={group => setDraft({ ...draft, group })} />
    </Editor>}
  </>;
}

import { ArrowUpRight, ClipboardCheck, FileText, ListChecks, MessagesSquare, ShoppingBag } from 'lucide-react';
import { GlassPanel } from '@no996/ui/GlassPanel';
import { Button } from '@no996/ui/button';
import { commerceDraft, filenames, getMember, handoffs, initialCopy, project, salesDraft, sellingPoints, type Person } from '../demo';
import Poster from './Poster';

function memberLabel(id: Person) {
  const { role, name } = getMember(id);
  return `${role} · ${name}`;
}

export default function Projects({ copy, onOpenProject }: { copy: string[]; onOpenProject: () => void }) {
  const review = handoffs.find(item => item.file === 'review');
  const revised = copy.some((line, index) => line !== initialCopy[index]);
  return <>
    <div className="wl-heading"><h1>我的项目</h1><small>本机演示</small></div>
    <GlassPanel className="wl-project" glow={false}>
      <div className="wl-bar">
        <div><h2>{project}</h2><small>项目成果 · {memberLabel('lead')} 统筹</small></div>
        <Button variant="generate" onClick={onOpenProject}>进入总控台<ArrowUpRight /></Button>
      </div>
      <div className="wl-results">
        <figure>
          <Poster />
          <figcaption>{filenames.poster} · {memberLabel('designer')}</figcaption>
        </figure>
        <div className="wl-deliverables">
          <section><h3><ListChecks size={18} />{filenames.selling}<small>{memberLabel('product')}</small></h3><p>{sellingPoints}</p></section>
          <section><h3><FileText size={18} />{filenames.copy}<small>{memberLabel('writer')}</small></h3>
            <ol>{copy.map((line, index) => <li key={index}>{line}</li>)}</ol>
          </section>
          <section><h3><ClipboardCheck size={18} />{filenames.review}<small>{memberLabel('reviewer')}</small></h3><p>{review?.text}</p>
            <strong className="wl-status">{revised ? '文案待复核' : '第二条待修改'}</strong>
          </section>
          <section><h3><ShoppingBag size={18} />{filenames.commerce}<small>{memberLabel('commerce')}</small></h3><p>{commerceDraft}</p></section>
          <section><h3><MessagesSquare size={18} />{filenames.sales}<small>{memberLabel('sales')}</small></h3><p>{salesDraft}</p></section>
        </div>
      </div>
    </GlassPanel>
  </>;
}

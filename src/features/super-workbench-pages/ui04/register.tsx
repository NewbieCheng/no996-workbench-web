import { defineSuperPages } from '../../super-workbench/page-contract.ts'
import { CorpusPage } from './CorpusPage.tsx'
import { GraphPage } from './GraphPage.tsx'
import { KnowledgePage } from './KnowledgePage.tsx'
import { ManualsPage } from './ManualsPage.tsx'
import { MemoryPage } from './MemoryPage.tsx'
import { ProposalsPage } from './ProposalsPage.tsx'
import { ScopePage } from './ScopePage.tsx'
import { ShelfPage } from './ShelfPage.tsx'
import { StylesPage } from './StylesPage.tsx'
import './ui04.css'

export default defineSuperPages(
  { pageId: 'memory', component: MemoryPage },
  { pageId: 'scope', component: ScopePage },
  { pageId: 'proposals', component: ProposalsPage },
  { pageId: 'graph', component: GraphPage },
  { pageId: 'knowledge', component: KnowledgePage },
  { pageId: 'corpus', component: CorpusPage },
  { pageId: 'styles', component: StylesPage },
  { pageId: 'manuals', component: ManualsPage },
  { pageId: 'shelf', component: ShelfPage },
)

/** Test helpers: build throwaway fixture projects in the OS temp directory. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export function makeTempProject(files, prefix = 'no996-arch-') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix))
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(root, rel)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, content, 'utf8')
  }
  return root
}

export function removeTempProject(root) {
  try {
    fs.rmSync(root, { recursive: true, force: true })
  } catch {
    // best effort cleanup
  }
}

export function writeProjectFile(root, rel, content) {
  const abs = path.join(root, rel)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, content, 'utf8')
}

export function emptyBaseline() {
  return {
    standard: { numerator: 0, denominator: 0, violations: 0 },
    composite: { numerator: 0, denominator: 0, missing: 0 },
  }
}

/** Minimal tree used by registry validation fixtures (studio + sidebar + settings + 2 previews). */
export function registryFixtureFiles() {
  const pages = `export const STUDIO_PAGES = INPUTS.map(([pageId, label]) => ({ pageId, label }))
const INPUTS = [
  ['home', '首页'],
  ['merge', '合并页'],
] as const
`
  const nav = `export const NAV_CATALOG = {
  entries: [
    { id: 'no996.workbench', label: '总控台', description: 'd', defaultGroup: 'core', defaultOrder: 10, icon: 'control' },
    ...STUDIO_PAGES.map((page) => ({ id: \`no996.studio.\${page.pageId}\`, label: page.label, description: 'd', defaultGroup: 'content', defaultOrder: 100, icon: 'studio' })),
  ],
}
`
  const brandIndex = `export function apply(ctx) {
  ctx.slots.register({ name: 'main', key: 'no996.workbench' }, StageComp)
  ctx.slots.register({ name: 'sidebar.panellist', id: 'no996.workbench', order: 1 }, Comp)
  for (const page of STUDIO_PAGES) {
    const key = studioKey(page.pageId)
    ctx.slots.register({ name: 'main', key }, StudioComp)
  }
  for (const dept of [{ key: 'no996.dept.legal-review', kind: 'legal-review' }]) {
    ctx.slots.register({ name: 'main', key: dept.key }, DeptComp)
  }
  ctx.slots.register({ name: 'settings.section', id: 'no996-brand', label: () => '自定义侧栏' }, SettingsComp)
}
`
  const model = `type PageInput = [id: string, group: string, label: string, description: string]
const definitions: readonly PageInput[] = [
  ['p-one', 'tools', '预览一', 'd1'],
  ['p-two', 'tools', '预览二', 'd2'],
] as const
export const SUPER_PAGES = definitions.map((d) => ({ id: d[0] }))
`
  const register = `import { defineSuperPages } from '../../super-workbench/page-contract.ts'
function A() { return <div /> }
function B() { return <div /> }
export default defineSuperPages(
  { pageId: 'p-one', component: A },
  { pageId: 'p-two', component: B },
)
`
  return {
    'plugins/workbench-brand/src/client/studios/pages.ts': pages,
    'plugins/workbench-brand/src/client/sidebar/nav.ts': nav,
    'plugins/workbench-brand/src/client/index.tsx': brandIndex,
    'plugins/workbench-brand/src/client/Stage.tsx': 'export function Stage() { return <div /> }\n',
    'plugins/workbench-brand/src/client/legal.tsx': 'export function Legal() { return <div /> }\n',
    'plugins/workbench-brand/src/client/settings.tsx': 'export function Settings() { return <div /> }\n',
    'src/features/super-workbench/model.ts': model,
    'src/features/super-workbench/SuperWorkbenchPreview.tsx': 'export default function Preview() { return <div /> }\n',
    'src/features/super-workbench-pages/operations/register.tsx': register,
  }
}

export function registryFixture(overrides = {}) {
  const basePanel = (extra) => ({
    baseline: emptyBaseline(),
    compositeSlots: [],
    compositeNotApplicableReason: 'fixture n/a',
    exceptions: [],
    strict: false,
    migrated: false,
    legacy: true,
    expectedPageIds: [],
    ...extra,
  })
  return {
    schemaVersion: 1,
    approvedAdapters: [],
    panels: [
      basePanel({
        id: 'home', label: '首页', plugin: 'workbench-brand', kind: 'studio', surface: 'main',
        entry: 'plugins/workbench-brand/src/client/Stage.tsx',
        roots: ['plugins/workbench-brand/src/client/Stage.tsx'],
        expectedPageIds: ['home'],
        registrations: [{ slot: 'main', key: 'no996.studio.home' }],
      }),
      basePanel({
        id: 'merge', label: '合并页', plugin: 'workbench-brand', kind: 'studio', surface: 'main',
        entry: 'plugins/workbench-brand/src/client/Stage.tsx',
        roots: ['plugins/workbench-brand/src/client/Stage.tsx'],
        expectedPageIds: ['merge'],
        registrations: [{ slot: 'main', key: 'no996.studio.merge' }],
      }),
      basePanel({
        id: 'control', label: '总控台', plugin: 'workbench-brand', kind: 'panel', surface: 'main',
        entry: 'plugins/workbench-brand/src/client/Stage.tsx',
        roots: ['plugins/workbench-brand/src/client/Stage.tsx'],
        registrations: [{ slot: 'main', key: 'no996.workbench' }, { slot: 'sidebar.panellist', id: 'no996.workbench' }],
      }),
      basePanel({
        id: 'legal', label: '合规审核', plugin: 'workbench-brand', kind: 'panel', surface: 'main',
        entry: 'plugins/workbench-brand/src/client/legal.tsx',
        roots: ['plugins/workbench-brand/src/client/legal.tsx'],
        registrations: [{ slot: 'main', key: 'no996.dept.legal-review' }],
      }),
      basePanel({
        id: 'no996-brand', label: '自定义侧栏', plugin: 'workbench-brand', kind: 'settings', surface: 'settings.section',
        entry: 'plugins/workbench-brand/src/client/settings.tsx',
        roots: ['plugins/workbench-brand/src/client/settings.tsx'],
        registrations: [{ slot: 'settings.section', id: 'no996-brand' }],
      }),
      basePanel({
        id: 'preview:p-one', label: '预览一', plugin: 'workbench-views', kind: 'preview', surface: 'preview',
        entry: 'src/features/super-workbench/SuperWorkbenchPreview.tsx',
        roots: ['src/features/super-workbench-pages/{previewGroup}'],
        previewGroup: 'operations',
        expectedPageIds: ['p-one'],
      }),
      basePanel({
        id: 'preview:p-two', label: '预览二', plugin: 'workbench-views', kind: 'preview', surface: 'preview',
        entry: 'src/features/super-workbench/SuperWorkbenchPreview.tsx',
        roots: ['src/features/super-workbench-pages/{previewGroup}'],
        previewGroup: 'operations',
        expectedPageIds: ['p-two'],
      }),
    ],
    ...overrides,
  }
}

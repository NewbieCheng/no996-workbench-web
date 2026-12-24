/**
 * Knowledge module refactor guards (D2).
 *
 * Offline model / SSR / behavior checks for the modules extracted out of the
 * knowledge client entry, onboarding, and conversation panel:
 *   - knowledge/model.ts           pure library/doc/sidebar models
 *   - knowledge/markdown-links.ts  relative link/image resolution
 *   - knowledge/onboarding-model.ts permission/plan/progress helpers
 *   - knowledge/panel-model.ts     conversation surface normalizers/selectors
 *   - knowledge/sidebar-runtime.ts pending feedback, intent bus, seen revs, waits
 *   - /knowledge/onboarding/views/* and /knowledge/panel-*.tsx via SSR
 *
 * No Host, network, credentials or real user data are used: fetch is stubbed
 * to fail loudly while every render runs on react-dom/server.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

import {
  buildDirOptions,
  buildSideProjectOptions,
  canReconfigureRoot,
  changeTypeLabel,
  changeTypeTone,
  clickableChangeRel,
  countFiles,
  derivePanelState,
  deriveSideState,
  editorModeOf,
  editorStateFromDoc,
  effectiveEditorView,
  explainRootError,
  filterSearchResultsByCategory,
  filterSidebarFiles,
  formatFullTime,
  formatTime,
  invalidSkillsOf,
  isoFromMtime,
  libKeyOf,
  mergeChangeLog,
  normalizeTemplateChildren,
  panelEmptyLibrary,
  panelOffline,
  panelReadOnly,
  pendingDraftsByProject,
  shortHash,
  skillHash,
  skillIsValid,
  skillSourceText,
  walkDirs,
  walkFiles,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/model.ts'
import {
  normalizeDocRelative,
  resolveLocalDocumentRel,
  resolveLocalImageUrl,
  resolveMentionRel,
  safeDecodeURI,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/markdown-links.ts'
import {
  STAGE_KEYS,
  STAGE_LABEL,
  STAGE_STEPS,
  baseName,
  defaultModeFor,
  deriveOnboardingViewStage,
  deriveProgressFail,
  fallbackMetaPermission,
  humanAction,
  inspectionReadOnly,
  isRestrictedPermission,
  isRootLocked,
  isStageKey,
  logTime,
  modeLabel,
  numText,
  permissionLabel,
  permissionTone,
  restrictedBanner,
  rootOf,
  welcomePermissionOf,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/onboarding-model.ts'
import {
  deriveComposerState,
  derivePanelTabState,
  deriveSummaryState,
  docsCountOf,
  filterLibrariesByName,
  isIndexing,
  isInitialized,
  isMissingRoot,
  isReadOnly,
  libraryChips,
  normalizeLibraries,
  normalizeLibrary,
  normalizeSelection,
  normalizeSourceItems,
  scanErrorOf,
  selectedLibraryOf,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/panel-model.ts'
import {
  clearSeenMemory,
  readSeen,
  recordPendingSplitFeedback,
  requestKnowledgeIntent,
  seenStorageKey,
  setSidebarService,
  sidebarRuntime,
  subscribeKnowledgeIntent,
  takePendingIntent,
  takePendingSplitFeedback,
  waitForSidebarSession,
  writeSeen,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/sidebar-runtime.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..', '..')

/* --------------------------- tree / pure models -------------------------- */

test('model: tree walking, counts, templates, keys, root errors and formatting', () => {
  const tree = [
    {
      type: 'dir', name: '04-业务项目', rel: '04-业务项目',
      children: [
        { type: 'file', name: 'a.md', rel: '04-业务项目/a.md' },
        {
          type: 'dir', name: '项目一', rel: '04-业务项目/项目一',
          children: [{ type: 'file', name: 'b.md', rel: '04-业务项目/项目一/b.md' }],
        },
      ],
    },
    null,
    { type: 'file', name: 'root.md', rel: 'root.md' },
  ]
  assert.deepEqual(walkFiles(tree).map((f) => f.rel), ['04-业务项目/a.md', '04-业务项目/项目一/b.md', 'root.md'])
  assert.deepEqual(walkDirs(tree).map((d) => d.rel), ['04-业务项目', '04-业务项目/项目一'])
  assert.equal(countFiles(tree[0]), 2)
  assert.equal(countFiles({ type: 'file' }), 1)
  assert.equal(countFiles({ type: 'dir' }), 0)
  assert.deepEqual(walkFiles(null), [])
  assert.deepEqual(walkDirs(undefined), [])

  assert.deepEqual(
    normalizeTemplateChildren([' 00-总控台 ', { name: ' 01-关于我 ' }, { name: '' }, '', 12, null]),
    ['00-总控台', '01-关于我'],
  )
  assert.deepEqual(normalizeTemplateChildren('not-array'), [])

  assert.equal(libKeyOf({ configured: true, root: 'D:/库', libraryId: 'lib-1' }), '1|D:/库|lib-1')
  assert.equal(libKeyOf(null), '0||')
  assert.equal(canReconfigureRoot(null), false)
  assert.equal(canReconfigureRoot({ settingsEditable: false, rootSource: 'settings' }), false)
  assert.equal(canReconfigureRoot({ settingsEditable: true, rootSource: 'config' }), true)
  assert.equal(canReconfigureRoot({ configured: true, rootSource: 'config' }), false)
  assert.equal(canReconfigureRoot({ configured: true, rootSource: 'env:workbench' }), false)
  assert.equal(canReconfigureRoot({ configured: true, rootSource: 'settings' }), true)
  assert.equal(canReconfigureRoot({ configured: true, rootSource: 'workbench' }), true)
  assert.equal(canReconfigureRoot({ configured: true, rootSource: 'unknown' }), false)
  assert.equal(canReconfigureRoot({ configured: false, rootSource: 'unknown' }), true)

  assert.equal(explainRootError(undefined), null)
  assert.equal(explainRootError('DATA_ROOT_UNCONFIGURED'), null)
  assert.match(explainRootError('DATA_ROOT_REQUIRED'), /绝对路径/)
  assert.match(explainRootError('DATA_ROOT_UNSAFE'), /不安全/)
  assert.match(explainRootError('ROOT_LOCKED'), /锁定/)
  assert.match(explainRootError('SOMETHING_NEW'), /SOMETHING_NEW/)

  assert.equal(formatTime(null), '—')
  assert.equal(formatTime('not-a-date'), 'not-a-date')
  assert.equal(formatFullTime(undefined), '—')
  assert.equal(formatFullTime('bad'), 'bad')
  assert.equal(shortHash(null), '—')
  assert.equal(shortHash('1234567890abcdef'), '1234567890abcdef')
  assert.equal(shortHash('1234567890abcdefXYZ'), '1234567890abcdef…')
  assert.equal(isoFromMtime(0), '1970-01-01T00:00:00.000Z')
  assert.equal(isoFromMtime('0'), null)
  assert.equal(isoFromMtime(NaN), null)

  assert.equal(changeTypeLabel('added'), '新增')
  assert.equal(changeTypeLabel('updated'), '更新')
  assert.equal(changeTypeLabel('removed'), '删除')
  assert.equal(changeTypeLabel('skill-updated'), '技能更新')
  assert.equal(changeTypeLabel('skill-removed'), '技能移除')
  assert.equal(changeTypeLabel(''), '变更')
  assert.equal(changeTypeLabel('custom'), 'custom')
  assert.equal(changeTypeTone('added'), 'added')
  assert.equal(changeTypeTone('removed'), 'removed')
  assert.equal(changeTypeTone('skill-removed'), 'removed')
  assert.equal(changeTypeTone('skill-updated'), 'updated')
  assert.equal(changeTypeTone('unknown'), 'updated')
})

test('model: change-log merge dedupes, sorts, caps display at 300 and keeps the raw map', () => {
  const map = new Map()
  assert.equal(mergeChangeLog(map, []), null)
  assert.equal(mergeChangeLog(map, null), null)
  assert.equal(mergeChangeLog(map, [null, {}, { type: 'added' }, { rel: 'x.md' }]), null)
  assert.equal(map.size, 0)

  const changes = [
    { revision: 2, type: 'updated', rel: 'b.md', at: '2026-01-02T00:00:00.000Z' },
    { revision: 3, type: 'added', rel: 'c.md', at: '2026-01-01T00:00:00.000Z' },
    { revision: 2, type: 'updated', rel: 'a.md', at: '2026-01-02T00:00:00.000Z' },
    { revision: 2, type: 'updated', rel: 'b.md', at: '2026-01-02T00:00:00.000Z' },
    { revision: 2, type: 'updated', rel: 'z.md', at: '2026-01-03T00:00:00.000Z' },
  ]
  const merged = mergeChangeLog(map, changes)
  assert.deepEqual(merged.map((c) => `${c.revision}:${c.rel}`), ['3:c.md', '2:z.md', '2:a.md', '2:b.md'])
  assert.equal(map.size, 4)
  assert.equal(mergeChangeLog(map, [changes[1]]), null, 'duplicate-only input does not emit a new list')

  const bigMap = new Map()
  const many = Array.from({ length: 305 }, (_, index) => ({
    revision: index + 1,
    type: 'updated',
    rel: `doc-${String(index).padStart(3, '0')}.md`,
    at: '2026-01-01T00:00:00.000Z',
  }))
  const capped = mergeChangeLog(bigMap, many)
  assert.equal(capped.length, 300)
  assert.equal(capped[0].revision, 305)
  assert.equal(capped.at(-1).revision, 6)
  assert.equal(bigMap.size, 305, 'raw dedupe map retains older entries outside the displayed cap')
})

test('model: editor state/mode, dir options and panel/sidebar derived state', () => {
  const normal = editorStateFromDoc({
    rel: '04-业务项目/a.md', content: '# A', hash: 'h1', editable: true, size: 42, mtimeMs: 0,
  }, 'fallback.md')
  assert.deepEqual(normal, {
    rel: '04-业务项目/a.md', content: '# A', saved: '# A', hash: 'h1', editable: true,
    dirty: false, loading: false, binary: false, tooLarge: false, conflict: false,
    size: 42, updatedAt: '1970-01-01T00:00:00.000Z',
  })
  assert.equal(editorStateFromDoc({}, 'fallback.md').rel, 'fallback.md')
  const binary = editorStateFromDoc({ rel: 'x.png', binary: true, content: 'raw', editable: true, size: 9 }, 'x.png')
  assert.equal(binary.content, '')
  assert.equal(binary.saved, '')
  assert.equal(binary.editable, false)
  assert.equal(binary.binary, true)
  const large = editorStateFromDoc({ rel: 'x.txt', tooLarge: true, content: 'raw', editable: true }, 'x.txt')
  assert.equal(large.tooLarge, true)
  assert.equal(large.content, '')
  assert.equal(large.editable, false)
  assert.equal(editorStateFromDoc({ rel: 'x.txt', editable: false }, 'x.txt').editable, false)

  assert.equal(editorModeOf({ loading: true, binary: true, tooLarge: true, editable: true }, true), 'loading')
  assert.equal(editorModeOf({ loading: false, binary: true, tooLarge: false, editable: true }, false), 'binary')
  assert.equal(editorModeOf({ loading: false, binary: false, tooLarge: true, editable: true }, false), 'too-large')
  assert.equal(editorModeOf({ loading: false, binary: false, tooLarge: false, editable: false }, true), 'unsupported')
  assert.equal(editorModeOf({ loading: false, binary: false, tooLarge: false, editable: true }, true), 'locked')
  assert.equal(editorModeOf({ loading: false, binary: false, tooLarge: false, editable: true }, false), 'editable')
  assert.equal(effectiveEditorView('editable', 'edit'), 'edit')
  assert.equal(effectiveEditorView('locked', 'edit'), 'read')
  assert.equal(effectiveEditorView('editable', 'read'), 'read')

  assert.deepEqual(
    buildDirOptions([{ rel: '01-关于我' }, { rel: '04-业务项目' }], '04-业务项目').map((o) => o.value),
    ['', '01-关于我', '04-业务项目'],
  )
  assert.deepEqual(buildDirOptions([{ rel: '01-关于我' }], '99-已移除').at(-1), { value: '99-已移除', label: '99-已移除' })
  assert.equal(buildDirOptions([], '').length, 1)

  assert.equal(derivePanelState(null, true), 'loading')
  assert.equal(derivePanelState(null, false), 'error')
  assert.equal(derivePanelState({ configured: false }, false), 'unconfigured')
  assert.equal(derivePanelState({ configured: true, initialized: false }, false), 'uninitialized')
  assert.equal(derivePanelState({ configured: true, initialized: true }, true), 'ready')
  assert.equal(panelOffline({ configured: true, initialized: true, missingRoot: true }), true)
  assert.equal(panelOffline({ configured: true, initialized: false, missingRoot: true }), false)
  assert.equal(panelReadOnly({ lockConflict: { pid: 1 } }), true)
  assert.equal(panelReadOnly({ readOnly: false }), false)
  assert.equal(panelEmptyLibrary({ configured: true, initialized: true, docsCount: 0 }, [{}]), true)
  assert.equal(panelEmptyLibrary({ configured: true, initialized: true, docsCount: 2 }, []), false)
  assert.equal(panelEmptyLibrary({ configured: true, initialized: true, docsCount: null }, []), true)
  assert.equal(panelEmptyLibrary({ configured: true, initialized: true }, [{}]), false)

  const projects = [{ id: 'p1', name: '项目一' }, { id: 'p2', name: '项目二' }]
  assert.deepEqual(buildSideProjectOptions(projects, null, null), [
    { value: '', label: '未绑定项目' },
    { value: 'p1', label: '项目一' },
    { value: 'p2', label: '项目二' },
  ])
  const missing = buildSideProjectOptions(projects, 'p9', { id: 'p9', name: '旧项目' })
  assert.deepEqual(missing.at(-1), { value: 'p9', label: '旧项目' })
  assert.deepEqual(buildSideProjectOptions(projects, 'p9', null).at(-1), { value: 'p9', label: '（绑定项目已不存在）' })
  assert.equal(buildSideProjectOptions(projects, 'p1', projects[0]).filter((o) => o.value === 'p1').length, 1)

  const files = [{ rel: '04-业务项目/Readme.md' }, { rel: '01-关于我/头像.png' }]
  assert.deepEqual(filterSidebarFiles(files, ' readme '), [{ rel: '04-业务项目/Readme.md' }])
  assert.deepEqual(filterSidebarFiles(files, '   '), files)

  const drafts = pendingDraftsByProject([
    { id: 'p1', name: '项目一', drafts: [{ rel: 'a.md', name: 'a.md' }] },
    { id: 'p2', name: '项目二' },
    { id: 'p3', name: '项目三', drafts: [{ rel: 'b.md' }] },
  ])
  assert.deepEqual(drafts, [
    { rel: 'a.md', name: 'a.md', projectId: 'p1', projectName: '项目一' },
    { rel: 'b.md', projectId: 'p3', projectName: '项目三' },
  ])
  assert.deepEqual(invalidSkillsOf([{ valid: false }, { status: 'invalid' }, { valid: true, status: 'ok' }]).length, 2)
  assert.equal(skillIsValid({}), true)
  assert.equal(skillIsValid({ valid: false }), false)
  assert.equal(skillIsValid({ status: 'invalid' }), false)
  assert.equal(skillHash({ hash: 'h', packageHash: 'p' }), 'h')
  assert.equal(skillHash({ packageHash: 'p' }), 'p')
  assert.equal(skillHash({}), '')
  assert.equal(skillSourceText({ source: '本地' }), '本地')
  assert.equal(skillSourceText({ source: { kind: 'local', rel: '技能/a' }, rel: '其他' }), '本地 · 技能/a')
  assert.equal(skillSourceText({ source: { kind: 'remote' } }), 'remote')
  assert.equal(skillSourceText({}), '本地')

  const allFiles = [{ rel: 'a.md' }, { rel: '技能/SKILL.md' }, { rel: 'old.md' }]
  assert.equal(clickableChangeRel({ type: 'added', rel: 'a.md' }, allFiles), 'a.md')
  assert.equal(clickableChangeRel({ type: 'updated', rel: 'missing.md' }, allFiles), null)
  assert.equal(clickableChangeRel({ type: 'skill-updated', rel: '技能' }, allFiles), '技能/SKILL.md')
  assert.equal(clickableChangeRel({ type: 'skill-updated', rel: '无技能' }, allFiles), null)
  assert.equal(clickableChangeRel({ type: 'removed', rel: 'old.md' }, allFiles), null)

  const results = [{ rel: '04-业务项目/a.md' }, { rel: '01-关于我/b.md' }]
  const classify = (rel) => (String(rel).startsWith('04-') ? 'corpus' : 'styles')
  assert.equal(filterSearchResultsByCategory(results, 'all', classify), results)
  assert.equal(filterSearchResultsByCategory(results, 'projects', classify), results)
  assert.equal(filterSearchResultsByCategory(results, 'recent', classify), results)
  assert.deepEqual(filterSearchResultsByCategory(results, 'corpus', classify), [results[0]])
})

/* ------------------------------ markdown links ---------------------------- */

test('markdown links: bounded relative resolution for images, documents and mentions', () => {
  assert.equal(safeDecodeURI('a%20b.png'), 'a b.png')
  assert.equal(safeDecodeURI('%E0%A4%A'), '%E0%A4%A')

  assert.equal(normalizeDocRelative('04-业务项目/通勤杯/README.md', './images/a.png?v=1#x'), '04-业务项目/通勤杯/images/a.png')
  assert.equal(normalizeDocRelative('a/b/c.md', '../档案/x.md'), 'a/档案/x.md')
  assert.equal(normalizeDocRelative('a/b.md', '../../x.md'), null)
  assert.equal(normalizeDocRelative('a/b/c.md', '../x.md'), 'a/x.md')
  assert.equal(normalizeDocRelative('a/b.md', '../../../x.md'), null)
  assert.equal(normalizeDocRelative('a/b.md', '/abs/x.md'), null)
  assert.equal(normalizeDocRelative('a/b.md', 'https://evil.example/x.md'), null)
  assert.equal(normalizeDocRelative('a/b.md', 'C:/x.md'), null)
  assert.equal(normalizeDocRelative('a/b.md', 'a%20b.md'), 'a/a b.md')
  assert.equal(normalizeDocRelative('a/b.md', 'sub\\deep.md'), 'a/sub/deep.md')
  assert.equal(normalizeDocRelative('a/b.md', ''), null)
  assert.equal(normalizeDocRelative('a/b.md', '#only'), null)
  assert.equal(normalizeDocRelative('a/b.md', '?q=1'), null)
  assert.equal(normalizeDocRelative('root.md', './x.md'), 'x.md')

  const requested = []
  const rawUrlOf = (rel) => { requested.push(rel); return `https://local/raw/${rel}` }
  assert.equal(resolveLocalImageUrl('a/b.md', 'images/pic.png', rawUrlOf), 'https://local/raw/a/images/pic.png')
  assert.equal(resolveLocalImageUrl('a/b.md', 'doc.md', rawUrlOf), undefined)
  assert.equal(resolveLocalImageUrl('a/b.md', '../../out.png', rawUrlOf), undefined)
  assert.deepEqual(requested, ['a/images/pic.png'])
  assert.equal(resolveLocalImageUrl('a/b.md', 'pic.png', () => ''), undefined)

  assert.equal(resolveLocalDocumentRel('a/b.md', 'c.md'), 'a/c.md')
  assert.equal(resolveLocalDocumentRel('a/b.md', '#heading'), null)
  assert.equal(resolveLocalDocumentRel('a/b.md', '../out.md'), 'out.md')
  assert.equal(resolveLocalDocumentRel('root.md', '../out.md'), null)
  assert.equal(resolveLocalDocumentRel('a/b.md', 'c.png'), null)
  assert.equal(resolveLocalDocumentRel('a/b.md', 'NOTE.MD'), 'a/NOTE.MD')
  assert.equal(resolveLocalDocumentRel('a/b.md', 'c.txt?raw=1'), 'a/c.txt')

  assert.equal(resolveMentionRel('a/b.md', ' note.md '), 'a/note.md')
  assert.equal(resolveMentionRel('a/b.md', 'with space.md'), null)
  assert.equal(resolveMentionRel('a/b.md', 'x.png'), null)
  assert.equal(resolveMentionRel('a/b.md', '../../out.md'), null)
  assert.equal(resolveMentionRel('a/b.md', 'note.md', new Set(['a/note.md'])), 'a/note.md')
  assert.equal(resolveMentionRel('a/b.md', 'note.md', new Set(['a/other.md'])), null)
  assert.equal(resolveMentionRel('a/b.md', 42), null)
})

/* --------------------------- onboarding pure model ------------------------ */

test('onboarding model: permissions, roots, fallbacks and labels', () => {
  assert.equal(permissionLabel('readwrite'), '可读写')
  assert.equal(permissionLabel('weird'), 'weird')
  assert.equal(permissionLabel(''), '未知')
  assert.equal(permissionTone('readwrite'), 'ok')
  assert.equal(permissionTone('readonly'), 'warn')
  assert.equal(permissionTone('locked'), 'warn')
  assert.equal(permissionTone('denied'), 'danger')
  assert.equal(permissionTone('missing'), 'neutral')
  assert.equal(isRestrictedPermission('readonly'), true)
  assert.equal(isRestrictedPermission('locked'), true)
  assert.equal(isRestrictedPermission('denied'), true)
  assert.equal(isRestrictedPermission('readwrite'), false)
  assert.equal(isRestrictedPermission('missing'), false)

  assert.equal(rootOf(null), '')
  assert.equal(rootOf({ root: '  D:/库  ' }), 'D:/库')
  assert.equal(rootOf({ dataRoot: 'D:/数据' }), 'D:/数据')
  assert.equal(rootOf({ libraryRoot: 'D:/旧' }), 'D:/旧')
  assert.equal(rootOf({ library: { root: 'D:/嵌套' } }), 'D:/嵌套')
  assert.equal(rootOf({ root: '   ', library: { root: 'D:/嵌套' } }), 'D:/嵌套')

  assert.equal(baseName('D:/知识库/超级AI助理/'), '超级AI助理')
  assert.equal(baseName('D:\\知识库\\资料'), '资料')
  assert.equal(baseName('C:\\'), 'C:')
  assert.equal(baseName(''), '')
  assert.equal(isRootLocked(null), false)
  assert.equal(isRootLocked({ rootLocked: true }), true)
  assert.equal(isRootLocked({ settingsEditable: false }), true)
  assert.equal(isRootLocked({ rootSource: 'config' }), true)
  assert.equal(isRootLocked({ rootSource: 'env:foo' }), true)
  assert.equal(isRootLocked({ rootSource: 'settings' }), false)

  assert.deepEqual(fallbackMetaPermission({ permission: 'readonly', permissionSummary: '只读说明' }), {
    label: '只读', tone: 'warn', summary: '只读说明',
  })
  assert.deepEqual(fallbackMetaPermission({ lockConflict: true }), { label: '已锁定', tone: 'warn', summary: '' })
  assert.deepEqual(fallbackMetaPermission({ readOnly: true }), { label: '只读', tone: 'warn', summary: '' })
  assert.deepEqual(fallbackMetaPermission({ readOnly: false }), { label: '可读写', tone: 'ok', summary: '' })
  assert.deepEqual(fallbackMetaPermission({ mode: 'readonly' }), { label: '只读', tone: 'warn', summary: '' })
  assert.deepEqual(fallbackMetaPermission({ permissionSummary: '有说明' }), { label: '权限受限', tone: 'warn', summary: '有说明' })
  assert.deepEqual(fallbackMetaPermission({}), { label: '状态未知', tone: 'neutral', summary: '' })
  assert.deepEqual(welcomePermissionOf('', { permission: 'denied' }), { label: '未选择位置', tone: 'neutral', summary: '' })
  assert.deepEqual(welcomePermissionOf('D:/库', { permission: 'readwrite' }), { label: '可读写', tone: 'ok', summary: '' })

  assert.equal(modeLabel('index'), '保留原有结构')
  assert.equal(modeLabel('standard'), '标准知识库')
  assert.equal(modeLabel('other'), '标准知识库')
  assert.equal(numText(12), '12')
  assert.equal(numText(Infinity), '—')
  assert.equal(numText('3'), '—')
  assert.equal(logTime(''), '')
  assert.equal(logTime('not-a-date'), '')
  assert.match(logTime('2026-12-23T13:37:04+08:00'), /^\d{2}:\d{2}:\d{2}$/)
  assert.equal(humanAction(' 请重试 '), '请重试')
  assert.equal(humanAction('please retry'), 'please retry')
  assert.equal(humanAction('retry'), undefined)
  assert.equal(humanAction('   '), undefined)
  assert.equal(humanAction(42), undefined)
  assert.match(restrictedBanner('readonly'), /只读/)
  assert.match(restrictedBanner('locked'), /占用/)
  assert.match(restrictedBanner('denied'), /无权/)
  assert.match(restrictedBanner('unknown'), /无法写入/)
  assert.equal(inspectionReadOnly({ permission: 'readonly' }), true)
  assert.equal(inspectionReadOnly({ permission: 'readwrite' }), false)
  assert.equal(inspectionReadOnly(null), false)
})

test('onboarding model: default init mode, stage tables and view/failure derivation', () => {
  assert.equal(defaultModeFor({}, true), 'index')
  assert.equal(defaultModeFor({ recommendedMode: 'index' }, false), 'index')
  assert.equal(defaultModeFor({ recommendedMode: 'readonly' }, false), 'index')
  assert.equal(defaultModeFor({ recommendedMode: 'standard' }, false), 'standard')
  assert.equal(defaultModeFor({ recommendedMode: 'attach' }, false), 'standard')
  assert.equal(defaultModeFor({ recommendedMode: 'copy' }, false), 'standard')
  assert.equal(defaultModeFor({ plan: { mode: 'index' } }, false), 'index')
  assert.equal(defaultModeFor({ recommendedMode: 'unknown', plan: { mode: 'index' } }, false), 'index')
  assert.equal(defaultModeFor({}, false), 'standard')

  assert.deepEqual(STAGE_KEYS, ['permission', 'config', 'index', 'verify'])
  assert.equal(STAGE_LABEL.permission, '检查权限')
  assert.equal(STAGE_LABEL.done, '完成')
  assert.deepEqual(STAGE_STEPS.map((s) => s.key), ['permission', 'config', 'index', 'verify'])
  assert.equal(isStageKey('index'), true)
  assert.equal(isStageKey('done'), false)
  assert.equal(isStageKey(null), false)

  assert.equal(deriveOnboardingViewStage('welcome', 'scanning', null), 'welcome')
  assert.equal(deriveOnboardingViewStage('inspect', 'scanning', null), 'scanning')
  assert.equal(deriveOnboardingViewStage('inspect', 'choose', null), 'choose')
  assert.equal(deriveOnboardingViewStage('inspect', 'restricted', null), 'choose')
  assert.equal(deriveOnboardingViewStage('confirm', 'choose', null), 'confirm')
  assert.equal(deriveOnboardingViewStage('progress', 'choose', null), 'progress')
  assert.equal(deriveOnboardingViewStage('progress', 'choose', { message: '失败' }), 'error')
  assert.equal(deriveOnboardingViewStage('done', 'choose', null), 'done')

  assert.equal(deriveProgressFail('done', { state: 'error' }, 'poll', 'run'), null)
  assert.deepEqual(
    deriveProgressFail('progress', { state: 'error', error: { message: '磁盘不可写', action: ' 请更换目录 ' } }, 'poll', 'run'),
    { message: '磁盘不可写', action: '请更换目录' },
  )
  assert.deepEqual(
    deriveProgressFail('progress', { state: 'error', error: { action: 'retry' } }, null, null),
    { message: '任务执行失败，请重试。', action: undefined },
  )
  assert.deepEqual(deriveProgressFail('progress', { state: 'running' }, '轮询失败', '启动失败'), { message: '轮询失败' })
  assert.deepEqual(deriveProgressFail('progress', null, null, '启动失败'), { message: '启动失败' })
  assert.equal(deriveProgressFail('progress', { state: 'running' }, null, null), null)
})

/* ------------------------------ panel models ------------------------------ */

test('panel model: normalizers, selectors, chips and source items', () => {
  assert.equal(normalizeLibrary(null), null)
  assert.equal(normalizeLibrary({ id: '' }), null)
  assert.equal(normalizeLibrary({ id: 3 }), null)
  assert.deepEqual(normalizeLibrary({ id: 'lib-1' }), {
    id: 'lib-1', name: '未命名知识库', root: undefined, mode: undefined, structure: undefined, active: false, status: null,
  })
  const full = normalizeLibrary({
    id: 'lib-2', name: ' 业务库 ', root: 'D:/库', mode: 'readwrite', structure: 'standard', active: true,
    status: { initialized: true, docsCount: 12, readOnly: false, missingRoot: false, indexing: null, lastScanError: 'err' },
  })
  assert.equal(full.name, '业务库')
  assert.equal(full.active, true)
  assert.equal(full.status.docsCount, 12)
  assert.equal(normalizeLibrary({ id: 'x', status: 'bad' }).status, null)

  const libs = normalizeLibraries([
    { id: 'a', name: 'A' }, { id: 'a', name: '重复' }, { id: 'b', name: 'B' }, null, { id: 7 },
  ])
  assert.deepEqual(libs.map((l) => `${l.id}:${l.name}`), ['a:A', 'b:B'])
  assert.deepEqual(normalizeLibraries('bad'), [])

  const sel = normalizeSelection({
    sessionId: 's-1', enabled: true, libraryId: 'a',
    libraries: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
  })
  assert.equal(sel.enabled, true)
  assert.equal(sel.libraryId, 'a')
  assert.equal(sel.library.name, 'A')
  assert.equal(sel.libraries.length, 2)
  const fallback = normalizeSelection({ enabled: 'yes', libraryId: 'b' }, libs)
  assert.equal(fallback.enabled, false)
  assert.equal(fallback.library.id, 'b')
  assert.equal(fallback.libraries, libs)
  const explicit = normalizeSelection({ library: { id: 'z', name: 'Z' } }, libs)
  assert.equal(explicit.library.id, 'z')
  assert.equal(explicit.libraryId, 'z')
  assert.equal(normalizeSelection(null).library, null)
  assert.equal(normalizeSelection(null).libraryId, null)
  assert.equal(selectedLibraryOf(sel).name, 'A')
  assert.equal(selectedLibraryOf(null), null)
  assert.equal(selectedLibraryOf(normalizeSelection({ enabled: true, libraryId: 'gone' }, libs)), null)

  assert.equal(isInitialized(null), false)
  assert.equal(isInitialized({ id: 'a', name: 'A', status: null }), true)
  assert.equal(isInitialized({ id: 'a', name: 'A', status: {} }), true)
  assert.equal(isInitialized({ id: 'a', name: 'A', status: { initialized: false } }), false)
  assert.equal(isReadOnly({ id: 'a', name: 'A', mode: 'readonly' }), true)
  assert.equal(isReadOnly({ id: 'a', name: 'A', status: { readOnly: true } }), true)
  assert.equal(isReadOnly({ id: 'a', name: 'A', mode: 'readwrite', status: {} }), false)
  assert.equal(isIndexing({ id: 'a', name: 'A', status: { indexing: { done: 1 } } }), true)
  assert.equal(isMissingRoot({ id: 'a', name: 'A', status: { missingRoot: true } }), true)
  assert.equal(scanErrorOf({ id: 'a', name: 'A', status: { lastScanError: ' 权限不足 ' } }), '权限不足')
  assert.equal(scanErrorOf({ id: 'a', name: 'A', status: { lastScanError: '  ' } }), '')
  assert.equal(docsCountOf({ id: 'a', name: 'A', status: { docsCount: 3.9 } }), 3)
  assert.equal(docsCountOf({ id: 'a', name: 'A', status: { docsCount: -2 } }), 0)
  assert.equal(docsCountOf({ id: 'a', name: 'A', status: { docsCount: '3' } }), null)

  assert.deepEqual(libraryChips({ id: 'a', name: 'A' }), [])
  const chipSource = {
    id: 'a', name: 'A', mode: 'readonly',
    status: { initialized: false, indexing: true, missingRoot: true, lastScanError: 'boom' },
  }
  assert.deepEqual(libraryChips(chipSource).map((c) => `${c.key}:${c.tone}`), [
    'indexing:accent', 'uninitialized:warn', 'readonly:warn', 'missing:danger', 'scan-error:danger',
  ])
  assert.deepEqual(libraryChips(chipSource).at(-1).title, 'boom')

  const sources = normalizeSourceItems([
    { id: 's1', rel: '04-业务项目/事实.md', title: '  ', excerpt: '  摘录  ', libraryId: 'lib-1', libraryName: ' 产品库 ', hash: 'h1' },
    { rel: '01-关于我/定位.md', title: '定位' },
    { id: 's3', title: '只有标题', excerpt: 5 },
    null,
    'bad',
  ])
  assert.deepEqual(sources, [
    { id: 's1', rel: '04-业务项目/事实.md', title: '事实.md', libraryId: 'lib-1', libraryName: '产品库', hash: 'h1', excerpt: '摘录' },
    { id: undefined, rel: '01-关于我/定位.md', title: '定位', libraryId: undefined, libraryName: undefined, hash: undefined, excerpt: '' },
    { id: 's3', rel: undefined, title: '只有标题', libraryId: undefined, libraryName: undefined, hash: undefined, excerpt: '' },
  ])
  assert.deepEqual(normalizeSourceItems(null), [])

  const named = [
    { id: 'a', name: 'Product Docs' }, { id: 'b', name: '写作风格' }, { id: 'search', name: 'Other' },
  ]
  assert.deepEqual(filterLibrariesByName(named, ' product ').map((l) => l.id), ['a'])
  assert.equal(filterLibrariesByName(named, ''), named)
  assert.deepEqual(filterLibrariesByName(named, 'search').map((l) => l.id), [], 'id string is not searched')
})

test('panel model: tab/composer/summary state derivation', () => {
  const libReady = { id: 'a', name: 'A', status: { initialized: true } }
  const libUninit = { id: 'b', name: 'B', status: { initialized: false } }
  const selectionOff = { enabled: false, libraryId: null, library: null, libraries: [libReady] }
  const selectionOn = { enabled: true, libraryId: 'a', library: libReady, libraries: [libReady] }

  assert.equal(derivePanelTabState({ sid: '', loading: true, selection: null, loadError: null, libraries: [], enabled: false }), 'no-session')
  assert.equal(derivePanelTabState({ sid: 's', loading: true, selection: null, loadError: null, libraries: [], enabled: false }), 'loading')
  assert.equal(derivePanelTabState({ sid: 's', loading: false, selection: null, loadError: 'x', libraries: [], enabled: false }), 'error')
  assert.equal(derivePanelTabState({ sid: 's', loading: false, selection: selectionOff, loadError: null, libraries: [libReady], enabled: false }), 'disabled')
  assert.equal(derivePanelTabState({ sid: 's', loading: false, selection: selectionOn, loadError: null, libraries: [libReady], enabled: true }), 'enabled')
  assert.equal(derivePanelTabState({ sid: 's', loading: false, selection: selectionOff, loadError: null, libraries: [], enabled: false }), 'empty')

  assert.equal(deriveComposerState({ sid: 's', loadError: 'boom', selection: selectionOn, meta: null }), 'error')
  assert.equal(deriveComposerState({ sid: '', loadError: null, selection: null, meta: null }), 'off')
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: null, meta: null }), 'off')
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionOn, meta: null }), 'on')
  assert.equal(
    deriveComposerState({ sid: 's', loadError: null, selection: { ...selectionOn, library: null, libraryId: 'b', libraries: [libUninit] }, meta: null }),
    'unconfigured',
  )
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionOff, meta: { configured: true, initialized: true } }), 'off')
  const selectionEmpty = { enabled: false, libraryId: null, library: null, libraries: [] }
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionEmpty, meta: { configured: true, initialized: false } }), 'unconfigured')
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionEmpty, meta: { configured: true, initialized: true } }), 'off')
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionOff, meta: { configured: false, initialized: true } }), 'unconfigured')
  assert.equal(deriveComposerState({ sid: 's', loadError: null, selection: selectionEmpty, meta: { configured: false, initialized: true } }), 'unconfigured')
  assert.equal(
    deriveComposerState({ sid: 's', loadError: null, selection: { enabled: false, libraryId: null, library: null, libraries: [libUninit] }, meta: null }),
    'unconfigured',
  )

  assert.equal(deriveSummaryState({ sid: '', loading: false, selection: null, loadError: null, enabled: false }), 'no-session')
  assert.equal(deriveSummaryState({ sid: 's', loading: true, selection: null, loadError: null, enabled: false }), 'loading')
  assert.equal(deriveSummaryState({ sid: 's', loading: false, selection: null, loadError: 'x', enabled: false }), 'error')
  assert.equal(deriveSummaryState({ sid: 's', loading: false, selection: selectionOn, loadError: null, enabled: true }), 'enabled')
  assert.equal(deriveSummaryState({ sid: 's', loading: false, selection: selectionOff, loadError: null, enabled: false }), 'disabled')
  assert.equal(deriveSummaryState({ sid: 's', loading: false, selection: null, loadError: null, enabled: false }), 'disabled')
})

test('sidebar derived state covers session, meta, binding and project branches', () => {
  const base = { sid: 's', failed: null, meta: { configured: true, initialized: true }, bindingError: null, bindingRes: { binding: {} }, boundProjectId: null, boundProject: null }
  assert.equal(deriveSideState({ ...base, sid: '' }), 'no-session')
  assert.equal(deriveSideState({ ...base, failed: 'x', meta: null }), 'error')
  assert.equal(deriveSideState({ ...base, meta: null }), 'loading')
  assert.equal(deriveSideState({ ...base, meta: { configured: false, initialized: true } }), 'uninitialized')
  assert.equal(deriveSideState({ ...base, meta: { configured: true, initialized: false } }), 'uninitialized')
  assert.equal(deriveSideState({ ...base, meta: { configured: true, initialized: true, missingRoot: true } }), 'offline')
  assert.equal(deriveSideState({ ...base, bindingRes: null, bindingError: 'bad' }), 'binding-error')
  assert.equal(deriveSideState({ ...base, bindingRes: null }), 'loading')
  assert.equal(deriveSideState({ ...base, boundProjectId: 'p1', boundProject: null }), 'project-missing')
  assert.equal(deriveSideState({ ...base, boundProjectId: 'p1', boundProject: { id: 'p1' } }), 'bound')
  assert.equal(deriveSideState(base), 'unbound')
})

/* ---------------------------- sidebar runtime ----------------------------- */

test('sidebar runtime: pending split feedback expires after 5s and is consumed once', () => {
  recordPendingSplitFeedback('请先新建或选择一个会话，再使用分屏阅读', 1000)
  assert.equal(takePendingSplitFeedback(6000), '请先新建或选择一个会话，再使用分屏阅读')
  assert.equal(takePendingSplitFeedback(6000), null, 'consumed after first take')
  recordPendingSplitFeedback('过期消息', 1000)
  assert.equal(takePendingSplitFeedback(6001), null)
  assert.equal(takePendingSplitFeedback(1001), null)
})

test('sidebar runtime: seen revisions use localStorage when available and fall back to memory', () => {
  const key = seenStorageKey('session-1', '1|D:/库|lib-1')
  assert.equal(key, 'no996:knowledge:seen:session-1:1|D:/库|lib-1')

  clearSeenMemory()
  assert.equal(readSeen('missing-key'), null)
  writeSeen('memory-key', 4)
  assert.equal(readSeen('memory-key'), 4)

  const store = new Map()
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)) },
    },
  }
  try {
    writeSeen('stored-key', 7)
    assert.equal(store.get('stored-key'), '7')
    assert.equal(readSeen('stored-key'), 7)
    store.set('invalid-key', 'not-a-number')
    assert.equal(readSeen('invalid-key'), null)
    store.set('valid-string', '12')
    assert.equal(readSeen('valid-string'), 12)
  } finally {
    delete globalThis.window
  }

  clearSeenMemory()
  globalThis.window = {
    get localStorage() { throw new Error('storage blocked') },
  }
  try {
    writeSeen('blocked-key', 9)
    assert.equal(readSeen('blocked-key'), 9, 'memory fallback survives a blocked storage getter')
  } finally {
    delete globalThis.window
    clearSeenMemory()
  }
})

test('sidebar runtime: intent bus notifies subscribers and consumes pending intent once', () => {
  const seen = []
  const off = subscribeKnowledgeIntent(() => seen.push('listener'))
  try {
    requestKnowledgeIntent({ tab: 'library', projectId: 'p1' })
    assert.deepEqual(seen, ['listener'])
    const intent = takePendingIntent()
    assert.equal(intent.tab, 'library')
    assert.equal(intent.projectId, 'p1')
    assert.equal(typeof intent.at, 'number')
    assert.equal(takePendingIntent(), null)

    requestKnowledgeIntent()
    assert.deepEqual(seen, ['listener', 'listener'])
    const empty = takePendingIntent()
    assert.equal(typeof empty.at, 'number')
    assert.equal(empty.tab, undefined)
  } finally {
    off()
  }
  requestKnowledgeIntent({ tab: 'recent' })
  assert.equal(takePendingIntent().tab, 'recent')
  assert.deepEqual(seen, ['listener', 'listener'], 'unsubscribe stops notifications')
})

test('sidebar runtime: service presence listeners and mounted-session wait', async () => {
  let notified = 0
  const listener = () => { notified += 1 }
  sidebarRuntime.listeners.add(listener)
  const fakeService = { openContent: () => {} }
  try {
    setSidebarService(fakeService)
    assert.equal(sidebarRuntime.service, fakeService)
    assert.equal(notified, 1)
  } finally {
    sidebarRuntime.listeners.delete(listener)
    setSidebarService(null)
  }
  assert.equal(sidebarRuntime.service, null)

  const immediate = { mounted: { getSnapshot: () => true } }
  assert.equal(await waitForSidebarSession(immediate), true)
  assert.equal(sidebarRuntime.pending.size, 0)

  let mounted = false
  let unsubscribeCalled = false
  const subscribers = []
  const deferred = {
    mounted: {
      getSnapshot: () => mounted,
      subscribe: (fn) => {
        subscribers.push(fn)
        return () => { unsubscribeCalled = true }
      },
    },
  }
  const pending = waitForSidebarSession(deferred)
  assert.equal(sidebarRuntime.pending.size, 1)
  mounted = true
  for (const fn of subscribers) fn()
  assert.equal(await pending, true)
  assert.equal(unsubscribeCalled, true)
  assert.equal(sidebarRuntime.pending.size, 0)
})

/* --------------------------------- SSR UI -------------------------------- */

const requireFromRepo = createRequire(join(repoRoot, 'package.json'))
const React = requireFromRepo('react')
const { renderToStaticMarkup } = requireFromRepo('react-dom/server')

// The official browser primitives are bundled for the DSH module loader (their
// package root is the empty Host row, and their source pulls browser-only
// dependencies not installed in this repo). For Node SSR of our own components
// and the real shared workbench-ui layer, provide the small Chrome-free subset
// those components import. Real Markdown/rightbar integration stays covered by
// the source/bundle contract tests (knowledge-ui / knowledge-reader-split).
const iconNames = [
  'IconBrowseOutlineRegular',
  'IconCheckOutlineRegular',
  'IconChevronDownOutlineRegular',
  'IconChevronLeftOutlineRegular',
  'IconChevronRightOutlineRegular',
  'IconClockOutlineRegular',
  'IconCloseOutlineRegular',
  'IconCompareSplitOutlineRegular',
  'IconCopyOutlineRegular',
  'IconEditOutlineRegular',
  'IconEllipsisOutlineRegular',
  'IconEyeOutlineRegular',
  'IconFolderCloseRegular',
  'IconFolderOpenRegular',
  'IconGoalOutlineRegular',
  'IconInfoOutlineRegular',
  'IconLayersOutlineRegular',
  'IconListPenOutlineRegular',
  'IconPlusOutlineRegular',
  'IconRefreshOutlineRegular',
  'IconSearchOutlineRegular',
  'IconSettingsOutlineRegular',
  'IconSkillOutlineRegular',
  'IconTrashOutlineRegular',
  'IconWarningOutlineRegular',
]
const primitivesShimSource = [
  "import * as React from 'react'",
  'const h = React.createElement',
  'const icon = (name) => function IconShim(props) { return h(\'span\', { \'data-ssr-icon\': name, className: props && props.className, \'aria-hidden\': true }) }',
  ...iconNames.map((name) => `export const ${name} = icon(${JSON.stringify(name)})`),
  "export function Checkbox(props) { return h('input', { type: 'checkbox', checked: Boolean(props && props.checked), readOnly: true, disabled: Boolean(props && props.disabled), 'aria-label': props && props.label }) }",
  "export function Switch(props) { return h('button', { type: 'button', role: 'switch', 'aria-checked': Boolean(props && props.checked), 'aria-label': props && props.label, disabled: Boolean(props && props.disabled), 'data-stub-switch': '1' }) }",
  "export function Tooltip(props) { return h(React.Fragment, null, props && props.children) }",
  "export function Modal(props) { return props && props.open === false ? null : h('div', { 'data-ssr-modal': true }, props && props.children) }",
  "export function MarkdownDelegateProvider(props) { return h(React.Fragment, null, props && props.children) }",
  "export function MarkdownText(props) { return h('div', { 'data-ssr-markdown': true }, String(props && props.text || '')) }",
  'export function fileSizeText(value) { return typeof value === "number" ? `${value} B` : "" }',
  'export async function writeClipboard() { return false }',
].join('\n')

const primitivesSsrShim = {
  name: 'official-primitives-ssr-shim',
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({
      path: 'primitives',
      namespace: 'dsh-ssr-primitives',
    }))
    pluginBuild.onLoad({ filter: /.*/, namespace: 'dsh-ssr-primitives' }, () => ({
      contents: primitivesShimSource,
      loader: 'js',
    }))
  },
}

const uiBundle = await build({
  stdin: {
    contents: [
      "export { KnowledgeOnboarding } from './onboarding.tsx'",
      "export { KnowledgePanelTab, KnowledgeComposerButton, KnowledgeSummary, KnowledgeSourcesTail } from './panel.tsx'",
    ].join('\n'),
    resolveDir: join(repoRoot, 'plugins', 'workbench-knowledge', 'src', 'client'),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/server'],
  plugins: [primitivesSsrShim],
  loader: { '.css': 'text' },
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'silent',
})
const uiModule = { exports: {} }
new Function('require', 'module', 'exports', uiBundle.outputFiles[0].text)(
  (specifier) => requireFromRepo(specifier),
  uiModule,
  uiModule.exports,
)
const {
  KnowledgeOnboarding,
  KnowledgePanelTab,
  KnowledgeComposerButton,
  KnowledgeSummary,
  KnowledgeSourcesTail,
} = uiModule.exports

function ssrOffline(element, run) {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (...args) => { calls.push(args); throw new Error('SSR must not fetch') }
  try {
    const result = run()
    return { result, calls }
  } finally {
    globalThis.fetch = originalFetch
  }
}

test('SSR: onboarding welcome/choose renders real hooks without fetching', () => {
  const welcome = renderToStaticMarkup(React.createElement(KnowledgeOnboarding, {
    meta: { configured: false, initialized: false, root: '', permissionSummary: '' },
  }))
  assert.match(welcome, /data-nkb-onboarding="welcome"/)
  assert.match(welcome, /data-nkb-ob-welcome/)
  assert.match(welcome, /欢迎使用知识库/)
  assert.match(welcome, /data-nkb-action="setup-root"/)
  assert.match(welcome, /选择文件夹作为知识库/)
  assert.match(welcome, /data-nkb-connect-root/)
  assert.match(welcome, /data-nkb-change-root/)
  assert.match(welcome, /尚未设置知识库位置/)
  assert.equal(welcome.includes('data-nkb-root-input'), false)

  const { result: choose, calls } = ssrOffline(null, () => renderToStaticMarkup(React.createElement(KnowledgeOnboarding, {
    meta: { configured: false, initialized: false, root: '', permissionSummary: '' },
    initialIntent: 'init',
    pickDirectory: async () => null,
  })))
  assert.match(choose, /data-nkb-onboarding="choose"/)
  assert.match(choose, /data-nkb-ob-stage="choose"/)
  assert.match(choose, /data-nkb-ob-choose/)
  assert.match(choose, /选择知识库位置/)
  assert.match(choose, /data-nkb-root-input/)
  assert.match(choose, /data-nkb-pick-dir/)
  assert.match(choose, /data-nkb-preview-btn/)
  assert.match(choose, /检查并继续/)
  assert.equal(choose.includes('data-nkb-confirm-btn'), false)
  assert.equal(calls.length, 0, 'onboarding SSR performs no Host request')

  const connect = renderToStaticMarkup(React.createElement(KnowledgeOnboarding, {
    meta: { configured: true, initialized: false, root: 'D:/库' },
    initialIntent: 'connect',
  }))
  assert.match(connect, /连接已有知识库/)
  assert.equal(connect.includes('data-nkb-pick-dir'), false, 'without picker the manual input flow is used')
})

test('SSR: conversation panel exports render honest session/loading states without fetching', () => {
  const { result: tabHtml, calls } = ssrOffline(null, () => renderToStaticMarkup(React.createElement(KnowledgePanelTab, {})))
  assert.equal(calls.length, 0)
  assert.match(tabHtml, /data-nkb-panel=""/)
  assert.match(tabHtml, /data-nkb-panel-tab=""/)
  assert.match(tabHtml, /data-nkb-panel-state="no-session"/)
  assert.match(tabHtml, /data-nkb-panel-ready="false"/)
  assert.match(tabHtml, /当前没有会话/)
  assert.match(tabHtml, /data-nkb-panel-add=""/)
  assert.match(tabHtml, /data-nkb-panel-connect=""/)
  assert.match(tabHtml, /data-nkb-panel-manage=""/)
  assert.match(tabHtml, /添加知识库/)
  assert.match(tabHtml, /连接已有知识库/)
  assert.match(tabHtml, /管理知识库/)
  assert.match(tabHtml, /data-nkb-panel-loading/, 'initial loading state renders alongside the no-session notice')

  const tabLoading = renderToStaticMarkup(React.createElement(KnowledgePanelTab, { sessionId: 's-1' }))
  assert.match(tabLoading, /data-nkb-panel-state="loading"/)
  assert.match(tabLoading, /data-nkb-panel-loading/)
  assert.match(tabLoading, /正在读取知识库列表/)
  assert.equal(tabLoading.includes('data-nkb-panel-no-session'), false)

  const { result: composerHtml, calls: composerCalls } = ssrOffline(null, () => renderToStaticMarkup(React.createElement(KnowledgeComposerButton, {})))
  assert.equal(composerCalls.length, 0)
  assert.match(composerHtml, /data-nkb-composer-button/)
  assert.match(composerHtml, /data-nkb-composer-state="off"/)
  assert.match(composerHtml, /data-nkb-composer-session=""/)
  assert.match(composerHtml, /aria-label="知识库：未启用"/)
  assert.match(composerHtml, /disabled=""/)
  assert.equal(composerHtml.includes('data-nkb-panel=""'), false, 'closed fallback drawer is not rendered')

  const composerWithSession = renderToStaticMarkup(React.createElement(KnowledgeComposerButton, { sessionId: 's-1' }))
  assert.match(composerWithSession, /data-nkb-composer-session="s-1"/)
  assert.match(composerWithSession, /data-nkb-composer-state="off"/)

  const summaryNoSession = renderToStaticMarkup(React.createElement(KnowledgeSummary, {}))
  assert.match(summaryNoSession, /data-nkb-summary=""/)
  assert.match(summaryNoSession, /data-nkb-summary-state="no-session"/)
  assert.match(summaryNoSession, /data-nkb-side-session=""/)
  assert.match(summaryNoSession, /请先选择会话，再启用知识库/)
  assert.equal(summaryNoSession.includes('data-nkb-ksum-loading'), false)

  const summaryLoading = renderToStaticMarkup(React.createElement(KnowledgeSummary, { sessionId: 's-1' }))
  assert.match(summaryLoading, /data-nkb-summary-state="loading"/)
  assert.match(summaryLoading, /data-nkb-ksum-loading/)
  assert.match(summaryLoading, /正在读取知识库状态/)

  const sourcesIdle = renderToStaticMarkup(React.createElement(KnowledgeSourcesTail, {}))
  assert.equal(sourcesIdle, '')
  const sourcesWithTurn = renderToStaticMarkup(React.createElement(KnowledgeSourcesTail, { sessionId: 's-1', turn: { turn: 2 } }))
  assert.equal(sourcesWithTurn, '', 'unloaded turn sources stay invisible')
})

test('built client carries the split onboarding/panel module code', async () => {
  const built = await readFile(join(repoRoot, 'plugins', 'workbench-knowledge', 'lib', 'client.js'), 'utf8')
  for (const marker of [
    'data-nkb-ob-welcome',
    'data-nkb-ob-choose',
    'data-nkb-ob-progress',
    'data-nkb-panel-tab',
    'data-nkb-panel-add',
    'data-nkb-composer-button',
    'data-nkb-summary',
    'data-nkb-sources',
  ]) {
    assert.ok(built.includes(marker), `built client carries ${marker}`)
  }
})

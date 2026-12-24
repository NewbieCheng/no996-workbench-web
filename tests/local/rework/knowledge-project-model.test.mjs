/**
 * 知识库项目大厅 / 详情 / 技能库 / 最近更新的纯模型契约。
 * 只用合成数据验证：分类生成、星标隔离键、排序不变性、搜索范围、
 * 相对日期、最近更新按日与项目聚合。不启动 Host、不读真实库。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deliveryLabelOf,
  deliveryStateOf,
  filterProjects,
  filterRecentDays,
  filterSkills,
  formatDayLabel,
  formatRelativeDateTime,
  groupRecentChanges,
  libraryKeyOfMeta,
  parseStarredProjects,
  projectCategories,
  projectDisplayName,
  projectHistoryFromChanges,
  projectProgressText,
  projectStatusLabel,
  skillCategories,
  sortProjects,
  starredStorageKey,
  toggleStarredProject,
  topProjects,
} from '../../../plugins/workbench-knowledge/src/client/knowledge/project-model.ts'

const NOW = new Date(2026, 11, 23, 12, 0, 0).getTime() // 2026-12-23 12:00 本地
const iso = (day, hh = 10, mm = 0) => new Date(2026, 11, day, hh, mm, 0).toISOString()

const projects = [
  { id: 'p2', name: '乙项目', category: '内容', goal: '目标乙', next: '下一步乙', delivery: { rel: '04-业务项目/内容/乙项目/05-成果与交付/交付乙.md', name: '交付乙', exists: true }, updatedAt: iso(22, 9) },
  { id: 'p1', name: '甲项目', title: '甲项目正式名', category: '工具与网站', goal: '目标甲', currentProgress: '甲进展', next: '甲下一步', delivery: { rel: '04-业务项目/工具与网站/甲项目/05-成果与交付/丢失.md', name: '丢失', exists: false }, updatedAt: iso(23, 11, 57) },
  { id: 'p3', name: '丙项目', category: '', goal: '目标丙', createdAt: iso(20, 8) },
  { id: 'p4', name: '丁项目', category: '课程', goal: '目标丁', updatedAt: iso(21, 8) },
  { id: 'p5', name: '戊项目', category: '自创分类', goal: '目标戊', updatedAt: iso(19, 8) },
]

test('categories: 全部优先，示例四类按序，其余与未分类按出现顺序可达', () => {
  assert.deepEqual(projectCategories(projects), ['全部', '工具与网站', '内容', '课程', '未分类', '自创分类'])
  assert.deepEqual(projectCategories([]), ['全部'])
})

test('display/progress/status/delivery derive from real fields only', () => {
  assert.equal(projectDisplayName(projects[1]), '甲项目正式名')
  assert.equal(projectDisplayName(projects[0]), '乙项目')
  assert.equal(projectProgressText(projects[1]), '甲进展')
  assert.equal(projectProgressText(projects[0]), '下一步乙', 'no currentProgress falls back to next on the card')
  assert.equal(projectStatusLabel('ongoing'), '进行中')
  assert.equal(projectStatusLabel('completed'), '已完成')
  assert.equal(projectStatusLabel('paused'), '已暂停')
  assert.equal(projectStatusLabel('自定义状态'), '自定义状态')
  assert.equal(projectStatusLabel(undefined), '')
  assert.equal(deliveryStateOf(projects[0]), 'exists')
  assert.equal(deliveryLabelOf(projects[0]), '交付乙')
  assert.equal(deliveryStateOf(projects[1]), 'missing')
  assert.equal(deliveryLabelOf(projects[1]), '原交付文件已不存在')
  assert.equal(deliveryStateOf({ delivery: { rel: 'x.md', exists: false } }), 'missing')
  assert.equal(deliveryLabelOf({ delivery: { rel: 'x.md', exists: false } }), '原交付文件已不存在')
  assert.equal(deliveryStateOf({}), 'none')
  assert.equal(deliveryLabelOf({}), '尚未指定')
})

test('sort: pinned→updated→name, recent, name; input order objects untouched', () => {
  const before = projects.map((p) => p.id)
  const pinned = sortProjects(projects, new Set(['p4']), 'pinned').map((p) => p.id)
  assert.equal(pinned[0], 'p4', 'starred first')
  assert.equal(pinned[1], 'p1', 'then newest updatedAt')
  const recent = sortProjects(projects, [], 'recent').map((p) => p.id)
  assert.equal(recent[0], 'p1')
  const byName = sortProjects(projects, [], 'name').map((p) => p.id)
  assert.deepEqual([...byName].sort(), ['p1', 'p2', 'p3', 'p4', 'p5'], 'name sort keeps every project exactly once')
  assert.equal(byName[0], 'p3', 'zh collation orders 丙 first among the fixtures')
  assert.deepEqual(projects.map((p) => p.id), before, 'sort does not mutate the source array order')
  assert.deepEqual(topProjects(projects, ['p5'], 2).map((p) => p.id), ['p5', 'p1'])
})

test('starred storage: key isolates by libraryId/root, parse is safe, toggle round-trips', () => {
  assert.equal(starredStorageKey('kb_1'), 'no996.knowledge.starred.v1:kb_1')
  assert.equal(starredStorageKey(''), 'no996.knowledge.starred.v1:default')
  assert.notEqual(starredStorageKey(libraryKeyOfMeta({ libraryId: 'kb_1' })), starredStorageKey(libraryKeyOfMeta({ root: 'D:/库' })))
  assert.equal(libraryKeyOfMeta({ libraryId: 'kb_1', root: 'D:/库' }), 'kb_1')
  assert.deepEqual(parseStarredProjects('["p1","p1",2,null,"p2"]'), ['p1', 'p2'])
  assert.deepEqual(parseStarredProjects('not-json'), [])
  assert.deepEqual(parseStarredProjects(null), [])
  assert.deepEqual(toggleStarredProject(['p1'], 'p2'), ['p1', 'p2'])
  assert.deepEqual(toggleStarredProject(['p1', 'p2'], 'p1'), ['p2'])
})

test('filter: category + search across name/title/goal/progress/next/delivery/doc names', () => {
  assert.deepEqual(filterProjects(projects, '工具与网站', '').map((p) => p.id), ['p1'])
  assert.deepEqual(filterProjects(projects, '未分类', '').map((p) => p.id), ['p3'])
  assert.deepEqual(filterProjects(projects, '全部', '甲进展').map((p) => p.id), ['p1'])
  assert.deepEqual(filterProjects(projects, '全部', '交付乙').map((p) => p.id), ['p2'], 'delivery name is searchable')
  assert.deepEqual(filterProjects(projects, '全部', '专题资料', { p2: ['专题资料'] }).map((p) => p.id), ['p2'], 'project doc names are searchable')
  assert.deepEqual(filterProjects(projects, '全部', '正式名').map((p) => p.id), ['p1'], 'title is searchable')
})

test('relative dates: 今天/昨天 HH:mm then M月D日', () => {
  assert.equal(formatRelativeDateTime(iso(23, 11, 57), NOW), '今天 11:57')
  assert.equal(formatRelativeDateTime(iso(22, 9, 5), NOW), '昨天 09:05')
  assert.equal(formatRelativeDateTime(iso(20, 14, 32), NOW), '12月20日')
  assert.equal(formatRelativeDateTime('not-a-date', NOW), '')
  assert.equal(formatDayLabel(iso(23, 8), NOW), '今天')
  assert.equal(formatDayLabel(iso(22, 8), NOW), '昨天')
})

test('skills: categories from data, search name/displayName/description', () => {
  const skills = [
    { rel: '08-AI工具与工作流/01-Skills技能库/a', name: 'a-skill', displayName: '写作助手', category: '内容创作', description: '写笔记' },
    { rel: '08-AI工具与工作流/01-Skills技能库/b', name: 'b-skill', description: '做视频' },
  ]
  assert.deepEqual(skillCategories(skills), ['全部', '内容创作'])
  assert.deepEqual(filterSkills(skills, '全部', '写作助手').map((s) => s.name), ['a-skill'])
  assert.deepEqual(filterSkills(skills, '内容创作', '').map((s) => s.name), ['a-skill'])
  assert.deepEqual(filterSkills(skills, '全部', '视频').map((s) => s.name), ['b-skill'])
})

const relProjects = [
  { id: 'prj_a', name: '超级智能体平台', rel: '04-业务项目/工具与网站/超级智能体平台' },
  { id: 'prj_b', name: '上海 AI 分享会', rel: '04-业务项目/活动/上海 AI 分享会' },
]
const relSkills = [
  { rel: '08-AI工具与工作流/01-Skills技能库/wechat-longform-formatter', name: 'wechat-longform-formatter', displayName: '公众号长文排版' },
]
const changes = [
  { revision: 10, type: 'skill-updated', rel: '08-AI工具与工作流/01-Skills技能库/wechat-longform-formatter', at: iso(23, 9, 35) },
  { revision: 10, type: 'updated', rel: '08-AI工具与工作流/01-Skills技能库/wechat-longform-formatter/SKILL.md', at: iso(23, 9, 35) },
  { revision: 11, type: 'updated', rel: '04-业务项目/工具与网站/超级智能体平台/00-项目说明/README.md', at: iso(23, 11, 57) },
  { revision: 11, type: 'added', rel: '04-业务项目/工具与网站/超级智能体平台/05-成果与交付/记忆页面交互预览.md', at: iso(23, 11, 57) },
  { revision: 11, type: 'added', rel: '04-业务项目/工具与网站/超级智能体平台/02-项目资料/知识库页面方案.md', at: iso(23, 11, 56) },
  { revision: 12, type: 'removed', rel: '04-业务项目/活动/上海 AI 分享会/旧议程.md', at: iso(22, 15, 5) },
  { revision: 13, type: 'added', rel: '06-知识与方法论/选题/企业案例.md', at: iso(22, 18, 40) },
  { revision: 13, type: 'updated', rel: '06-知识与方法论/选题/本周清单.md', at: iso(22, 18, 40) },
  { revision: 14, type: 'updated', rel: 'bad.md', at: 'not-a-date' },
]

test('recent grouping: per-day, same project one row, skill package merged, material by directory', () => {
  const days = groupRecentChanges(changes, relProjects, relSkills, NOW)
  assert.deepEqual(days.map((d) => d.label), ['今天', '昨天'])
  const today = days[0].groups
  assert.equal(today.length, 2, 'same-day project files collapse; skill package+file collapse')
  assert.equal(today[0].kind, 'project')
  assert.equal(today[0].projectId, 'prj_a')
  assert.equal(today[0].title, '超级智能体平台')
  assert.equal(today[0].changeCount, 3)
  assert.match(today[0].summary, /修改了项目进度|修改了README/)
  assert.match(today[0].summary, /新增了/)
  const skill = today.find((g) => g.kind === 'skill')
  assert.equal(skill.title, '公众号长文排版')
  assert.equal(skill.changeCount, 2, 'package event and same-revision SKILL.md merge into one group')
  assert.match(skill.summary, /修改了技能说明/)
  const yesterday = days[1].groups
  const material = yesterday.find((g) => g.kind === 'material')
  assert.equal(material?.changeCount, 2, 'same-day same-directory material files collapse')
  assert.equal(yesterday.find((g) => g.kind === 'project')?.projectId, 'prj_b')
  assert.ok(days.every((d) => d.groups.every((g) => g.items.every((i) => i.at !== 'not-a-date'))), 'invalid timestamps excluded')
})

test('recent filter + project history fallback', () => {
  const days = groupRecentChanges(changes, relProjects, relSkills, NOW)
  assert.equal(filterRecentDays(days, 'project', '').reduce((n, d) => n + d.groups.length, 0), 2)
  assert.equal(filterRecentDays(days, 'skill', '').reduce((n, d) => n + d.groups.length, 0), 1)
  assert.equal(filterRecentDays(days, 'all', '页面方案').reduce((n, d) => n + d.groups.length, 0), 1)
  const history = projectHistoryFromChanges(relProjects[0], changes, 6, NOW)
  assert.ok(history.length >= 2 && history.length <= 6)
  assert.equal(history[0].date, '今天')
  assert.deepEqual(projectHistoryFromChanges({ rel: '' }, changes), [])
})

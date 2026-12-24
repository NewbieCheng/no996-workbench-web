import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SystemOverview, SystemPlugin } from '../../shared/system-contract.ts'

function readDshVersion(repoRoot: string): string | null {
  try {
    const require = createRequire(join(repoRoot, 'package.json'))
    const manifest = JSON.parse(readFileSync(require.resolve('@deepseek-ai/dsh/package.json'), 'utf8')) as {
      version?: unknown
    }
    return typeof manifest.version === 'string' ? manifest.version : null
  } catch {
    return null
  }
}

function repoRootFrom(baseUrl: string): string {
  // Source module: server/business/system-overview.ts; bundle: plugins/workbench-business/index.js.
  return resolve(dirname(fileURLToPath(baseUrl)), '..', '..')
}

/**
 * Read-only overview for the V3 workbench. Models, tools and accounts are owned
 * by the official DSH Web Host in each space; this endpoint never reads their
 * credentials or claims a model is ready without an official runtime receipt.
 */
export function readSystemOverview(input: { rootDir?: string; repoRoot?: string } = {}): SystemOverview {
  const repoRoot = input.repoRoot ?? repoRootFrom(import.meta.url)
  const plugins: SystemPlugin[] = [
    {
      id: 'no996-workbench-brand',
      name: '不加班品牌与平面指挥',
      kind: 'tool',
      source: 'builtin',
      version: '0.1.0',
      installed: true,
      enabled: true,
      connected: true,
      statusLabel: '官方客户端插件',
      detail: '在官方 Web Client 的公开槽位叠加品牌、平面指挥首屏、设置分节与主题令牌；原生对话、模型与权限中心仍由官方 Host 提供。',
      readOnly: true,
    },
    {
      id: 'no996-workbench-views',
      name: '不加班业务预览资产（开发）',
      kind: 'tool',
      source: 'builtin',
      version: '0.1.0',
      installed: true,
      enabled: false,
      connected: false,
      statusLabel: '27 个开发预览资产，默认未启用',
      detail: '仅保留 operations（经营协作）/content-studios（内容创作）/media-studios（媒体工坊）三个业务域共 27 个离线业务预览资产供后续移植；预览壳默认不装载、不出现在生产菜单，原生/正式插件已承接的重复视图及图谱、书架、开发索引已清理。',
      readOnly: true,
    },
    {
      id: 'no996-workbench-memory',
      name: '记忆',
      kind: 'memory',
      source: 'builtin',
      version: '0.2.0',
      installed: true,
      enabled: true,
      connected: true,
      statusLabel: '当前空间真实读写',
      detail: '当前空间唯一 MyBrain 正式库与 No996 Memory Engine；官方对话原生每轮自动召回、短摘记与知识联动已接入，按设置与会话暂停开关生效。',
      readOnly: true,
    },
    {
      id: 'no996-workbench-knowledge',
      name: '知识库',
      kind: 'tool',
      source: 'builtin',
      version: '0.2.0',
      installed: true,
      enabled: true,
      connected: true,
      statusLabel: '当前空间本地知识库',
      detail: '内置 11 大目录、项目模板、本地自动更新与 Skill 识别；原件与索引保存在当前空间业务数据根，不跨空间读写。',
      readOnly: true,
    },
    {
      id: 'no996-workbench-business',
      name: '团队 / 面板 / 作品',
      kind: 'team',
      source: 'builtin',
      version: '0.1.0',
      installed: true,
      enabled: true,
      connected: true,
      statusLabel: '当前空间真实业务路由',
      detail: '复用现有团队、面板与作品领域服务；旧执行链相关的发送与计划确认未接并诚实拒绝，原生团队观察仍由官方 Host 负责。',
      readOnly: true,
    },
  ]
  return {
    product: '不加班 AI 工作台',
    architecture: 'official-dsh-web',
    dshVersion: readDshVersion(repoRoot),
    nodeVersion: process.versions.node,
    subscription: {
      source: 'official-settings',
      note: '模型账号与供应商由每个空间官方 DSH Web 设置管理；本接口不读取凭据，也不把已登记插件等同于已授权或已就绪。',
    },
    plugins,
    observedAt: new Date().toISOString(),
  }
}

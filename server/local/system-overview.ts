import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { SystemOverview, SystemPlugin } from '../../shared/system-contract.ts'
import {
  DSH_PROFILE,
  LOGIN_PROFILE,
  PLUGIN_NAME,
  PROVIDER_ID,
  SDK_VERSION,
  profileDirectory,
  readInstalledPlugin,
  readSdkVersion,
  readSubscriptionConfig,
  resolveWorkbenchPaths,
} from '../runtime/config.ts'

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

function versionOf(packageName: string): string | null {
  try {
    const require = createRequire(join(PROJECT_ROOT, 'package.json'))
    const manifest = JSON.parse(readFileSync(require.resolve(`${packageName}/package.json`), 'utf8')) as {
      version?: unknown
    }
    return typeof manifest.version === 'string' ? manifest.version : null
  } catch {
    return null
  }
}

function pluginStatus(
  dshHome: string,
  profile: string,
  packageName: string,
): { installed: boolean; declared: boolean; version: string | null } {
  const profileDir = profileDirectory(dshHome, profile)
  let declared = false
  let installed = false
  let version: string | null = null
  try {
    const manifest = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, unknown>
      dsh?: { profile?: { bundles?: unknown } }
    }
    declared =
      typeof manifest.dependencies?.[packageName] === 'string' ||
      (Array.isArray(manifest.dsh?.profile?.bundles) && manifest.dsh.profile.bundles.includes(packageName))
  } catch {
    // An absent profile is reported as not installed, never guessed.
  }
  try {
    const manifest = JSON.parse(
      readFileSync(join(profileDir, 'node_modules', ...packageName.split('/'), 'package.json'), 'utf8'),
    ) as {
      version?: unknown
    }
    if (typeof manifest.version === 'string') {
      installed = true
      version = manifest.version
    }
  } catch {
    // Missing package.
  }
  return { installed, declared, version }
}

function discoverProfilePlugins(dshHome: string, profile: string): SystemPlugin[] {
  const profileDir = profileDirectory(dshHome, profile)
  let dependencies: Record<string, unknown> = {}
  try {
    const manifest = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, unknown>
    }
    dependencies = manifest.dependencies ?? {}
  } catch {
    return []
  }
  const cards: SystemPlugin[] = []
  for (const name of Object.keys(dependencies).slice(0, 80)) {
    if (name === PLUGIN_NAME || name === '@deepseek-ai/dsh' || name.startsWith('@no996/')) continue
    if (!/^(@[a-z0-9_.-]+\/)?[a-z0-9_.-]{1,100}$/i.test(name)) continue
    let version: string | null = null
    try {
      version = String(
        (
          JSON.parse(readFileSync(join(profileDir, 'node_modules', ...name.split('/'), 'package.json'), 'utf8')) as {
            version?: unknown
          }
        ).version ?? '',
      ) || null
    } catch {
      // unknown version
    }
    cards.push({
      id: `profile:${profile}:${name}`,
      name,
      kind: 'tool',
      source: 'workbench-profile',
      version,
      installed: version === null ? null : true,
      enabled: null,
      connected: null,
      statusLabel: version === null ? '已登记，安装状态未知' : '已登记 · 能力未核验',
      detail: `来自工作台私有 ${profile} profile 的已登记依赖；本页只读展示，不加载其前端脚本，不提供通用启停。`,
      readOnly: true,
    })
  }
  return cards
}

export function readSystemOverview(input: {
  rootDir?: string
  dshHome?: string
  configPath?: string
  env?: NodeJS.ProcessEnv
  sdkInspection?: ReturnType<typeof readSdkVersion>
} = {}): SystemOverview {
  const paths = resolveWorkbenchPaths({
    rootDir: input.rootDir,
    dshHome: input.dshHome,
    configPath: input.configPath,
    env: input.env,
  })
  const subscription = readSubscriptionConfig(paths.configPath)
  const web = readInstalledPlugin(paths.dshHome, LOGIN_PROFILE)
  const sdk = readInstalledPlugin(paths.dshHome, DSH_PROFILE)
  const codex = pluginStatus(paths.dshHome, DSH_PROFILE, PLUGIN_NAME)
  const directSdkVersion = input.sdkInspection ?? readSdkVersion(PROJECT_ROOT)
  const teamPatch = resolve(PROJECT_ROOT, 'plugins', 'team-mode', 'cordis.patch.yml')
  const teamInstalled = versionOf('@deepseek-ai/dsh-agent-team') !== null && versionOf('@deepseek-ai/dsh-tool-agent-team') !== null
  const streamPatch = resolve(PROJECT_ROOT, 'plugins', 'assistant-stream', 'cordis.patch.yml')
  const doubaoPatch = resolve(PROJECT_ROOT, 'plugins', 'doubao-cli', 'cordis.patch.yml')
  const plugins: SystemPlugin[] = [
    {
      id: 'brain-local',
      name: '本地记忆中枢',
      kind: 'memory',
      source: 'builtin',
      version: '1',
      installed: true,
      enabled: true,
      connected: true,
      statusLabel: '本地离线可用',
      detail: '由工作台自有文件层和唯一写入器提供；手工编辑、版本、证据与提案不依赖外部插件。未接入的自动学习能力保持关闭。',
      readOnly: true,
    },
    {
      id: 'codex-subscription',
      name: 'Codex 订阅',
      kind: 'subscription',
      source: 'workbench-profile',
      version: codex.version,
      installed: codex.installed,
      enabled: codex.installed ? true : null,
      connected: null,
      statusLabel: codex.installed
        ? subscription.ok
          ? '工作台 profile 已登记 · 授权待原生设置确认'
          : '工作台 profile 已登记 · 尚未选择模型'
        : '工作台私有 profile 未安装',
      detail: '只支持 dsh-codex-subscription@3.4.0 的 openai-codex。本页不读取凭据，也不把桌面登录当作工作台登录。',
      readOnly: true,
    },
    {
      id: 'native-agent-team',
      name: '原生智能体团队',
      kind: 'team',
      source: 'builtin',
      version: versionOf('@deepseek-ai/dsh-agent-team'),
      installed: teamInstalled,
      enabled: teamPatch && teamInstalled ? true : null,
      connected: null,
      statusLabel: teamInstalled
        ? teamPatch
          ? '原生组件可用 · 随工作台 SDK 根会话开启'
          : '原生组件可用 · 尚未接入默认开启补丁'
        : '当前 SDK 未提供原生团队组件',
      detail: '成员、共享任务与工具活动由 DSH 原生 Agent Teams 产生；工作台只读投影，不另建调度器。真实运行需本人在已登录模型上验收。',
      readOnly: true,
    },
    {
      id: 'doubao-cli',
      name: '豆包 CLI',
      kind: 'subscription',
      source: 'builtin',
      version: '0.1.0',
      installed: existsSync(doubaoPatch),
      enabled: existsSync(doubaoPatch),
      connected: null,
      statusLabel: existsSync(doubaoPatch) ? 'Cordis Provider · 随 SDK 启动加载' : '未找到补丁',
      detail: '将本机已登录的豆包 CLI 暴露为 DSH 的 doubao-cli 模型路由；登录凭据留在豆包 CLI 自己的账号态，工作台不读取也不复制。',
      readOnly: true,
    },
    {
      id: 'assistant-stream',
      name: '助手逐字流',
      kind: 'stream',
      source: 'builtin',
      version: '0.1.0',
      installed: existsSync(streamPatch),
      enabled: existsSync(streamPatch),
      connected: null,
      statusLabel: existsSync(streamPatch) ? '只读转发器 · 随 SDK 启动加载' : '未找到补丁',
      detail: '仅转发本根助手正文 text-delta；最终答复仍以 SDK 结果为准，旁路失败时退回整段显示。',
      readOnly: true,
    },
  ]

  const seen = new Set(['codex-subscription', 'doubao-cli'])
  for (const card of [...discoverProfilePlugins(paths.dshHome, DSH_PROFILE), ...discoverProfilePlugins(paths.dshHome, LOGIN_PROFILE)]) {
    if (seen.has(card.id)) continue
    seen.add(card.id)
    plugins.push(card)
  }
  const observedAt = new Date().toISOString()
  return {
    product: '不加班 AI 工作台',
    architecture: 'local-workbench',
    sdkVersion: directSdkVersion,
    nodeVersion: process.versions.node,
    subscription: {
      provider: subscription.ok ? subscription.config.provider : PROVIDER_ID,
      configuredModel: subscription.ok ? subscription.config.model : null,
      configState: subscription.ok ? 'ready' : subscription.reason === 'missing' ? 'missing' : 'invalid',
      webPlugin: { installed: web.installed, declared: web.declared, version: web.version },
      sdkPlugin: { installed: sdk.installed, declared: sdk.declared, version: sdk.version },
      note: '应用内自动安装、浏览器登录与模型目录仍需由受支持的原生 DSH Host 通道逐项验证；当前离线页面只显示真实配置状态并保留本机设置入口。',
    },
    plugins,
    observedAt,
  }
}

export function isSdkVersionExpected(): boolean {
  return readSdkVersion(PROJECT_ROOT) === SDK_VERSION
}

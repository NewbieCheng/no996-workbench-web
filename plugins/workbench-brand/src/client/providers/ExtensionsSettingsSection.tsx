/**
 * Redesigned settings section: 「预装与扩展插件」.
 *
 * Replaces the retired 「模型接入」 panel per user direction:
 * the workbench does NOT manage model onboarding, keys or login — users
 * configure models in official DSH「设置 → 模型」and manage plugins in
 * official DSH「插件」. This panel shows real installed/enabled status of the
 * pre-installed plugins and optional recommended plugins via official RPC.
 */
import { useCallback, useEffect, useState } from 'react'
import { Boxes, CheckCircle2, Copy, ExternalLink, Package, Puzzle, RefreshCw } from 'lucide-react'

export const EXTENSIONS_SECTION_ID = 'no996-extensions-guide'
export const EXTENSIONS_SECTION_LABEL = '预装与扩展插件'
export const EXTENSIONS_SECTION_ORDER = 11

export interface BundleStatusLite {
  readonly name: string
  readonly version?: string
  readonly installed: boolean
  readonly enabled: boolean
}

export interface ExtensionsSettingsSectionProps {
  close?: () => void
  listBundles?: () => Promise<BundleStatusLite[]>
  openOfficialPlugins?: () => void
  openOfficialModels?: () => void
  openPanel?: (panelId: string) => void
}

interface PluginSpecMeta {
  readonly name: string
  readonly title: string
  readonly category: 'preinstalled' | 'optional'
  readonly summary: string
  readonly panelId?: string
}

export const PREINSTALLED_PLUGINS_META: readonly PluginSpecMeta[] = [
  {
    name: 'dsh-codex-subscription',
    title: 'Codex 订阅',
    category: 'preinstalled',
    summary: '提供 ChatGPT / Codex 订阅连接与 codex_image_generate 出图能力。',
  },
  {
    name: 'no996-workbench-memory',
    title: '我的记忆',
    category: 'preinstalled',
    summary: '直连 MyBrain 唯一正式库与记忆引擎，提供记忆面板与会话右栏。',
  },
  {
    name: 'no996-workbench-knowledge',
    title: '知识库',
    category: 'preinstalled',
    summary: '本地资料检索、只读引用与授权归集。',
  },
  {
    name: '@newbiecheng/dsh-no996-editor',
    title: '视频创作台（不加班剪辑）',
    category: 'preinstalled',
    summary: '对话分镜、剪辑、字幕动效与成片导出，自带 openfilm-video-editing 预设。',
    panelId: 'no996-openfilm',
  },
  {
    name: 'no996-workbench-team-presets',
    title: '团队协作预设',
    category: 'preinstalled',
    summary: '提供团队主管、文本创作、图片生成与独立审核四个原生协作预设。',
  },
]

export const OPTIONAL_PLUGINS_META: readonly PluginSpecMeta[] = [
  {
    name: 'dsh-opencode-go',
    title: 'OpenCode Go',
    category: 'optional',
    summary: '可选文本/识图模型插件（默认未预装，按需前往官方「插件」安装）。',
  },
]

export function ExtensionsSettingsIcon() {
  return <Boxes size={16} strokeWidth={1.75} aria-hidden="true" />
}

export function ExtensionsSettingsSection({
  listBundles,
  openOfficialPlugins,
  openOfficialModels,
  openPanel,
}: ExtensionsSettingsSectionProps) {
  const [bundles, setBundles] = useState<BundleStatusLite[]>([])
  const [loading, setLoading] = useState(Boolean(listBundles))
  const [error, setError] = useState<string | null>(null)
  const [copiedPkg, setCopiedPkg] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!listBundles) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const next = await listBundles()
      setBundles(Array.isArray(next) ? next : [])
    } catch (err) {
      setError(err instanceof Error ? err.message.slice(0, 140) : '读取插件状态失败')
    } finally {
      setLoading(false)
    }
  }, [listBundles])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const byName = new Map(bundles.map((item) => [item.name, item]))
  const knownNames = new Set([
    ...PREINSTALLED_PLUGINS_META.map((item) => item.name),
    ...OPTIONAL_PLUGINS_META.map((item) => item.name),
  ])
  const userBundles = bundles.filter((item) =>
    item.installed
    && !knownNames.has(item.name)
    && !item.name.startsWith('@deepseek-ai/')
    && !item.name.startsWith('no996-workbench-'),
  )

  const copyName = (name: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(name).catch(() => {})
    }
    setCopiedPkg(name)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setCopiedPkg((curr) => (curr === name ? null : curr)), 1600)
    }
  }

  return (
    <section
      className="no996-ext-settings"
      data-no996-extensions-settings=""
      aria-labelledby="no996-ext-settings-title"
      style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '4px 0 24px', color: 'var(--dsw-alias-label-primary)' }}
    >
      <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--dsw-alias-label-secondary)', marginBottom: 4 }}>
            不加班工作台 · 插件说明
          </div>
          <h2 id="no996-ext-settings-title" style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
            预装与扩展插件
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary)' }}>
            工作台不负责模型接入，也不保管密钥。请按需在官方「插件」安装或启停插件，并在官方「模型」设置页完成登录、API 配置与默认模型选择。
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading || !listBundles}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px',
            borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1)',
            background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)',
            fontSize: 12.5, fontWeight: 500, cursor: loading ? 'wait' : 'pointer', flex: '0 0 auto',
          }}
        >
          <RefreshCw size={13} strokeWidth={1.9} />
          <span>{loading ? '刷新中…' : '刷新状态'}</span>
        </button>
      </header>

      <div style={{
        display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 14px',
        borderRadius: 12, border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
      }}>
        <span style={{ fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)', flex: '1 1 240px' }}>
          新装带界面的插件会自动出现在左侧「插件拓展」分组，纯能力插件会以配置入口形式呈现。
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {openOfficialPlugins ? (
            <button
              type="button"
              data-ext-open-plugins=""
              onClick={openOfficialPlugins}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 11px',
                borderRadius: 8, border: '1px solid var(--dsw-alias-brand-primary)',
                background: 'var(--dsw-alias-brand-primary)', color: '#fff',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Puzzle size={13} />
              <span>打开「插件」管理</span>
            </button>
          ) : null}
          {openOfficialModels ? (
            <button
              type="button"
              data-ext-open-models=""
              onClick={openOfficialModels}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 11px',
                borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1)',
                background: 'transparent', color: 'var(--dsw-alias-label-primary)',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}
            >
              <ExternalLink size={13} />
              <span>前往官方「模型」设置</span>
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <div role="alert" style={{
          padding: '10px 12px', borderRadius: 10,
          border: '1px solid color-mix(in srgb, #ef4444 35%, transparent)',
          background: 'color-mix(in srgb, #ef4444 8%, transparent)',
          fontSize: 12.5,
        }}>
          读取官方插件清单失败：{error}
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: '4px 0 2px', fontSize: 13.5, fontWeight: 600 }}>默认预装核心插件</h3>
        {PREINSTALLED_PLUGINS_META.map((item) => {
          const live = byName.get(item.name)
          const stateLabel = !listBundles
            ? '受管预装'
            : loading && bundles.length === 0
              ? '读取中…'
              : live?.enabled
                ? '已启用'
                : live?.installed
                  ? '已安装（未启用）'
                  : '待登记 / 未安装'
          const active = live?.enabled === true
          return (
            <div
              key={item.name}
              data-ext-plugin-row={item.name}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px',
                borderRadius: 12, border: '1px solid var(--dsw-alias-border-l1)',
                background: 'var(--dsw-alias-bg-layer-1)',
              }}
            >
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 34, height: 34, borderRadius: 9,
                background: active ? 'color-mix(in srgb, #10b981 12%, transparent)' : 'var(--dsw-alias-bg-layer-2)',
                color: active ? '#059669' : 'var(--dsw-alias-label-secondary)',
                flex: '0 0 34px',
              }}>
                {active ? <CheckCircle2 size={16} strokeWidth={1.9} /> : <Package size={16} strokeWidth={1.75} />}
              </span>
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
                  <code style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>
                    {item.name}{live?.version ? `@${live.version}` : ''}
                  </code>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.45 }}>
                  {item.summary}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto' }}>
                <span style={{
                  padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600,
                  background: active ? 'color-mix(in srgb, #10b981 14%, transparent)' : 'var(--dsw-alias-bg-layer-2)',
                  color: active ? '#059669' : 'var(--dsw-alias-label-secondary)',
                }}>
                  {stateLabel}
                </span>
                {item.panelId && openPanel && active ? (
                  <button
                    type="button"
                    onClick={() => openPanel(item.panelId!)}
                    style={{
                      height: 26, padding: '0 9px', borderRadius: 7,
                      border: '1px solid var(--dsw-alias-border-l1)',
                      background: 'transparent', color: 'var(--dsw-alias-label-primary)',
                      fontSize: 11.5, cursor: 'pointer',
                    }}
                  >
                    打开面板
                  </button>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: '6px 0 2px', fontSize: 13.5, fontWeight: 600 }}>可选扩展（未预装）</h3>
        {OPTIONAL_PLUGINS_META.map((item) => {
          const live = byName.get(item.name)
          return (
            <div
              key={item.name}
              data-ext-optional-row={item.name}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px',
                borderRadius: 12, border: '1px dashed var(--dsw-alias-border-l1)',
                background: 'transparent',
              }}
            >
              <span style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                width: 34, height: 34, borderRadius: 9,
                background: 'var(--dsw-alias-bg-layer-2)',
                color: 'var(--dsw-alias-label-secondary)',
                flex: '0 0 34px',
              }}>
                <Puzzle size={16} strokeWidth={1.75} />
              </span>
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
                  <code style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>{item.name}</code>
                </div>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-secondary)' }}>
                  {item.summary}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto' }}>
                <span style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>
                  {live?.enabled ? '已自行启用' : live?.installed ? '已安装' : '可选'}
                </span>
                <button
                  type="button"
                  onClick={() => copyName(item.name)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4, height: 26, padding: '0 9px',
                    borderRadius: 7, border: '1px solid var(--dsw-alias-border-l1)',
                    background: 'transparent', color: 'var(--dsw-alias-label-primary)',
                    fontSize: 11.5, cursor: 'pointer',
                  }}
                >
                  <Copy size={12} />
                  <span>{copiedPkg === item.name ? '已复制' : '复制包名'}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {userBundles.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ margin: '6px 0 2px', fontSize: 13.5, fontWeight: 600 }}>已自行安装的扩展</h3>
          {userBundles.map((bundle) => (
            <div
              key={bundle.name}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                padding: '9px 12px', borderRadius: 10,
                border: '1px solid var(--dsw-alias-border-l1)',
                background: 'var(--dsw-alias-bg-layer-1)',
                fontSize: 12.5,
              }}
            >
              <code>{bundle.name}{bundle.version ? `@${bundle.version}` : ''}</code>
              <span style={{ fontSize: 11, color: bundle.enabled ? '#059669' : 'var(--dsw-alias-label-secondary)' }}>
                {bundle.enabled ? '已启用' : '未启用'}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  )
}

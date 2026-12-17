import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { Button } from '@no996/ui/button'
import {
  SystemOverviewSchema,
  type SystemOverview,
  type SystemPlugin,
} from '../../../shared/system-contract.ts'
import type { LocalWorkbenchClient } from '../../services/local-workbench/client.ts'
import { Alert, Badge, DomainLoading, DomainPanel, formatLocalTime, type Tone } from '../domain/DomainLayout.tsx'

function pluginTone(plugin: SystemPlugin): Tone {
  if (plugin.installed === false) return 'muted'
  if (plugin.connected === true) return 'ok'
  if (plugin.enabled === true) return 'accent'
  if (plugin.installed === null) return 'warn'
  return 'neutral'
}

/**
 * Read-only overview of the workbench's real configured surfaces. This is not a
 * generic plugin marketplace: each card reflects filesystem/config evidence and
 * never pretends that a registered package or saved config is active.
 */
export function SystemConnections({
  client,
  onOpenAssistantSettings,
}: {
  client: LocalWorkbenchClient
  onOpenAssistantSettings?: () => void
}) {
  const [overview, setOverview] = useState<SystemOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestSeq = useRef(0)

  const load = useCallback(async () => {
    const seq = ++requestSeq.current
    setLoading(true)
    setError(null)
    try {
      const next = await client.getDomain('/system/overview', SystemOverviewSchema)
      if (seq !== requestSeq.current) return
      setOverview(next)
    } catch {
      if (seq !== requestSeq.current) return
      setError('无法读取插件与连接状态；请确认本地服务正在运行。')
    } finally {
      if (seq === requestSeq.current) setLoading(false)
    }
  }, [client])

  useEffect(() => {
    void load()
    return () => {
      requestSeq.current += 1
    }
  }, [load])

  if (loading && !overview) return <DomainLoading label="正在核对工作台配置与内置能力…" />
  if (error && !overview) {
    return (
      <Alert tone="danger">
        {error}{' '}
        <button type="button" className="domain-link-button" onClick={() => void load()}>
          重试
        </button>
      </Alert>
    )
  }
  if (!overview) return null

  const sub = overview.subscription
  const subscriptionReady = sub.sdkPlugin.installed && sub.configState === 'ready'
  return (
    <div className="domain-stack">
      <div className="domain-row">
        <p className="domain-muted domain-small" style={{ margin: 0 }}>
          观测时间 {formatLocalTime(overview.observedAt)} · SDK {overview.sdkVersion ?? '版本未知'} · Node {overview.nodeVersion}
        </p>
        <Button type="button" size="xs" variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={14} aria-hidden="true" />
          {loading ? '刷新中…' : '刷新状态'}
        </Button>
      </div>
      {error ? <Alert tone="warn">{error}</Alert> : null}

      <DomainPanel
        title="Codex 订阅"
        meta="应用内登录向导仍需原生 Host 通道逐项核验；当前只展示真实配置状态，不收集密钥或账号令牌。"
        actions={
          <Badge tone={subscriptionReady ? 'ok' : 'warn'}>
            {subscriptionReady ? '模型配置已写入' : '需要本机配置'}
          </Badge>
        }
      >
        <div className="domain-grid domain-grid--2">
          <div className="domain-stack">
            <div className="domain-row">
              <span>当前模型</span>
              <span className="domain-mono">{sub.configuredModel ?? '未选择'}</span>
            </div>
            <div className="domain-row">
              <span>固定供应商</span>
              <span className="domain-mono">{sub.provider}</span>
            </div>
            <div className="domain-row">
              <span>SDK profile 订阅插件</span>
              <Badge tone={sub.sdkPlugin.installed ? 'ok' : 'muted'}>
                {sub.sdkPlugin.installed ? sub.sdkPlugin.version ?? '已安装' : '未安装'}
              </Badge>
            </div>
            <div className="domain-row">
              <span>原生设置 profile 订阅插件</span>
              <Badge tone={sub.webPlugin.installed ? 'ok' : 'muted'}>
                {sub.webPlugin.installed ? sub.webPlugin.version ?? '已安装' : '未安装'}
              </Badge>
            </div>
          </div>
          <div className="domain-stack">
            <p className="domain-prose domain-small" style={{ margin: 0 }}>{sub.note}</p>
            <details className="domain-small">
              <summary>查看本机设置步骤（开发诊断）</summary>
              <pre className="domain-code" style={{ marginTop: 8 }}>{`npm run setup:subscription -- --install
npm run setup:subscription -- --login
npm run setup:subscription -- --model <账号实际可用的模型 ID> --verify`}</pre>
              <p className="domain-muted domain-small">
                登录只由本人在工作台私有 profile 的原生设置页完成；工作台不读取桌面凭据，也不会把配置已保存当作模型已可用。
              </p>
            </details>
            {onOpenAssistantSettings ? (
              <div className="domain-inline-actions">
                <Button type="button" size="sm" variant="outline" onClick={onOpenAssistantSettings}>
                  打开右侧对话设置说明
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </DomainPanel>

      <div className="domain-grid domain-grid--2">
        {overview.plugins.map((plugin) => (
          <DomainPanel
            key={plugin.id}
            title={
              <span className="domain-inline-actions" style={{ gap: 8 }}>
                <ShieldCheck size={15} aria-hidden="true" />
                {plugin.name}
              </span>
            }
            meta={`${plugin.version ?? '版本未知'} · ${plugin.source === 'builtin' ? '工作台内置/原生组件' : '工作台私有 profile'}`}
            actions={<Badge tone={pluginTone(plugin)}>{plugin.statusLabel}</Badge>}
            tone={plugin.id === 'brain-local' ? 'accent' : 'default'}
          >
            <div className="domain-stack">
              <p className="domain-prose domain-small" style={{ margin: 0 }}>{plugin.detail}</p>
              <div className="domain-pill-row">
                <Badge>已安装：{plugin.installed === null ? '未知' : plugin.installed ? '是' : '否'}</Badge>
                <Badge>已启用：{plugin.enabled === null ? '待核验' : plugin.enabled ? '是' : '否'}</Badge>
                <Badge>当前连接：{plugin.connected === null ? '待核验' : plugin.connected ? '已连接' : '未连接'}</Badge>
              </div>
              <p className="domain-muted domain-small" style={{ margin: 0 }}>
                {plugin.readOnly ? '当前为只读能力卡；未提供经验证的通用启停/配置接口，因此不显示可操作的假开关。' : '可用动作由对应适配器逐项登记。'}
              </p>
            </div>
          </DomainPanel>
        ))}
      </div>
      <Alert tone="info">
        “自动学习”“免费额度”“一键登录”等未由真实接口提供的能力不会在此处显示为可用。手工记忆、会话和面板不依赖这些扩展即可使用。
      </Alert>
    </div>
  )
}

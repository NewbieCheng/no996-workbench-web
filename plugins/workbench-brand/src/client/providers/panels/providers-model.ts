/**
 * Pure display mappings for the read-only「模型接入」settings panel.
 * No JSX, IO, or credential access: every string is derived from the
 * whitelisted official RPC snapshot already returned by providers-api.ts.
 */
import {
  overviewStatus,
  type ProviderOverview,
  type ProviderStatus,
} from '../../stage3/providers-api.ts'

export interface ProviderFact {
  readonly key: string
  readonly label: string
  readonly text: string
}

export function providerStatusText(
  loading: boolean,
  error: string | null,
  overview: ProviderOverview | null,
): string {
  if (error) return `无法读取官方模型状态：${error}`
  if (!overview) return loading ? '正在读取官方只读接口…' : '尚未读取官方模型状态。'
  const status = overviewStatus(overview)
  if (status === 'error') return '官方只读接口全部失败：无法确认任何供应商状态，未伪造空列表或成功。'
  if (status === 'partial') return '官方只读接口部分失败：失败项单列；未知项不当作未安装、未登录或 0 额度。'
  return loading ? '已读取官方只读状态，正在刷新…' : '已读取官方只读状态；状态只代表官方目录/路由返回值。'
}

export function checkChipLabel(
  check: ProviderStatus['live'],
  kind: 'live' | 'directory' | 'catalog',
): string {
  if (kind === 'live') {
    if (check.state === 'present') return 'live 路由已见'
    if (check.state === 'absent') return '未见 live 路由'
    return 'live 路由未知'
  }
  if (kind === 'directory') {
    if (check.state === 'present') return '目录可见'
    if (check.state === 'absent') return '目录未见'
    return '目录未知'
  }
  if (check.state === 'present') return '目录有模型'
  if (check.state === 'absent') return '目录未列模型'
  return '目录模型未知'
}

/** Route/catalog facts shown before the model detail list. */
export function providerRouteFacts(status: ProviderStatus): readonly ProviderFact[] {
  return [
    { key: 'live', label: '实时路由', text: status.live.text },
    { key: 'directory', label: '可配置目录', text: status.directory.text },
    { key: 'catalog', label: '目录模型', text: status.catalog.text },
  ]
}

/** Honest read-only boundaries shown after the model detail list. */
export function providerReadinessFacts(status: ProviderStatus): readonly ProviderFact[] {
  return [
    {
      key: 'default',
      label: '默认配置',
      text: status.defaultSelected
        ? '官方默认配置名指向此路由（不代表已连接或可调用）。'
        : '官方默认配置名未指向此路由。',
    },
    {
      key: 'installed',
      label: '安装/启用',
      text: '官方公开只读接口未暴露；请在官方「插件」页核对，本页不判断已安装或未安装。',
    },
    {
      key: 'configured',
      label: '配置状态',
      text: '官方只读接口未暴露逐供应商配置状态；请在官方设置「模型」中查看与管理。',
    },
    {
      key: 'credential',
      label: '凭据',
      text: '本面板不读取、不展示凭据；请在官方设置「模型」中管理。',
    },
    {
      key: 'availability',
      label: '可用性/调用',
      text: '未验证；路由或目录存在不代表调用一定成功，本页不发起模型请求。',
    },
    {
      key: 'authorization',
      label: '授权/登录',
      text: '官方公开接口未暴露；本面板不判断是否已登录或已授权。',
    },
    {
      key: 'quota',
      label: '额度/用量',
      text: '官方公开接口未暴露；本面板不查询、不推算额度。',
    },
    {
      key: 'compatibility',
      label: '静态兼容登记',
      text: '兼容性：用户本机实测默认通过（静态登记），不代表当前已安装、已登录、可用或有额度。',
    },
  ]
}

export interface BootstrapFragmentRead {
  /** 授权一次性码；地址栏没有授权片段时为 null（可能是空串等无效输入）。 */
  code: string | null
  /** 只移除 bootstrap/code 参数后的 hash（保留其他深链片段）。 */
  cleanedHash: string
}

/**
 * 从 location.hash 读取 `#bootstrap=<code>`（兼容 `code` 别名）。
 * 仅解析 fragment，不读查询串、不读取任何浏览器持久化存储。
 */
export function readBootstrapFragment(hash: string): BootstrapFragmentRead {
  if (!hash) return { code: null, cleanedHash: hash }
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  const params = new URLSearchParams(raw)
  const hasBootstrap = params.has('bootstrap')
  const hasCode = params.has('code')
  if (!hasBootstrap && !hasCode) return { code: null, cleanedHash: hash }
  const code = params.get('bootstrap') ?? params.get('code') ?? ''
  params.delete('bootstrap')
  params.delete('code')
  const rest = params.toString()
  return { code, cleanedHash: rest ? `#${rest}` : '' }
}

/**
 * Data-root setup / edit view for the 记忆 panel.
 *
 * Shared Input / Button / Banner only; saving still goes through the Host's
 * `POST /config` (owned by the caller) and never fakes a connected state.
 */
import { useState } from 'react'
import { Banner, Button, Input } from '../../../../../shared/workbench-ui/client/ui'
import { ROOT_ERROR_MESSAGE, ROOT_SOURCE_LABEL } from './labels'

export function SetupView({
  meta,
  busy = false,
  locked = false,
  error = null,
  onSave,
  onCancel,
}: {
  meta: any | null
  busy?: boolean
  locked?: boolean
  error?: string | null
  onSave?: (dataRoot: string) => void
  onCancel?: () => void
}) {
  const [value, setValue] = useState<string>(typeof meta?.dataRoot === 'string' ? meta.dataRoot : '')
  const storeUnavailable = meta?.settingsStoreAvailable === false || Boolean(meta?.settingsStoreError)
  const rootErrorCode = typeof meta?.rootError === 'string' ? meta.rootError : null
  const disabled = busy || storeUnavailable || locked
  const submit = () => {
    if (disabled) return
    const next = value.trim()
    if (!next) return
    onSave?.(next)
  }

  return (
    <section className="nwm-setup" data-nwm-setup="" data-nwm-root-locked={locked ? '' : undefined}>
      <div className="nwm-section-head">
        <div>
          <h2 className="nwm-section-title">
            {locked ? '记忆数据根由 Host 锁定' : meta?.configured ? '更改记忆数据根' : '连接记忆数据根'}
          </h2>
          <p className="nwm-muted">
            {locked
              ? '当前数据根由 Host 配置行或环境变量指定，面板只读展示来源与原因。'
              : '保存后由 Host 校验并写入插件设置；不会复制或删除已有数据。'}
          </p>
        </div>
        {onCancel ? (
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
            取消
          </Button>
        ) : null}
      </div>

      {locked ? (
        <>
          <p className="nwm-setup__text">
            当前数据根由 Host 配置行或环境变量指定，插件面板只读展示来源与原因，不能在这里修改；请调整启动参数或环境变量后重启当前空间 Host。
          </p>
          <dl className="nwm-kv nwm-kv--compact">
            <div>
              <dt>来源</dt>
              <dd>{ROOT_SOURCE_LABEL[meta?.rootSource] ?? meta?.rootSource ?? '—'}</dd>
            </div>
            <div>
              <dt>状态</dt>
              <dd>{meta?.configured ? '已连接（只读展示）' : '未连接'}</dd>
            </div>
            {rootErrorCode && rootErrorCode !== 'DATA_ROOT_UNCONFIGURED' ? (
              <div className="nwm-kv__wide">
                <dt>原因</dt>
                <dd>{ROOT_ERROR_MESSAGE[rootErrorCode] ?? '数据根校验未通过，请检查 Host 配置。'}</dd>
              </div>
            ) : null}
          </dl>
        </>
      ) : (
        <>
          <p className="nwm-setup__text">
            填写当前空间的记忆数据根绝对路径。保存后由 Host 校验并持久化到插件设置文件（<code>no996-workbench-memory.json</code>），随后重建 MyBrain 与
            No996 Memory Engine 连接；不会复制或删除已有数据。
          </p>
          {storeUnavailable ? (
            <Banner tone="error" role="alert" data-nwm-store-unavailable="">
              Host 未提供设置存储目录：需要显式 <code>DSH_HOME</code>（写入其下 <code>plugin-data/</code>）或 <code>NO996_MEMORY_SETTINGS_DIR</code>。
              当前无法从界面持久化数据根，请由启动器注入环境变量或配置 Host 配置行。
            </Banner>
          ) : null}
          {rootErrorCode && rootErrorCode !== 'DATA_ROOT_UNCONFIGURED' ? (
            <Banner tone="error" role="alert" data-nwm-root-error={rootErrorCode}>
              当前数据根不可用：{ROOT_ERROR_MESSAGE[rootErrorCode] ?? '校验未通过。'}
            </Banner>
          ) : null}
          <form
            className="nwm-setup__form"
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            <Input
              label="数据根绝对路径 *"
              data-nwm-field="data-root"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="例如 D:\workbench\space-data"
              spellCheck={false}
              autoComplete="off"
              disabled={disabled}
            />
            <p className="nwm-muted nwm-setup__hint">
              校验通过后写入 Host 设置并立即重新连接；相对路径、磁盘根、HOME / DSH_HOME、MyBrain、workbench/memory-engine 与知识库目录会被拒绝。
            </p>
            <div className="nwm-form__actions">
              <Button
                type="submit"
                variant="primary"
                size="md"
                data-nwm-action="save-config"
                disabled={disabled || value.trim().length === 0}
                loading={busy}
              >
                {busy ? '保存并连接中…' : '保存并连接'}
              </Button>
            </div>
          </form>
        </>
      )}

      {error ? (
        <Banner tone="error" role="alert" data-nwm-config-error="">
          {error}
        </Banner>
      ) : null}
    </section>
  )
}

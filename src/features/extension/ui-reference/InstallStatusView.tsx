import { useState } from 'react'
import type { Dispatch } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  Puzzle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { createPreviewNotice } from '../../../local/ui-reference/index.ts'
import type { UiPreviewNotice } from '../../../local/ui-reference/index.ts'
import {
  EXT_SAMPLE_OUTDATED_VERSION,
  EXT_SAMPLE_REQUIRED_VERSION,
  EXT_SAMPLE_VERSION,
  PLATFORM_META,
} from './fixtures.ts'
import type {
  ConnectionPreview,
  ExtensionAction,
  ExtensionReferenceState,
  SampleAccount,
} from './types.ts'

export interface InstallStatusViewProps {
  state: ExtensionReferenceState
  dispatch: Dispatch<ExtensionAction>
  onNotice?: (notice: UiPreviewNotice) => void
}

const CONNECTION_OPTIONS: readonly { value: ConnectionPreview; label: string }[] = [
  { value: 'connected', label: '已连接示例' },
  { value: 'disconnected', label: '未连接示例' },
  { value: 'outdated', label: '待更新示例' },
]

function Step01Illustration() {
  return (
    <div className="extref-illus" aria-hidden="true">
      <div className="extref-illus__bar">
        <span className="extref-illus__dot extref-illus__dot--red" />
        <span className="extref-illus__dot extref-illus__dot--yellow" />
        <span className="extref-illus__dot extref-illus__dot--green" />
        <span className="extref-illus__bar-label">扩展程序管理（示意）</span>
      </div>
      <div className="extref-illus__url">
        <span>chrome://extensions/</span>
        <span>☆</span>
      </div>
      <div className="extref-illus__canvas">
        <div className="extref-illus__ghost-lines">
          <span />
          <span />
          <span />
        </div>
        <div className="extref-illus__menu">
          <div className="extref-illus__menu-item">已安装扩展（3）</div>
          <div className="extref-illus__menu-item">选项与权限</div>
          <div className="extref-illus__menu-item extref-illus__menu-item--active">
            <Puzzle size={13} /> 管理扩展 <span>👆</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Step02Illustration() {
  return (
    <div className="extref-illus" aria-hidden="true">
      <div className="extref-illus__bar">
        <span className="extref-illus__dot extref-illus__dot--red" />
        <span className="extref-illus__dot extref-illus__dot--yellow" />
        <span className="extref-illus__dot extref-illus__dot--green" />
        <span className="extref-illus__bar-label">chrome://extensions</span>
      </div>
      <div className="extref-illus__panel">
        <div className="extref-illus__row">
          <span className="extref-illus__panel-title">
            <Puzzle size={16} /> 扩展程序
          </span>
          <span className="extref-illus__switch-pill">
            开发者模式
            <span className="extref-illus__switch">
              <span />
            </span>
          </span>
        </div>
        <div className="extref-illus__chips">
          <span className="extref-illus__chip extref-illus__chip--active">加载已解压的扩展程序</span>
          <span className="extref-illus__chip">打包扩展程序</span>
          <span className="extref-illus__chip">更新</span>
        </div>
      </div>
    </div>
  )
}

function Step03Illustration() {
  return (
    <div className="extref-illus" aria-hidden="true">
      <div className="extref-illus__bar">
        <span className="extref-illus__dot extref-illus__dot--red" />
        <span className="extref-illus__dot extref-illus__dot--yellow" />
        <span className="extref-illus__dot extref-illus__dot--green" />
        <span className="extref-illus__bar-label">chrome://extensions</span>
      </div>
      <div className="extref-illus__dropzone-wrap">
        <div className="extref-illus__dropzone">
          <span className="extref-illus__drop-icon">
            <Puzzle size={18} />
          </span>
          <strong>将 ZIP 拖入此处松开自动安装</strong>
          <span>支持 Chrome / Edge / 360 / QQ 等 Chromium 浏览器（示意）</span>
        </div>
        <div className="extref-illus__dragging">
          <FolderArchive size={22} />
          <div>
            <strong>zhiyuan-extension.zip</strong>
            <span>拖拽安装中…（示意）</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function accountStatusLabel(account: SampleAccount): string {
  return account.status === 'logged_in' ? '已登录（示例）' : '未登录（示例）'
}

export default function InstallStatusView({ state, dispatch, onNotice }: InstallStatusViewProps) {
  const [copiedPath, setCopiedPath] = useState(false)
  const isConnected = state.connection === 'connected'
  const isOutdated = state.connection === 'outdated'
  const installedVersion = isOutdated ? EXT_SAMPLE_OUTDATED_VERSION : EXT_SAMPLE_VERSION
  const showTutorial = !isConnected || state.showTutorial

  function preview(label: string, target?: string, effect?: string) {
    onNotice?.(createPreviewNotice(label, { target, effect }))
  }

  function handleCopyExtPath() {
    setCopiedPath(true)
    preview('复制扩展地址', 'chrome://extensions/', '仅切换按钮文案，未写入系统剪贴板。')
  }

  return (
    <div className="extref-install" data-testid="extension-install-view">
      <div className="extref-demo-strip">
        <span className="extref-demo-strip__label">连接状态演示</span>
        <div className="extref-demo-strip__options" role="group" aria-label="切换示例连接状态">
          {CONNECTION_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`extref-demo-chip${state.connection === option.value ? ' is-active' : ''}`}
              aria-pressed={state.connection === option.value}
              onClick={() => dispatch({ type: 'set-connection', connection: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
        <span className="extref-demo-strip__note">仅切换本页示例，不探测或连接任何浏览器扩展。</span>
      </div>

      <div className="extref-install__grid">
        <aside className="extref-install__aside">
          <div className="extref-profile-card">
            <div className="extref-profile-card__icon">
              <Puzzle size={38} />
            </div>
            <h2 className="extref-profile-card__title">
              {isConnected
                ? '知源扩展已正常运行（示例）'
                : isOutdated
                  ? '知源扩展需要更新（示例）'
                  : '安装插件，开始找爆款（示例）'}
            </h2>
            <p className="extref-profile-card__desc">
              {isConnected
                ? '示例状态：已接通浏览器沙箱，可浏览账号列表与采集界面。'
                : '示例状态：未连接真实插件，右侧教程仅用于查看安装说明的布局。'}
            </p>
            <div className="extref-profile-card__name">
              <strong>知源</strong>
              <span>v{installedVersion}（示例版本）</span>
            </div>
            <span className="extref-pill">支持 Chrome、Edge、Firefox 和 QQ 浏览器</span>

            <div className="extref-profile-card__status">
              <div className="extref-profile-card__status-title">插件通信检测（示例）</div>
              {isConnected ? (
                <div className="extref-state extref-state--ok">
                  <CheckCircle2 size={16} /> 已成功连接插件 (v{installedVersion}) · 示例
                </div>
              ) : isOutdated ? (
                <div className="extref-state extref-state--warn">
                  <AlertCircle size={16} /> 当前 v{EXT_SAMPLE_OUTDATED_VERSION}，请更新到 v
                  {EXT_SAMPLE_REQUIRED_VERSION}（示例）
                </div>
              ) : (
                <button
                  type="button"
                  className="extref-btn extref-btn--outline extref-btn--block extref-btn--sm"
                  onClick={() => {
                    dispatch({ type: 'set-connection', connection: 'connected' })
                    preview('检测安装状态', '知源示例扩展', '已切换到“已连接示例”状态，未探测真实浏览器插件。')
                  }}
                >
                  <RefreshCw size={14} /> 检测安装状态（示例）
                </button>
              )}
              {!isConnected ? (
                <p className="extref-profile-card__hint">
                  刚安装或重新加载扩展后，请稍候自动探测；若仍未连接，再刷新本页。本页只展示示例状态。
                </p>
              ) : null}
              {isOutdated ? (
                <p className="extref-profile-card__hint">
                  已检测到示例插件 v{EXT_SAMPLE_OUTDATED_VERSION}，工作台需要 v
                  {EXT_SAMPLE_REQUIRED_VERSION} 及以上。请更新后重新加载（示例说明）。
                </p>
              ) : null}

              <button
                type="button"
                className={`extref-btn extref-btn--block ${isOutdated ? 'extref-btn--primary' : isConnected ? 'extref-btn--outline' : 'extref-btn--primary'}`}
                onClick={() =>
                  preview(
                    isOutdated ? '下载更新安装包' : isConnected ? '重新下载安装包' : '下载安装包',
                    'zhiyuan-extension.zip',
                    '只展示下载入口位置，不生成、不下载任何真实文件。',
                  )
                }
              >
                <Download size={15} />
                {isOutdated
                  ? `下载 v${EXT_SAMPLE_REQUIRED_VERSION} 安装包（示例）`
                  : isConnected
                    ? '重新下载安装包（示例）'
                    : '下载安装包（ZIP，示例）'}
              </button>
            </div>

            <div className="extref-profile-card__privacy">
              <ShieldCheck size={14} /> 示例：原生浏览器沙箱运行，Cookie 严守本机
            </div>
          </div>
        </aside>

        <div className="extref-install__main">
          {isConnected ? (
            <div className="extref-install__chrome">
              <button
                type="button"
                className="extref-btn extref-btn--outline extref-btn--sm"
                onClick={() => dispatch({ type: 'toggle-tutorial' })}
              >
                <BookOpen size={14} /> {state.showTutorial ? '返回连接状态' : '查看安装教程'}
              </button>
            </div>
          ) : null}

          {!showTutorial ? (
            <div className="extref-install-stack">
              <section className="extref-card extref-card--pad">
                <div className="extref-conn-banner">
                  <div className="extref-conn-banner__icon">
                    <CheckCircle2 size={24} />
                  </div>
                  <div className="extref-conn-banner__body">
                    <strong>已连接知源 (v{installedVersion}，示例)</strong>
                    <span>受限网页通信正常，可随时浏览账号登录态与采集界面；当前未连接真实插件。</span>
                  </div>
                  <button
                    type="button"
                    className="extref-btn extref-btn--outline extref-btn--sm"
                    onClick={() => {
                      dispatch({ type: 'set-connection', connection: 'connected' })
                      preview('重新检测', '知源示例扩展', '保持“已连接示例”状态，未探测真实插件。')
                    }}
                  >
                    <RefreshCw size={13} /> 重新检测（示例）
                  </button>
                </div>

                <div className="extref-accounts">
                  <h4 className="extref-section-title">平台账号登录态（示例）</h4>
                  <ul className="extref-account-list">
                    {state.accounts.map((account) => (
                      <li key={account.platformId} className="extref-account-row">
                        <div className="extref-account-row__main">
                          <span className="extref-account-row__platform">
                            {PLATFORM_META[account.platformId].label}
                          </span>
                          <span className="extref-account-row__name">{account.displayName}</span>
                          {account.status === 'logged_in' ? (
                            <span className="extref-login-badge extref-login-badge--on">
                              <CheckCircle2 size={12} /> {accountStatusLabel(account)}
                            </span>
                          ) : (
                            <span className="extref-login-badge extref-login-badge--off">
                              {accountStatusLabel(account)}
                            </span>
                          )}
                        </div>
                        {account.status !== 'logged_in' ? (
                          <button
                            type="button"
                            className="extref-btn extref-btn--outline extref-btn--sm"
                            onClick={() =>
                              preview(
                                '前往平台登录',
                                PLATFORM_META[account.platformId].label,
                                '仅展示登录入口位置，不打开平台页面、不读取或复用浏览器登录态。',
                              )
                            }
                          >
                            去登录 <ExternalLink size={11} />
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="extref-info-line">
                  <ShieldCheck size={16} />
                  <span>示例说明：各平台登录状态保存在浏览器本地；当前页面不读取任何账号数据或登录态。</span>
                </div>
              </section>

              <section className="extref-cta-card">
                <div>
                  <h4>连接就绪，马上开启爆款采集（示例）</h4>
                  <p>前往“爆款采集”，可浏览关键词抓取与链接采集的输入、筛选条件和结果反馈。</p>
                </div>
                <button
                  type="button"
                  className="extref-btn extref-btn--primary"
                  onClick={() => dispatch({ type: 'set-tab', tab: 'capture' })}
                >
                  前往爆款采集 <ArrowRight size={15} />
                </button>
              </section>
            </div>
          ) : (
            <div className="extref-tutorial">
              <article className="extref-step-card">
                <div className="extref-step-card__head">
                  <div className="extref-step-card__title">
                    <span className="extref-step-card__num">01</span>
                    <h3>进入扩展程序页</h3>
                  </div>
                  <button
                    type="button"
                    className="extref-copy-chip"
                    onClick={handleCopyExtPath}
                    aria-pressed={copiedPath}
                  >
                    {copiedPath ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedPath ? '已标记复制（示例）' : '复制 chrome://extensions/'}</span>
                  </button>
                </div>
                <p className="extref-step-card__desc">
                  点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入{' '}
                  <code>chrome://extensions/</code> 直接进入。
                </p>
                <Step01Illustration />
              </article>

              <article className="extref-step-card">
                <div className="extref-step-card__head">
                  <div className="extref-step-card__title">
                    <span className="extref-step-card__num">02</span>
                    <h3>打开右上角开关</h3>
                  </div>
                  <span className="extref-soft-badge extref-soft-badge--primary">开发者模式（示例）</span>
                </div>
                <p className="extref-step-card__desc">
                  在扩展程序页面右上角开启【开发者模式】开关，页面上会出现安装本地插件需要用到的操作按钮。
                </p>
                <Step02Illustration />
              </article>

              <article className="extref-step-card">
                <div className="extref-step-card__head">
                  <div className="extref-step-card__title">
                    <span className="extref-step-card__num">03</span>
                    <h3>拖拽安装插件（或解压加载）</h3>
                  </div>
                  <span className="extref-soft-badge">支持拖拽 ZIP（示例）</span>
                </div>
                <p className="extref-step-card__desc">
                  将下载好的 <code>zhiyuan-extension.zip</code>{' '}
                  压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装（示意说明）。
                </p>
                <Step03Illustration />
                <div className="extref-warn-box">
                  <AlertCircle size={18} />
                  <div>
                    <strong>若浏览器提示【无法直接加载压缩文件】或未响应：</strong>
                    <ol>
                      <li>先将下载的 ZIP 压缩包解压为一个文件夹；</li>
                      <li>在扩展程序页面左上角点击【加载已解压的扩展程序】；</li>
                      <li>选择刚才解压出的文件夹，点击确定即可完成安装。</li>
                    </ol>
                  </div>
                </div>
              </article>

              <section className="extref-cta-card">
                <div>
                  <h4>安装完成后，立即同步账号（示例）</h4>
                  <p>返回工作台刷新页面，即可复用浏览器登录态查看采集界面。</p>
                </div>
                <button
                  type="button"
                  className="extref-btn extref-btn--primary"
                  onClick={() => {
                    dispatch({ type: 'set-connection', connection: 'connected' })
                    preview('检测连接状态', '知源示例扩展', '已切换到“已连接示例”状态，未探测真实浏览器扩展。')
                  }}
                >
                  <RefreshCw size={14} /> 检测连接状态（示例）
                </button>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Install-tutorial illustrations for 采集与素材. Purely presentational and
 * local: they never probe the browser, the extension bridge or any account.
 */
import type { ReactNode } from 'react'
import { Glyph } from './icons.tsx'
import type { TutorialStepId } from './options.ts'

export function BrowserMock({ children }: { readonly children: ReactNode }) {
  return (
    <div className="rext-browserMock" aria-hidden="true">
      <div className="rext-browserBar">
        <span className="rext-trafficDot rext-trafficDot--r" />
        <span className="rext-trafficDot rext-trafficDot--y" />
        <span className="rext-trafficDot rext-trafficDot--g" />
        <span className="rext-browserAddress">
          <span>chrome://extensions/</span>
          <Glyph name="puzzle" size={12} />
        </span>
      </div>
      <div className="rext-browserBody">{children}</div>
    </div>
  )
}

export function TutorialIllustration({ step }: { readonly step: TutorialStepId }) {
  if (step === 'open') {
    return (
      <BrowserMock>
        <div className="rext-mockRow">
          <div className="rext-mockSkeleton">
            <span />
            <span />
            <span />
          </div>
          <div className="rext-mockMenu">
            <span className="rext-mockMenuItem">已安装扩展</span>
            <span className="rext-mockMenuItem">选项与权限</span>
            <span className="rext-mockMenuHighlight">
              <Glyph name="puzzle" size={13} /> 管理扩展
            </span>
          </div>
        </div>
      </BrowserMock>
    )
  }
  if (step === 'devmode') {
    return (
      <BrowserMock>
        <div className="rext-mockRow rext-mockRow--between">
          <span className="rext-mockTitle">
            <Glyph name="puzzle" size={15} /> 扩展程序
          </span>
          <span className="rext-mockSwitchWrap">
            开发者模式
            <span className="rext-mockSwitch">
              <span />
            </span>
          </span>
        </div>
        <div className="rext-mockChips">
          <span className="rext-mockChip is-primary">加载已解压的扩展程序</span>
          <span className="rext-mockChip">打包扩展程序</span>
          <span className="rext-mockChip">更新</span>
        </div>
      </BrowserMock>
    )
  }
  if (step === 'drag') {
    return (
      <BrowserMock>
        <div className="rext-dropWrap">
          <div className="rext-dropzone">
            <span className="rext-puzzleTile">
              <Glyph name="puzzle" size={20} />
            </span>
            <strong>将 ZIP 拖入此处松开自动安装</strong>
            <span>支持 Chrome / Edge / 360 / QQ 等 Chromium 浏览器</span>
          </div>
          <div className="rext-zipFloat">
            <Glyph name="folder" size={18} />
            <span>
              <strong>zhiyuan-extension.zip</strong>
              <small>拖拽安装示意</small>
            </span>
          </div>
        </div>
      </BrowserMock>
    )
  }
  return (
    <BrowserMock>
      <div className="rext-syncMock">
        <div className="rext-syncMockHead">
          <span className="rext-mockTitle">
            <Glyph name="plug" size={15} /> 扩展连接检测
          </span>
          <span className="rext-pill rext-pill--accent">待接入</span>
        </div>
        {['扩展通信与版本校验', '平台账号登录态', '本机素材采集'].map((label) => (
          <div key={label} className="rext-syncMockRow">
            <span>{label}</span>
            <span className="rext-syncMockState">未接入</span>
          </div>
        ))}
      </div>
    </BrowserMock>
  )
}

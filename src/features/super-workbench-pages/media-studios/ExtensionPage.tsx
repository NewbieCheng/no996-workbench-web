import { useState } from 'react'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Download,
  FolderOpen,
  Globe2,
  Info,
  Package,
  Pin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  EXTENSION_AFTER_FLOW,
  EXTENSION_BROWSERS,
  EXTENSION_DEFAULT_FOLDER,
  EXTENSION_PLATFORM_LABELS,
  EXTENSION_SITES,
  type ExtensionBrowserId,
  type ExtensionSite,
} from './data.ts'
import {
  clampExtensionStep,
  extensionBrowserById,
  extensionStepsFor,
  extensionZipName,
  summarizeSitePermissions,
  toggleFlag,
} from './model.ts'
import { Field, GuardNote, PageFrame, usePreviewStatus } from './Shared.tsx'
import { Input, Pressable } from '../../../../shared/workbench-ui/client/ui.tsx'

function initialSites(): Record<string, boolean> {
  return { xiaohongshu: false, douyin: false, bilibili: false, wechat: false }
}

export function ExtensionPage(props: SuperPageProps) {
  const { status, say } = usePreviewStatus(
    props.notify,
    '采集与素材为离线说明页：浏览器切换、安装教程步骤、安装包示例状态与授权站点勾选都只在本页生效。',
  )
  const [browserId, setBrowserId] = useState<ExtensionBrowserId>('chrome')
  const [step, setStep] = useState(0)
  const [obtained, setObtained] = useState(false)
  const [detected, setDetected] = useState(false)
  const [sites, setSites] = useState<Record<string, boolean>>(initialSites)
  const [folderNote, setFolderNote] = useState(EXTENSION_DEFAULT_FOLDER)

  const browser = extensionBrowserById(browserId)
  const steps = extensionStepsFor(browserId)
  const currentStep = steps[step] ?? steps[0]
  const siteSummary = summarizeSitePermissions(EXTENSION_SITES, sites)

  const pickBrowser = (next: ExtensionBrowserId, label: string) => {
    if (next === browserId) {
      say(`当前已在 ${label} 安装教程（示例）。`, 'info')
      return
    }
    setBrowserId(next)
    setStep(0)
    say(`已切换为 ${label} 安装教程（示例）：步骤回到第 1 步，地址栏与文件夹名同步更新。`, 'ok')
  }

  const goStep = (next: number, announce = true) => {
    const bounded = clampExtensionStep(next, steps.length)
    if (bounded === step) return
    setStep(bounded)
    if (announce) {
      say(`第 ${bounded + 1} / ${steps.length} 步：${steps[bounded].title}（页内教程切换，不读取浏览器）。`, 'info')
    }
  }

  const prevStep = () => {
    if (step <= 0) return
    goStep(step - 1)
  }

  const nextStep = () => {
    if (step >= steps.length - 1) {
      say('教程已看完：装好并固定知源后，打开小红书或抖音页面即可采集（示例）。本页不会下载或安装任何扩展。', 'info')
      return
    }
    goStep(step + 1)
  }

  const obtainPackage = () => {
    setObtained(true)
    say(`UI 预览：${obtained ? '再次' : ''}记录「获取知源安装包」意图（${extensionZipName(browserId)}，${browser.label} 示例）。未下载文件、未安装扩展、未读取 Cookie。`, 'ok')
  }

  const detectBrowser = () => {
    setDetected(true)
    say('UI 预览：已把页内状态切换为「检测完成 · 示例」；未读取真实浏览器、扩展列表或本地采集通道。', 'ok')
  }

  const copyAddress = () => {
    say(`示例地址：${browser.url}（请手动复制；本页未写入剪贴板、未跳转浏览器）。`, 'info')
  }

  const toggleSite = (site: ExtensionSite) => {
    const next = !sites[site.id]
    setSites((previous) => toggleFlag(previous, site.id))
    say(`站点「${site.label}」已${next ? '勾选为示例授权' : '取消示例授权'}；仅页内状态变化，不改动真实浏览器权限、不读取 Cookie。`, 'info')
  }

  return (
    <PageFrame
      pageId="extension"
      label="采集与素材"
      tagline="左侧是知源采集扩展的离线安装卡与权限说明，右侧按浏览器切换 4 步安装教程；不下载、不安装、不读取真实浏览器。"
      appearance={props.appearance}
      status={status}
      actions={<span className="media-studios-count-pill">知源 v3.7.9 · 示例</span>}
    >
      <div className="media-studios-ext-grid">
        <section className="media-studios-install-card" aria-label="知源安装卡">
          <div className="media-studios-install-top">
            <span className="media-studios-zhi-tile" aria-hidden="true">
              <svg viewBox="0 0 40 40" focusable="false">
                <path d="M20 6 C30 10 33 21 29 30 C20 30 10 25 11 13 C14 9 17 7 20 6 Z" fill="#fff" />
                <path d="M19 29 C19 21 22 15 28 10" stroke="#e85d12" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            <div className="media-studios-zhi-name">
              <div><b>知源</b><span className="media-studios-ver">v3.7.9</span></div>
              <small>浏览器采集扩展 · 本地示例</small>
            </div>
            <span
              className={`media-studios-ext-status${obtained ? ' is-ready' : ''}`}
              data-media-studios-ext-status={obtained ? 'obtained' : 'idle'}
            >
              <i aria-hidden="true" /> {obtained ? '安装包已就绪 · 示例' : '待获取 · 离线示例'}
            </span>
          </div>
          <p className="media-studios-install-desc">
            连接知源扩展，把浏览中的好内容沉淀成创作素材。以下为离线安装说明与状态示例，不会改动真实浏览器。
          </p>

          <div className="media-studios-browser-row" role="group" aria-label="选择浏览器">
            {EXTENSION_BROWSERS.map((item) => {
              const active = item.id === browserId
              return (
                <Pressable
                  key={item.id}
                  type="button"
                  className="media-studios-browser-btn"
                  aria-pressed={active}
                  title={`${item.label} 安装教程（示例）`}
                  data-media-studios-browser={item.id}
                  onClick={() => pickBrowser(item.id, item.label)}
                >
                  <i style={{ background: item.color }} aria-hidden="true">{item.mark}</i>
                  {item.label}
                </Pressable>
              )
            })}
          </div>

          <div className="media-studios-platform-row">
            <span>支持平台（示例）</span>
            {EXTENSION_PLATFORM_LABELS.map((label) => <em key={label}>{label}</em>)}
          </div>

          <Field label="素材归档文件夹" hint="仅页内文本，不创建真实目录">
            <Input
              className="media-studios-input-shell"
              inputClassName="media-studios-input"
              type="text"
              value={folderNote}
              maxLength={40}
              placeholder="给示例素材库起个名字"
              aria-label="素材归档文件夹（仅页内示例）"
              onChange={(event) => setFolderNote(event.target.value)}
            />
          </Field>
          <p className="media-studios-panel-meta">
            当前归档位置：<b>{folderNote.trim() || '未命名文件夹（仅页内示意）'}</b>
          </p>

          <div className="media-studios-check-card">
            <div className="media-studios-check-head">
              <b>安装与连接状态</b>
              <small>页内示例 · 不读取真实浏览器</small>
            </div>
            <div className="media-studios-check-row">
              <span className={`media-studios-check-ico${obtained ? ' is-ok' : ' is-wait'}`} aria-hidden="true">
                {obtained ? <Check size={14} /> : <Circle size={13} />}
              </span>
              <div>
                <b>{obtained ? '安装包已就绪（示例）' : '安装包尚未获取（示例）'}</b>
                <small>{obtained ? '仅在页内记录，未下载真实文件，也未安装扩展' : '点击「获取知源安装包」只切换页内示例状态'}</small>
              </div>
              <span className={`media-studios-check-tag${obtained ? '' : ' is-soft'}`}>{obtained ? '示例就绪' : '待获取'}</span>
            </div>
            <div className="media-studios-check-row">
              <span className={`media-studios-check-ico${detected ? ' is-ok' : ' is-wait'}`} aria-hidden="true">
                {detected ? <Check size={14} /> : <Circle size={13} />}
              </span>
              <div>
                <b>{detected ? '页内检测已完成（示例）' : '尚未检测真实浏览器'}</b>
                <small>{detected ? '仅页内状态切换，未访问浏览器扩展或通讯接口' : '点击「重新检测」只切换页内示例状态'}</small>
              </div>
              <span className={`media-studios-check-tag${detected ? '' : ' is-soft'}`}>{detected ? '示例检测' : '未检测'}</span>
            </div>
            <div className="media-studios-check-row">
              <span className="media-studios-check-ico is-wait" aria-hidden="true"><ShieldCheck size={14} /></span>
              <div>
                <b>登录态按需授权</b>
                <small>仅在实际采集时复用当前站点登录；本页不读取 Cookie 或登录态原文</small>
              </div>
              <span className="media-studios-check-tag is-soft">按需（示例）</span>
            </div>
          </div>

          <div className="media-studios-perm-box" role="group" aria-label="采集授权范围（仅页内示意）">
            <div className="media-studios-sec-head">
              <b>采集授权范围</b>
              <small>{siteSummary.label}</small>
            </div>
            <div className="media-studios-chip-row">
              {EXTENSION_SITES.map((site) => (
                <Pressable
                  key={site.id}
                  type="button"
                  className="media-studios-chip"
                  aria-pressed={Boolean(sites[site.id])}
                  title={site.detail}
                  data-media-studios-site={site.id}
                  onClick={() => toggleSite(site)}
                >
                  {site.label}
                </Pressable>
              ))}
            </div>
            <p className="media-studios-panel-meta">
              已勾选 <b>{siteSummary.granted}</b> / {siteSummary.total} 个站点；只作为页内权限示意，不写入真实浏览器授权。
            </p>
          </div>

          <div className="media-studios-install-actions">
            <Pressable type="button" className="media-studios-primary" data-media-studios-ext-obtain="true" onClick={obtainPackage}>
              <Download size={15} aria-hidden="true" /> {obtained ? '重新获取安装包（仅提示）' : '获取知源安装包（仅提示）'}
            </Pressable>
            <Pressable type="button" className="media-studios-ghost-btn" onClick={detectBrowser}>
              <RefreshCw size={14} aria-hidden="true" /> {detected ? '再次检测（仅提示）' : '重新检测（仅提示）'}
            </Pressable>
          </div>
          <p className="media-studios-panel-note">
            <ShieldCheck size={13} aria-hidden="true" /> 安装包为离线示例，不会真实下载、安装或读取 Cookie 原文
          </p>

          <div className="media-studios-perks">
            <b>装好之后可以做什么</b>
            <div className="media-studios-perk"><i>1</i><span>一键采集小红书、抖音的爆款图文与视频（示例）</span></div>
            <div className="media-studios-perk"><i>2</i><span>素材按任务归档到本机素材库，可继续二次创作</span></div>
            <div className="media-studios-perk"><i>3</i><span>把选中素材带入创作工坊，保留来源备注</span></div>
          </div>
          <div className="media-studios-update-badge">
            <Sparkles size={13} aria-hidden="true" />
            <span>v3.7.9 更新：支持小红书笔记与抖音视频一键入库（示例）</span>
          </div>
        </section>

        <section className="media-studios-tutorial-card" aria-label="分步安装教程">
          <div className="media-studios-tutorial-head">
            <div>
              <div className="media-studios-tut-title">
                <h2>分步安装教程</h2>
                <span className="media-studios-tag">4 步完成 · 示例</span>
              </div>
              <small>以 {browser.label} 为例 · 大约需要 2 分钟</small>
            </div>
            <div className="media-studios-tut-progress">
              <span data-media-studios-ext-progress>第 {step + 1} / {steps.length} 步</span>
              <div className="media-studios-progress-dots" aria-hidden="true">
                {steps.map((_, index) => (
                  <i key={index} className={index < step ? 'is-done' : index === step ? 'is-on' : ''} />
                ))}
              </div>
            </div>
          </div>

          <ol className="media-studios-ext-steps" data-media-studios-browser-active={browserId}>
            {steps.map((item, index) => {
              const active = index === step
              const done = index < step
              return (
                <li
                  key={`${browserId}-${index}`}
                  className={`media-studios-ext-step${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                  data-media-studios-ext-step-item={index}
                >
                  <Pressable
                    type="button"
                    className="media-studios-ext-step-head"
                    aria-current={active ? 'step' : undefined}
                    aria-expanded={active}
                    data-media-studios-ext-step={index}
                    onClick={() => goStep(index)}
                  >
                    <span className="media-studios-ext-step-no" aria-hidden="true">{done ? <Check size={13} /> : `0${index + 1}`}</span>
                    <span className="media-studios-ext-step-title"><b>{item.title}</b><em className="media-studios-tag">{item.badge}</em></span>
                    <span className="media-studios-ext-step-state" aria-hidden="true">
                      {done ? <Check size={14} /> : active ? <ChevronRight size={15} /> : <Circle size={13} />}
                    </span>
                  </Pressable>
                  <div className="media-studios-ext-step-body">
                    <p>{item.desc}</p>
                    <div className="media-studios-ext-demo">
                      {index === 0 ? (
                        <>
                          <span className="media-studios-demo-chip"><Package size={14} aria-hidden="true" /><b>{extensionZipName(browserId)}</b><span>2.4 MB · 示例</span></span>
                          <span className="media-studios-demo-chip"><FolderOpen size={14} aria-hidden="true" /><span>解压到</span><b>{browser.folder}/</b></span>
                        </>
                      ) : null}
                      {index === 1 ? (
                        <div className="media-studios-addrbar">
                          <Globe2 size={14} aria-hidden="true" />
                          <code>{browser.url}</code>
                          <Pressable type="button" className="media-studios-mini-btn" onClick={copyAddress}>
                            <Copy size={12} aria-hidden="true" /> 复制地址（仅提示）
                          </Pressable>
                        </div>
                      ) : null}
                      {index === 2 ? (
                        <span className="media-studios-toggle-mock">
                          <i aria-hidden="true" />
                          {browser.id === 'firefox' ? '允许临时载入附加组件（示意）' : '开发者模式 · 已开启（示意）'}
                        </span>
                      ) : null}
                      {index === 3 ? (
                        <>
                          <span className="media-studios-demo-chip"><FolderOpen size={14} aria-hidden="true" /><span>选中目录</span><b>{browser.folder}</b></span>
                          <span className="media-studios-demo-chip"><Pin size={14} aria-hidden="true" /><span>固定到工具栏</span><b>知源 v3.7.9（示例）</b></span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>

          <div className="media-studios-after-box">
            <div className="media-studios-after-title"><Sparkles size={14} aria-hidden="true" /> 装好之后 · 3 步开始采集（示例）</div>
            <div className="media-studios-after-flow">
              {EXTENSION_AFTER_FLOW.map((text, index) => (
                <span key={text} className="media-studios-after-item">
                  <span className="media-studios-after-node"><i>{index + 1}</i>{text}</span>
                  {index < EXTENSION_AFTER_FLOW.length - 1 ? <ChevronRight size={14} aria-hidden="true" /> : null}
                </span>
              ))}
            </div>
          </div>

          <div className="media-studios-tut-foot">
            <p className="media-studios-tut-tip">
              <Info size={14} aria-hidden="true" />
              <span>当前展开：<b>{currentStep.title}</b>。装好后打开小红书或抖音页面，点击工具栏里的知源图标即可采集；本页所有状态仅作页内演示。</span>
            </p>
            <div className="media-studios-tut-btns">
              <Pressable type="button" className="media-studios-ghost-btn" disabled={step === 0} onClick={prevStep}>
                <ChevronLeft size={15} aria-hidden="true" /> 上一步
              </Pressable>
              <Pressable type="button" className="media-studios-primary" data-media-studios-ext-next="true" onClick={nextStep}>
                {step === steps.length - 1 ? '完成（仅提示）' : '下一步'} <ChevronRight size={15} aria-hidden="true" />
              </Pressable>
            </div>
          </div>
        </section>
      </div>
      <GuardNote>全程离线说明：不打开浏览器、不下载或安装扩展、不读取 Cookie / 登录态、不建立本地采集通道，也不会把示例状态展示为真实安装结果。</GuardNote>
    </PageFrame>
  )
}

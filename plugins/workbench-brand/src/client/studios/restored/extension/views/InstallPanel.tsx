/**
 * 安装与状态 Tab：扩展连接/账号/素材引用概览、安装指引与浏览器教程。
 *
 * 受控展示组件：教程步骤来自宿主草稿，不探测扩展、不下载、不发起通信。
 */
import { Glyph } from '../icons.tsx'
import { TutorialIllustration } from '../tutorial.tsx'
import { TUTORIAL_STEPS, tutorialStepAt, type TutorialStepId } from '../options.ts'
import { Button, Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'

export interface InstallPanelProps {
  readonly uid: string
  readonly entriesCount: number
  readonly tutorialStep: TutorialStepId
  readonly onSelectTutorialStep: (step: TutorialStepId) => void
  readonly onViewMaterials: () => void
}

export function InstallPanel({
  uid, entriesCount, tutorialStep, onSelectTutorialStep, onViewMaterials,
}: InstallPanelProps) {
  const tutorialIndex = TUTORIAL_STEPS.findIndex((step) => step.id === tutorialStep)
  const activeStep = TUTORIAL_STEPS[tutorialIndex >= 0 ? tutorialIndex : 0]
  const stepPanelId = `${uid}-step-panel`
  return (
          <div
            className="rext-panel rext-install"
            role="tabpanel"
            id={`${uid}-panel-install`}
            aria-labelledby={`${uid}-tab-install`}
            data-rext-panel="install"
          >
            {/* Connection / account / material summary cards */}
            <div className="rext-summaryGrid">
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="plug" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">扩展连接</span>
                  <strong className="rext-summaryValue">待接入</strong>
                  <span className="rext-summaryDesc">未检测插件状态；浏览器扩展通信与版本校验将在第二阶段接入。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="user" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">平台账号</span>
                  <strong className="rext-summaryValue">未检测</strong>
                  <span className="rext-summaryDesc">小红书、抖音、B站登录态均未接入检测，不会显示伪造的已登录状态。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="layers" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">素材引用</span>
                  <strong className="rext-summaryValue">{entriesCount} 条</strong>
                  <span className="rext-summaryDesc">仅来自当前空间宿主上下文；没有本地采集或导入的素材。</span>
                  <Button
                    className="rext-btn rext-btn--outline rext-btn--sm rext-summaryAction"
                    variant="outline"
                    onClick={onViewMaterials}
                  >
                    查看素材库 <Glyph name="arrowRight" size={12} />
                  </Button>
                </div>
              </article>
            </div>

            <div className="rext-installLayout">
              {/* Left: extension profile + connection status */}
              <div className="rext-heroCol">
                <div className="rext-heroCard">
                  <h2 className="rext-heroTitle">安装插件，开始找爆款</h2>
                  <p className="rext-heroSub">
                    跟着右侧教程完成安装，接入后抓取抖音、小红书、B站热门笔记；当前阶段仅展示安装指引。
                  </p>
                  <div className="rext-heroIcon" aria-hidden="true">
                    <Glyph name="puzzle" size={40} />
                  </div>
                  <h3 className="rext-heroName">知源</h3>
                  <p className="rext-heroVersion">工作台版 · 版本待接入</p>
                  <span className="rext-heroPill">支持 Chrome、Edge、Firefox 和 QQ 浏览器</span>

                  <div className="rext-statusBox">
                    <div className="rext-statusBoxTitle">插件通信检测</div>
                    <div className="rext-statusBadge is-pending">
                      <Glyph name="alert" size={16} /> 未检测到扩展连接 · 待接入
                    </div>
                    <p className="rext-statusHint">
                      当前不会探测浏览器扩展；安装包下载、版本校验与连接检测将在第二阶段接入，本页不会伪造已安装状态。
                    </p>
                    <Button
                      className="rext-btn rext-btn--outline rext-btn--full"
                      variant="outline"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="refresh" size={13} /> 检测安装状态（待接入）
                    </Button>
                    <Button
                      className="rext-btn rext-btn--primary rext-btn--full"
                      variant="primary"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="download" size={15} /> 下载安装包（待接入）
                    </Button>
                    <p id={`${uid}-install-note`} className="rext-statusHint">
                      未接入下载地址与扩展文件：本页不提供任何下载链接或安装包。
                    </p>
                  </div>

                  <p className="rext-sandboxNote">
                    <Glyph name="shield" size={14} />
                    <span>设计目标：原生浏览器沙箱运行，Cookie 严守本机；扩展尚未接入本页。</span>
                  </p>
                </div>
              </div>

              {/* Right: browser tutorial with side navigation */}
              <div className="rext-tutorialCol">
                <section className="rext-tutorialCard" aria-labelledby={`${uid}-tutorial-title`}>
                  <div className="rext-sectionHead">
                    <div>
                      <h2 className="rext-sectionTitle" id={`${uid}-tutorial-title`}>
                        浏览器安装教程
                      </h2>
                      <p className="rext-sectionSub">
                        按照以下步骤在浏览器中安装知源扩展；本页仅作步骤参考，下载与连接检测待接入。
                      </p>
                    </div>
                    <span className="rext-pill">
                      <Glyph name="book" size={12} /> 安装指引
                    </span>
                  </div>

                  <div className="rext-tutorialBody">
                    <nav className="rext-tutorialNav" aria-label="安装教程步骤">
                      {TUTORIAL_STEPS.map((step) => {
                        const active = step.id === tutorialStep
                        return (
                          <Pressable
                            key={step.id}
                            type="button"
                            className="rext-tutorialNavBtn"
                            aria-current={active ? 'step' : undefined}
                            data-rext-tutorial-step={step.id}
                            onClick={() => onSelectTutorialStep(step.id)}
                          >
                            <span className="rext-stepNumBadge">{step.num}</span>
                            <span className="rext-tutorialNavCopy">
                              <span className="rext-tutorialNavTitle">{step.navTitle}</span>
                              <span className="rext-tutorialNavHint">{step.hint}</span>
                            </span>
                          </Pressable>
                        )
                      })}
                    </nav>

                    <div
                      className="rext-tutorialPanel"
                      id={stepPanelId}
                      role="tabpanel"
                      aria-label={`步骤 ${activeStep.num}：${activeStep.title}`}
                    >
                      <div className="rext-stepHead">
                        <div className="rext-stepHeadMain">
                          <span className="rext-stepBig" aria-hidden="true">
                            {activeStep.num}
                          </span>
                          <h3 className="rext-stepTitle">{activeStep.title}</h3>
                        </div>
                        {activeStep.badge ? (
                          <span className={`rext-stepBadge rext-stepBadge--${activeStep.badgeTone}`}>
                            {activeStep.badge}
                          </span>
                        ) : null}
                      </div>

                      <p className="rext-stepBody">
                        {activeStep.id === 'open' ? (
                          <>
                            点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入{' '}
                            <code className="rext-code">chrome://extensions/</code> 直接进入。
                          </>
                        ) : activeStep.id === 'drag' ? (
                          <>
                            将下载好的 <code className="rext-code">zhiyuan-extension.zip</code>{' '}
                            压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装。
                          </>
                        ) : (
                          activeStep.body
                        )}
                      </p>

                      <TutorialIllustration step={activeStep.id} />

                      {activeStep.id === 'drag' ? (
                        <div className="rext-notice" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>若浏览器提示【无法直接加载压缩文件】或未响应：</strong>
                            <p>1. 先将下载的 ZIP 压缩包解压为一个文件夹；</p>
                            <p>2. 在扩展程序页面左上角点击【加载已解压的扩展程序】；</p>
                            <p>3. 选择刚才解压出的文件夹，点击确定即可完成安装！</p>
                          </div>
                        </div>
                      ) : null}

                      {activeStep.id === 'sync' ? (
                        <div className="rext-notice rext-notice--info" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>当前阶段说明</strong>
                            <p>
                              浏览器扩展检测、版本校验与平台账号同步尚未接入，不会发起任何通信，也不会显示已连接或已登录状态。
                            </p>
                          </div>
                        </div>
                      ) : null}

                      <div className="rext-stepPager">
                        <Button
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          variant="outline"
                          disabled={tutorialIndex <= 0}
                          onClick={() => onSelectTutorialStep(tutorialStepAt(tutorialStep, -1))}
                        >
                          <Glyph name="arrowLeft" size={13} /> 上一步
                        </Button>
                        <span className="rext-stepCounter" aria-live="polite">
                          第 {tutorialIndex + 1} / {TUTORIAL_STEPS.length} 步
                        </span>
                        <Button
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          variant="outline"
                          disabled={tutorialIndex >= TUTORIAL_STEPS.length - 1}
                          onClick={() => onSelectTutorialStep(tutorialStepAt(tutorialStep, 1))}
                        >
                          下一步 <Glyph name="arrowRight" size={13} />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="rext-ctaCard">
                    <div>
                      <h4 className="rext-ctaTitle">安装完成后，立即同步账号</h4>
                      <p className="rext-ctaDesc">
                        返回工作台刷新页面，接入后即可复用浏览器登录态直接采集作品；当前阶段仅展示安装指引，检测与同步待接入。
                      </p>
                    </div>
                    <Button className="rext-btn rext-btn--primary" variant="primary" disabled>
                      <Glyph name="refresh" size={14} /> 检测连接状态（待接入）
                    </Button>
                  </div>
                </section>
              </div>
            </div>
          </div>
  )
}

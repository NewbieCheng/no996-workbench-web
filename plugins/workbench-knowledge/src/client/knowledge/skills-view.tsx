/** Controlled skills tab: local skill cards, filters and non-execution notice. */
import { IconSkillOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Banner, Button, Chip, EmptyState, Pressable, SearchField } from '../../../../../shared/workbench-ui/client/ui'
import { filterSkills, skillCategories } from './project-model'
import { formatTime, shortHash, skillHash, skillIsValid, skillSourceText } from './model'
import type { UiMode } from '../../../../../shared/workbench-ui/client/ui-mode'

export interface SkillsViewProps {
  uiMode: UiMode
  skills: any[]
  skillCategoryFilter: string
  setSkillCategoryFilter: (value: string) => void
  skillQuery: string
  setSkillQuery: (value: string) => void
  openDoc: (rel: string) => Promise<void> | void
}

export function SkillsView(props: SkillsViewProps) {
  const { uiMode, skills, skillCategoryFilter, setSkillCategoryFilter, skillQuery, setSkillQuery, openDoc } = props
    const categories = skillCategories(skills)
    const visibleSkills = filterSkills(skills, skillCategoryFilter, skillQuery)
    return (
      <>
        <div className="nkb-section-head">
          <div>
            <h2 className="wb-section-title">技能库</h2>
            <p className="nkb-panel__note">按你想完成的任务找技能。这里展示已收录的能力，能否直接使用取决于工作台配置。</p>
          </div>
        </div>
        <div className="nkb-project-tools">
          <div className="nkb-project-filters" role="group" aria-label="技能分类筛选">
            {categories.map((c) => (
              <Pressable
                key={c}
                className={`nkb-project-filter ${skillCategoryFilter === c ? 'is-active' : ''}`.trim()}
                aria-pressed={skillCategoryFilter === c}
                onClick={() => setSkillCategoryFilter(c)}
                data-nkb-skill-category-filter={c}
              >{c}</Pressable>
            ))}
          </div>
          <div className="nkb-project-tools__right">
            <SearchField
              value={skillQuery}
              onChange={(value) => setSkillQuery(value)}
              placeholder="搜索任务或技能名，如「排版」"
              ariaLabel="搜索技能"
              size="sm"
              inputData={{ 'data-nkb-skill-search': '' }}
            />
          </div>
        </div>
        {skills.length === 0 ? (
          <div className="nkb-panel" data-nkb-skills-empty="">
            <EmptyState
              icon={<IconSkillOutlineRegular size={18} />}
              title="还没有收录 Skill"
              hint="在本地进入 08-AI工具与工作流/01-Skills技能库/，新建一个技能目录并放入带 name、description 的 SKILL.md，或直接复制技能文件夹到这里；插件会自动识别整包内容与修订。"
            />
          </div>
        ) : visibleSkills.length === 0 ? (
          <div className="nkb-project-nomatch" data-nkb-skills-nomatch="">
            <p className="nkb-muted">没有匹配的技能。</p>
            <Button variant="secondary" size="sm" onClick={() => { setSkillCategoryFilter('全部'); setSkillQuery('') }} data-nkb-skill-clear-filter="">清除筛选</Button>
          </div>
        ) : (
          <div className="nkb-skill-grid" data-nkb-skills="">
            {visibleSkills.map((s: any, index: number) => {
              const valid = skillIsValid(s)
              const title = String(s.displayName || s.name || s.rel || '未命名技能')
              const category = String(s.category || '')
              return (
                <article
                  key={s.rel || s.name || index}
                  className="nkb-skill-card2"
                  data-nkb-skill={s.rel || s.name}
                  data-skill-status={valid ? 'valid' : 'invalid'}
                  data-skill-valid={valid ? 'true' : 'false'}
                >
                  <div className="nkb-skill-card2__head">
                    <h3>{title}</h3>
                    {category ? <Chip>{category}</Chip> : null}
                  </div>
                  <p className="nkb-skill-card2__desc">{s.description || '（缺少 description）'}</p>
                  {!valid ? (
                    uiMode === 'developer' ? (
                      <div data-skill-error="">
                        <Banner tone="error" role="alert">
                          {s.error || 'SKILL.md 格式无效'}
                          {s.updatedAt ? <span className="nkb-muted"> · 保留上次有效记录（{formatTime(s.updatedAt)}）</span> : null}
                        </Banner>
                      </div>
                    ) : (
                      <p className="nkb-skill-card2__invalid" data-skill-error="">说明文件不完整，暂不可用</p>
                    )
                  ) : null}
                  {s.input ? <p className="nkb-skill-card2__io"><span>你提供</span>{String(s.input)}</p> : null}
                  {s.output ? <p className="nkb-skill-card2__io"><span>你得到</span>{String(s.output)}</p> : null}
                  {uiMode === 'developer' ? (
                    <dl className="nkb-fields nkb-fields--skills">
                      <div className="nkb-field"><dt>来源</dt><dd data-skill-source="">{skillSourceText(s)}</dd></div>
                      <div className="nkb-field"><dt>声明版本</dt><dd data-skill-version="">{s.version || `本地修订 r${s.revision ?? 0}`}</dd></div>
                      <div className="nkb-field"><dt>本地修订</dt><dd data-skill-revision="">r{s.revision ?? 0}</dd></div>
                      <div className="nkb-field"><dt>整包 Hash</dt><dd className="nkb-mono" title={skillHash(s)} data-skill-hash={skillHash(s)}>{skillHash(s) ? shortHash(skillHash(s)) : '—'}</dd></div>
                      <div className="nkb-field"><dt>最近变更</dt><dd>{formatTime(s.updatedAt || s.detectedAt)}</dd></div>
                      <div className="nkb-field"><dt>包内文件</dt><dd>{Array.isArray(s.files) && s.files.length > 0 ? `${s.files.length} 个：${s.files.join('、')}` : '—'}</dd></div>
                      <div className="nkb-field"><dt>DSH 生效版本</dt><dd data-skill-host-effective="">{!s.hostEffective || s.hostEffective.status === 'unknown' ? '未知（插件不安装、不启用）' : `${s.hostEffective.status}${s.hostEffective.version ? ` · ${s.hostEffective.version}` : ''}`}</dd></div>
                    </dl>
                  ) : null}
                  <details className="nkb-skill-card2__example">
                    <summary>看使用示例</summary>
                    <div className="nkb-skill-card2__example-body">
                      {s.example ? <p>“{String(s.example)}”</p> : <p className="nkb-muted">暂无使用示例。</p>}
                      <p className="nkb-muted">原技能名　{s.name || title}</p>
                      <div className="nkb-row">
                        <Button variant="secondary" size="sm" onClick={() => void openDoc(`${s.rel}/SKILL.md`)} data-nkb-open-skill={s.rel}>查看 SKILL.md</Button>
                      </div>
                    </div>
                  </details>
                </article>
              )
            })}
          </div>
        )}
        <div data-nkb-skills-notice="">
          <Banner tone="info">
            放在 <span className="nkb-mono">{'08-AI工具与工作流/01-Skills技能库/<技能名>/SKILL.md'}</span> 的技能会被收录与版本追踪；这里<strong>绝不执行脚本、不联网、不安装、不启用、不注入指令</strong>，收录不代表可直接运行。
          </Banner>
        </div>
      </>
    )
}

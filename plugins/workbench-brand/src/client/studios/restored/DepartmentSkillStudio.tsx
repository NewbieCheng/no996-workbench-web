/**
 * Reusable restored Studio surface for department Skill panels
 * (`合规审核` / `商务提案`).
 *
 * Reuses the exact RestoredHeader + `创作 | 历史` view switcher + StudioHistoryView
 * + official ChatDock session handoff used by the 17 existing Studio pages.
 * Zero custom chat UI, zero duplicate scheduler, zero fake model outputs.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Briefcase, Copy, Send, ShieldCheck } from 'lucide-react'
import { Checkbox } from '@deepseek-ai/dsh-client-ui-primitives'
import type { NativeChatDockHandle } from '../../chat/index.ts'
import { createStudioStorage } from '../../studio-storage.ts'
import { nativeRpc } from '../../stage3/api.ts'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import { copyTextToClipboard } from '../clipboard.ts'
import complianceHtml from './compliance.html'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'

export type DepartmentPanelKind = 'legal-review' | 'business-brief'

interface PanelConfig {
  readonly kind: DepartmentPanelKind
  readonly storagePageId: string
  readonly title: string
  readonly subtitle: string
  readonly presetId: string
  readonly skillId: string
  readonly backupSkillId: string
  readonly primaryCta: string
  readonly topicLabel: string
  readonly topicPlaceholder: string
  readonly bodyLabel: string
  readonly bodyPlaceholder: string
  readonly notesLabel: string
  readonly notesPlaceholder: string
  readonly checkGroupLabel: string
  readonly checks: readonly { readonly id: string; readonly label: string }[]
}

const PANEL_CONFIGS: Record<DepartmentPanelKind, PanelConfig> = {
  'legal-review': {
    kind: 'legal-review',
    storagePageId: 'dept-legal-review',
    title: '合规审核',
    subtitle: '广告法禁用词、证据依据与素材授权独立复核',
    presetId: 'no996-review',
    skillId: 'no996-dept-legal-compliance',
    backupSkillId: 'no996-studio-review-draft',
    primaryCta: '发起合规复核',
    topicLabel: '待审内容标题',
    topicPlaceholder: '例如：秋季新品公众号首发长文 / 30 秒宣传片口播',
    bodyLabel: '待审正文 / 物料摘要',
    bodyPlaceholder: '粘贴待核查的文案、标题、详情页卖点、视频口播或图片回执说明…',
    notesLabel: '来源依据 / 授权说明（可选）',
    notesPlaceholder: '例如：检测报告链接、字体/图片授权说明、活动规则截止时间等',
    checkGroupLabel: '审查维度',
    checks: [
      { id: 'ad-words', label: '广告禁用词与绝对化用语' },
      { id: 'evidence', label: '功效 / 数据 / 背书依据' },
      { id: 'copyright', label: '版权与素材授权回执' },
      { id: 'consistency', label: '跨图文音视频一致性' },
      { id: 'risk', label: '价格 / 赠品 / 履约歧义' },
    ],
  },
  'business-brief': {
    kind: 'business-brief',
    storagePageId: 'dept-business-brief',
    title: '商务提案',
    subtitle: '合作渠道策略、客户简报与权益沟通话术',
    presetId: 'no996-text',
    skillId: 'no996-dept-business-brief',
    backupSkillId: 'no996-studio-material-organize',
    primaryCta: '生成商务提案',
    topicLabel: '合作主题 / 目标客户',
    topicPlaceholder: '例如：秋季新品达人分销合作简报 / 门店联营提案',
    bodyLabel: '产品卖点与合作背景',
    bodyPlaceholder: '填写产品核心卖点、目标人群、报价或返佣政策边界…',
    notesLabel: '渠道约束 / 交付要求（可选）',
    notesPlaceholder: '例如：账期要求、期望上线节奏、需协同法务或内容部的事项',
    checkGroupLabel: '目标渠道',
    checks: [
      { id: 'private', label: '私域社群' },
      { id: 'kol', label: '达人分销' },
      { id: 'retail', label: '门店联营' },
      { id: 'b2b', label: '企业大客户' },
    ],
  },
}

interface DeptDraft {
  readonly topic: string
  readonly body: string
  readonly notes: string
  readonly selectedChecks: readonly string[]
}

export interface DepartmentSkillStudioProps {
  readonly kind: DepartmentPanelKind
  readonly spaceId?: string | null
  readonly chatDock?: NativeChatDockHandle | null
  readonly writeDraft?: (sessionId: string, text: string) => boolean
  readonly openWorkbench?: () => void
  readonly openConversation?: () => void
}

function compilePrompt(cfg: PanelConfig, draft: DeptDraft): string {
  const checkedLabels = cfg.checks
    .filter((c) => draft.selectedChecks.includes(c.id))
    .map((c) => c.label)
  return [
    `请优先调用 Skill \`${cfg.skillId}\`（不可用时回退 \`${cfg.backupSkillId}\`）完成以下「${cfg.title}」任务：`,
    '',
    `- 主题：${draft.topic.trim() || '未填写'}`,
    `- ${cfg.checkGroupLabel}：${checkedLabels.length > 0 ? checkedLabels.join('、') : '默认全部'}`,
    '',
    `## ${cfg.bodyLabel}`,
    draft.body.trim(),
    draft.notes.trim() ? `\n## ${cfg.notesLabel}\n${draft.notes.trim()}` : '',
    '',
    cfg.kind === 'legal-review'
      ? '要求：严格独立只读核对，不直接篡改原稿；输出结论、风险等级、逐项问题与修改建议，并标明无法核验项。'
      : '要求：输出结构化 Markdown 商务提案摘要（渠道分层、合作权益与话术、里程碑与待确认事项），严禁虚构客户数据或合同承诺。',
  ].filter(Boolean).join('\n')
}

export function DepartmentSkillStudio({
  kind,
  spaceId,
  chatDock,
  writeDraft,
  openWorkbench,
  openConversation,
}: DepartmentSkillStudioProps) {
  useRestoredStyle(`${restoredCss}\n${visualCss}`)
  const cfg = PANEL_CONFIGS[kind]
  const storage = useMemo(() => createStudioStorage(), [])
  const [localReview, setLocalReview] = useState(kind === 'legal-review')
  const [view, setView] = useState<StudioViewMode>('work')
  const [topic, setTopic] = useState('')
  const [body, setBody] = useState('')
  const reviewBody = useRef(body)
  useEffect(() => { reviewBody.current = body }, [body])
  const [notes, setNotes] = useState('')
  const [selectedChecks, setSelectedChecks] = useState<string[]>(() => cfg.checks.map((c) => c.id))
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<{ tone: 'ok' | 'warn' | 'error'; text: string } | null>(null)
  const [lastSessionId, setLastSessionId] = useState('')

  const history = useStudioHistory<DeptDraft>(
    { spaceId: spaceId ?? undefined, projectId: null, studioStorage: storage },
    cfg.storagePageId,
  )

  useEffect(() => {
    setSelectedChecks(cfg.checks.map((c) => c.id))
    setStatusMsg(null)
  }, [cfg.kind])

  const currentDraft = useMemo<DeptDraft>(
    () => ({ topic, body, notes, selectedChecks }),
    [topic, body, notes, selectedChecks],
  )

  const toggleCheck = (id: string) => {
    setSelectedChecks((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleCopyPrompt = async () => {
    const text = compilePrompt(cfg, currentDraft)
    const copied = await copyTextToClipboard(text)
    if (copied.ok) {
      setStatusMsg({ tone: 'ok', text: '指令已复制' })
    } else {
      setStatusMsg({ tone: 'warn', text: '复制失败，请手动复制' })
    }
  }

  const handleSubmit = useCallback(async () => {
    if (!body.trim()) {
      setStatusMsg({ tone: 'warn', text: `请先填写「${cfg.bodyLabel}」` })
      return
    }
    if (submitting) return
    setSubmitting(true)
    setStatusMsg(null)
    const promptText = compilePrompt(cfg, currentDraft)
    let sessionId = ''
    try {
      const created = await nativeRpc<{ sessionId?: string }>('session/create', {
        request: { agentPreset: cfg.presetId },
      })
      sessionId = typeof created?.sessionId === 'string' ? created.sessionId : ''
      if (sessionId) setLastSessionId(sessionId)

      await history.save(
        topic.trim() || `${cfg.title} · ${new Date().toLocaleString()}`,
        currentDraft,
        body.trim().slice(0, 120),
        { kind: 'manual', sessionId: sessionId || undefined },
      )

      if (sessionId && chatDock) {
        chatDock.open({ target: sessionId, presentation: 'dock', label: cfg.title })
        let wrote = writeDraft?.(sessionId, promptText)
        // The native composer mounts asynchronously after opening a new dock.
        for (let attempt = 0; writeDraft && !wrote && attempt < 8; attempt++) {
          await new Promise((resolve) => setTimeout(resolve, 100))
          wrote = writeDraft(sessionId, promptText)
        }
        if (!wrote) {
          const copied = await copyTextToClipboard(promptText)
          setStatusMsg(
            copied.ok
              ? { tone: 'ok', text: '已打开专属会话并复制指令，请粘贴发送' }
              : { tone: 'warn', text: '已打开专属会话，但复制失败，请手动复制草稿区的指令后发送' },
          )
        } else {
          setStatusMsg({ tone: 'ok', text: '已填入专属会话草稿，确认后发送' })
        }
      } else {
        const copied = await copyTextToClipboard(promptText)
        setStatusMsg(
          copied.ok
            ? { tone: 'ok', text: '已保存记录并复制指令，请前往对话发送' }
            : { tone: 'warn', text: '已保存记录，但复制失败，请手动复制草稿区的指令后前往对话发送' },
        )
        openConversation?.()
      }
    } catch (err) {
      setStatusMsg({ tone: 'error', text: err instanceof Error ? err.message : '发起失败，草稿已保留' })
    } finally {
      setSubmitting(false)
    }
  }, [body, submitting, cfg, currentDraft, topic, history, chatDock, writeDraft, openConversation])

  const handleRestore = (entry: StudioHistoryEntry<DeptDraft>) => {
    const data = entry.data
    if (!data) return
    setTopic(data.topic ?? '')
    setBody(data.body ?? '')
    setNotes(data.notes ?? '')
    setSelectedChecks(Array.isArray(data.selectedChecks) && data.selectedChecks.length > 0
      ? [...data.selectedChecks]
      : cfg.checks.map((c) => c.id))
    setView('work')
    setStatusMsg({ tone: 'ok', text: '已回填历史记录到编辑区' })
  }

  const Icon = cfg.kind === 'legal-review' ? ShieldCheck : Briefcase

  return (
    <RestoredRoot pageId={cfg.storagePageId}>
      {kind === 'legal-review' && (
        <iframe
          title="本地合规预审"
          hidden={!localReview}
          style={{ width: '100%', height: 'calc(100dvh - 64px)', border: 0 }}
          srcDoc={complianceHtml}
          onLoad={(event) => {
            event.currentTarget.contentDocument?.addEventListener('open-review', (event) => {
              const draft = (event as CustomEvent<string>).detail
              if (draft) {
                if (reviewBody.current && reviewBody.current !== draft && !window.confirm('用当前稿替换 AI 复核区的正文？')) return
                setBody(draft)
                setView('work')
              }
              setLocalReview(false)
            })
          }}
        />
      )}
      {(!localReview || kind !== 'legal-review') && <>
      <RestoredHeader
        title={cfg.title}
        leading={kind === 'legal-review' && (
          <StudioViewSwitch
            view={view}
            onChange={setView}
            historyCount={history.entries.length}
          />
        )}
        compact={kind === 'legal-review' && (
          <StudioViewCompactSelect
            view={view}
            onChange={setView}
            historyCount={history.entries.length}
          />
        )}
        actions={(
          <>
            {kind === 'legal-review' && (
              <RestoredTopbarButton onClick={() => setLocalReview(true)}>本地预审</RestoredTopbarButton>
            )}
            {openWorkbench ? (
              <RestoredTopbarButton onClick={openWorkbench}>总控台</RestoredTopbarButton>
            ) : null}
            <RestoredTopbarButton onClick={() => void handleCopyPrompt()}>
              <Copy size={13} aria-hidden="true" />
              <span>复制指令</span>
            </RestoredTopbarButton>
            {lastSessionId && chatDock ? (
              <RestoredTopbarButton onClick={() => chatDock.open({ target: lastSessionId, presentation: 'dock', label: cfg.title })}>
                打开会话
              </RestoredTopbarButton>
            ) : null}
            <RestoredTopbarButton
              primary
              disabled={submitting}
              onClick={() => void handleSubmit()}
            >
              <Send size={13} aria-hidden="true" />
              <span>{submitting ? '准备中…' : cfg.primaryCta}</span>
            </RestoredTopbarButton>
          </>
        )}
      />

      <RestoredBody>
        {view === 'history' ? (
          <StudioHistoryView
            pageLabel={cfg.title}
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onSaveCurrent={() => void history.save(topic.trim() || cfg.title, currentDraft, body.slice(0, 120))}
            onRetry={() => void history.reload()}
            onRestore={handleRestore}
            onDelete={(id) => void history.remove(id)}
          />
        ) : (
          <div
            style={{
              width: '100%',
              maxWidth: 920,
              margin: '0 auto',
              padding: '20px 0 36px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, color: 'var(--muted-foreground)' }}>
                <Icon size={15} aria-hidden="true" />
                <span>预设：{cfg.presetId}</span>
                <span>·</span>
                <span>Skill：<code>{cfg.skillId}</code></span>
              </span>
              {statusMsg ? (
                <RestoredTopbarStatus tone={statusMsg.tone === 'error' ? 'error' : 'info'}>
                  {statusMsg.text}
                </RestoredTopbarStatus>
              ) : null}
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.topicLabel}</span>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.currentTarget.value)}
                placeholder={cfg.topicPlaceholder}
                style={{
                  width: '100%',
                  height: 38,
                  padding: '0 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  fontSize: 13.5,
                }}
              />
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.checkGroupLabel}</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
                {cfg.checks.map((item) => (
                  <label key={item.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <Checkbox
                      checked={selectedChecks.includes(item.id)}
                      onChange={() => toggleCheck(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.bodyLabel} <span style={{ color: 'var(--primary)' }}>*</span></span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.currentTarget.value)}
                placeholder={cfg.bodyPlaceholder}
                rows={10}
                style={{
                  width: '100%',
                  minHeight: 220,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  fontSize: 13.5,
                  lineHeight: 1.65,
                  resize: 'vertical',
                }}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{cfg.notesLabel}</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.currentTarget.value)}
                placeholder={cfg.notesPlaceholder}
                rows={3}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  fontSize: 13,
                  lineHeight: 1.55,
                  resize: 'vertical',
                }}
              />
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <RestoredTopbarButton onClick={() => void handleCopyPrompt()}>复制指令</RestoredTopbarButton>
              <RestoredTopbarButton primary disabled={submitting} onClick={() => void handleSubmit()}>
                {submitting ? '正在创建专属会话…' : cfg.primaryCta}
              </RestoredTopbarButton>
            </div>
          </div>
        )}
      </RestoredBody>
      </>}
    </RestoredRoot>
  )
}

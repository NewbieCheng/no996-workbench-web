/**
 * P3-13 只读历史视图：记录归一化、详情构建与会议回放选择状态。
 * 缺失字段一律标“未提供”，不补造；视图不触发任何写入。
 */
import { NOT_PROVIDED, ORIGIN_LABELS, ResultHistoryError, failure, isRecord, notProvided, provided, trustedOrigin, type AttachmentDetail, type CandidateInput, type CandidateRecord, type FailureResult, type HistoryBadge, type HistoryDetail, type HistoryListItem, type MaterialDetail, type NormalizedHistoryRecord, type NormalizedInvocation, type NormalizedSkill, type ProvidedField, type ResultMaterial, type ResultOrigin, type SkillDetail, type SkillEvidenceDetail, type VerifiedInvocation } from './result-history-model.ts'

function normalizeMaterials(raw: unknown): ResultMaterial[] {
  const result: ResultMaterial[] = []
  if (!Array.isArray(raw)) return result
  for (const item of raw) {
    if (!isRecord(item) || item.authorized === false || typeof item.name !== 'string' || !item.name.trim()) continue
    result.push({ name: item.name.trim(), ...(typeof item.version === 'string' && item.version.trim() ? { version: item.version.trim() } : {}), ...(typeof item.excerpt === 'string' && item.excerpt.trim() ? { excerpt: item.excerpt.trim() } : {}) })
  }
  return result
}
export function normalizeHistoryRecord(raw: unknown, origin: ResultOrigin): NormalizedHistoryRecord {
  if (!isRecord(raw)) throw new ResultHistoryError('INVALID_INPUT', '历史记录必须是对象')
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  if (!id) throw new ResultHistoryError('INVALID_INPUT', '历史记录缺少 id')
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 200) : '未命名记录'
  const createdAt = typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : null
  const input = isRecord(raw.input) ? raw.input : {}, rawPrompt = input.prompt ?? raw.prompt
  const prompt = typeof rawPrompt === 'string' && rawPrompt.trim() ? rawPrompt.trim() : undefined
  const materials = normalizeMaterials(input.materials), output = isRecord(raw.output) ? raw.output : {}, rawText = output.text ?? raw.content
  const outputText = typeof rawText === 'string' && rawText.trim() ? rawText.trim() : undefined
  const outputMissingReason = typeof output.missingReason === 'string' && output.missingReason.trim() ? output.missingReason.trim() : undefined
  const attachments: { attachmentId?: string; mediaType?: string; bytes?: number }[] = []
  if (Array.isArray(output.attachments)) for (const item of output.attachments) {
    if (!isRecord(item)) continue
    const attachmentId = typeof item.attachmentId === 'string' && item.attachmentId ? item.attachmentId : typeof item.id === 'string' && item.id ? item.id : undefined
    if (!attachmentId) continue
    attachments.push({ attachmentId, ...(typeof item.mediaType === 'string' ? { mediaType: item.mediaType } : {}), ...(typeof item.bytes === 'number' ? { bytes: item.bytes } : {}) })
  }
  let skill: NormalizedSkill | undefined
  if (isRecord(raw.skill)) {
    const source = raw.skill, inv = isRecord(source.invocation) && source.invocation.mode === 'tool' ? source.invocation : null
    const hasExampleConfig = Object.prototype.hasOwnProperty.call(source, 'exampleConfig') && source.exampleConfig !== undefined && source.exampleConfig !== null
    skill = {
      ...(typeof source.name === 'string' && source.name.trim() ? { name: source.name.trim() } : {}),
      ...(typeof source.version === 'string' && source.version.trim() ? { version: source.version.trim() } : {}),
      ...(hasExampleConfig ? { exampleConfig: structuredClone(source.exampleConfig) } : {}), hasExampleConfig,
      ...(inv ? { invocation: {
        mode: 'tool' as const, ...(typeof inv.sourceKind === 'string' ? { sourceKind: inv.sourceKind } : {}),
        ...(typeof inv.toolCallId === 'string' && inv.toolCallId ? { toolCallId: inv.toolCallId } : {}),
        ...(typeof inv.callSeq === 'number' && Number.isFinite(inv.callSeq) ? { callSeq: inv.callSeq } : {}),
        ...(typeof inv.resultSeq === 'number' && Number.isFinite(inv.resultSeq) ? { resultSeq: inv.resultSeq } : {}),
        ...(typeof inv.contentHash === 'string' ? { contentHash: inv.contentHash } : {}),
      } } : {}),
    }
  }
  // raw.origin / raw.mode / raw.sourceMode / raw.verified 一律忽略：只有可信入口传入的 origin 有效。
  return { id, title, createdAt, origin, materials, attachments, ...(prompt ? { prompt } : {}), ...(outputText ? { outputText } : {}), ...(outputMissingReason ? { outputMissingReason } : {}), ...(skill ? { skill } : {}) }
}
export function originBadge(origin: ResultOrigin): HistoryBadge {
  return origin === 'live' ? { text: '正式', tone: 'neutral', color: 'default' } : { text: ORIGIN_LABELS[origin], tone: 'info', color: 'blue' }
}
function materialDetail(m: ResultMaterial): MaterialDetail {
  return { name: m.name, version: m.version ? provided(m.version) : notProvided('未提供资料版本'), excerpt: m.excerpt ? provided(m.excerpt) : notProvided('未提供可见摘录') }
}
function attachmentDetail(a: { attachmentId?: string; mediaType?: string; bytes?: number }): AttachmentDetail {
  return { attachmentId: a.attachmentId ? provided(a.attachmentId) : notProvided('未提供附件标识'), mediaType: a.mediaType ? provided(a.mediaType) : notProvided('未提供附件类型'), bytes: typeof a.bytes === 'number' ? provided(a.bytes) : notProvided('未提供附件大小') }
}
function invocationEvidence(inv: NormalizedInvocation | VerifiedInvocation): SkillEvidenceDetail {
  const contentHash = 'contentHash' in inv ? inv.contentHash : undefined
  return {
    kind: 'invocation', label: '实际调用证据', executed: true, mode: 'tool',
    toolCallId: inv.toolCallId ? provided(inv.toolCallId) : notProvided('未提供调用标识'),
    callSeq: typeof inv.callSeq === 'number' ? provided(inv.callSeq) : notProvided('未提供调用序号'),
    resultSeq: typeof inv.resultSeq === 'number' ? provided(inv.resultSeq) : notProvided('未提供结果序号'),
    ...(contentHash ? { contentHash } : {}),
  }
}
function skillEvidenceFor(origin: ResultOrigin, skill: NormalizedSkill): SkillEvidenceDetail {
  const config = (): unknown => structuredClone(skill.exampleConfig)
  if (origin === 'demo') return skill.hasExampleConfig
    ? { kind: 'example_config', label: '示例配置，未执行', executed: false, config: config() }
    : { kind: 'none', label: NOT_PROVIDED, executed: false, reason: '未提供 Skill 示例配置' }
  if (skill.invocation?.toolCallId && typeof skill.invocation.callSeq === 'number' && typeof skill.invocation.resultSeq === 'number') return invocationEvidence(skill.invocation)
  if (origin === 'external' && skill.hasExampleConfig) return { kind: 'example_config', label: '示例配置，未执行', executed: false, config: config() }
  return { kind: 'none', label: NOT_PROVIDED, executed: false, reason: origin === 'live' ? '未提供真实 Skill 调用证据' : '未提供 Skill 示例配置或调用证据' }
}
export function historyDetailFromRecord(record: NormalizedHistoryRecord): HistoryDetail {
  const prompt = record.prompt ? provided(record.prompt) : notProvided('未提供输入提示词')
  const materials = record.materials.length ? provided(record.materials.map(materialDetail)) : notProvided('未提供授权资料')
  const skill: ProvidedField<SkillDetail> = record.skill && (record.skill.name || record.skill.version || record.skill.hasExampleConfig || record.skill.invocation)
    ? provided({
        name: record.skill.name ? provided(record.skill.name) : notProvided('未提供 Skill 名称'),
        version: record.skill.version ? provided(record.skill.version) : notProvided('未提供 Skill 版本'),
        evidence: skillEvidenceFor(record.origin, record.skill),
      })
    : notProvided('未提供 Skill 记录')
  return {
    id: record.id, origin: record.origin, originLabel: ORIGIN_LABELS[record.origin], badge: originBadge(record.origin),
    readOnly: record.origin !== 'live', replay: record.origin !== 'live', title: record.title,
    createdAt: record.createdAt === null ? notProvided('未提供创建时间') : provided(record.createdAt), verification: 'unverified',
    input: { prompt, materials },
    output: {
      text: record.outputText ? provided(record.outputText) : notProvided(record.outputMissingReason ?? '未提供输出正文'),
      attachments: record.attachments.map(attachmentDetail), missingReason: record.outputText ? null : (record.outputMissingReason ?? '未提供输出正文'),
    },
    skill,
  }
}

export function normalizeCandidateInput(raw: unknown): CandidateInput {
  if (!isRecord(raw)) return {}
  const prompt = typeof raw.prompt === 'string' && raw.prompt.trim() ? raw.prompt.trim() : undefined
  const materials = normalizeMaterials(raw.materials)
  return { ...(prompt ? { prompt } : {}), ...(materials.length ? { materials } : {}) }
}
export function historyDetailFromCandidate(candidate: CandidateRecord): HistoryDetail {
  return {
    id: candidate.id, origin: 'live', originLabel: ORIGIN_LABELS.live, badge: originBadge('live'), readOnly: false, replay: false,
    title: candidate.title, createdAt: provided(candidate.createdAt), verification: 'verified',
    input: {
      prompt: candidate.input.prompt ? provided(candidate.input.prompt) : notProvided('未提供输入提示词'),
      materials: candidate.input.materials?.length ? provided(candidate.input.materials.map(materialDetail)) : notProvided('未提供授权资料'),
    },
    output: {
      text: provided(candidate.content),
      attachments: candidate.attachments.map((item) => ({ attachmentId: provided(item.attachmentId), mediaType: provided(item.mediaType), bytes: provided(item.bytes) })),
      missingReason: null,
    },
    skill: provided({ name: provided(candidate.skill.name), version: provided(candidate.skill.version), evidence: invocationEvidence(candidate.invocation) }),
  }
}
export function cloneCandidate(candidate: CandidateRecord): CandidateRecord { return structuredClone(candidate) }
export function compareListItems(a: HistoryListItem, b: HistoryListItem): number { return (b.createdAt ?? 0) - (a.createdAt ?? 0) || a.id.localeCompare(b.id) }

export interface ReplaySelection { readonly origin: 'demo' | 'external'; readonly id: string }
export interface HistoryViewportState { readonly origin: ResultOrigin; readonly originLabel: string; readonly replaySelection: ReplaySelection | null }
export interface HistoryViewport {
  readonly state: HistoryViewportState
  switchOrigin(origin: ResultOrigin | string): HistoryViewportState
  selectReplay(selection: { readonly origin: 'demo' | 'external'; readonly id: string }): { readonly ok: true; readonly state: HistoryViewportState } | FailureResult
  clearReplay(): HistoryViewportState
}
export function createHistoryViewport(): HistoryViewport {
  let origin: ResultOrigin = 'live', replaySelection: ReplaySelection | null = null
  const snapshot = (): HistoryViewportState => ({ origin, originLabel: ORIGIN_LABELS[origin], replaySelection: replaySelection ? { ...replaySelection } : null })
  return {
    get state() { return snapshot() },
    switchOrigin(next) {
      origin = trustedOrigin(next)
      if (origin === 'live') replaySelection = null
      else if (replaySelection && replaySelection.origin !== origin) replaySelection = null
      return snapshot()
    },
    selectReplay(selection) {
      if (!isRecord(selection)) return failure('INVALID_INPUT', '回放选择无效')
      if (selection.origin !== 'demo' && selection.origin !== 'external') return failure('REPLAY_NOT_ALLOWED', '只能选择示例或历史回放，不能把回放当正式成果')
      if (origin !== selection.origin) return failure('REPLAY_ORIGIN_MISMATCH', '回放选择必须来自当前查看的来源')
      const id = typeof selection.id === 'string' ? selection.id.trim() : ''
      if (!id) return failure('INVALID_INPUT', '缺少回放成果标识')
      replaySelection = { origin: selection.origin, id }
      return { ok: true, state: snapshot() }
    },
    clearReplay() { replaySelection = null; return snapshot() },
  }
}

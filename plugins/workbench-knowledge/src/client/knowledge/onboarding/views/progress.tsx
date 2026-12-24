import { Banner, Button } from '../../../../../../../shared/workbench-ui/client/ui'
import type { InitMode, ProgressFail } from '../../onboarding-model'
import { STAGE_KEYS, STAGE_LABEL, STAGE_STEPS, logTime } from '../../onboarding-model'
import { IconCheck, IconChevronDown, IconRefresh } from '../shared'

export function ProgressView({
  job,
  lastStage,
  readOnly,
  mode,
  logsOpen,
  onToggleLogs,
  fail,
  retrying,
  canRetry,
  onRetry,
  onBack,
}: {
  job: any
  lastStage: string
  readOnly: boolean
  mode: InitMode
  logsOpen: boolean
  onToggleLogs: () => void
  fail: ProgressFail
  retrying: boolean
  canRetry: boolean
  onRetry: () => void
  onBack: () => void
}) {
  const rawStage = typeof job?.stage === 'string' ? job.stage : ''
  const effectiveStage = (STAGE_KEYS as readonly string[]).includes(rawStage) ? rawStage : lastStage
  const currentIdx = (STAGE_KEYS as readonly string[]).indexOf(effectiveStage)
  const isDoneJob = job?.state === 'done' && !fail
  const isError = Boolean(fail) || job?.state === 'error'
  const total = typeof job?.total === 'number' && Number.isFinite(job.total) ? job.total : null
  const processed = typeof job?.processed === 'number' && Number.isFinite(job.processed) ? job.processed : null
  const hasTotal = total !== null && total > 0
  const processedSafe = processed !== null ? processed : 0
  const percent = hasTotal && total !== null
    ? Math.max(0, Math.min(100, Math.round((processedSafe / total) * 100)))
    : null
  const logs: any[] = Array.isArray(job?.logs) ? job.logs : []
  const jobState = fail ? 'error' : typeof job?.state === 'string' ? job.state : 'pending'
  const jobStage = rawStage || lastStage || ''
  const heading = fail
    ? (readOnly ? '只读索引未完成' : '初始化未完成')
    : readOnly ? '正在以只读方式建立索引' : mode === 'index' ? '正在建立索引' : '正在初始化知识库'
  const lead = fail
    ? '任务没有完成。可以重试同一方案，或返回修改后重新开始。'
    : typeof job?.label === 'string' && job.label
      ? job.label
      : '正在处理，请保持页面打开。'

  return (
    <div
      className="nkb-ob-progress"
      data-nkb-progress=""
      data-nkb-job-state={jobState}
      data-nkb-job-stage={jobStage}
      data-nkb-ob-progress-state={fail ? 'error' : 'running'}
    >
      <header className="nkb-ob-head">
        <h1 className="nkb-ob-title">{heading}</h1>
        <p className="nkb-ob-lead">{lead}</p>
      </header>

      <ol className="nkb-ob-steps" aria-label="初始化阶段">
        {STAGE_STEPS.map((step, index) => {
          let stateClass = ''
          if (isDoneJob || index < currentIdx) stateClass = 'is-done'
          else if (index === currentIdx) stateClass = isError ? 'is-error' : 'is-active'
          return (
            <li
              key={step.key}
              className={`nkb-ob-step ${stateClass}`.trim()}
              aria-current={index === currentIdx ? 'step' : undefined}
              data-nkb-ob-step={step.key}
            >
              <span className="nkb-ob-step__dot" aria-hidden="true">{isDoneJob || index < currentIdx ? <IconCheck size={11} /> : index + 1}</span>
              <span className="nkb-ob-step__label">{step.label}</span>
            </li>
          )
        })}
      </ol>

      {fail ? (
        <Banner tone="error" role="alert" data-nkb-job-error="">
          {fail.action ? `${fail.message} 建议：${fail.action}` : fail.message}
        </Banner>
      ) : (
        <div className="nkb-ob-progress__meter">
          <div
            className={`nkb-ob-progress__bar ${hasTotal ? '' : 'is-indeterminate'}`.trim()}
            role="progressbar"
            aria-label="索引进度"
            aria-valuemin={0}
            aria-valuemax={hasTotal ? 100 : undefined}
            aria-valuenow={hasTotal && percent !== null ? percent : undefined}
          >
            <span className="nkb-ob-progress__fill" style={hasTotal && percent !== null ? { width: `${percent}%` } : undefined} />
          </div>
          <p className="nkb-ob-progress__count" aria-live="polite">
            {!job
              ? '正在启动任务…'
              : hasTotal && percent !== null
                ? `已处理 ${processedSafe} / ${total} 个文件 · ${percent}%`
                : processed !== null
                  ? `已处理 ${processedSafe} 个文件`
                  : '正在准备索引任务…'}
          </p>
        </div>
      )}

      {logs.length > 0 || !fail ? (
        <div className="nkb-ob-logs">
          <div className="nkb-ob-logs__head">
            <Button
              variant="secondary"
              size="sm"
              onClick={onToggleLogs}
              aria-expanded={logsOpen}
              aria-controls="nkb-ob-job-logs"
              data-nkb-job-log=""
              icon={(
                <span className={`nkb-ob-logs__chev ${logsOpen ? 'is-open' : ''}`.trim()} aria-hidden="true">
                  <IconChevronDown size={14} />
                </span>
              )}
            >{logsOpen ? '收起日志' : `查看日志（${logs.length}）`}</Button>
          </div>
          {logsOpen ? (
            <div id="nkb-ob-job-logs" className="nkb-ob-logs__list" data-nkb-job-logs="" aria-label="任务日志">
              {logs.length === 0 ? <p className="nkb-ob-hint">暂无日志。</p> : logs.map((entry: any, index: number) => {
                const level = entry?.level === 'error' ? 'error' : entry?.level === 'warn' ? 'warn' : 'info'
                const message = typeof entry === 'string'
                  ? entry
                  : typeof entry?.message === 'string' ? entry.message : ''
                const at = typeof entry?.at === 'string' ? logTime(entry.at) : ''
                const stageName = typeof entry?.stage === 'string'
                  ? STAGE_LABEL[entry.stage] || entry.stage
                  : ''
                return (
                  <div key={index} className={`nkb-ob-log nkb-ob-log--${level}`} data-nkb-job-log-entry="">
                    {(at || stageName) ? (
                      <span className="nkb-ob-log__meta">{at}{stageName ? ` [${stageName}]` : ''}</span>
                    ) : null}
                    <span className="nkb-ob-log__msg">{message}</span>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      {fail ? (
        <div className="nkb-ob-actions">
          <Button
            variant="primary"
            icon={<IconRefresh size={15} />}
            onClick={onRetry}
            loading={retrying}
            disabled={!canRetry || retrying}
            data-nkb-job-retry=""
          >重试</Button>
          <Button variant="secondary" onClick={onBack} disabled={retrying} data-nkb-back-confirm="">返回修改</Button>
        </div>
      ) : null}
    </div>
  )
}

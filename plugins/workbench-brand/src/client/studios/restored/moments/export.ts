/**
 * Whole-plan Markdown export for Moments. Only the current written plan
 * content is exported: no editor controls, no candidates, no UI labels.
 * The plan is text; nothing here schedules or publishes anything.
 */
import { groupPlanByDate, toDateKey } from './model.ts'
import { KIND_LABEL, type MomentPlanItem } from './options.ts'

export function buildMomentsPlanMarkdown(plan: readonly MomentPlanItem[]): string {
  const lines: string[] = ['# 朋友圈发布计划']
  for (const day of groupPlanByDate(plan)) {
    lines.push('', `## ${day.date}`)
    for (const item of day.items) {
      const heading = item.timeHint ? `${item.timeHint} · ${KIND_LABEL[item.kind]}` : KIND_LABEL[item.kind]
      lines.push('', `### ${heading}`, '', item.body.trim())
    }
  }
  return `${lines.join('\n')}\n`
}

export function momentsPlanFilename(now: Date = new Date()): string {
  return `朋友圈发布计划-${toDateKey(now)}.md`
}

/** Trigger a browser download; returns false when no download capability exists. */
export function downloadMomentsPlanMarkdown(
  plan: readonly MomentPlanItem[],
  filename: string = momentsPlanFilename(),
): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return false
  try {
    const blob = new Blob([buildMomentsPlanMarkdown(plan)], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
    return true
  } catch {
    return false
  }
}

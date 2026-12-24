import { groupLabels } from './model.ts'
import type { Engine } from './review-engine.ts'
import type { Issue } from './rules.ts'

export const LOCAL_REVIEW_DISCLAIMER = '本地文字预审，未核验现行平台规则，不代表通过。'

/**
 * 复检记录纯文本构造：不触发下载、不访问 DOM。
 * 逐字保持既有分段与平台/依据拼接格式。
 */
export function buildReviewReport(engine: Engine, text: string, hits: Issue[]): string {
  return [
    engine.channel,
    engine.settings,
    LOCAL_REVIEW_DISCLAIMER,
    engine.changes(hits),
    ...Object.entries(groupLabels).map(([key, label]) => label + '　' + engine.groupState(key, hits, text)),
    '大健康专项审核',
    ...engine.healthItems(text),
    '仍需核对',
    ...hits.map(
      (hit) =>
        hit.sentence +
        '　' +
        hit.hits
          .map(
            (rule) =>
              rule.group +
              ' · ' +
              rule.title +
              '　' +
              rule.advice +
              ' ' +
              rule.evidence +
              (rule.sourceUrl ? ' ' + rule.sourceUrl : ''),
          )
          .join(' / '),
    ),
    ...engine.checks(),
    '原稿',
    engine.original,
    '当前稿',
    text,
  ].join('\n\n')
}

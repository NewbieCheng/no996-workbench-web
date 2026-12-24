/**
 * 更多设置网格：完全受控的内容/风格/用词/参考字段。
 */
import { StudioFormField } from '../../shared/studio-ui.tsx'
import { Input, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { ScriptDraftConfig, ScriptMode } from '../types.ts'

export interface AdvancedFieldsProps {
  readonly mode: ScriptMode
  readonly config: ScriptDraftConfig
  readonly onConfigChange: (patch: Partial<ScriptDraftConfig>) => void
  readonly strength: string
  readonly referenceMode: boolean
}

export function AdvancedFields({
  mode,
  config,
  onConfigChange,
  strength,
  referenceMode,
}: AdvancedFieldsProps) {
  const isVideo = mode === 'video'
  return (
    <div className="slr-adv__grid">
      <div className="slr-adv__group">
        <h4>内容</h4>
        <StudioFormField label="产品一句话介绍">
          <Input
            containerClassName="slr-control"
            inputClassName="slr-input"
            aria-label="产品一句话介绍"
            maxLength={160}
            value={config.intro}
            placeholder="一句话说清产品是什么、适合谁"
            onChange={(event) => onConfigChange({ intro: event.target.value })}
          />
        </StudioFormField>
        <StudioFormField label="目标人群">
          <Input
            containerClassName="slr-control"
            inputClassName="slr-input"
            aria-label="目标人群"
            maxLength={60}
            value={config.audience}
            placeholder="留空则由接入后的 Agent 推断"
            onChange={(event) => onConfigChange({ audience: event.target.value })}
          />
        </StudioFormField>
        <StudioFormField label="核心卖点">
          <TextArea
            containerClassName="slr-control"
            textareaClassName="slr-textarea"
            aria-label="核心卖点"
            maxLength={300}
            value={config.sellingPoints}
            placeholder="留空则由接入后的 Agent 推断；多条换行分隔"
            onChange={(event) => onConfigChange({ sellingPoints: event.target.value })}
          />
        </StudioFormField>
        <StudioFormField label="用户痛点">
          <TextArea
            containerClassName="slr-control"
            textareaClassName="slr-textarea"
            aria-label="用户痛点"
            maxLength={300}
            value={config.pain}
            placeholder="留空则由接入后的 Agent 推断"
            onChange={(event) => onConfigChange({ pain: event.target.value })}
          />
        </StudioFormField>
      </div>

      <div className="slr-adv__group">
        <h4>风格</h4>
        <StudioFormField label={`转化强度（${strength}）`}>
          <Input
            containerClassName="slr-control"
            inputClassName="slr-range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={config.strength}
            aria-label="转化强度"
            onChange={(event) => onConfigChange({ strength: Number(event.target.value) })}
          />
          <span className="slr-range__scale">
            <span>软种草</span>
            <span>{config.strength}</span>
            <span>强促单</span>
          </span>
        </StudioFormField>
        {!isVideo ? (
          <>
            <StudioFormField label="福利或优惠（只填真实的）">
              <TextArea
                containerClassName="slr-control"
                textareaClassName="slr-textarea"
                aria-label="福利或优惠（只填真实的）"
                maxLength={200}
                value={config.offer}
                placeholder="留空则脚本不会编造库存与限时"
                onChange={(event) => onConfigChange({ offer: event.target.value })}
              />
            </StudioFormField>
            <StudioFormField label={`互动节点数量（${config.interactionNodes} 个）`}>
              <Input
                containerClassName="slr-control"
                inputClassName="slr-range"
                type="range"
                min={1}
                max={5}
                step={1}
                value={config.interactionNodes}
                aria-label="互动节点数量"
                onChange={(event) => onConfigChange({ interactionNodes: Number(event.target.value) })}
              />
              <span className="slr-range__scale">
                <span>1 个</span>
                <span>{config.interactionNodes} 个</span>
                <span>5 个</span>
              </span>
            </StudioFormField>
          </>
        ) : null}
      </div>

      <div className="slr-adv__group">
        <h4>用词</h4>
        <StudioFormField label="必须出现">
          <TextArea
            containerClassName="slr-control"
            textareaClassName="slr-textarea"
            aria-label="必须出现"
            maxLength={200}
            value={config.mustWords}
            placeholder="多个词用顿号或换行分隔"
            onChange={(event) => onConfigChange({ mustWords: event.target.value })}
          />
        </StudioFormField>
        <StudioFormField label="避免出现">
          <TextArea
            containerClassName="slr-control"
            textareaClassName="slr-textarea"
            aria-label="避免出现"
            maxLength={200}
            value={config.bannedWords}
            placeholder="多个词用顿号或换行分隔"
            onChange={(event) => onConfigChange({ bannedWords: event.target.value })}
          />
        </StudioFormField>
      </div>

      {!(isVideo && referenceMode) ? (
        <div className="slr-adv__group slr-adv--wide">
          <h4>参考</h4>
          <StudioFormField label="你自己表现好的脚本（学节奏与语气，不照抄）">
            <TextArea
              containerClassName="slr-control"
              textareaClassName="slr-textarea"
              aria-label="你自己表现好的脚本"
              maxLength={1200}
              value={config.refGood}
              placeholder="可选；贴一段你满意的脚本"
              onChange={(event) => onConfigChange({ refGood: event.target.value })}
            />
          </StudioFormField>
          <StudioFormField label="对标账号脚本（只用于对比差异）">
            <TextArea
              containerClassName="slr-control"
              textareaClassName="slr-textarea"
              aria-label="对标账号脚本"
              maxLength={1200}
              value={config.refCompetitor}
              placeholder="可选"
              onChange={(event) => onConfigChange({ refCompetitor: event.target.value })}
            />
          </StudioFormField>
        </div>
      ) : null}
    </div>
  )
}

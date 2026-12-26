/**
 * AI input-suggestion chips with optional local「指哪改」per suggestion.
 * Existing click-to-append stays untouched; targeting never appends or sends.
 */
import { useRef } from 'react'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { useXhsDomTextTarget } from '../hooks/useXhsDomTextTarget.ts'
import { xhsTextTargetFieldLabel, type XhsTextTargetHandler } from '../text-target-draft.ts'
import { XhsTextTargetAction } from './XhsTextTargetAction.tsx'

function XhsSuggestionItem({
  suggestion,
  index,
  itemId,
  disabled,
  onAppendTopic,
  onTarget,
}: {
  readonly suggestion: string
  readonly index: number
  readonly itemId?: string
  readonly disabled: boolean
  readonly onAppendTopic: (text: string) => void
  readonly onTarget?: XhsTextTargetHandler
}) {
  const textRef = useRef<HTMLSpanElement | null>(null)
  const target = useXhsDomTextTarget({
    field: 'suggestion',
    value: suggestion,
    itemId,
    itemIndex: index,
    rootRef: textRef,
    disabled,
    onTarget,
  })
  const chip = (
    <Pressable
      className="xhs-suggestChip"
      title="点选只填进上方想法框"
      onClick={() => onAppendTopic(suggestion)}
    >
      {onTarget ? <span ref={textRef}>{suggestion}</span> : suggestion}
    </Pressable>
  )
  if (!onTarget) return chip
  return (
    <div className="xhs-suggestItem" data-xhs-suggestion-item={index}>
      {chip}
      <XhsTextTargetAction
        compact
        field="suggestion"
        index={index}
        label={xhsTextTargetFieldLabel('suggestion', index)}
        disabled={disabled || !suggestion.trim()}
        targeting={target.targeting}
        note={target.note}
        onMouseDown={target.rememberSelection}
        onClick={() => void target.handleTarget()}
      />
    </div>
  )
}

export function XhsSuggestions({
  suggestions,
  itemIds,
  disabled,
  onAppendTopic,
  onTarget,
}: {
  readonly suggestions: readonly string[]
  readonly itemIds?: readonly string[]
  readonly disabled: boolean
  readonly onAppendTopic: (text: string) => void
  readonly onTarget?: XhsTextTargetHandler
}) {
  return (
    <div className="xhs-suggestList" role="group" aria-label="AI 输入建议">
      {suggestions.map((suggestion, index) => (
        <XhsSuggestionItem
          key={`${index}-${suggestion.slice(0, 12)}`}
          suggestion={suggestion}
          index={index}
          itemId={itemIds?.[index]}
          disabled={disabled}
          onAppendTopic={onAppendTopic}
          onTarget={onTarget}
        />
      ))}
    </div>
  )
}

/**
 * Explicit knowledge-library picker for the studio host shell.
 *
 * Nothing is fetched on mount/render. The user clicks「知识库资料」to open the
 * picker and load a bounded document index, chooses documents/categories, and
 * clicks「载入所选」so only those selected documents are read and verified.
 *
 * The controller hook and controlled trigger/panel/row views live under
 * `./studio-knowledge/`; this entry keeps the original public props and markup.
 */
import type { StudioKnowledgePickerProps } from './studio-knowledge/picker-types.ts'
import { useStudioKnowledgePicker } from './studio-knowledge/use-knowledge-picker.ts'
import { KnowledgePickerTriggerRow } from './studio-knowledge/PickerTriggerRow.tsx'
import { KnowledgePickerPanel } from './studio-knowledge/PickerPanel.tsx'

export type { StudioKnowledgePickerProps } from './studio-knowledge/picker-types.ts'

export function StudioKnowledgePicker(props: StudioKnowledgePickerProps) {
  const picker = useStudioKnowledgePicker(props)
  return (
    <section
      className={picker.compact ? 'wb-ui' : 'no996-studio wb-ui'}
      style={picker.compact
        ? { position: 'relative', display: 'inline-flex', alignItems: 'center' }
        : { paddingBottom: 0 }}
      data-studio-knowledge-shell=""
      onKeyDown={picker.handleKeyDown}
    >
      <KnowledgePickerTriggerRow
        compact={picker.compact}
        open={picker.open}
        loadedCount={picker.loadedCount}
        problemCount={picker.problemCount}
        panelId={picker.panelId}
        triggerRef={picker.triggerRef}
        onTriggerClick={picker.handleTriggerClick}
        onClearLoaded={picker.handleClearLoaded}
      />
      {picker.open ? (
        <KnowledgePickerPanel
          uid={picker.uid}
          panelId={picker.panelId}
          panelRef={picker.panelRef}
          compact={picker.compact}
          entries={picker.entries}
          selected={picker.selected}
          categories={picker.categories}
          phase={picker.phase}
          error={picker.error}
          receipt={picker.receipt}
          busy={picker.busy}
          selectedCount={picker.selectedCount}
          overLimit={picker.overLimit}
          loadedCount={picker.loadedCount}
          loadedEntries={picker.loadedEntries}
          loadedKnown={picker.loadedKnown}
          failures={picker.failures}
          notice={picker.notice}
          rechecking={picker.rechecking}
          onRefresh={() => { void picker.loadIndex() }}
          onClearSelection={picker.handleClearSelection}
          onClearLoaded={picker.handleClearLoaded}
          onToggle={picker.handleToggle}
          onCategoryChange={picker.handleCategoryChange}
          onLoadSelected={() => { void picker.handleLoadSelected() }}
          onRemoveLoaded={picker.handleRemoveLoaded}
          onRecheckLoaded={() => { void picker.handleRecheckLoaded() }}
          onAdoptLatest={picker.handleAdoptLatest}
          onRetryFailure={(rel) => { void picker.handleRetryFailure(rel) }}
          onRemoveFailure={picker.handleRemoveFailure}
          onClose={picker.handleClose}
        />
      ) : null}
    </section>
  )
}
